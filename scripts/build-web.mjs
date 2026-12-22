#!/usr/bin/env node
// 組裝乾淨的網頁部署目錄（dist/web）：僅包含執行期必備之 HTML/CSS/JS/WebP/MP3/PWA 設定，完全排除原始高容量素材與開發文件

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'dist', 'web');

function copyRecursive(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === '.DS_Store' || entry === '__pycache__') continue;
      copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const INCLUDE = [
  'index.html',
  'manifest.json',
  'styles',
  'src',
  'assets/images',
  'assets/audio',
];

for (const rel of INCLUDE) {
  const src = path.join(ROOT, rel);
  if (fs.existsSync(src)) {
    copyRecursive(src, path.join(OUT_DIR, rel));
  }
}

let fileCount = 0;
let totalBytes = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir)) {
    const p = path.join(dir, entry);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else {
      fileCount += 1;
      totalBytes += st.size;
    }
  }
}
walk(OUT_DIR);
console.log(`Built clean Cloudflare web bundle: dist/web (${fileCount} files, ${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
