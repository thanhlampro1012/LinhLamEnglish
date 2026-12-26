/**
 * Static & syntax verification script for LinhLamEnglish (zero dependencies).
 * Runs `node --check` on JS/MJS modules + inline executable <script> blocks in index.html,
 * and validates manifest.webmanifest JSON and security/privacy invariants.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsFiles = ['core-utils.js', 'vocab-bank.js', 'app.js', 'sw.js', 'scripts/check.mjs', 'tests/core.test.mjs'];

let failed = false;

for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`MISSING: ${rel}`);
    failed = true;
    continue;
  }
  const r = spawnSync(process.execPath, ['--check', full], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`SYNTAX ERROR in ${rel}:\n${r.stderr}`);
    failed = true;
  } else {
    console.log(`OK syntax: ${rel}`);
  }
}

// Validate manifest.webmanifest
const manifestPath = path.join(ROOT, 'manifest.webmanifest');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
for (const icon of manifest.icons || []) {
  const p = path.join(ROOT, icon.src);
  if (!fs.existsSync(p)) {
    console.error(`MISSING manifest icon: ${icon.src}`);
    failed = true;
  }
}
console.log(`OK manifest: ${manifest.name} (${(manifest.icons || []).length} icons)`);

// Extract and syntax-check all executable <script> blocks in index.html
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scriptRe = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
let idx = 0;
let m;
while ((m = scriptRe.exec(html))) {
  const attrs = m[1] || '';
  const body = (m[2] || '').trim();
  if (/type\s*=\s*["']text\/plain["']/i.test(attrs) || !body) continue;
  idx++;
  const isMod = /type\s*=\s*["']module["']/i.test(attrs);
  const args = isMod ? ['--input-type=module', '--check'] : ['--check'];
  const r = spawnSync(process.execPath, args, { input: body, encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`SYNTAX ERROR in index.html <script #${idx}${isMod ? ' module' : ''}>:\n${r.stderr}`);
    failed = true;
  } else {
    console.log(`OK syntax: index.html <script #${idx}${isMod ? ' module' : ''}> (${body.length} chars)`);
  }
}

if (idx === 0) {
  console.error('ERROR: No executable <script> blocks found in index.html');
  failed = true;
}

// Privacy, security & model-ID invariants
const forbidden = [
  [/pollinations\.ai/i, 'Silent third-party Pollinations fallback must be removed'],
  [/claude-haiku-5-5|claude-sonnet-5-5/i, 'Invalid Claude 5.5 model IDs must not appear in defaults/UI'],
  [/function\s+autoBtnIcons/i, 'Dead MutationObserver / autoBtnIcons must be removed']
];
const appSource = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
for (const [re, reason] of forbidden) {
  if (re.test(html) || re.test(appSource)) {
    console.error(`INVARIANT FAILED: ${reason}`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log('ALL STATIC & SYNTAX CHECKS PASSED.');
