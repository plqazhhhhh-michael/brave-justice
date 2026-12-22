#!/usr/bin/env node
// 零相依打包腳本：將模組化原始碼組裝為單檔離線可執行的 HTML 預覽版（供手機直接點開試玩）

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const MODULE_ORDER = [
  'src/data/balance.js',
  'src/data/stages.js',
  'src/data/enemies.js',
  'src/data/allies.js',
  'src/data/equipment.js',
  'src/core/save.js',
  'src/core/sfcDraw.js',
  'src/core/partyLogic.js',
  'src/core/portraits.js',
  'src/core/input.js',
  'src/scenes/titleScene.js',
  'src/scenes/inspectorScene.js',
  'src/scenes/townScene.js',
  'src/scenes/tavernScene.js',
  'src/scenes/shopScene.js',
  'src/scenes/churchScene.js',
  'src/main.js',
];

function stripModuleSyntax(code, relPath) {
  // 移除跨行與單行 import 語句，並將 export 關鍵字剝除以便在同一個 IIFE 中共用作用域
  let cleaned = code.replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  cleaned = cleaned.replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');
  return `\n// ===== ${relPath} =====\n${cleaned.trim()}\n`;
}

export function buildStandaloneHtml() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'styles/handheld.css'), 'utf8');
  const bundledJs = MODULE_ORDER.map((rel) =>
    stripModuleSyntax(fs.readFileSync(path.join(ROOT, rel), 'utf8'), rel)
  ).join('\n');

  const wrappedJs = `(() => {\n'use strict';\n${bundledJs}\n})();`;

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

const outPath = process.argv[2] || path.join(ROOT, 'dist/brave_justice_phase1.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const result = buildStandaloneHtml();
fs.writeFileSync(outPath, result, 'utf8');
console.log(`Built standalone HTML: ${outPath} (${Buffer.byteLength(result, 'utf8')} bytes)`);
