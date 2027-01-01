#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MARKER_START = '/* __AG_PLUGIN_QUIET_LIGHT_START__ */';
const MARKER_END = '/* __AG_PLUGIN_QUIET_LIGHT_END__ */';
const PLUGIN_NAME = 'quiet-light-theme';
const PLUGIN_ID = 'quiet-light';
const PLUGIN_DISPLAY_NAME = 'Quiet Light 配色';
const PLUGIN_REPO = 'GuyunLuke/antigravity-quiet-light-theme';
const UPDATE_HINT_MAX_LEN = 300;
const UNSAFE_HINT_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/;
const THEME_JSON_NAME = 'quiet-light.json';
const THEME_CSS_NAME = 'quiet-light.css';

function parseArgs(argv) {
  const args = argv.slice(2);
  const cmd = args[0] && !args[0].startsWith('-') ? args[0] : 'install';
  const flags = new Set();
  const values = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-')) continue;
    const eq = a.indexOf('=');
    if (eq !== -1) {
      const k = a.slice(0, eq);
      const v = a.slice(eq + 1);
      flags.add(k);
      values[k] = v;
    } else {
      flags.add(a);
      const next = args[i + 1];
      if (next && !next.startsWith('-')) {
        values[a] = next;
        i++;
      }
    }
  }
  return { cmd, flags, values };
}

function defaultUserDir() {
  return path.join(os.homedir(), '.gemini', 'antigravity', 'theme-patch', 'user');
}

function defaultHostPluginDir() {
  return path.join(os.homedir(), '.gemini', 'config', 'plugins', PLUGIN_NAME);
}

function atomicWriteSync(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  let lastErr = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      fs.renameSync(tmpPath, filePath);
      return;
    } catch (err) {
      lastErr = err;
      if (err && (err.code === 'EPERM' || err.code === 'EBUSY' || err.code === 'EACCES')) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (attempt + 1));
        continue;
      }
      break;
    }
  }
  try {
    fs.unlinkSync(tmpPath);
  } catch {}
  throw lastErr || new Error(`Failed to write ${filePath}`);
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const BLOCK_RE = new RegExp(
  `\\r?\\n?${escapeRegExp(MARKER_START)}[\\s\\S]*?${escapeRegExp(MARKER_END)}\\r?\\n?`,
  'g'
);

function hasMarkedBlock(text) {
  return text.includes(MARKER_START) && text.includes(MARKER_END);
}

function stripMarkedBlock(existingText) {
  const eol = existingText.includes('\r\n') ? '\r\n' : '\n';
  const cleaned = existingText.replace(BLOCK_RE, '\n').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trimEnd();
  const out = cleaned ? `${cleaned}\n` : '';
  return eol === '\r\n' ? out.replace(/\n/g, '\r\n') : out;
}

function cleanLegacyUserSlotBlocks(userDir) {
  const cleaned = { customCss: false, customJs: false };
  const customCssPath = path.join(userDir, 'custom.css');
  const customJsPath = path.join(userDir, 'custom.js');
  if (fs.existsSync(customCssPath)) {
    const prevCss = fs.readFileSync(customCssPath, 'utf8');
    if (hasMarkedBlock(prevCss)) {
      atomicWriteSync(customCssPath, stripMarkedBlock(prevCss));
      cleaned.customCss = true;
    }
  }
  if (fs.existsSync(customJsPath)) {
    const prevJs = fs.readFileSync(customJsPath, 'utf8');
    if (hasMarkedBlock(prevJs)) {
      atomicWriteSync(customJsPath, stripMarkedBlock(prevJs));
      cleaned.customJs = true;
    }
  }
  return cleaned;
}

function copyDirRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const ent of entries) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (ent.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function readJsonSafe(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getPackageVersion() {
  const meta = readJsonSafe(path.join(__dirname, 'plugins', PLUGIN_NAME, 'plugin.json'));
  return typeof meta?.version === 'string' && meta.version.trim() ? meta.version.trim() : '2.0.2';
}

function buildUpdateHint(repoDir) {
  if (!fs.existsSync(path.join(repoDir, '.git'))) {
    return null;
  }
  if (repoDir.includes('"') || UNSAFE_HINT_CHARS_RE.test(repoDir)) {
    return null;
  }
  const installScript = path.join(repoDir, 'install.mjs');
  const primary = `git -C "${repoDir}" pull && node "${installScript}" install --json`;
  if (primary.length <= UPDATE_HINT_MAX_LEN && !UNSAFE_HINT_CHARS_RE.test(primary)) {
    return primary;
  }
  const compact = `cd "${repoDir}" && git pull && node install.mjs install --json`;
  if (compact.length <= UPDATE_HINT_MAX_LEN && !UNSAFE_HINT_CHARS_RE.test(compact)) {
    return compact;
  }
  return null;
}

function getChuanbanInstallScript(userDir) {
  return path.resolve(userDir, '..', 'install.mjs');
}

function readRegisteredPluginEntry(userDir) {
  const data = readJsonSafe(path.join(userDir, 'plugins.json'));
  if (!data || typeof data !== 'object') return null;
  if (Array.isArray(data)) {
    return data.find((item) => item && item.id === PLUGIN_ID) || null;
  }
  if (Array.isArray(data.plugins)) {
    return data.plugins.find((item) => item && item.id === PLUGIN_ID) || null;
  }
  if (data.plugins && typeof data.plugins === 'object' && !Array.isArray(data.plugins)) {
    const entry = data.plugins[PLUGIN_ID];
    return entry && typeof entry === 'object' ? entry : null;
  }
  const entry = data[PLUGIN_ID];
  return entry && typeof entry === 'object' ? entry : null;
}

function invokeChuanbanPluginCli(userDir, subArgs) {
  const chuanbanInstallPath = getChuanbanInstallScript(userDir);
  if (!fs.existsSync(chuanbanInstallPath)) {
    return {
      ok: false,
      attempted: false,
      reason: `Chuanban install.mjs not found at ${chuanbanInstallPath}`
    };
  }
  const res = spawnSync(process.execPath, [chuanbanInstallPath, ...subArgs], {
    encoding: 'utf8',
    windowsHide: true
  });
  if (res.error) {
    return {
      ok: false,
      attempted: true,
      reason: res.error.message
    };
  }
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || '').trim();
    return {
      ok: false,
      attempted: true,
      reason: detail || `exit code ${res.status}`,
      stdout: res.stdout,
      stderr: res.stderr
    };
  }
  return {
    ok: true,
    attempted: true,
    stdout: res.stdout,
    stderr: res.stderr
  };
}

function getStatus(userDir, hostPluginDir) {
  const themesDir = path.join(userDir, 'themes');
  const themeJsonPath = path.join(themesDir, THEME_JSON_NAME);
  const themeCssPath = path.join(themesDir, THEME_CSS_NAME);
  const customCssPath = path.join(userDir, 'custom.css');
  const customJsPath = path.join(userDir, 'custom.js');
  const configPath = path.join(userDir, 'config.json');

  const themeJsonInstalled = fs.existsSync(themeJsonPath);
  const themeCssInstalled = fs.existsSync(themeCssPath);
  const cssText = fs.existsSync(customCssPath) ? fs.readFileSync(customCssPath, 'utf8') : '';
  const jsText = fs.existsSync(customJsPath) ? fs.readFileSync(customJsPath, 'utf8') : '';
  const legacyCustomCssResidual = hasMarkedBlock(cssText);
  const legacyCustomJsResidual = hasMarkedBlock(jsText);
  const cfg = readJsonSafe(configPath);
  const pluginMeta = readJsonSafe(path.join(hostPluginDir, 'plugin.json'));
  const regEntry = readRegisteredPluginEntry(userDir);

  const warnings = [];
  if (!fs.existsSync(userDir)) {
    warnings.push(`Chuanban user directory not found: ${userDir}`);
  } else {
    if (cfg && cfg.enabled === false) {
      warnings.push('Chuanban user/config.json has "enabled": false');
    }
    if (legacyCustomCssResidual || legacyCustomJsResidual) {
      warnings.push(
        'Legacy v1.x Quiet Light block detected in user/custom.{css,js}; run "node install.mjs install --json" to migrate cleanly.'
      );
    }
  }

  return {
    ok: true,
    userDir,
    hostPluginDir,
    pluginVersion: getPackageVersion(),
    userSlotInstalled: themeJsonInstalled && themeCssInstalled,
    themeJsonInstalled,
    themeCssInstalled,
    legacyCustomCssResidual,
    legacyCustomJsResidual,
    nativePluginInstalled: Boolean(pluginMeta && pluginMeta.name === PLUGIN_NAME),
    nativePluginVersion: pluginMeta?.version || null,
    pluginRegistered: Boolean(regEntry),
    registeredVersion: regEntry?.version || null,
    registeredUpdateHint: regEntry?.updateHint || null,
    chuanbanPreset: cfg?.preset || null,
    chuanbanDarkPreset: cfg?.darkPreset || null,
    warnings
  };
}

