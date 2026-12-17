/*!
 * antigravity-quiet-light-theme (MIT)
 * Palette derived from VS Code `theme-quietlight` (Copyright (c) Microsoft Corporation, MIT)
 * and original Quiet Light by Ian Beck / @onecrayon (MIT).
 * Integrates via Chuanban user/custom.js extension contract (MIT).
 */
(() => {
  const STORAGE_KEY = 'ag-plugin-quiet-light-enabled';
  const ATTR_ACTIVE = 'data-ag-ql-active';
  const ROW_ATTR = 'data-ag-ql-row';
  const SWITCH_ATTR = 'data-ag-ql-switch';
  const UI_STYLE_ID = 'ag-ql-ui-style';
  const IS_SWARM_FRAME = /^plugin:\/\/swarm--/i.test(String(location?.href || ''));

  const UI_CSS = `
[data-ag-ql-row="1"] {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  width: 100%;
  box-sizing: border-box;
}
[data-ag-ql-row="1"] .ag-ql-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
[data-ag-ql-row="1"] .ag-ql-title-line {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 500;
  color: var(--foreground);
}
[data-ag-ql-row="1"] .ag-ql-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 17px;
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: rgba(112, 86, 151, 0.14);
  color: #705697;
  border: 1px solid rgba(112, 86, 151, 0.28);
}
:is(html[data-ag-theme-mode="dark"], html.dark, body.dark) [data-ag-ql-row="1"] .ag-ql-badge {
  background: rgba(167, 139, 224, 0.16);
  color: #C4B0EE;
  border-color: rgba(167, 139, 224, 0.30);
}
[data-ag-ql-row="1"] .ag-ql-desc {
  font-size: 11px;
  line-height: 1.35;
  color: var(--muted-foreground, #6E6A66);
}
[role="switch"][data-ag-ql-switch="1"] {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 34px;
  height: 19px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--border, rgba(112, 86, 151, 0.28));
  background: color-mix(in srgb, var(--foreground, #333333) 14%, transparent);
  cursor: pointer;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: background-color 150ms ease, border-color 150ms ease;
}
[role="switch"][data-ag-ql-switch="1"] .ag-ql-switch-thumb {
  display: block;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: var(--onyx-raised, var(--card, #FFFFFF));
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
  transform: translateX(0);
  transition: transform 150ms ease, background-color 150ms ease;
}
[role="switch"][data-ag-ql-switch="1"][aria-checked="true"] {
  background: #705697;
  border-color: #705697;
}
:is(html[data-ag-theme-mode="dark"], html.dark, body.dark) [role="switch"][data-ag-ql-switch="1"][aria-checked="true"] {
  background: #8B6BB8;
  border-color: #8B6BB8;
}
[role="switch"][data-ag-ql-switch="1"][aria-checked="true"] .ag-ql-switch-thumb {
  background: #FFFFFF;
  transform: translateX(15px);
}
`.trim();

  function ensureUiStyle() {
    if (IS_SWARM_FRAME) return;
    const head = document.head || document.getElementsByTagName('head')[0];
    if (!head) return;
    let el = document.getElementById(UI_STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = UI_STYLE_ID;
      head.appendChild(el);
    }
    if (el.textContent !== UI_CSS) {
      el.textContent = UI_CSS;
    }
    if (el.disabled) {
      el.disabled = false;
    }
  }

  const html = document.documentElement;
  if (!html) return;

  function readEnabled() {
    try {
      const val = Storage.prototype.getItem.call(localStorage, STORAGE_KEY);
      if (val === '0' || val === 'false') return false;
      if (val === '1' || val === 'true') return true;
    } catch {}
    // Default enabled on first load after install
    return true;
  }

  function writeEnabled(next) {
    try {
      Storage.prototype.setItem.call(localStorage, STORAGE_KEY, next ? '1' : '0');
    } catch {}
  }

  function isDarkNow() {
    if (html.getAttribute('data-ag-theme-mode') === 'dark') return true;
    const b = document.body;
    if (!b) return false;
    return b.classList.contains('dark') || b.classList.contains('theme-dark');
  }

  function isNativePreset() {
    return html.getAttribute('data-ag-preset') === 'native';
  }

  function isEnglishUi() {
    return html.getAttribute('data-ag-lang') === 'en';
  }

  let syncRaf = null;
  let lastOverlaySig = '';

  function syncTitleBarAndCurtain() {
    if (IS_SWARM_FRAME) return;
    if (!readEnabled() || isDarkNow() || isNativePreset()) return;
    try {
      if (window.electronNative?.customWindowControls !== true && typeof window.electronNative?.setTitleBarOverlay === 'function') {
        const sig = '#EDEDF5|#333333';
        if (lastOverlaySig !== sig || window.__ag_last_overlay_sig !== sig) {
          lastOverlaySig = sig;
          window.__ag_last_overlay_sig = sig;
          Promise.resolve(window.electronNative.setTitleBarOverlay({ color: '#EDEDF5', symbolColor: '#333333' })).catch(() => {});
        }
      }
      if (typeof window.electronNative?.wcvBrowser?.setThemeColor === 'function') {
        if (window.__ag_last_curtain_hex !== '#F5F5F5') {
          window.__ag_last_curtain_hex = '#F5F5F5';
          Promise.resolve(window.electronNative.wcvBrowser.setThemeColor('#F5F5F5')).catch(() => {});
        }
      }
    } catch {}
  }

  function isEffectiveNow() {
    return readEnabled() && !isNativePreset();
  }

  function applyAttributes(enabled) {
    if (enabled && !isNativePreset()) {
      if (html.getAttribute(ATTR_ACTIVE) !== '1') {
        html.setAttribute(ATTR_ACTIVE, '1');
      }
      if (!isDarkNow()) {
        if (html.getAttribute('data-ag-prose') !== 'native-sans') {
          html.setAttribute('data-ag-prose', 'native-sans');
        }
        if (html.getAttribute('data-ag-flat-surface') !== 'true') {
          html.setAttribute('data-ag-flat-surface', 'true');
        }
        if (html.getAttribute('data-ag-zero-ink-bleed') !== 'true') {
          html.setAttribute('data-ag-zero-ink-bleed', 'true');
        }
        if (syncRaf) cancelAnimationFrame(syncRaf);
        syncRaf = requestAnimationFrame(() => {
          syncRaf = null;
          syncTitleBarAndCurtain();
        });
      }
    } else {
      lastOverlaySig = '';
      if (html.hasAttribute(ATTR_ACTIVE)) {
        html.removeAttribute(ATTR_ACTIVE);
      }
    }
  }

  function updateRowUi(row) {
    if (!row) return;
    const enabled = isEffectiveNow();
    const en = isEnglishUi();
    const titleEl = row.querySelector('[data-ag-ql-title="1"]');
    const descEl = row.querySelector('[data-ag-ql-desc="1"]');
    const sw = row.querySelector(`button[${SWITCH_ATTR}="1"]`);

    const wantTitle = en ? 'Quiet Light Theme' : 'Quiet Light 配色';
    const wantDesc = en
      ? 'VS Code classic lavender-grey light palette (independent of Chuanban core; auto-yields when you pick another light preset)'
      : '效仿 VS Code 经典静谧柔白浅色方案（独立外置插件，点击上方其他浅色预设自动切出）';

    if (titleEl && titleEl.textContent !== wantTitle) titleEl.textContent = wantTitle;
    if (descEl && descEl.textContent !== wantDesc) descEl.textContent = wantDesc;
    if (sw) {
      const checked = enabled ? 'true' : 'false';
      if (sw.getAttribute('aria-checked') !== checked) sw.setAttribute('aria-checked', checked);
      sw.setAttribute('aria-label', wantTitle);
    }
  }

  function ensureSettingsRow() {
    if (IS_SWARM_FRAME || !document.body) return;
    ensureUiStyle();
    const box = document.querySelector('.agy-card[data-ag-appearance-card="1"] > [data-ag-plugin-settings-box="1"]');
    if (!box) return;

    let row = box.querySelector(`:scope > [${ROW_ATTR}="1"]`);
    if (!row) {
      row = document.createElement('div');
      row.setAttribute(ROW_ATTR, '1');
      row.setAttribute('data-ag-plugin-ui', '1');
      row.setAttribute('data-ag-no-i18n', '1');

      const meta = document.createElement('div');
      meta.className = 'ag-ql-meta';

      const titleLine = document.createElement('div');
      titleLine.className = 'ag-ql-title-line';

      const badge = document.createElement('span');
      badge.className = 'ag-ql-badge';
      badge.textContent = 'QL';

      const titleSpan = document.createElement('span');
      titleSpan.setAttribute('data-ag-ql-title', '1');

      titleLine.appendChild(badge);
      titleLine.appendChild(titleSpan);

      const desc = document.createElement('div');
      desc.className = 'ag-ql-desc';
      desc.setAttribute('data-ag-ql-desc', '1');

      meta.appendChild(titleLine);
      meta.appendChild(desc);

      const sw = document.createElement('button');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute(SWITCH_ATTR, '1');
      sw.setAttribute('aria-checked', isEffectiveNow() ? 'true' : 'false');

      const thumb = document.createElement('span');
      thumb.className = 'ag-ql-switch-thumb';
      sw.appendChild(thumb);

      sw.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const next = !isEffectiveNow();
        writeEnabled(next);
        if (next) {
          if (isNativePreset()) {
            const meadowBtn = document.querySelector('[data-ag-theme-toggle-group="1"] button[data-ag-meadow-btn="1"]');
            if (meadowBtn) meadowBtn.click();
          } else if (isDarkNow()) {
            const lightBtn = document.querySelector('[data-ag-theme-toggle-group="1"] button[data-ag-native-theme-slot="light"]');
            if (lightBtn) lightBtn.click();
          }
          applyAttributes(true);
        } else {
          applyAttributes(false);
          if (typeof ctx?.syncPreset === 'function') {
            ctx.syncPreset();
          }
        }
        updateRowUi(row);
      });

      row.appendChild(meta);
      row.appendChild(sw);

      if (box.firstChild) {
        box.insertBefore(row, box.firstChild);
      } else {
        box.appendChild(row);
      }
    }
    updateRowUi(row);
  }

  let mountTimer = null;
  function scheduleEnsureUi() {
    if (IS_SWARM_FRAME) return;
    if (mountTimer) return;
    mountTimer = setTimeout(() => {
      mountTimer = null;
      ensureSettingsRow();
    }, 60);
  }

  function onThemeGroupClickCapture(ev) {
    if (!ev || !ev.isTrusted) return;
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return;
    const btn = target.closest(
      '[data-ag-theme-toggle-group="1"] button[data-ag-native-theme-slot="system"], ' +
        '[data-ag-theme-toggle-group="1"] button[data-ag-native-theme-slot="light"], ' +
        '[data-ag-theme-toggle-group="1"] button[data-ag-morandi-btn="1"], ' +
        '[data-ag-theme-toggle-group="1"] button[data-ag-meadow-btn="1"]'
    );
    if (!btn) return;
    if (readEnabled()) {
      writeEnabled(false);
      applyAttributes(false);
      const row = document.querySelector(`[${ROW_ATTR}="1"]`);
      updateRowUi(row);
      setTimeout(() => {
        if (typeof ctx?.syncPreset === 'function') {
          ctx.syncPreset();
        }
      }, 0);
    }
  }

  ensureUiStyle();
  applyAttributes(readEnabled());
  ensureSettingsRow();

  let htmlObs = null;
  let bodyObs = null;

  if (typeof MutationObserver !== 'undefined') {
    htmlObs = new MutationObserver(() => {
      applyAttributes(readEnabled());
      const row = document.querySelector(`[${ROW_ATTR}="1"]`);
      updateRowUi(row);
    });
    htmlObs.observe(html, {
      attributes: true,
      attributeFilter: ['data-ag-preset', 'data-ag-theme-mode', 'data-ag-lang', 'data-ag-prose', 'data-ag-flat-surface', 'data-ag-zero-ink-bleed']
    });

    if (!IS_SWARM_FRAME && document.body) {
      bodyObs = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.addedNodes && m.addedNodes.length > 0) {
            scheduleEnsureUi();
            break;
          }
        }
      });
      bodyObs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (!IS_SWARM_FRAME) {
    document.addEventListener('click', onThemeGroupClickCapture, true);
  }

  if (typeof ctx?.onCleanup === 'function') {
    ctx.onCleanup(() => {
      if (syncRaf) {
        cancelAnimationFrame(syncRaf);
        syncRaf = null;
      }
      if (mountTimer) {
        clearTimeout(mountTimer);
        mountTimer = null;
      }
      if (htmlObs) {
        htmlObs.disconnect();
        htmlObs = null;
      }
      if (bodyObs) {
        bodyObs.disconnect();
        bodyObs = null;
      }
      if (!IS_SWARM_FRAME) {
        document.removeEventListener('click', onThemeGroupClickCapture, true);
        document.querySelectorAll(`[${ROW_ATTR}="1"]`).forEach((el) => el.remove());
        document.getElementById(UI_STYLE_ID)?.remove();
      }
      html.removeAttribute(ATTR_ACTIVE);
    });
  }
})();
