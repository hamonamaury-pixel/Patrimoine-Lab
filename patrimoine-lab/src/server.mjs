import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { SCENARIOS, generateClient } from '../public/lib/scenarios.mjs';
import { evaluateClient, stabilityCheck, validateClient, RULES } from '../public/lib/engine.mjs';
import { createOllamaProvider, runCommittee } from './agents.mjs';

const PUBLIC_ROOT = path.resolve(fileURLToPath(new URL('../public/', import.meta.url)));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

export function createApp({ provider = createOllamaProvider({
  model: process.env.OLLAMA_MODEL || undefined
}), host = '127.0.0.1' } = {}) {
  const jobs = new Map();
  let activeJob = null;
  const json = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  async function body(req) {
    let bytes = 0;
    const chunks = [];
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 65536) throw Object.assign(new Error('Requête limitée à 64 Ko.'), { status: 413 });
      chunks.push(chunk);
    }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw Object.assign(new Error('JSON invalide.'), { status: 400 }); }
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'self'");
    try {
      // Loopback-only server and same-origin requests. No public Ollama proxy.
      const allowedHost = new Set(['127.0.0.1', 'localhost', '[::1]']);
      const requestHost = new URL('http://' + req.headers.host).hostname;
      if (!allowedHost.has(requestHost)) return json(res, 403, { error: 'Hôte non autorisé.' });
      const url = new URL(req.url, 'http://' + req.headers.host);
      if (req.headers.origin && req.headers.origin !== url.origin)
        return json(res, 403, { error: 'Origine non autorisée. Ouvrir le site sur le serveur local.' });
      if (req.method === 'GET' && url.pathname === '/api/health')
        return json(res, 200, { service: 'patrimoine-lab', version: '0.1.0', localOnly: true,
          busy: Boolean(activeJob), ollama: await provider.health() });
      if (req.method === 'GET' && url.pathname === '/api/scenarios') return json(res, 200, SCENARIOS);
      if (req.method === 'GET' && url.pathname === '/api/rules') return json(res, 200, RULES);
      if (req.method === 'POST' && ['/api/profile', '/api/stability', '/api/simulate', '/api/runs'].includes(url.pathname)) {
        if (!(req.headers['content-type'] || '').startsWith('application/json'))
          return json(res, 415, { error: 'Content-Type application/json requis.' });
        const input = await body(req);
        if (url.pathname === '/api/simulate')
          return json(res, 200, generateClient(String(input.seed || 'Paris1-2026').slice(0, 100)));
        const client = input.client;
        const validation = validateClient(client);
        if (!validation.valid) return json(res, 422, { error: 'Dossier incomplet ou incohérent.', validation, decision: evaluateClient(client) });
        if (url.pathname === '/api/profile') return json(res, 200, evaluateClient(client));
        if (url.pathname === '/api/stability') return json(res, 200, stabilityCheck(client));
        if (activeJob) return json(res, 409, { error: 'Un comité est déjà en cours. Attendre sa fin ou l’annuler.' });
        const id = randomUUID();
        const controller = new AbortController();
        const job = { id, status: 'running', steps: [], client,
          inputHash: createHash('sha256').update(JSON.stringify(client)).digest('hex'),
          createdAt: new Date().toISOString(), controller };
        jobs.set(id, job);
        activeJob = id;
        if (jobs.size > 10) jobs.delete(jobs.keys().next().value);
        json(res, 202, { id, status: 'running' });
        runCommittee(client, provider, {
          signal: controller.signal,
          onProgress(step) {
            const previous = job.steps.findIndex(s => s.id === step.id);
            if (previous < 0) job.steps.push(step); else job.steps[previous] = step;
          }
        }).then(result => { job.status = 'complete'; job.result = result; })
          .catch(error => {
            job.status = controller.signal.aborted ? 'cancelled' : 'error';
            job.error = controller.signal.aborted ? 'Exécution annulée.' :
              error.name === 'TimeoutError' ? 'Le modèle a dépassé le délai de 3 minutes pour une étape. Essayer le modèle 1.7b.' : error.message;
          }).finally(() => { activeJob = null; });
        return;
      }
      const jobMatch = url.pathname.match(/^\/api\/runs\/([a-f0-9-]+)$/);
      if (jobMatch && ['GET', 'DELETE'].includes(req.method)) {
        const job = jobs.get(jobMatch[1]);
        if (!job) return json(res, 404, { error: 'Exécution introuvable ou expirée.' });
        if (req.method === 'DELETE' && job.status === 'running') job.controller.abort();
        const { controller, ...publicJob } = job;
        return json(res, 200, publicJob);
      }
      if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Route inconnue.' });
      if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Méthode non autorisée.' });
      let name;
      try { name = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: 'Chemin invalide.' }); }
      if (name.includes('\0') || name.split('/').some(part => part.startsWith('.')))
        return json(res, 403, { error: 'Chemin interdit.' });
      if (name === '/') name = '/index.html';
      const target = path.resolve(PUBLIC_ROOT, '.' + name);
      if (!target.startsWith(PUBLIC_ROOT + path.sep)) return json(res, 403, { error: 'Chemin interdit.' });
      try {
        const content = await readFile(target);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(req.method === 'HEAD' ? undefined : content);
      } catch { json(res, 404, { error: 'Fichier introuvable.' }); }
    } catch (error) {
      if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Erreur du serveur local.' });
    }
  });
  return {
    server,
    listen: (port = 4173) => new Promise(resolve => server.listen(port, host, resolve)),
    close: () => new Promise(resolve => {
      for (const job of jobs.values()) job.controller.abort();
      server.close(resolve);
      server.closeAllConnections();
    })
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = createApp();
  const port = Number(process.env.PORT || 4173);
  app.server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ?
      'Le port ' + port + ' est occupé. Fermer l’autre instance ou utiliser PORT=4174 npm start.' : error.message);
    process.exitCode = 1;
  });
  await app.listen(port);
  console.log('Patrimoine Lab : http://127.0.0.1:' + port);
  console.log('Serveur local uniquement. Arrêt : Ctrl+C. Aucun appel à ChatGPT ou Claude.');
  process.on('SIGINT', async () => { await app.close(); process.exit(0); });
}