function runInstall(userDir, hostPluginDir, { skipNative, skipUser }) {
  const warnings = [];
  const pkgVersion = getPackageVersion();
  let fellBackToNativeOnly = false;
  let legacyCleaned = null;
  if (!skipUser) {
    if (!fs.existsSync(userDir)) {
      if (skipNative) {
        throw new Error(`Chuanban user directory does not exist: ${userDir}. Nothing to install with --no-native-plugin.`);
      }
      fellBackToNativeOnly = true;
      warnings.push(
        `Chuanban user directory not found (${userDir}); skipped Chuanban user/ slot and installed the native Antigravity theme plugin only.`
      );
    } else {
      const jsonPayload = fs.readFileSync(path.join(__dirname, 'plugins', PLUGIN_NAME, 'themes', 'quiet-light.json'), 'utf8');
      const cssPayload = fs.readFileSync(path.join(__dirname, 'src', 'quiet-light.css'), 'utf8');

      const themesDir = path.join(userDir, 'themes');
      atomicWriteSync(path.join(themesDir, THEME_JSON_NAME), jsonPayload);
      atomicWriteSync(path.join(themesDir, THEME_CSS_NAME), cssPayload);

      legacyCleaned = cleanLegacyUserSlotBlocks(userDir);

      const updateHint = buildUpdateHint(__dirname);
      const registerArgs = [
        'register-plugin',
        '--id', PLUGIN_ID,
        '--name', PLUGIN_DISPLAY_NAME,
        '--version', pkgVersion,
        '--repo', PLUGIN_REPO
      ];
      if (updateHint) {
        registerArgs.push('--update-hint', updateHint);
      }
      const reg = invokeChuanbanPluginCli(userDir, registerArgs);
      if (!reg.ok) {
        warnings.push(`Failed to register plugin update metadata (requires Chuanban >= 6.5.0): ${reg.reason}`);
      }

      const cfg = readJsonSafe(path.join(userDir, 'config.json'));
      if (cfg && cfg.enabled === false) {
        warnings.push('Chuanban user/config.json has "enabled": false');
      }
    }
  }

  if (!skipNative) {
    const srcPluginDir = path.join(__dirname, 'plugins', PLUGIN_NAME);
    if (fs.existsSync(hostPluginDir)) {
      fs.rmSync(hostPluginDir, { recursive: true, force: true });
    }
    copyDirRecursive(srcPluginDir, hostPluginDir);
  }

  const status = getStatus(userDir, hostPluginDir);
  const statusWarnings = fellBackToNativeOnly
    ? status.warnings.filter((w) => !w.startsWith('Chuanban user directory not found:'))
    : status.warnings;
  return {
    action: 'install',
    ...status,
    ...(legacyCleaned ? { legacyCleaned } : {}),
    warnings: [...new Set([...statusWarnings, ...warnings])]
  };
}

function runUninstall(userDir, hostPluginDir, { skipNative, skipUser }) {
  const warnings = [];
  if (!skipUser && fs.existsSync(userDir)) {
    const themesDir = path.join(userDir, 'themes');
    for (const fileName of [THEME_JSON_NAME, THEME_CSS_NAME]) {
      const targetPath = path.join(themesDir, fileName);
      if (fs.existsSync(targetPath)) {
        fs.rmSync(targetPath, { force: true });
      }
    }

    cleanLegacyUserSlotBlocks(userDir);

    const unreg = invokeChuanbanPluginCli(userDir, ['unregister-plugin', '--id', PLUGIN_ID]);
    if (!unreg.ok) {
      warnings.push(`Failed to unregister plugin update metadata: ${unreg.reason}`);
    }
  }

  if (!skipNative && fs.existsSync(hostPluginDir)) {
    const meta = readJsonSafe(path.join(hostPluginDir, 'plugin.json'));
    if (!meta || meta.name === PLUGIN_NAME) {
      fs.rmSync(hostPluginDir, { recursive: true, force: true });
    }
  }

  const status = getStatus(userDir, hostPluginDir);
  return {
    action: 'uninstall',
    ...status,
    warnings: [...status.warnings, ...warnings]
  };
}

const { cmd, flags, values } = parseArgs(process.argv);
const asJson = flags.has('--json');
const skipNative = flags.has('--no-native-plugin');
const skipUser = flags.has('--no-user-slot');
const userDir = values['--target-dir'] ? path.resolve(values['--target-dir']) : defaultUserDir();
const hostPluginDir = defaultHostPluginDir();

try {
  let result;
  if (cmd === 'install') {
    result = runInstall(userDir, hostPluginDir, { skipNative, skipUser });
  } else if (cmd === 'uninstall') {
    result = runUninstall(userDir, hostPluginDir, { skipNative, skipUser });
  } else if (cmd === 'status') {
    result = { action: 'status', ...getStatus(userDir, hostPluginDir) };
  } else {
    console.log(`Usage:
  node install.mjs install   [--target-dir <chuanbanUserDir>] [--no-native-plugin] [--no-user-slot] [--json]
  node install.mjs status    [--target-dir <chuanbanUserDir>] [--json]
  node install.mjs uninstall [--target-dir <chuanbanUserDir>] [--no-native-plugin] [--no-user-slot] [--json]`);
    process.exit(0);
  }
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  if (asJson) {
    console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }, null, 2));
  } else {
    console.error(`[ERROR] ${err?.message || err}`);
  }
  process.exit(1);
}
