const origins = Object.freeze({
  gemini: ['https://generativelanguage.googleapis.com'],
  github: ['https://api.github.com', 'https://github.com'],
  linkedin: ['https://api.linkedin.com', 'https://www.linkedin.com'],
  espn: ['https://site.api.espn.com'],
  f1: ['https://api.jolpi.ca'],
  txst: ['https://txst.campuslabs.com'],
});

function fetchProvider(provider, input, options = {}) {
  const url = new URL(input);
  if (!Object.hasOwn(origins, provider) || !origins[provider].includes(url.origin) || url.username || url.password) {
    throw new Error('The provider destination is not allowed.');
  }
  return fetch(url, { ...options, redirect: 'error' });
}

async function readProviderJson(response, limit, limitMessage = 'Provider response too large.') {
  if (!response.body) throw new Error('The provider returned an empty response.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      size += value.byteLength;
      if (size > limit) throw new Error(limitMessage);
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function discardProviderBody(response) {
  return response.body?.cancel().catch(() => {});
}

module.exports = { fetchProvider, readProviderJson, discardProviderBody };
