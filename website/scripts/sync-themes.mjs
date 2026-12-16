import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(websiteRoot, '..');
const builtinsDir = path.join(repoRoot, 'internal', 'theme', 'builtins');
const outFile = path.join(websiteRoot, 'src', 'data', 'builtin-themes.json');

const order = [
  'sujian',
  'neumorphism',
  'claymorphism',
  'brutalist',
  'sketch',
  'tactile',
  'swiss',
  'eink',
  'editorial',
  'porcelain',
  'paper-craft',
  'fresh-breeze',
  'bauhaus',
  'retro-os',
  'millennium-blue',
  'aero-glass',
  'terminal',
];

const defaultTheme = {
  id: 'default',
  name: '默认',
  description: '折栈原生极简界面与三端系统材质，克制通透。',
  category: 'default',
  preview: {
    light: {
      background: '#ffffff',
      sidebar: '#ededef',
      foreground: '#202020',
      primary: '#292929',
      titlebar: '#f5f5f7',
      card: '#ffffff',
      border: '#e5e5e7',
      radius: '8px',
      borderWidth: '1px',
      shadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
      style: 'default',
    },
    dark: {
      background: '#202022',
      sidebar: '#232327',
      foreground: '#f1f1f2',
      primary: '#ededf0',
      titlebar: '#232327',
      card: '#2a2a2d',
      border: '#39393d',
      radius: '8px',
      borderWidth: '1px',
      shadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
      style: 'default',
    },
  },
};

function sync() {
  if (!fs.existsSync(builtinsDir)) {
    if (fs.existsSync(outFile)) {
      console.log('[sync-themes] 未找到主仓库主题目录，沿用已生成的 builtin-themes.json');
      return;
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify([defaultTheme], null, 2) + '\n', 'utf8');
    return;
  }

  const themes = [defaultTheme];
  for (const id of order) {
    const manifestPath = path.join(builtinsDir, id, 'manifest.json');
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      themes.push({
        id: `builtin:${raw.id || id}`,
        name: raw.name || id,
        description: raw.description || '',
        category: raw.category || 'style',
        preview: raw.preview,
      });
    } catch (err) {
      console.warn(`[sync-themes] 解析主题 ${id} 失败:`, err.message);
    }
  }

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(themes, null, 2) + '\n', 'utf8');
  console.log(`[sync-themes] 已同步 ${themes.length} 套内置主题`);
}

sync();
