import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

// A script or style asked for while a release is switching over can be missing
// for a few seconds. vercel.json keeps everything under /assets/ for a year, so
// the "not found" answer must say itself that it may not be kept.
const anonClient = vi.hoisted(() => vi.fn());
vi.mock('../http.js', () => ({ anonClient, isTimeout: () => false }));
const handler = (await import('../../recipe.js')).default as any;

const { rewrites, headers } = JSON.parse(readFileSync('vercel.json', 'utf8'));
const rule = rewrites.find((r: { source: string }) => r.source === '/assets/:path*');

async function call(method = 'GET') {
  const out = { status: 200, headers: {} as Record<string, string>, body: undefined as unknown };
  const res: any = {
    setHeader: (k: string, v: string) => { out.headers[k.toLowerCase()] = v; return res; },
    status: (s: number) => { out.status = s; return res; },
    send: (b: unknown) => { out.body = b; return res; },
    end: () => res,
  };
  const query = Object.fromEntries(new URL(rule.destination, 'https://x.invalid').searchParams);
  await handler({ method, query }, res);
  return out;
}

describe('a missing file under /assets/', () => {
  it('is rewritten (so only when no file matches) to an answer nobody keeps', async () => {
    for (const method of ['GET', 'HEAD']) {
      const r = await call(method);
      expect(r.status).toBe(404);
      expect(r.headers['cache-control']).toBe('no-store');
      expect(r.headers['content-type']).toMatch(/^text\/plain/);
    }
    expect(anonClient).not.toHaveBeenCalled();
  });

  it('leaves real files kept for a year', () => {
    const assets = headers.find((h: { source: string }) => h.source === '/assets/(.*)');
    expect(assets.headers).toEqual([{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
  });
});
