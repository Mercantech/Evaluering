import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from './server.mjs';

test('legacy links and open forms can only reach the intended LUP routes', async t => {
  const calls = [];
  const server = makeServer(async (url, opts) => {
    calls.push({url, opts});
    return Response.json({ok: true}, {status: opts.method === 'POST' ? 201 : 200});
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const get = (path, opts = {}) => fetch('http://127.0.0.1:' + server.address().port + path, {redirect:'manual', ...opts});
  for (const [path, target] of [
    ['/', '/eval'], ['/s/abcd/?ref=old', '/eval/ABCD'], ['/dashboard', '/teacher/eval'],
    ['/auth/callback?code=private&state=unused', '/teacher/eval'],
    ['/templates/intro', '/teacher/eval/templates/intro'],
    ['/evaluations/new?templateId=abc&track=test', '/teacher/eval/evaluations/new?templateId=abc'],
    ['/evaluations/abc/results/slideshow', '/teacher/eval/evaluations/abc/results/slideshow'],
    ['//example.test/', '/eval'],
  ]) {
    const response = await get(path);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), 'https://lup.dk' + target + '#');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  }
  assert.equal((await get('/api/evaluations')).status, 410);
  const headers = {authorization: 'Bearer fixture', cookie: 'private=1', 'content-type': 'application/json'};
  assert.equal((await get('/api/public/evaluations/by-code/TEST?ref=extra', {headers})).status, 200);
  const body = '{"answers":[{"questionId":"q","textValue":"God øvelse"}]}';
  const post = '/api/public/evaluations/TEST/responses';
  assert.equal((await get(post, {headers, method:'POST', body})).status, 201);
  assert.equal((await get(post, {headers, method:'POST', body:'x'.repeat(102401)})).status, 413);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://lup.dk/api/eval/TEST');
  assert.equal(calls[0].opts.headers, undefined);
  assert.equal(calls[1].url, 'https://lup.dk/api/eval/TEST/responses');
  assert.deepEqual(calls[1].opts.headers, {'Content-Type':'application/json'});
  assert.equal(calls[1].opts.body.toString(), body);
});
