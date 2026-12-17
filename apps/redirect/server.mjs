import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const lup = 'https://lup.dk';
const limit = 100 * 1024;

function destination(path, query) {
  const pupil = path.match(/^\/s\/([a-z0-9]{4,12})$/i);
  if (pupil) return '/eval/' + pupil[1].toUpperCase();
  if (/^\/(?:login|dashboard|auth\/callback|admin)$/.test(path)) return '/teacher/eval';
  if (/^\/(?:templates(?:\/[\w-]+)?|evaluations\/[\w-]+(?:\/(?:present|results(?:\/slideshow)?))?)$/.test(path)) {
    const template = query.get('templateId');
    const suffix = path === '/evaluations/new' && template && /^[\w-]{1,128}$/.test(template)
      ? '?templateId=' + template : '';
    return '/teacher/eval' + path + suffix;
  }
  return '/eval';
}

// Support an already open pupil form until it reloads. A request is rebuilt
// from scratch and sent at most once, without the original cookies or identity.
export function makeServer(send = fetch) {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    try {
      const url = new URL(req.url, lup);
      const path = url.pathname.replace(/\/+$/, '');
      const read = req.method === 'GET' || req.method === 'HEAD';
      if (path === '/health' && read) return res.writeHead(204).end();
      if (read && !/^\/api(?:\/|$)/i.test(path)) {
        // Discard any old OAuth code, state, tracking parameters and fragment.
        return res.writeHead(302, { Location: lup + destination(path, url.searchParams) + '#' }).end();
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const lookup = read && path.match(/^\/api\/public\/evaluations\/by-code\/([A-Za-z0-9]{4,12})$/);
      const post = req.method === 'POST' && path.match(/^\/api\/public\/evaluations\/([A-Za-z0-9]{4,12})\/responses$/);
      if (!lookup && !post) {
        return res.writeHead(410).end(JSON.stringify({message: 'Evalueringer er flyttet til lup.dk/teacher/eval.'}));
      }
      const options = { method: req.method, redirect: 'error', signal: AbortSignal.timeout(20000) };
      if (post) {
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return res.writeHead(415).end();
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > limit) return res.writeHead(413).end();
          chunks.push(chunk);
        }
        options.headers = { 'Content-Type': 'application/json' };
        options.body = Buffer.concat(chunks);
      }
      const code = (post || lookup)[1].toUpperCase();
      const reply = await send(lup + '/api/eval/' + code + (post ? '/responses' : ''), options);
      const json = await reply.text();
      if (json && !reply.headers.get('content-type')?.startsWith('application/json')) return res.writeHead(502).end();
      res.writeHead(reply.status).end(json);
    } catch {
      res.writeHead(502).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  makeServer().listen(3000, '0.0.0.0');
}
