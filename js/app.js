import { MOCK_TESTS } from './data/mockTest01.js';
import {
  clearAllAttempts,
  clearDraft,
  exportBackupJson,
  importBackupJson,
  listAttempts,
  loadDraft,
  loadSettings,
  saveAttempt,
  saveDraft,
  saveSettings,
} from './db/storage.js';
import { evaluateAttempt } from './engine/examEngine.js';
import { getDeviceId, setScreenProtection } from './engine/licenseEngine.js';
import { getT } from './i18n/index.js';
import { ICONS } from './utils/icons.js';
import { escapeHtml, formatClock, showToast, state } from './ui/store.js';
import { renderHomeView } from './ui/home.js';
import { renderExamView } from './ui/exam.js';
import { renderReportView } from './ui/report.js';
import { renderHistoryView } from './ui/history.js';
import { renderWeakTopicsView } from './ui/weakTopics.js';
import { renderLicenseView } from './ui/license.js';
import { renderActivationModal } from './ui/activation.js';
import {
  initInstallPrompt,
  maybeShowInstallBanner,
  removeInstallBanner,
  triggerInstall,
} from './ui/installPrompt.js';

function recordCurrentQuestionTime() {
  if (state.route !== 'exam' || !state.draft || !state.questionEnterAt) return;
  const test = MOCK_TESTS.find((m) => m.id === state.draft.testId) || MOCK_TESTS[0];
  const currentQ = test.questions[state.draft.currentIndex];
  if (!currentQ) return;
  const deltaSec = Math.max(0, Math.round((Date.now() - state.questionEnterAt) / 1000));
  state.draft.timings = state.draft.timings || {};
  state.draft.timings[currentQ.id] = (state.draft.timings[currentQ.id] || 0) + deltaSec;
  state.questionEnterAt = Date.now();
}

function stopTimer() {
  if (state.examTimerHandle) {
    clearInterval(state.examTimerHandle);
    state.examTimerHandle = null;
  }
}

function startTimer() {
  stopTimer();
  state.examTimerHandle = setInterval(() => {
    if (state.route !== 'exam' || !state.draft) {
      stopTimer();
      return;
    }
    const rem = Math.max(0, Math.floor((state.draft.endTimeMs - Date.now()) / 1000));
    const el = document.getElementById('exam-timer');
    if (el) {
      const span = el.querySelector('span');
      if (span) span.textContent = formatClock(rem);
      el.classList.toggle('low', rem <= 300);
    }
    if (rem <= 0) {
      stopTimer();
      actions.submitExam(true);
    }
  }, 1000);
}

