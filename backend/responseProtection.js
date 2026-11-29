const policy = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/ https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: data:",
  "connect-src 'self' https://geocoding-api.open-meteo.com https://ipapi.co https://cdn.jsdelivr.net/npm/@tesseract.js-data/",
  "worker-src 'self' blob:",
  "frame-src https: blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

module.exports = function responseProtection(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(self), geolocation=(self), microphone=(self), payment=(), usb=()',
    'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  });
  if (process.env.NODE_ENV === 'production') {
    res.set('Strict-Transport-Security', 'max-age=31536000');
    res.set(process.env.ENFORCE_CONTENT_SECURITY_POLICY === '1'
      ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', policy);
  }
  if (/^\/api(?:\/|$)/i.test(req.path)) res.set('Cache-Control', 'private, no-store');
  next();
};
