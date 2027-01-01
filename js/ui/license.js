import { LICENSE_CONFIG } from '../engine/licenseEngine.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, state } from './store.js';

export function renderLicenseView(container, actions) {
  const lang = state.settings.language;
  const t = getT(lang);
  const lic = state.settings.license;

  container.innerHTML = `
    <div class="card">
      <div class="card-title-row">
        <div class="card-title">${ICONS.key(18)} ${escapeHtml(t.licenseTabTitle)}</div>
        <span class="badge ${lic ? 'badge-ok' : 'badge-warn'}">${lic ? 'Active' : 'Unverified'}</span>
      </div>
      <div class="history-item" style="margin-bottom:10px;background:var(--surface-alt);">
        <div class="small">${escapeHtml(t.deviceIdLabel)}</div>
        <div style="font-family:monospace;font-weight:800;font-size:0.95rem;color:var(--forest-900);">${escapeHtml(state.deviceId)}</div>
        <div class="small" style="margin-top:8px;">${escapeHtml(t.licenseKeyLabel)}</div>
        <div style="font-family:monospace;font-weight:800;font-size:0.95rem;color:var(--emerald-700);">
          ${escapeHtml(lic?.key || 'Not activated')}
          ${lic?.mode === 'demo' ? '<span class="badge badge-warn" style="margin-left:6px;">DEMO</span>' : ''}
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);">
        <div>
          <strong style="font-size:0.9rem;">${escapeHtml(t.screenProtectTitle)}</strong>
          <div class="small">${lang === 'hi' ? 'Android APK में स्क्रीनशॉट और रिकॉर्डिंग ब्लॉक करता है।' : 'Enables Android FLAG_SECURE on exam & report screens.'}</div>
        </div>
        <input type="checkbox" id="toggle-screen-protect" ${state.settings.screenProtect ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--emerald-700);" />
      </div>

      <div style="padding:12px 0;border-bottom:1px solid var(--border);">
        <strong style="font-size:0.9rem;display:block;margin-bottom:8px;">${escapeHtml(t.categoryLabel)}</strong>
        <div class="btn-row">
          <button type="button" class="btn btn-sm ${state.settings.category === 'general' ? 'btn-primary' : 'btn-outline'}" id="lic-cat-general">
            ${escapeHtml(t.catGeneral)}
          </button>
          <button type="button" class="btn btn-sm ${state.settings.category === 'reserved' ? 'btn-primary' : 'btn-outline'}" id="lic-cat-reserved">
            ${escapeHtml(t.catReserved)}
          </button>
        </div>
      </div>

      <div style="padding-top:12px;display:flex;flex-direction:column;gap:8px;">
        <button type="button" class="btn btn-primary btn-block" id="btn-install-app">
          ${ICONS.download(17)} ${escapeHtml(lang === 'hi' ? 'होम स्क्रीन पर इंस्टॉल करें' : 'Install App / Add to Home Screen')}
        </button>
        <button type="button" class="btn btn-outline btn-block" id="btn-export-json">
          ${ICONS.download(17)} ${escapeHtml(t.exportJson)}
        </button>
        <label class="btn btn-outline btn-block" style="cursor:pointer;">
          ${ICONS.upload(17)} ${escapeHtml(t.importJson)}
          <input type="file" id="input-import-json" accept=".json,application/json" style="display:none;" />
        </label>
        <button type="button" class="btn btn-outline btn-block" style="color:var(--err-fg);border-color:var(--err-border);" id="btn-clear-history">
          ${ICONS.trash(16)} ${escapeHtml(t.clearHistory)}
        </button>
      </div>
    </div>

    ${
      LICENSE_CONFIG.DEMO_MODE_ENABLED
        ? `<div class="alert alert-info">
             ${ICONS.lock(18)}
             <div class="small">
               <strong>Config note:</strong> Demo mode is ON (<code>${LICENSE_CONFIG.DEMO_KEY}</code>). Flip <code>DEMO_MODE_ENABLED</code> to <code>false</code> in <code>js/engine/licenseEngine.js</code> before connecting live Firebase/Supabase verification.
             </div>
           </div>`
        : ''
    }
  `;

  container.querySelector('#toggle-screen-protect')?.addEventListener('change', (e) => {
    actions.toggleScreenProtect(e.target.checked);
  });
  container.querySelector('#lic-cat-general')?.addEventListener('click', () => actions.setCategory('general'));
  container.querySelector('#lic-cat-reserved')?.addEventListener('click', () => actions.setCategory('reserved'));
  container.querySelector('#btn-install-app')?.addEventListener('click', () => actions.installApp());
  container.querySelector('#btn-export-json')?.addEventListener('click', () => actions.exportBackup());
  container.querySelector('#input-import-json')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) actions.importBackup(file);
  });
  container.querySelector('#btn-clear-history')?.addEventListener('click', () => actions.clearHistory());
}