const actions = {
  async navigate(route) {
    if (state.route === 'exam' && route !== 'exam') {
      recordCurrentQuestionTime();
      if (state.draft) await saveDraft(state.draft).catch(() => {});
      stopTimer();
    }
    state.route = route;
    await setScreenProtection(
      state.settings.screenProtect && (route === 'exam' || route === 'report')
    );
    renderApp();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  async startTest(testId) {
    const test = MOCK_TESTS.find((m) => m.id === testId) || MOCK_TESTS[0];
    const now = Date.now();
    state.draft = {
      testId: test.id,
      startedAtMs: now,
      endTimeMs: now + test.durationMinutes * 60 * 1000,
      currentIndex: 0,
      answers: {},
      marked: {},
      timings: {},
    };
    state.questionEnterAt = now;
    await saveDraft(state.draft).catch(() => {});
    state.route = 'exam';
    await setScreenProtection(state.settings.screenProtect);
    renderApp();
    startTimer();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  async resumeDraft() {
    if (!state.draft) return;
    state.questionEnterAt = Date.now();
    state.route = 'exam';
    await setScreenProtection(state.settings.screenProtect);
    renderApp();
    startTimer();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  async discardDraft() {
    state.draft = null;
    await clearDraft().catch(() => {});
    renderApp();
  },

  goToQuestion(index) {
    if (!state.draft) return;
    recordCurrentQuestionTime();
    const test = MOCK_TESTS.find((m) => m.id === state.draft.testId) || MOCK_TESTS[0];
    state.draft.currentIndex = Math.max(0, Math.min(test.questions.length - 1, index));
    saveDraft(state.draft).catch(() => {});
    renderApp();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  selectOption(qId, option) {
    if (!state.draft) return;
    if (option === null) {
      delete state.draft.answers[qId];
    } else {
      state.draft.answers[qId] = option;
    }
    saveDraft(state.draft).catch(() => {});
    renderApp();
  },

  toggleMarkReview(qId) {
    if (!state.draft) return;
    if (state.draft.marked[qId]) delete state.draft.marked[qId];
    else state.draft.marked[qId] = true;
    saveDraft(state.draft).catch(() => {});
    renderApp();
  },

  async submitExam(autoTimeout = false) {
    if (!state.draft) return;
    recordCurrentQuestionTime();
    stopTimer();
    const test = MOCK_TESTS.find((m) => m.id === state.draft.testId) || MOCK_TESTS[0];
    const elapsedSec = Math.min(
      test.durationMinutes * 60,
      Math.max(1, Math.round((Date.now() - state.draft.startedAtMs) / 1000))
    );
    const report = evaluateAttempt({
      test,
      answers: state.draft.answers,
      marked: state.draft.marked,
      timings: state.draft.timings,
      totalTimeSec: elapsedSec,
      category: state.settings.category || 'general',
    });

    const attempt = {
      id: `att-${Date.now()}`,
      testId: test.id,
      testTitle: test.title,
      submittedAt: new Date().toISOString(),
      autoSubmitted: autoTimeout,
      report,
    };

    await saveAttempt(attempt).catch(() => {});
    await clearDraft().catch(() => {});
    state.draft = null;
    state.attempts = await listAttempts();
    state.activeReportAttempt = attempt;
    state.reviewFilter = 'all';
    state.route = 'report';
    renderApp();
    showToast(autoTimeout ? 'Time up! Test auto-submitted.' : 'Test submitted! Report ready.');
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  openAttemptReport(attemptId) {
    const found = state.attempts.find((a) => a.id === attemptId);
    if (!found) return;
    state.activeReportAttempt = found;
    state.reviewFilter = 'all';
    actions.navigate('report');
  },

  async setCategory(category) {
    state.settings.category = category;
    await saveSettings(state.settings).catch(() => {});
    renderApp();
  },

  setReviewFilter(filter) {
    state.reviewFilter = filter;
    renderApp();
  },

  async toggleScreenProtect(enabled) {
    state.settings.screenProtect = enabled;
    await saveSettings(state.settings).catch(() => {});
    await setScreenProtection(enabled && (state.route === 'exam' || state.route === 'report'));
    showToast(enabled ? 'Screen protection enabled.' : 'Screen protection disabled.');
  },

  async exportBackup() {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hssc-group-d-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exported!');
  },

  async importBackup(file) {
    try {
      const text = await file.text();
      const count = await importBackupJson(text);
      state.attempts = await listAttempts();
      renderApp();
      showToast(`Imported ${count} attempt(s).`);
    } catch (err) {
      showToast(err?.message || 'Invalid backup file.');
    }
  },

  async clearHistory() {
    await clearAllAttempts().catch(() => {});
    state.attempts = [];
    state.activeReportAttempt = null;
    renderApp();
    showToast('Attempt history cleared.');
  },

  installApp() {
    return triggerInstall();
  },
};

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;
  const lang = state.settings.language;
  const t = getT(lang);
  document.documentElement.lang = lang;
  const isExam = state.route === 'exam';

  root.innerHTML = `
    <header class="app-header">
      <button type="button" class="header-brand" id="hdr-home">
        <img src="./public/logo.png" alt="Haryana CET Pro" class="header-logo" />
        <div style="min-width:0;">
          <div class="header-title">${escapeHtml(t.appName)}</div>
          <div class="header-sub">${ICONS.wifiOff(12)} ${escapeHtml(t.offlineReady)}</div>
        </div>
      </button>
      <div class="header-actions">
        <button type="button" class="pill-toggle" id="hdr-lang-btn" title="Switch language">
          ${ICONS.globe(14)} ${lang === 'en' ? 'हिन्दी' : 'EN'}
        </button>
      </div>
    </header>

    <main class="app-main ${isExam ? 'exam-mode' : ''}" id="main-view"></main>

    ${
      isExam
        ? ''
        : `<nav class="bottom-nav" aria-label="Main navigation">
             <button type="button" class="nav-item ${state.route === 'home' ? 'active' : ''}" data-nav="home">
               <span class="nav-icon-wrap">${ICONS.home(20)}</span>
               <span>${escapeHtml(t.navHome)}</span>
             </button>
             <button type="button" class="nav-item ${state.route === 'history' || state.route === 'report' ? 'active' : ''}" data-nav="history">
               <span class="nav-icon-wrap">${ICONS.history(20)}</span>
               <span>${escapeHtml(t.navHistory)}</span>
             </button>
             <button type="button" class="nav-item primary-fab" data-nav="start">
               <span class="nav-icon-wrap">${ICONS.plus(22)}</span>
               <span>${escapeHtml(t.navStart)}</span>
             </button>
             <button type="button" class="nav-item ${state.route === 'weak' ? 'active' : ''}" data-nav="weak">
               <span class="nav-icon-wrap">${ICONS.target(20)}</span>
               <span>${escapeHtml(t.navWeak)}</span>
             </button>
             <button type="button" class="nav-item ${state.route === 'license' ? 'active' : ''}" data-nav="license">
               <span class="nav-icon-wrap">${ICONS.key(20)}</span>
               <span>${escapeHtml(t.navLicense)}</span>
             </button>
           </nav>`
    }
  `;

  root.querySelector('#hdr-home')?.addEventListener('click', () => {
    if (isExam) {
      actions.navigate('home');
    } else {
      actions.navigate('home');
    }
  });
  root.querySelector('#hdr-lang-btn')?.addEventListener('click', async () => {
    state.settings.language = state.settings.language === 'en' ? 'hi' : 'en';
    await saveSettings(state.settings).catch(() => {});
    renderApp();
  });

  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-nav');
      if (target === 'start') actions.startTest(MOCK_TESTS[0].id);
      else actions.navigate(target);
    });
  });

  const main = root.querySelector('#main-view');
  if (state.route === 'exam') removeInstallBanner();
  if (state.route === 'home') renderHomeView(main, actions);
  else if (state.route === 'exam') renderExamView(main, actions);
  else if (state.route === 'report') renderReportView(main, actions);
  else if (state.route === 'history') renderHistoryView(main, actions);
  else if (state.route === 'weak') renderWeakTopicsView(main, actions);
  else if (state.route === 'license') renderLicenseView(main, actions);
}

function registerServiceWorker() {
  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

async function bootstrap() {
  initInstallPrompt(() => maybeShowInstallBanner());
  state.settings = await loadSettings();
  state.deviceId = await getDeviceId();
  state.attempts = await listAttempts();
  state.draft = await loadDraft();

  window.addEventListener('pagehide', () => {
    if (state.route === 'exam' && state.draft) {
      recordCurrentQuestionTime();
      saveDraft(state.draft).catch(() => {});
    }
  });

  registerServiceWorker();
  renderApp();

  if (!state.settings.license) {
    renderActivationModal(async (license) => {
      state.settings.license = license;
      await saveSettings(state.settings).catch(() => {});
      renderApp();
      showToast('Offline license activated!');
      setTimeout(() => maybeShowInstallBanner(), 600);
    });
  } else {
    setTimeout(() => maybeShowInstallBanner(), 800);
  }
}

bootstrap();
