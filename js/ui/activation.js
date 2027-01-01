import { LICENSE_CONFIG, verifyAndBindKey } from '../engine/licenseEngine.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, state } from './store.js';

export function renderActivationModal(onActivated) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const t = getT(state.settings.language);

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-sheet">
        <div style="text-align:center;margin-bottom:14px;">
          <div style="width:52px;height:52px;border-radius:14px;background:var(--emerald-100);color:var(--forest-900);display:inline-flex;align-items:center;justify-content:center;margin-bottom:8px;">
            ${ICONS.shield(26)}
          </div>
          <h2>${escapeHtml(t.activateTitle)}</h2>
          <p class="small" style="margin-top:4px;">${escapeHtml(t.activateSub)}</p>
        </div>

        <div class="history-item" style="background:var(--surface-alt);margin-bottom:12px;">
          <div class="small">${escapeHtml(t.deviceIdLabel)}</div>
          <div style="font-family:monospace;font-weight:800;color:var(--forest-900);">${escapeHtml(state.deviceId)}</div>
        </div>

        <label class="small" style="font-weight:700;display:block;margin-bottom:4px;">${escapeHtml(t.licenseKeyLabel)}</label>
        <input
          type="text"
          id="act-key-input"
          class="input"
          placeholder="HSSC-XXXX-XXXX"
          value="${LICENSE_CONFIG.DEMO_MODE_ENABLED ? LICENSE_CONFIG.DEMO_KEY : ''}"
          style="font-family:monospace;letter-spacing:0.06em;text-transform:uppercase;"
        />

        <div id="act-error" class="small" style="color:var(--err-fg);margin-top:6px;min-height:18px;"></div>

        ${
          LICENSE_CONFIG.DEMO_MODE_ENABLED
            ? `<div class="alert alert-warn" style="margin:8px 0 12px;padding:9px 11px;">
                 ${ICONS.key(15)}
                 <span class="small">${escapeHtml(t.demoHint)} <strong style="font-family:monospace;">${LICENSE_CONFIG.DEMO_KEY}</strong></span>
               </div>`
            : ''
        }

        <button type="button" class="btn btn-primary btn-block" id="act-submit-btn">
          ${ICONS.lock(17)} ${escapeHtml(t.activateBtn)}
        </button>
      </div>
    </div>
  `;

  const input = modalRoot.querySelector('#act-key-input');
  const errEl = modalRoot.querySelector('#act-error');
  const btn = modalRoot.querySelector('#act-submit-btn');

  btn?.addEventListener('click', async () => {
    btn.disabled = true;
    errEl.textContent = '';
    const res = await verifyAndBindKey(input?.value || '', state.deviceId);
    if (!res.ok) {
      errEl.textContent = res.reason || 'Activation failed.';
      btn.disabled = false;
      return;
    }
    modalRoot.innerHTML = '';
    onActivated(res.license);
  });
}
