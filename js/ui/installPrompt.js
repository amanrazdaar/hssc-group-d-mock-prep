import { ICONS } from '../utils/icons.js';
import { escapeHtml, showToast, state } from './store.js';

const DISMISS_KEY = 'hssc_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

let deferredPrompt = null;
let listenersAttached = false;

export function isAppInstalled() {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  } catch {
    return false;
  }
}

function wasRecentlyDismissed() {
  try {
    const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return ts > 0 && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios/i.test(ua);
}

export function initInstallPrompt(onPromptReady) {
  if (listenersAttached) return;
  listenersAttached = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (typeof onPromptReady === 'function') onPromptReady();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    removeInstallBanner();
    showToast(
      state.settings.language === 'hi'
        ? 'ऐप सफलतापूर्वक इंस्टॉल हो गया!'
        : 'Haryana CET Pro installed!'
    );
  });
}

export function removeInstallBanner() {
  document.getElementById('install-banner')?.remove();
}

export function openManualInstallGuide() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const hi = state.settings.language === 'hi';
  const ios = isIosSafari();

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="inst-guide-backdrop">
      <div class="modal-sheet">
        <div class="card-title-row">
          <h3>${hi ? 'होम स्क्रीन पर जोड़ें' : 'Add to Home Screen'}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="inst-guide-close">${ICONS.x(16)}</button>
        </div>
        <div style="display:flex;align-items:center;gap:12px;margin:8px 0 12px;">
          <img src="./public/icon-192.png" alt="Haryana CET Pro" style="width:48px;height:48px;border-radius:12px;flex-shrink:0;" />
          <div class="small">
            ${
              ios
                ? hi
                  ? 'Safari में नीचे <strong>Share</strong> आइकन दबाएँ, फिर <strong>Add to Home Screen</strong> चुनें।'
                  : 'In Safari, tap the <strong>Share</strong> icon, then choose <strong>Add to Home Screen</strong>.'
                : hi
                  ? 'Chrome में ऊपर दाईं ओर <strong>⋮ मेन्यू</strong> दबाएँ, फिर <strong>Install app</strong> या <strong>Add to Home screen</strong> चुनें।'
                  : 'In Chrome, tap the <strong>⋮ Menu</strong> in the top-right corner, then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.'
            }
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="inst-guide-ok">${hi ? 'ठीक है' : 'Got it'}</button>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#inst-guide-close')?.addEventListener('click', close);
  modalRoot.querySelector('#inst-guide-ok')?.addEventListener('click', close);
  modalRoot.querySelector('#inst-guide-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'inst-guide-backdrop') close();
  });
}

export async function triggerInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
    if (choice.outcome === 'accepted') {
      deferredPrompt = null;
      removeInstallBanner();
      return;
    }
    markDismissed();
    removeInstallBanner();
    return;
  }
  openManualInstallGuide();
}

export function maybeShowInstallBanner() {
  if (isAppInstalled()) return;
  if (wasRecentlyDismissed()) return;
  // Don't cover the activation modal or an active mock test
  if (state.route === 'exam' || !state.settings.license) return;
  if (document.getElementById('install-banner')) return;

  const hi = state.settings.language === 'hi';
  const banner = document.createElement('div');
  banner.id = 'install-banner';
  banner.className = 'install-banner';
  banner.innerHTML = `
    <img src="./public/icon-192.png" alt="Haryana CET Pro" class="install-banner-icon" />
    <div style="flex:1;min-width:0;">
      <div style="font-size:0.88rem;font-weight:800;color:var(--forest-900);line-height:1.2;">
        ${escapeHtml(hi ? 'ऐप इंस्टॉल करें' : 'Install Haryana CET Pro')}
      </div>
      <div class="small" style="line-height:1.25;margin-top:2px;">
        ${escapeHtml(hi ? 'ऑफ़लाइन टेस्ट व फ़ुल-स्क्रीन मोड के लिए होम स्क्रीन पर जोड़ें।' : 'Add to home screen for offline & fullscreen mock tests.')}
      </div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button type="button" class="btn btn-primary btn-sm" id="install-banner-yes">
          ${ICONS.download(14)} ${escapeHtml(hi ? 'इंस्टॉल करें' : 'Install App')}
        </button>
        <button type="button" class="btn btn-outline btn-sm" id="install-banner-later">
          ${escapeHtml(hi ? 'बाद में' : 'Later')}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(banner);

  banner.querySelector('#install-banner-yes')?.addEventListener('click', () => triggerInstall());
  banner.querySelector('#install-banner-later')?.addEventListener('click', () => {
    markDismissed();
    removeInstallBanner();
  });
}
