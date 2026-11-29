const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFile, spawn } = require('node:child_process');
const { PDFDocument } = require('pdf-lib');

const maxOutput = 24 * 1024 * 1024;
const production = process.env.NODE_ENV === 'production';
const sandbox = process.env.ONENOTE_SANDBOX_LAUNCHER;
const importer = path.join(__dirname, 'scripts/import_onenote.py');
const windows = process.platform === 'win32';

function workerEnvironment(temp) {
  const env = { PYTHONIOENCODING: 'utf-8', PYTHONNOUSERSITE: '1', TMPDIR: temp, TEMP: temp, TMP: temp };
  for (const name of ['PATH', 'Path', 'SystemRoot', 'WINDIR', 'LANG', 'LC_ALL']) {
    if (process.env[name]) env[name] = process.env[name];
  }
  return env;
}

function stop(child) {
  try {
    if (!windows) process.kill(-child.pid, 'SIGKILL');
    else if (child.pid) {
      const taskkill = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
      execFile(taskkill, ['/PID', String(child.pid), '/T', '/F'], {
        windowsHide: true, timeout: 5000, env: workerEnvironment(os.tmpdir()),
      }, () => child.kill());
    }
  } catch { child.kill(); }
}

function convert(source, temp, mode, signal) {
  const local = path.join(__dirname, '.venv-onenote', windows ? 'Scripts/python.exe' : 'bin/python');
  const python = process.env.ONENOTE_PYTHON || (existsSync(local) ? local : windows ? 'python' : 'python3');
  const args = [importer, source, path.join(temp, 'extracted'), mode];
  const env = workerEnvironment(temp);
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('Import canceled.'));
    const child = spawn(sandbox || python, sandbox ? [temp, python, ...args] : args, {
      cwd: temp, env, detached: !windows, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
    });
    const chunks = [];
    let bytes = 0;
    let stopped = false;
    const cancel = () => { if (!stopped) { stopped = true; stop(child); } };
    const timer = setTimeout(cancel, mode === 'native' ? 200000 : 90000);
    signal.addEventListener('abort', cancel, { once: true });
    child.stdout.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > maxOutput) cancel();
      else if (!stopped) chunks.push(chunk);
    });
    child.once('error', () => cancel());
    child.once('close', code => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      if (stopped || code !== 0) return reject(new Error('OneNote conversion could not finish within its limits.'));
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('OneNote conversion returned an invalid result.')); }
    });
  });
}

exports.registerOneNoteImport = (app, authenticateToken, upload) => {
  app.post('/api/documents/import-onenote', authenticateToken, (req, res) => {
    if (production && !sandbox) {
      req.resume();
      return res.status(503).json({ message: 'OneNote conversion is unavailable on this server. Export to PDF in OneNote and upload that file.' });
    }
    upload.single('pdfFile')(req, res, async uploadError => {
      let temp;
      const controller = new AbortController();
      const cancel = () => controller.abort();
      res.once('close', cancel);
      try {
        if (req.aborted || res.destroyed) return;
        if (uploadError) return res.status(400).json({ message: 'Choose a .one or .onepkg file no larger than 10 MB.' });
        if (!req.file || !/\.(one|onepkg)$/i.test(req.file.originalname)) return res.status(400).json({ message: 'Choose a OneNote .one or .onepkg file.' });
        const mode = req.body.mode === 'compatibility' ? 'compatibility' : 'native';
        if (mode === 'native' && (!windows || production)) {
          return res.status(422).json({ message: 'Native OneNote export is available on a local Windows backend with desktop OneNote. Use compatibility import or export to PDF.' });
        }
        temp = await fs.mkdtemp(path.join(os.tmpdir(), 'assignmenttracker-onenote-'));
        const source = path.join(temp, /\.one$/i.test(req.file.originalname) ? 'section.one' : 'notebook.onepkg');
        await fs.writeFile(source, req.file.buffer);
        delete req.file.buffer;
        const result = await convert(source, temp, mode, controller.signal);
        if (!Array.isArray(result?.pages) || !result.pages.length || result.pages.length > 200) {
          throw new Error('Choose a notebook with at most 200 source pages.');
        }
        if (result.mode === 'native') {
          let sheets = 0;
          for (const page of result.pages) {
            if (controller.signal.aborted) return;
            const exported = await PDFDocument.load(Buffer.from(page.pdfData, 'base64'));
            page.pdfPageCount = exported.getPageCount();
            sheets += page.pdfPageCount;
            if (!page.pdfPageCount || sheets > 500) throw new Error('Use smaller sections with up to 500 PDF sheets.');
          }
        }
        if (/\.one$/i.test(req.file.originalname)) {
          const sectionName = path.basename(req.file.originalname).replace(/\.one$/i, '');
          result.pages.forEach(page => { page.section = sectionName; });
        }
        if (temp) { await fs.rm(temp, { recursive: true, force: true }); temp = null; }
        if (!res.destroyed) res.json(result);
      } catch (error) {
        if (!res.destroyed) res.status(422).json({ message: error.message });
      } finally {
        res.removeListener('close', cancel);
        if (temp) await fs.rm(temp, { recursive: true, force: true }).catch(() => {});
        if (res.destroyed) req.workReleases?.forEach(release => release());
      }
    });
  });
};
