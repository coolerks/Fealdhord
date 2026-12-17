import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(__dirname, '..');
const publicUpdatesDir = path.join(websiteRoot, 'public', 'updates');
const dataDir = path.join(websiteRoot, 'src', 'data');

const REPO = process.env.FEALDHORD_GITHUB_REPO || 'coolerks/Fealdhord';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

function parseSemver(tag) {
  const clean = String(tag || '').replace(/^v/i, '');
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const pre = match[4] ? match[4].split('.') : [];
  return { major, minor, patch, pre, raw: clean };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i++) {
    const ai = pa.pre[i];
    const bi = pb.pre[i];
    if (ai === undefined) return -1;
    if (bi === undefined) return 1;
    const an = /^\d+$/.test(ai) ? Number(ai) : null;
    const bn = /^\d+$/.test(bi) ? Number(bi) : null;
    if (an !== null && bn !== null) {
      if (an !== bn) return an - bn;
    } else if (an !== null) {
      return -1;
    } else if (bn !== null) {
      return 1;
    } else if (ai !== bi) {
      return ai < bi ? -1 : 1;
    }
  }
  return 0;
}

function detectReleaseChannel(tag, isPrerelease) {
  const lower = String(tag || '').toLowerCase();
  if (lower.includes('-alpha')) return 'alpha';
  if (lower.includes('-beta') || lower.includes('-rc')) return 'beta';
  if (lower.includes('-') || isPrerelease) return 'alpha';
  return 'stable';
}

function classifyAsset(name) {
  const lower = name.toLowerCase();
  if (
    lower === 'sha256sums.txt' ||
    lower.endsWith('.sig') ||
    lower.endsWith('.asc') ||
    lower.endsWith('.wixpdb') ||
    lower.endsWith('.pdb')
  ) {
    return null;
  }

  let platform = '';
  if (lower.includes('windows') || lower.endsWith('.exe') || lower.endsWith('.msi')) {
    platform = 'windows';
  } else if (lower.includes('macos') || lower.includes('darwin') || lower.endsWith('.dmg') || lower.endsWith('.pkg') || lower.endsWith('.app.zip')) {
    platform = 'darwin';
  } else if (lower.includes('linux') || lower.endsWith('.deb') || lower.endsWith('.rpm') || lower.endsWith('.appimage') || lower.endsWith('.pkg.tar.zst')) {
    platform = 'linux';
  }
  if (!platform) return null;

  let arch = 'amd64';
  if (lower.includes('universal')) arch = 'universal';
  else if (lower.includes('arm64') || lower.includes('aarch64')) arch = 'arm64';
  else if (lower.includes('386') || lower.includes('x86') || lower.includes('i686') || lower.includes('ia32')) arch = '386';
  else if (lower.includes('amd64') || lower.includes('x86_64') || lower.includes('x64')) arch = 'amd64';

  let format = 'archive';
  let installKind = 'portable';

  if (platform === 'windows') {
    if (lower.endsWith('.msi')) {
      format = 'msi';
      installKind = 'msi';
    } else if (lower.includes('setup') && lower.endsWith('.exe')) {
      format = 'setup_exe';
      installKind = 'installer';
    } else if (lower.endsWith('.exe')) {
      format = 'portable_exe';
      installKind = 'portable';
    } else if (lower.endsWith('.zip')) {
      format = 'portable_zip';
      installKind = 'portable';
    }
  } else if (platform === 'darwin') {
    if (lower.endsWith('.dmg')) {
      format = 'dmg';
      installKind = 'dmg';
    } else if (lower.endsWith('.pkg')) {
      format = 'pkg';
      installKind = 'pkg';
    } else if (lower.endsWith('.app.zip') || lower.endsWith('.zip')) {
      format = 'app_zip';
      installKind = 'app_bundle';
    }
  } else if (platform === 'linux') {
    if (lower.endsWith('.deb')) {
      format = 'deb';
      installKind = 'deb';
    } else if (lower.endsWith('.rpm')) {
      format = 'rpm';
      installKind = 'rpm';
    } else if (lower.endsWith('.pkg.tar.zst')) {
      format = 'pkg_tar_zst';
      installKind = 'arch';
    } else if (lower.endsWith('.appimage')) {
      format = 'appimage';
      installKind = 'appimage';
    } else if (lower.endsWith('.tar.gz')) {
      format = 'tar_gz';
      installKind = 'tar_gz';
    }
  }

  return { platform, arch, format, install_kind: installKind };
}

