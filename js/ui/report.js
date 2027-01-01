import { MOCK_TESTS } from '../data/mockTest01.js';
import { SECTION_MAP } from '../data/sections.js';
import { QUALIFY_THRESHOLD } from '../engine/examEngine.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, formatDurationCompact, state } from './store.js';

export function renderReportView(container, actions) {
  const attempt = state.activeReportAttempt || state.attempts[0];
  if (!attempt) {
    actions.navigate('home');
    return;
  }

  const lang = state.settings.language;
  const t = getT(lang);
  const r = attempt.report;
  const test = MOCK_TESTS.find((m) => m.id === attempt.testId) || MOCK_TESTS[0];
  const qMap = Object.fromEntries(test.questions.map((q) => [q.id, q]));

  const activeCategory = state.settings.category || r.category || 'general';
  const threshold = QUALIFY_THRESHOLD[activeCategory] ?? 50;
  const qualified = r.percentage >= threshold;
  const filter = state.reviewFilter || 'all';

  const filteredItems = (r.itemResults || []).filter((item) => {
    if (filter === 'incorrect') return item.status === 'wrong';
    if (filter === 'blank') return item.status === 'blank' || item.status === 'opt_e';
    if (filter === 'marked') return item.marked;
    return true;
  });

  container.innerHTML = `
    <div class="watermark-tag">PROTECTED REPORT • ${escapeHtml(state.deviceId)}</div>

    <div class="hero-card">
      <div class="hero-top">
        <div>
          <span class="hero-pill">${escapeHtml(t.reportTitle)}</span>
          <h1>${r.score} / ${r.totalMarks} (${r.percentage}%)</h1>
          <p>${escapeHtml(attempt.testTitle?.[lang] || test.title[lang])}</p>
        </div>
        <span class="badge ${qualified ? 'badge-ok' : 'badge-err'}" style="font-size:0.78rem;padding:5px 11px;">
          ${escapeHtml(qualified ? t.qualified : t.needsWork)}
        </span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        <button type="button" class="pill-toggle" id="cat-general" style="${activeCategory === 'general' ? 'background:#fff;color:var(--forest-900);' : ''}">
          ${escapeHtml(t.catGeneral)}
        </button>
        <button type="button" class="pill-toggle" id="cat-reserved" style="${activeCategory === 'reserved' ? 'background:#fff;color:var(--forest-900);' : ''}">
          ${escapeHtml(t.catReserved)}
        </button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-tile">
        <div class="stat-value ok">${r.correct}</div>
        <div class="stat-label">${lang === 'hi' ? 'सही (+1)' : 'Correct (+1)'}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value err">${r.wrong}</div>
        <div class="stat-label">${lang === 'hi' ? 'गलत (0)' : 'Wrong (0)'}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value err">−${r.blankPenalty}</div>
        <div class="stat-label">${escapeHtml(t.blankPenaltyLabel)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${r.optE}</div>
        <div class="stat-label">${lang === 'hi' ? 'विकल्प E (0)' : 'Option E (0)'}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${r.accuracy}%</div>
        <div class="stat-label">${escapeHtml(t.accuracyLabel)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${formatDurationCompact(r.totalTimeSec)}</div>
        <div class="stat-label">${escapeHtml(t.timeUsedLabel)} (${r.avgSecPerQ}s/Q)</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:10px;">${ICONS.fileText(17)} ${escapeHtml(t.sectionBreakdown)}</div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${lang === 'hi' ? 'खंड' : 'Section'}</th>
              <th>Att.</th>
              <th>✓</th>
              <th>✗</th>
              <th>Score</th>
              <th>Acc %</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            ${(r.sectionBreakdown || []).map((s) => `
              <tr>
                <td><strong>${escapeHtml(lang === 'hi' ? s.hi : s.en)}</strong></td>
                <td>${s.attempted}/${s.total}</td>
                <td style="color:var(--ok-fg);font-weight:700;">${s.correct}</td>
                <td style="color:var(--err-fg);font-weight:700;">${s.wrong}</td>
                <td><strong>${s.score}</strong></td>
                <td>${s.accuracy}%</td>
                <td>${formatDurationCompact(s.timeSec)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    ${
      (r.weakTopics || []).length > 0
        ? `<div class="card">
             <div class="card-title" style="margin-bottom:8px;">${ICONS.target(17)} ${escapeHtml(t.weakTopicsTitle)}</div>
             ${r.weakTopics.map((wt) => `
               <div style="padding:8px 0;border-bottom:1px solid var(--border);">
                 <div style="display:flex;justify-content:space-between;gap:8px;">
                   <strong>${escapeHtml(wt.topicTag)}</strong>
                   <span class="badge badge-err">${wt.accuracy}% acc</span>
                 </div>
                 <div class="small">${escapeHtml(lang === 'hi' ? wt.sectionHi : wt.sectionEn)} • Wrong: ${wt.wrong} • Skip/Blank: ${wt.skippedOrBlank}</div>
               </div>
             `).join('')}
           </div>`
        : ''
    }

    ${
      (r.excessTimeFlags || []).length > 0
        ? `<div class="alert alert-warn">
             ${ICONS.clock(18)}
             <div style="flex:1;">
               <strong>${escapeHtml(t.excessTimeTitle)} (${r.excessTimeFlags.length})</strong>
               <div class="small" style="margin-top:3px;">
                 ${r.excessTimeFlags.map((f) => `${escapeHtml(f.id)} (${formatDurationCompact(f.timeSec)})`).join(' · ')}
               </div>
             </div>
           </div>`
        : ''
    }

    <div class="card">
      <div class="card-title" style="margin-bottom:10px;">${escapeHtml(t.reviewTitle)} (${filteredItems.length})</div>
      <div class="filter-row">
        ${[
          ['all', t.filterAll],
          ['incorrect', t.filterIncorrect],
          ['blank', t.filterBlank],
          ['marked', t.filterMarked],
        ].map(([id, label]) => `
          <button type="button" class="sec-tab ${filter === id ? 'active' : ''}" data-filter="${id}">
            ${escapeHtml(label)}
          </button>
        `).join('')}
      </div>

      ${
        filteredItems.length === 0
          ? `<p class="muted">${lang === 'hi' ? 'इस फ़िल्टर में कोई प्रश्न नहीं है।' : 'No questions match this filter.'}</p>`
          : filteredItems.map((it) => {
              const qObj = qMap[it.id];
              if (!qObj) return '';
              const badgeCls =
                it.status === 'correct'
                  ? 'badge-ok'
                  : it.status === 'wrong'
                    ? 'badge-err'
                    : it.status === 'opt_e'
                      ? 'badge-neutral'
                      : 'badge-warn';
              const statusTxt =
                it.status === 'correct'
                  ? '+1 Correct'
                  : it.status === 'wrong'
                    ? '0 Wrong'
                    : it.status === 'opt_e'
                      ? '0 Opt E'
                      : '−1 Blank';
              return `
                <div class="history-item" style="margin-bottom:10px;">
                  <div class="q-meta">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                      <span class="badge ${badgeCls}">${statusTxt}</span>
                      <span class="small">${escapeHtml(it.id)} · ${escapeHtml(lang === 'hi' ? SECTION_MAP[it.section]?.hi : SECTION_MAP[it.section]?.en)}</span>
                    </div>
                    <span class="small">${formatDurationCompact(it.timeSec)}</span>
                  </div>
                  <div style="font-weight:700;font-size:0.93rem;margin-bottom:6px;">${escapeHtml(qObj.question[lang])}</div>
                  <div class="small" style="margin-bottom:4px;">
                    <strong>${escapeHtml(t.yourChoice)}:</strong> ${escapeHtml(it.userChoice || 'BLANK')} &nbsp;|&nbsp;
                    <strong>${escapeHtml(t.correctAns)}:</strong> <span style="color:var(--ok-fg);font-weight:700;">${escapeHtml(it.correctOption)} — ${escapeHtml(qObj.options[it.correctOption]?.[lang] || '')}</span>
                  </div>
                  <div class="small" style="background:var(--surface-alt);border:1px solid var(--border);border-radius:8px;padding:8px;margin-top:6px;">
                    <strong>${escapeHtml(t.explanation)}:</strong> ${escapeHtml(qObj.explanation.en)}<br/>
                    <span style="display:block;margin-top:3px;">${escapeHtml(qObj.explanation.hi)}</span>
                  </div>
                </div>
              `;
            }).join('')
      }
    </div>
  `;

  container.querySelector('#cat-general')?.addEventListener('click', () => actions.setCategory('general'));
  container.querySelector('#cat-reserved')?.addEventListener('click', () => actions.setCategory('reserved'));
  container.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setReviewFilter(btn.getAttribute('data-filter')));
  });
}
