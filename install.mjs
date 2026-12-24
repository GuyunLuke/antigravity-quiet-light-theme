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
const PLUGIN_UPDATE_HINT = 'git pull && node install.mjs install --json';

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

function upsertMarkedBlock(existingText, payloadText) {
  const eol = existingText.includes('\r\n') ? '\r\n' : '\n';
  const cleaned = existingText.replace(BLOCK_RE, '\n').replace(/\r\n/g, '\n').trimEnd();
  const block = `${MARKER_START}\n${payloadText.replace(/\r\n/g, '\n').trimEnd()}\n${MARKER_END}\n`;
  const next = cleaned ? `${cleaned}\n\n${block}` : block;
  return eol === '\r\n' ? next.replace(/\n/g, '\r\n') : next;
}

function stripMarkedBlock(existingText) {
  const eol = existingText.includes('\r\n') ? '\r\n' : '\n';
  const cleaned = existingText.replace(BLOCK_RE, '\n').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trimEnd();
  const out = cleaned ? `${cleaned}\n` : '';
  return eol === '\r\n' ? out.replace(/\n/g, '\r\n') : out;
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
  return typeof meta?.version === 'string' && meta.version.trim() ? meta.version.trim() : '1.1.0';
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
  const customCssPath = path.join(userDir, 'custom.css');
  const customJsPath = path.join(userDir, 'custom.js');
  const configPath = path.join(userDir, 'config.json');

  const cssText = fs.existsSync(customCssPath) ? fs.readFileSync(customCssPath, 'utf8') : '';
  const jsText = fs.existsSync(customJsPath) ? fs.readFileSync(customJsPath, 'utf8') : '';
  const cfg = readJsonSafe(configPath);
  const pluginMeta = readJsonSafe(path.join(hostPluginDir, 'plugin.json'));
  const regEntry = readRegisteredPluginEntry(userDir);

  const warnings = [];
  if (!fs.existsSync(userDir)) {
    warnings.push(`Chuanban user directory not found: ${userDir}`);
  } else if (cfg) {
    if (cfg.enabled === false) warnings.push('Chuanban user/config.json has "enabled": false');
    if (cfg.modules?.customCss === false) warnings.push('Chuanban user/config.json has "modules.customCss": false');
    if (cfg.modules?.customJs === false) warnings.push('Chuanban user/config.json has "modules.customJs": false');
  }

  return {
    ok: true,
    userDir,
    hostPluginDir,
    pluginVersion: getPackageVersion(),
    userSlotInstalled: hasMarkedBlock(cssText) && hasMarkedBlock(jsText),
    customCssInstalled: hasMarkedBlock(cssText),
    customJsInstalled: hasMarkedBlock(jsText),
    nativePluginInstalled: Boolean(pluginMeta && pluginMeta.name === PLUGIN_NAME),
    nativePluginVersion: pluginMeta?.version || null,
    pluginRegistered: Boolean(regEntry),
    registeredVersion: regEntry?.version || null,
    chuanbanPreset: cfg?.preset || null,
    chuanbanDarkPreset: cfg?.darkPreset || null,
    warnings
  };
}

function runInstall(userDir, hostPluginDir, { skipNative, skipUser }) {
  const warnings = [];
  const pkgVersion = getPackageVersion();
  let fellBackToNativeOnly = false;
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
      const cssPayload = fs.readFileSync(path.join(__dirname, 'src', 'quiet-light.css'), 'utf8');
      const jsPayload = fs.readFileSync(path.join(__dirname, 'src', 'quiet-light.js'), 'utf8');

      const customCssPath = path.join(userDir, 'custom.css');
      const customJsPath = path.join(userDir, 'custom.js');
      const prevCss = fs.existsSync(customCssPath) ? fs.readFileSync(customCssPath, 'utf8') : '';
      const prevJs = fs.existsSync(customJsPath) ? fs.readFileSync(customJsPath, 'utf8') : '';

      atomicWriteSync(customCssPath, upsertMarkedBlock(prevCss, cssPayload));
      atomicWriteSync(customJsPath, upsertMarkedBlock(prevJs, jsPayload));

      const reg = invokeChuanbanPluginCli(userDir, [
        'register-plugin',
        '--id', PLUGIN_ID,
        '--name', PLUGIN_DISPLAY_NAME,
        '--version', pkgVersion,
        '--repo', PLUGIN_REPO,
        '--update-hint', PLUGIN_UPDATE_HINT
      ]);
      if (!reg.ok) {
        warnings.push(`Failed to register plugin update metadata (requires Chuanban >= 6.4.0): ${reg.reason}`);
      }

      const cfg = readJsonSafe(path.join(userDir, 'config.json'));
      if (cfg) {
        if (cfg.enabled === false) warnings.push('Chuanban user/config.json has "enabled": false');
        if (cfg.modules?.customCss === false) warnings.push('Chuanban user/config.json has "modules.customCss": false');
        if (cfg.modules?.customJs === false) warnings.push('Chuanban user/config.json has "modules.customJs": false');
        if (cfg.preset === 'native') {
          warnings.push('Chuanban preset is "native"; switch to any non-native light preset (e.g. morandi or meadow) for Quiet Light CSS overrides to take effect.');
        }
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
    warnings: [...new Set([...statusWarnings, ...warnings])]
  };
}

function runUninstall(userDir, hostPluginDir, { skipNative, skipUser }) {
  const warnings = [];
  if (!skipUser && fs.existsSync(userDir)) {
    const customCssPath = path.join(userDir, 'custom.css');
    const customJsPath = path.join(userDir, 'custom.js');
    if (fs.existsSync(customCssPath)) {
      const prevCss = fs.readFileSync(customCssPath, 'utf8');
      if (hasMarkedBlock(prevCss)) {
        atomicWriteSync(customCssPath, stripMarkedBlock(prevCss));
      }
    }
    if (fs.existsSync(customJsPath)) {
      const prevJs = fs.readFileSync(customJsPath, 'utf8');
      if (hasMarkedBlock(prevJs)) {
        atomicWriteSync(customJsPath, stripMarkedBlock(prevJs));
      }
    }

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
