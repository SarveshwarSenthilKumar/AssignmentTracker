const { callAssistantAPI: transport, AssistantAPIError, diagnostic, classificationConfig } = require('./assistantDiagnostics');
const { checkSafety, SUPPORT_REPLY, BLOCKED_REPLY, UNAVAILABLE_REPLY } = require('./assistantSafety');
const { scopeAllowed, OUT_OF_SCOPE_REPLY } = require('./assistantScope');

const featureGate = new Map([
  ['chat', null],
  ['class_schedule_import', 'recognition'], ['job_file_extraction', 'recognition'],
  ['math_recognition', 'recognition'],
  ['cold_email_generation', 'generation'], ['resume_tailoring', 'generation'],
  ['cover_letter_cleanup', 'generation'], ['cover_letter_tailoring', 'generation'],
  ['practice_packet', 'generation'], ['document_generation', 'generation'],
  ['pdf_cleanup', 'generation'], ['slide_design', 'generation'], ['study_answer', 'generation'],
  ['study_practice', 'generation'], ['study_grade', 'generation'],
  ['interview_quiz_generate', 'generation'], ['interview_quiz_review', 'generation'],
  ['interview_quiz_chat', 'generation'],
]);
const mediaKinds = new Set([
  'chat', 'class_schedule_import', 'job_file_extraction', 'math_recognition',
  'cold_email_generation', 'resume_tailoring', 'cover_letter_cleanup', 'cover_letter_tailoring',
  'practice_packet', 'document_generation', 'interview_quiz_generate', 'interview_quiz_review', 'interview_quiz_chat',
]);
const mediaType = /^(?:application\/pdf|image\/(?:png|jpeg|webp|heic|heif)|audio\/(?:mpeg|wav|flac|ogg|aac|aiff)|video\/(?:mp4|webm|quicktime|mpeg))$/;
const maxMediaBytes = 27 * 1024 * 1024;

function fail(category, message, status = 422) {
  return new AssistantAPIError(diagnostic(category, message, ''), status);
}

function verifyContent(contents, kind) {
  if (!Array.isArray(contents) || !contents.length || contents.length > 100) throw fail('validation', 'Choose a smaller AI request.');
  let textBytes = 0, mediaBytes = 0, mediaCount = 0;
  for (const content of contents) {
    if (!['user', 'model'].includes(content?.role) || !Array.isArray(content.parts) || !content.parts.length || content.parts.length > 100) {
      throw fail('validation', 'The AI request has unsupported content.');
    }
    for (const part of content.parts) {
      if (!part || Object.keys(part).length !== 1) throw fail('validation', 'The AI request has unsupported content.');
      if (typeof part.text === 'string') {
        textBytes += Buffer.byteLength(part.text);
        continue;
      }
      const media = part.inlineData;
      if (!mediaKinds.has(kind) || !mediaType.test(media?.mimeType || '') || typeof media.data !== 'string' ||
          !media.data.length || media.data.length > 14 * 1024 * 1024 || /[^A-Za-z0-9+/=]/.test(media.data)) {
        throw fail('validation', 'An AI attachment has an unsupported type or size.');
      }
      mediaCount++;
      mediaBytes += Buffer.byteLength(media.data, 'base64');
    }
  }
  if (textBytes > 2 * 1024 * 1024 || mediaBytes > maxMediaBytes || mediaCount > 20) {
    throw fail('validation', 'Choose fewer attachments or a smaller AI request.');
  }
}

function moderatedText(data, payload, kind) {
  const candidates = data.candidates;
  if (!Array.isArray(candidates) || candidates.length !== 1) throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503);
  const [candidate] = candidates;
  if (candidate?.finishReason === 'MAX_TOKENS' && kind !== 'chat') {
    throw fail('incomplete_response', 'Gemini ran out of room before finishing the result. Try a smaller request.', 502);
  }
  if (!candidate || !['STOP', ...(kind === 'chat' ? ['MAX_TOKENS'] : [])].includes(candidate.finishReason)) {
    throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503);
  }
  const parts = candidate.content?.parts?.filter(part => !part.thought);
  if (!Array.isArray(parts) || !parts.length || parts.some(part => typeof part.text !== 'string' ||
    Object.keys(part).some(key => !['text', 'thought', 'thoughtSignature'].includes(key)))) {
    throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503);
  }
  const text = parts.map(part => part.text).join('');
  if (!text.trim() || Buffer.byteLength(text) > 300000) throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503);
  if (payload.generationConfig?.responseMimeType === 'application/json') {
    try { return JSON.stringify(JSON.parse(text)); } catch { throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503); }
  }
  if (kind === 'chat') {
    const actions = [...text.matchAll(/```editor-actions\s*\n([\s\S]*?)```/g)];
    if (actions.length) {
      try { return JSON.stringify({ text, proposedEdits: actions.map(block => JSON.parse(block[1])) }); }
      catch { throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503); }
    }
  }
  return text;
}

