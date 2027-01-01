import { MOCK_TESTS } from '../data/mockTest01.js';
import { SECTIONS } from '../data/sections.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, state } from './store.js';

export function renderHomeView(container, actions) {
  const lang = state.settings.language;
  const t = getT(lang);
  const attempts = state.attempts || [];

  const avgScore =
    attempts.length > 0
      ? Math.round((attempts.reduce((sum, a) => sum + (a.report?.score ?? 0), 0) / attempts.length) * 10) / 10
      : 0;
  const bestScore =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.report?.score ?? 0)) : 0;

  const recent = attempts.slice(0, 4);
  const isDemo = state.settings.license?.mode === 'demo';

  container.innerHTML = `
    <div class="hero-card">
      <div class="hero-top">
        <div>
          <span class="hero-pill">${ICONS.shield(13)} ${escapeHtml(t.heroBadge)}</span>
          <h1>${escapeHtml(t.heroTitle)}</h1>
          <p>${escapeHtml(t.heroSub)}</p>
        </div>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-white" id="home-start-btn">
          ${ICONS.plus(18)} ${escapeHtml(t.startMockBtn.replace(/^\+\s*/, ''))}
        </button>
        <button type="button" class="btn btn-ghost-white" id="home-history-btn">
          ${ICONS.history(18)} ${escapeHtml(t.testHistoryBtn)}
        </button>
      </div>
    </div>

    ${
      state.draft
        ? `<div class="alert alert-info">
             ${ICONS.clock(18)}
             <div style="flex:1;">
               <strong>${escapeHtml(t.resumeTitle)}</strong>
               <div class="small" style="margin-top:2px;">
                 ${Object.keys(state.draft.answers || {}).length} / 100 ${lang === 'hi' ? 'चयनित' : 'marked'}
               </div>
               <div class="btn-row" style="margin-top:8px;">
                 <button type="button" class="btn btn-primary btn-sm" id="resume-draft-btn">${escapeHtml(t.resumeBtn)}</button>
                 <button type="button" class="btn btn-outline btn-sm" id="discard-draft-btn">${escapeHtml(t.discardBtn)}</button>
               </div>
             </div>
           </div>`
        : ''
    }

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-value">${attempts.length}</div>
        <div class="stat-label">${escapeHtml(t.statTaken)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${attempts.length > 0 ? avgScore : '—'}</div>
        <div class="stat-label">${escapeHtml(t.statAvg)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value ok">${attempts.length > 0 ? bestScore : '—'}</div>
        <div class="stat-label">${escapeHtml(t.statBest)}</div>
      </div>
    </div>

    <div class="alert alert-warn">
      ${ICONS.shield(18)}
      <div style="flex:1;min-width:0;">
        <strong>${escapeHtml(t.licenseNoticeTitle)}</strong>
        <div style="font-size:0.8rem;margin-top:2px;">
          ${escapeHtml(isDemo ? t.licenseNoticeDemo : t.licenseNoticeProd)}
        </div>
        <div class="small" style="margin-top:2px;font-family:monospace;color:inherit;opacity:0.85;">
          ${escapeHtml(state.deviceId)}
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="home-backup-btn" style="margin-top:8px;">
          ${ICONS.download(15)} ${escapeHtml(t.backupBtn)}
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:6px;">${ICONS.alert(17)} ${escapeHtml(t.rulesTitle)}</div>
      <div class="rule-grid">
        <div class="rule-box ok">
          <div class="num">+1</div>
          <div class="lbl">${escapeHtml(t.ruleCorrect)}</div>
        </div>
        <div class="rule-box zero">
          <div class="num">0</div>
          <div class="lbl">${escapeHtml(t.ruleOptE)}</div>
        </div>
        <div class="rule-box err">
          <div class="num">−1</div>
          <div class="lbl">${escapeHtml(t.ruleBlank)}</div>
        </div>
      </div>
      <div class="small">${escapeHtml(t.ruleNote)}</div>
    </div>

    <div class="card-title-row" style="margin-top:4px;">
      <h2 style="font-size:1.02rem;">${escapeHtml(t.availableTests)}</h2>
      <span class="small">${lang === 'hi' ? 'द्विभाषी (EN / HI)' : 'Bilingual (EN / HI)'}</span>
    </div>

    ${MOCK_TESTS.map((test) => `
      <div class="test-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="badge badge-ok">ALL 7 SECTIONS</span>
          <span class="badge badge-ok">${escapeHtml(t.unlocked)}</span>
        </div>
        <h3 style="color:var(--forest-900);">${escapeHtml(test.title[lang])}</h3>
        <div class="small" style="margin-top:2px;">
          ${test.questions.length} ${lang === 'hi' ? 'प्रश्न' : 'Questions'} • ${test.totalMarks} ${lang === 'hi' ? 'अंक' : 'Marks'} • ${test.durationMinutes} ${lang === 'hi' ? 'मिनट' : 'Min'} • 5 ${lang === 'hi' ? 'विकल्प (A–E)' : 'Options (A–E)'}
        </div>
        <div class="chip-wrap">
          ${SECTIONS.map((s) => `<span class="chip">${escapeHtml(lang === 'hi' ? s.hi : s.en)} (${s.count})</span>`).join('')}
        </div>
        <button type="button" class="btn btn-primary btn-block" data-start-test="${escapeHtml(test.id)}">
          ${escapeHtml(t.startMockBtn)} ${ICONS.arrowRight(17)}
        </button>
      </div>
    `).join('')}

    <div class="card">
      <div class="card-title-row">
        <div class="card-title">${ICONS.history(17)} ${escapeHtml(t.recentTitle)}</div>
        ${attempts.length > 0 ? `<button type="button" class="btn btn-outline btn-sm" id="home-see-all">${escapeHtml(t.seeAll)}</button>` : ''}
      </div>
      ${
        recent.length === 0
          ? `<p class="muted" style="margin:4px 0 0;">${escapeHtml(t.noAttempts)}</p>`
          : recent.map((a) => {
              const d = new Date(a.submittedAt).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium' });
              const ok = a.report?.qualified;
              return `
                <div class="history-item" style="margin-bottom:8px;">
                  <div class="history-top">
                    <div style="min-width:0;">
                      <strong style="color:var(--forest-900);">${escapeHtml(a.testTitle?.[lang] || a.testId)}</strong>
                      <div class="small">${escapeHtml(d)} • <strong>${a.report?.score ?? 0}/${a.report?.totalMarks ?? 100}</strong></div>
                    </div>
                    <span class="badge ${ok ? 'badge-ok' : 'badge-err'}">${escapeHtml(ok ? t.qualified : t.needsWork)}</span>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" style="margin-top:8px;" data-open-attempt="${escapeHtml(a.id)}">
                    ${ICONS.fileText(14)} ${escapeHtml(t.viewReport)}
                  </button>
                </div>
              `;
            }).join('')
      }
    </div>
  `;

  container.querySelector('#home-start-btn')?.addEventListener('click', () => actions.startTest(MOCK_TESTS[0].id));
  container.querySelector('#home-history-btn')?.addEventListener('click', () => actions.navigate('history'));
  container.querySelector('#home-see-all')?.addEventListener('click', () => actions.navigate('history'));
  container.querySelector('#home-backup-btn')?.addEventListener('click', () => actions.navigate('license'));
  container.querySelector('#resume-draft-btn')?.addEventListener('click', () => actions.resumeDraft());
  container.querySelector('#discard-draft-btn')?.addEventListener('click', () => actions.discardDraft());
  container.querySelectorAll('[data-start-test]').forEach((btn) => {
    btn.addEventListener('click', () => actions.startTest(btn.getAttribute('data-start-test')));
  });
  container.querySelectorAll('[data-open-attempt]').forEach((btn) => {
    btn.addEventListener('click', () => actions.openAttemptReport(btn.getAttribute('data-open-attempt')));
  });
}
