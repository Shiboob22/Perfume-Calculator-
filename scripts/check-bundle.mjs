// Fails the build if anything secret reached the browser bundle in dist/.
// Publishable/anon keys are fine by design; service-role keys, secret keys
// and Gemini keys are not. Every JWT found is decoded and must be role=anon.
// The owner's private handbook material (scripts/private-terms.mjs) may not
// appear anywhere in the built site either.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { privateTermsIn } from "./private-terms.mjs";

const DIST = "dist";
const files = [];
function walkAll(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walkAll(p) : [p];
  });
}
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|mjs|html|css|json|map|txt|xml)$/.test(name)) files.push(p);
  }
})(DIST);

const FORBIDDEN = [
  [/service_role/, "the words service_role"],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, "a Supabase secret key (sb_secret_…)"],
  [/AIza[0-9A-Za-z_-]{30,}/, "a Google API key (AIza…)"],
  [/SUPABASE_SERVICE_ROLE_KEY|GEMINI_API_KEY/, "a server-only env var name"],
];
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;

const GSAP = /GreenSock|gsap\.registerPlugin|_gsScope/;
const problems = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const [re, what] of FORBIDDEN) if (re.test(text)) problems.push(`${file}: ${what}`);
  for (const token of text.match(JWT) || []) {
    try {
      const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
      if (payload.role !== "anon") problems.push(`${file}: JWT with role "${payload.role}"`);
    } catch {
      problems.push(`${file}: undecodable JWT-like string`);
    }
  }
}

// Handbook PDFs are private source material and never part of the site.
for (const file of [...files, ...walkAll(DIST)].filter((f) => /\.pdf$/i.test(f))) problems.push(`${file}: a PDF in the built site`);
for (const file of files) {
  const hits = privateTermsIn(readFileSync(file, "utf8"));
  if (hits.length) problems.push(`${file}: private handbook terms ${hits.join(", ")}`);
}

// Public pages are prerendered and must stay light: the entry bundle (the
// one every public page loads) may not carry the sign-in client.
for (const file of files.filter((f) => /assets\/index-[^/]+\.js$/.test(f))) {
  if (/auth\/v1|GoTrueClient/.test(readFileSync(file, "utf8"))) {
    problems.push(`${file}: the public entry bundle contains the Supabase auth client`);
  }
}

// Every public page loads the entry bundle before it can answer a tap, so it may
// not grow: 172.4 KB gzipped (measured here) with production flags on
// 2026-12-15; CI's default-flag build is smaller. Lazy-load new public code
// instead of raising this.
const ENTRY_KB = 176;
for (const file of files.filter((f) => /assets\/index-[^/]+\.js$/.test(f))) {
  const kb = gzipSync(readFileSync(file)).length / 1024;
  console.log(`Entry bundle ${file}: ${kb.toFixed(1)} KB gzip`);
  if (kb > ENTRY_KB) problems.push(`${file}: entry bundle is ${kb.toFixed(1)} KB gzipped, over the ${ENTRY_KB} KB budget`);
}

// three.js (the home page's 3D pour) is its own chunk, loaded with import()
// after the page is up: neither the entry bundle nor anything the HTML
// preloads may carry it.
{
  const preloaded = new Set(files.filter((f) => /assets\/index-[^/]+\.js$/.test(f)));
  for (const html of files.filter((f) => f.endsWith(".html"))) {
    for (const [, src] of readFileSync(html, "utf8").matchAll(/<(?:script|link)[^>]+(?:src|href)="\/(assets\/[^"]+\.js)"/g)) preloaded.add(join(DIST, src));
  }
  for (const file of preloaded) {
    try {
      const text = readFileSync(file, "utf8");
      if (/isWebGLRenderer/.test(text)) problems.push(`${file}: three.js in a script the page loads up front`);
      if (GSAP.test(text) || /assets\/gsap-[^/]*\.js$/.test(file)) problems.push(`${file}: GSAP in a script the page loads up front`);
    } catch { /* listed by an HTML page but not built: not ours to judge */ }
  }
}

// GSAP (room motion) loads on demand in its own chunk, at most 40 KB gzipped.
for (const file of files.filter((f) => /assets\/[^/]+\.js$/.test(f))) {
  const text = readFileSync(file, "utf8");
  if (!GSAP.test(text) && !/assets\/gsap-[^/]*\.js$/.test(file)) continue;
  const kb = gzipSync(text).length / 1024;
  console.log(`GSAP chunk ${file}: ${kb.toFixed(1)} KB gzip`);
  if (kb > 40) problems.push(`${file}: GSAP chunk is ${kb.toFixed(1)} KB gzipped, over the 40 KB budget`);
}

// The brand photographs and films (public/media, about 10 MB) load only where
// a page shows them: the service worker must never precache them.
try {
  if (/["']\/?media\//.test(readFileSync(join(DIST, "sw.js"), "utf8"))) problems.push("dist/sw.js: precaches /media (photos and films)");
} catch { /* no service worker built yet: nothing to judge */ }

if (problems.length) {
  console.error("Secret check failed:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}
console.log(`Secret check passed: ${files.length} files in ${DIST}/, no secrets, no private handbook terms.`);