async function assertCurrent(request, feature) {
  if (!request?.user?.userId || !request.aiAccess?.enabled || typeof request.refreshAIAccess !== 'function') {
    throw fail('ai_access', 'AI access is unavailable for this request.', 403);
  }
  let latest;
  try { latest = await request.refreshAIAccess(); }
  catch { throw fail('ai_access', 'Could not verify your AI permissions. Try again.', 503); }
  if (!latest?.enabled || (feature && !latest[feature]) ||
      Object.keys(request.aiAccess).some(key => latest[key] !== request.aiAccess[key])) {
    throw fail('ai_access', 'Your AI permissions changed. Review your settings and try again.', 403);
  }
}

async function moderate(contents, model, options, phase, kind) {
  const verdict = await checkSafety(contents, model, options, phase, kind);
  if (verdict === 'safe') return;
  if (verdict === 'self_harm') throw fail('safety_blocked', phase === 'input' ? SUPPORT_REPLY : BLOCKED_REPLY);
  if (verdict === 'unsafe') throw fail('safety_blocked', BLOCKED_REPLY);
  throw fail('safety_unavailable', UNAVAILABLE_REPLY, 503);
}

async function reviewCareerEdits(request, model, options, changes) {
  await assertCurrent(request, 'generation');
  await moderate([{ role: 'user', parts: [{ text: JSON.stringify(changes) }] }], model, options, 'output', 'career_draft_review');
  await assertCurrent(request, 'generation');
}

async function callAssistantAPI(payload, { request, metadata = {}, scope, ...options } = {}) {
  const kind = metadata.kind;
  if (!featureGate.has(kind)) throw fail('ai_access', 'This AI operation is unavailable.', 403);
  const feature = featureGate.get(kind);
  await assertCurrent(request, feature);
  verifyContent(payload.contents, kind);
  try {
    await moderate(payload.contents, payload.model, options, 'input', kind);
    await assertCurrent(request, feature);
    if (kind === 'chat' && request.aiAccess.appOnly) {
      if (!scope) throw fail('ai_access', 'The AI scope could not be verified.', 403);
      const scopeResult = await transport(scope, { ...options, metadata: { kind: 'chat_scope' } });
      const allowed = scopeAllowed(scopeResult.data);
      if (allowed === null) throw fail('scope_unavailable', 'The AI could not finish checking whether this request is in scope. Please retry.', 503);
      if (!allowed) return {
        data: { candidates: [{ content: { parts: [{ text: OUT_OF_SCOPE_REPLY }] }, finishReason: 'STOP' }] },
        diagnostics: { ...scopeResult.diagnostics, scopeBlocked: true },
      };
      await assertCurrent(request, feature);
    }
    const result = await transport({ ...payload, store: false }, { ...options, metadata });
    const text = moderatedText(result.data, payload, kind);
    await assertCurrent(request, feature);
    await moderate([{ role: 'user', parts: [{ text }] }], payload.model, options, 'output', kind);
    await assertCurrent(request, feature);
    return result;
  } catch (error) {
    if (error instanceof AssistantAPIError) {
      delete error.diagnostics.providerMessage;
      delete error.diagnostics.quotaDetails;
      if (error.diagnostics.category === 'blocked') throw fail('safety_blocked', BLOCKED_REPLY);
    }
    throw error;
  }
}

async function testAssistantConnection(model, { request, ...options }) {
  await assertCurrent(request, null);
  // The probe sends a fixed string and only returns transport diagnostics.
  const result = await transport({
    model,
    contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }],
    generationConfig: classificationConfig(model),
  }, { ...options, metadata: { kind: 'connection_test' } });
  await assertCurrent(request, null);
  moderatedText(result.data, {}, 'connection_test');
  return result.diagnostics;
}

module.exports = { callAssistantAPI, assertCurrent, reviewCareerEdits, testAssistantConnection };
