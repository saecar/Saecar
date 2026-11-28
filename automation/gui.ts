import { execSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { URL } from 'node:url';
import { detectProjectArchitecture, sanitizeSlug } from './lib/detect';

const rootDir = path.resolve(import.meta.dirname ?? __dirname, '..');
const envPath = path.join(rootDir, '.env');

if (fs.existsSync(envPath)) {
    for (const rawLine of fs.readFileSync(envPath, 'utf-8').split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        const val = line
            .slice(eq + 1)
            .trim()
            .replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) {
            process.env[key] = val;
        }
    }
}

const PORT = Number(process.env.STUDIO_PORT) || 4040;
const LARAVEL_BASE_URL = (
    process.env.LARAVEL_APP_URL ||
    process.env.APP_URL ||
    'http://localhost:8000'
).replace(/\/+$/, '');
const AUTOMATION_TOKEN = process.env.AUTOMATION_API_TOKEN || '';
let activeChild: ChildProcess | null = null;

function getLocalIpAddress(): string {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const net of interfaces[name] ?? []) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    return '127.0.0.1';
}

function getCandidateFolders(): string[] {
    const base = os.homedir();
    try {
        return fs
            .readdirSync(base, { withFileTypes: true })
            .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
            .map((e) => path.join(base, e.name))
            .slice(0, 30);
    } catch {
        return [];
    }
}