function parseSha256Sums(text) {
  const map = new Map();
  for (const line of String(text || '').split(/\r?\n/)) {
    const match = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
    if (match) {
      map.set(match[2].trim(), match[1].toLowerCase());
    }
  }
  return map;
}

async function fetchJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'fealdhord-website-builder',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchText(url) {
  const headers = { 'User-Agent': 'fealdhord-website-builder' };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) return '';
  return res.text();
}

function buildChannelManifest(channel, releases) {
  const allowed =
    channel === 'stable'
      ? new Set(['stable'])
      : channel === 'beta'
        ? new Set(['stable', 'beta'])
        : new Set(['stable', 'beta', 'alpha']);

  const candidates = releases
    .filter((r) => allowed.has(r.release_channel))
    .sort((a, b) => compareSemver(b.version, a.version));

  const latest = candidates[0] || null;
  if (!latest) {
    return {
      schema_version: 1,
      channel,
      version: '',
      tag: '',
      release_channel: channel,
      published_at: '',
      release_url: `https://github.com/${REPO}/releases`,
      notes: '',
      assets: [],
      generated_at: new Date().toISOString(),
    };
  }

  return {
    schema_version: 1,
    channel,
    version: latest.version,
    tag: latest.tag,
    release_channel: latest.release_channel,
    published_at: latest.published_at,
    release_url: latest.release_url,
    notes: latest.notes,
    assets: latest.assets,
    generated_at: new Date().toISOString(),
  };
}

function writeOutputs(releases) {
  fs.mkdirSync(publicUpdatesDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const channels = {
    stable: buildChannelManifest('stable', releases),
    beta: buildChannelManifest('beta', releases),
    alpha: buildChannelManifest('alpha', releases),
  };

  for (const [channel, manifest] of Object.entries(channels)) {
    fs.writeFileSync(
      path.join(publicUpdatesDir, `${channel}.json`),
      JSON.stringify(manifest, null, 2) + '\n',
      'utf8',
    );
  }

  const indexPayload = {
    schema_version: 1,
    repo: REPO,
    generated_at: new Date().toISOString(),
    channels: {
      stable: channels.stable.version || null,
      beta: channels.beta.version || null,
      alpha: channels.alpha.version || null,
    },
    releases,
  };

  fs.writeFileSync(
    path.join(publicUpdatesDir, 'releases.json'),
    JSON.stringify(indexPayload, null, 2) + '\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(dataDir, 'releases.json'),
    JSON.stringify(indexPayload, null, 2) + '\n',
    'utf8',
  );
}

async function main() {
  const existingDataPath = path.join(dataDir, 'releases.json');
  try {
    const rawReleases = await fetchJson(`https://api.github.com/repos/${REPO}/releases?per_page=30`);
    const filtered = rawReleases.filter((r) => !r.draft && parseSemver(r.tag_name));

    const releases = [];
    for (const rel of filtered) {
      const shaAsset = (rel.assets || []).find((a) => a.name.toLowerCase() === 'sha256sums.txt');
      let shaMap = new Map();
      if (shaAsset?.browser_download_url) {
        const sumsText = await fetchText(shaAsset.browser_download_url);
        shaMap = parseSha256Sums(sumsText);
      }

      const assets = [];
      for (const a of rel.assets || []) {
        const meta = classifyAsset(a.name);
        if (!meta) continue;
        assets.push({
          name: a.name,
          ...meta,
          url: a.browser_download_url,
          size: a.size,
          sha256: shaMap.get(a.name) || '',
        });
      }

      releases.push({
        version: rel.tag_name.replace(/^v/i, ''),
        tag: rel.tag_name,
        name: rel.name || rel.tag_name,
        release_channel: detectReleaseChannel(rel.tag_name, Boolean(rel.prerelease)),
        published_at: rel.published_at || rel.created_at || '',
        release_url: rel.html_url,
        notes: rel.body || '',
        assets,
      });
    }

    releases.sort((a, b) => compareSemver(b.version, a.version));
    writeOutputs(releases);
    console.log(`[generate-updates] 已生成 ${releases.length} 个版本的更新清单`);
  } catch (err) {
    console.warn(`[generate-updates] 拉取 GitHub Releases 失败 (${err.message})，使用本地回退数据`);
    if (fs.existsSync(existingDataPath)) {
      const existing = JSON.parse(fs.readFileSync(existingDataPath, 'utf8'));
      writeOutputs(existing.releases || []);
      return;
    }
    writeOutputs([]);
  }
}

main();
