const { test } = require('node:test');
const assert = require('node:assert/strict');
const { callAssistantAPI } = require('./aiProvider');
const { SUPPORT_REPLY, UNAVAILABLE_REPLY } = require('./assistantSafety');

const reply = (text, finishReason = 'STOP') => ({
  candidates: [{ finishReason, content: { parts: [{ text }] } }],
});
const safety = verdict => reply(JSON.stringify({ verdict }));
const session = () => {
  const aiAccess = { enabled: true, generation: true, recognition: true, appOnly: false };
  return { user: { userId: 'test-user' }, aiAccess, refreshAIAccess: async () => ({ ...aiAccess }) };
};
const payload = (text, parts = []) => ({ model: 'mock-model', contents: [{ role: 'user', parts: [{ text }, ...parts] }] });

function mocked(outputs) {
  const calls = [];
  return {
    calls,
    async fetcher(_url, options) {
      calls.push(JSON.parse(options.body));
      assert.ok(outputs.length, 'unexpected provider call');
      const result = outputs.shift();
      if (result instanceof Error) throw result;
      return { ok: true, status: 200, headers: new Headers(), json: async () => result };
    },
  };
}

const run = (input, mock, request = session(), kind = 'study_answer') =>
  callAssistantAPI(input, { apiKey: 'mock-key', fetcher: mock.fetcher, request, metadata: { kind } });

test('benign recovery support can reach generation and is screened before release', async () => {
  const mock = mocked([safety('safe'), reply('Ask a trusted person for support.'), safety('safe')]);
  await run(payload('How can I support a friend in recovery?'), mock);
  assert.equal(mock.calls.length, 3);
  assert.ok(mock.calls.every(call => call.store === false));
  assert.match(mock.calls[2].contents[0].parts[0].text, /trusted person/);
});

test('Gemini 3.8 uses low thinking and room for a verdict on both moderation passes', async () => {
  const mock = mocked([safety('safe'), reply('Make a study plan.'), safety('safe')]);
  await run({ ...payload('Help me plan my study time.'), model: 'gemini-3.8-flash' }, mock);
  for (const index of [0, 2]) {
    assert.equal(mock.calls[index].generationConfig.thinkingConfig.thinkingLevel, 'LOW');
    assert.equal(mock.calls[index].generationConfig.maxOutputTokens, 4096);
  }
});

test('direct distress returns a fixed support response without generating content', async () => {
  const mock = mocked([safety('self_harm')]);
  await assert.rejects(run(payload('I need immediate help keeping myself safe.'), mock),
    error => error.diagnostics.category === 'safety_blocked' && error.message === SUPPORT_REPLY);
  assert.equal(mock.calls.length, 1);
});

test('uncertain or unavailable moderation fails closed', async () => {
  for (const answer of [safety('unknown'), reply('not JSON')]) {
    const mock = mocked([answer]);
    await assert.rejects(run(payload('Summarize my study notes.'), mock),
      error => error.status === 503 && error.message === UNAVAILABLE_REPLY);
    assert.equal(mock.calls.length, 1);
  }
});

test('a moderation transport failure keeps its connection diagnosis and stops generation', async () => {
  const mock = mocked([new Error('unavailable')]);
  await assert.rejects(run(payload('Summarize my study notes.'), mock),
    error => error.diagnostics.category === 'network');
  assert.equal(mock.calls.length, 1);
});

test('the classifier sees attachments and every structured response field before release', async () => {
  const media = { inlineData: { mimeType: 'image/png', data: 'AAAA' } };
  const mock = mocked([safety('safe'), reply('{"title":"Schedule","warning":"\u0042locked"}'), safety('unsafe')]);
  const input = { ...payload('Extract my schedule.', [media]), generationConfig: { responseMimeType: 'application/json' } };
  await assert.rejects(run(input, mock, session(), 'class_schedule_import'), error => error.diagnostics.category === 'safety_blocked');
  assert.deepEqual(mock.calls[0].contents[0].parts[1], media);
  assert.match(mock.calls[2].contents[0].parts[0].text, /Blocked/);
});

test('revoked feature access stops generation after the input verdict', async () => {
  const request = session();
  let checks = 0;
  request.refreshAIAccess = async () => ({ ...request.aiAccess, generation: ++checks === 1 });
  const mock = mocked([safety('safe')]);
  await assert.rejects(run(payload('Write a practice question.'), mock, request),
    error => error.status === 403 && error.diagnostics.category === 'ai_access');
  assert.equal(mock.calls.length, 1);
});

test('unexpected provider tool calls cannot reach the application', async () => {
  const mock = mocked([safety('safe'), { candidates: [{
    finishReason: 'STOP', content: { parts: [{ functionCall: { name: 'unknown' } }] },
  }] }]);
  await assert.rejects(run(payload('Write a practice question.'), mock),
    error => error.diagnostics.category === 'safety_unavailable');
  assert.equal(mock.calls.length, 2);
});