function renderHtml(localIp: string): string {
    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Saecar Portfolio Automation Studio</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen font-sans">
  <header class="border-b border-slate-800 bg-slate-900/90 sticky top-0 z-20">
    <div class="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-bold text-white">Portfolio Automation Studio (Laravel Edition)</h1>
        <p class="text-xs text-slate-400">Target API: <span class="font-mono text-emerald-400">${LARAVEL_BASE_URL}</span> • LAN HP: <span class="font-mono text-sky-400">http://${localIp}:${PORT}</span></p>
      </div>
      <div id="health-badge" class="text-xs px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">Mengecek koneksi Laravel...</div>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
    <section class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
      <h2 class="text-sm font-semibold uppercase tracking-wider text-emerald-400">1. Detail Proyek</h2>
      <div class="space-y-2">
        <label class="text-xs text-slate-300 block">Folder Proyek Lokal</label>
        <div class="flex gap-2">
          <input id="path" type="text" placeholder="C:\\Users\\Dill\\proyek-baru" class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
          <button onclick="scanFolder()" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold">Scan</button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs text-slate-300 block mb-1">Nama Proyek</label>
          <input id="name" type="text" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="text-xs text-slate-300 block mb-1">Slug URL</label>
          <input id="slug" type="text" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs text-slate-300 block mb-1">Kategori</label>
          <select id="category" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm">
            <option value="web-fullstack">Web Fullstack</option>
            <option value="web-frontend">Web Frontend</option>
            <option value="web-backend">Web Backend / API</option>
            <option value="web">Web</option>
            <option value="iot">IoT & Hardware</option>
            <option value="game">Game Development</option>
          </select>
        </div>
        <div>
          <label class="text-xs text-slate-300 block mb-1">Tech Stack (koma)</label>
          <input id="stacks" type="text" placeholder="Laravel, React, PostgreSQL" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="text-xs text-slate-300 block mb-1">Deskripsi Singkat</label>
        <textarea id="desc" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"></textarea>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs text-slate-300 block mb-1">Live Demo URL</label>
          <input id="demo" type="text" placeholder="https://..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="text-xs text-slate-300 block mb-1">Path Thumbnail (.webp/.png)</label>
          <input id="image" type="text" placeholder="opsional" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        </div>
      </div>
      <div class="flex flex-wrap gap-4 text-xs text-slate-300">
        <label class="flex items-center gap-2"><input id="skipGithub" type="checkbox" /> Lewati Git Push</label>
        <label class="flex items-center gap-2"><input id="force" type="checkbox" /> Override paksa jika terkunci</label>
        <label class="flex items-center gap-2"><input id="dryRun" type="checkbox" /> Simulasi (Dry-run)</label>
      </div>
      <button onclick="runAutomation()" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm">Push ke GitHub &amp; Sync ke Laravel</button>
    </section>

    <section class="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col">
      <h2 class="text-sm font-semibold uppercase tracking-wider text-sky-400 mb-3">2. Log Eksekusi</h2>
      <pre id="logs" class="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-300 overflow-auto max-h-[460px] whitespace-pre-wrap">Siap menjalankan otomasi...</pre>
    </section>
  </main>

  <script>
    async function checkHealth() {
      const el = document.getElementById('health-badge');
      try {
        const res = await fetch('/api/health');
        const json = await res.json();
        if (json.ok) {
          el.textContent = 'Laravel API Terhubung (OK)';
          el.className = 'text-xs px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300';
        } else {
          el.textContent = 'Laravel API Belum Siap (' + (json.message || 'cek token/server') + ')';
          el.className = 'text-xs px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300';
        }
      } catch (e) {
        el.textContent = 'Gagal menghubungi Laravel API';
      }
    }

    async function scanFolder() {
      const target = document.getElementById('path').value;
      const res = await fetch('/api/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: target }) });
      const data = await res.json();
      if (!data.exists) { alert('Folder tidak ditemukan'); return; }
      document.getElementById('name').value = data.name || '';
      document.getElementById('slug').value = data.slug || '';
      document.getElementById('category').value = data.category || 'web-fullstack';
      document.getElementById('stacks').value = (data.stacks || []).join(', ');
    }

    async function runAutomation() {
      const logs = document.getElementById('logs');
      logs.textContent = 'Memulai otomasi...\\n';
      const payload = {
        path: document.getElementById('path').value,
        name: document.getElementById('name').value,
        slug: document.getElementById('slug').value,
        category: document.getElementById('category').value,
        stacks: document.getElementById('stacks').value,
        desc: document.getElementById('desc').value,
        demo: document.getElementById('demo').value,
        image: document.getElementById('image').value,
        skipGithub: document.getElementById('skipGithub').checked,
        force: document.getElementById('force').checked,
        dryRun: document.getElementById('dryRun').checked,
      };
      const res = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        logs.textContent += decoder.decode(value);
        logs.scrollTop = logs.scrollHeight;
      }
      checkHealth();
    }
    checkHealth();
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = parsedUrl.pathname;

    if (req.method === 'GET' && pathname === '/') {
        const html = renderHtml(getLocalIpAddress());
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
    }

    if (req.method === 'GET' && pathname === '/api/health') {
        try {
            const upstream = await fetch(
                `${LARAVEL_BASE_URL}/api/v1/automation/health`,
                {
                    headers: {
                        Authorization: `Bearer ${AUTOMATION_TOKEN}`,
                        Accept: 'application/json',
                    },
                    signal: AbortSignal.timeout(5000),
                },
            );
            const body = await upstream.text();
            res.writeHead(upstream.status, {
                'Content-Type': 'application/json',
            });
            res.end(body);
        } catch (err) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    ok: false,
                    message:
                        err instanceof Error
                            ? err.message
                            : 'Server Laravel belum aktif',
                    candidates: getCandidateFolders(),
                }),
            );
        }
        return;
    }

    if (req.method === 'POST' && pathname === '/api/scan') {
        let body = '';
        req.on('data', (chunk) => {
            body += String(chunk);
        });
        req.on('end', () => {
            const { path: targetPath } = JSON.parse(body || '{}') as {
                path?: string;
            };
            if (!targetPath || !fs.existsSync(targetPath)) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ exists: false }));
                return;
            }
            const resolved = path.resolve(targetPath);
            const folderName = path.basename(resolved);
            const detected = detectProjectArchitecture(fs, path, resolved);
            let gitRemote = '';
            try {
                gitRemote = execSync('git remote get-url origin', {
                    cwd: resolved,
                    encoding: 'utf-8',
                }).trim();
            } catch {
                // no remote yet
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
                JSON.stringify({
                    exists: true,
                    name: folderName,
                    slug: sanitizeSlug(folderName),
                    category: detected.detectedCategory,
                    stacks: detected.recommendedStacks,
                    gitRemote,
                }),
            );
        });
        return;
    }

    if (req.method === 'POST' && pathname === '/api/run') {
        let body = '';
        req.on('data', (chunk) => {
            body += String(chunk);
        });
        req.on('end', () => {
            const payload = JSON.parse(body || '{}') as Record<
                string,
                string | boolean
            >;
            const studioPath = path.join(rootDir, 'automation', 'studio.ts');
            const args = ['run', studioPath, '--non-interactive'];

            if (payload.path) args.push('--path', String(payload.path));
            if (payload.name) args.push('--name', String(payload.name));
            if (payload.slug) args.push('--slug', String(payload.slug));
            if (payload.category)
                args.push('--category', String(payload.category));
            if (payload.stacks) args.push('--stacks', String(payload.stacks));
            if (payload.desc) args.push('--desc', String(payload.desc));
            if (payload.demo) args.push('--demo', String(payload.demo));
            if (payload.image) args.push('--image', String(payload.image));
            if (payload.skipGithub) args.push('--skip-github');
            if (payload.force) args.push('--force');
            if (payload.dryRun) args.push('--dry-run');

            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            activeChild = spawn('bun', args, {
                cwd: rootDir,
                env: process.env,
            });
            activeChild.stdout?.on('data', (d) => res.write(String(d)));
            activeChild.stderr?.on('data', (d) => res.write(String(d)));
            activeChild.on('close', (code) => {
                activeChild = null;
                res.end(`\n[Selesai dengan kode: ${code ?? 0}]\n`);
            });
        });
        return;
    }

    res.writeHead(404);
    res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(
        `⚡ Saecar Automation Studio GUI berjalan di http://localhost:${PORT}`,
    );
    console.log(`📱 Akses HP (LAN): http://${getLocalIpAddress()}:${PORT}`);
});
