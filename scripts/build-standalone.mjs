#!/usr/bin/env node
// 零相依打包腳本：將模組化原始碼與全 81 張 SFC 16-bit 最佳化圖片組裝為單檔離線可執行的 HTML（供手機直接點開試玩）

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MODULE_ORDER = [
  'src/data/balance.js',
  'src/data/stages.js',
  'src/data/enemies.js',
  'src/data/allies.js',
  'src/data/equipment.js',
  'src/core/save.js',
  'src/core/assets.js',
  'src/core/audio.js',
  'src/core/sfcDraw.js',
  'src/core/partyLogic.js',
  'src/core/portraits.js',
  'src/core/dungeonGen.js',
  'src/core/dungeonRenderer.js',
  'src/core/battleSprites.js',
  'src/core/battleEngine.js',
  'src/core/input.js',
  'src/scenes/installGuideScene.js',
  'src/scenes/titleScene.js',
  'src/scenes/artGalleryScene.js',
  'src/scenes/townScene.js',
  'src/scenes/tavernScene.js',
  'src/scenes/shopScene.js',
  'src/scenes/churchScene.js',
  'src/scenes/dungeonScene.js',
  'src/scenes/battleScene.js',
  'src/scenes/endingScene.js',
  'src/main.js',
];

function stripModuleSyntax(code, relPath) {
  let cleaned = code.replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  cleaned = cleaned.replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');
  return `\n// ===== ${relPath} =====\n${cleaned.trim()}\n`;
}

function collectInlineAssets() {
  const assetsCode = fs.readFileSync(path.join(ROOT, 'src/core/assets.js'), 'utf8');
  const manifestMatch = assetsCode.match(/export const ASSET_MANIFEST = \{([\s\S]*?)\n\};/);
  if (!manifestMatch) return {};
  const entries = [...manifestMatch[1].matchAll(/['"]?([\w:-]+)['"]?\s*:\s*['"](\.\/assets\/[^'"]+)['"]/g)];
  const inlineMap = {};
  for (const [, key, rel] of entries) {
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    if (!fs.existsSync(abs)) {
      console.warn(`[WARN] Missing asset for standalone bundle: ${rel}`);
      continue;
    }
    const ext = path.extname(abs).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const b64 = fs.readFileSync(abs).toString('base64');
    inlineMap[key] = `data:${mime};base64,${b64}`;
  }
  return inlineMap;
}

export function buildStandaloneHtml() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'styles/handheld.css'), 'utf8');
  const inlineAssets = collectInlineAssets();
  const bundledJs = MODULE_ORDER.map((rel) =>
    stripModuleSyntax(fs.readFileSync(path.join(ROOT, rel), 'utf8'), rel)
  ).join('\n');

  const wrappedJs = `(() => {\n'use strict';\nwindow.__INLINE_ASSETS__ = ${JSON.stringify(inlineAssets)};\n${bundledJs}\n})();`;

  // 驗證組裝後 JS 語法無誤
  new Function(wrappedJs);

  const outHtml = html
    .replace(
      /<link\s+rel="stylesheet"\s+href="\.\/styles\/handheld\.css"\s*\/>/,
      `<style>\n${css}\n  </style>`
    )
    .replace(
      /<script\s+type="module"\s+src="\.\/src\/main\.js"><\/script>/,
      `<script>\n${wrappedJs}\n  </script>`
    );

  return outHtml;
}

const outPath = process.argv[2] || path.join(ROOT, 'dist/brave_justice_sfc_hd.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const result = buildStandaloneHtml();
fs.writeFileSync(outPath, result, 'utf8');
console.log(`Built standalone HTML: ${outPath} (${(Buffer.byteLength(result, 'utf8') / 1024).toFixed(1)} KB)`);
