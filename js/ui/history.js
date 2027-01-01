import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, formatDurationCompact, state } from './store.js';

export function renderHistoryView(container, actions) {
  const lang = state.settings.language;
  const t = getT(lang);
  const attempts = state.attempts || [];

  container.innerHTML = `
    <div class="card">
      <div class="card-title-row">
        <div class="card-title">${ICONS.history(18)} ${escapeHtml(t.historyTitle)}</div>
        <span class="badge badge-neutral">${attempts.length}</span>
      </div>
      ${
        attempts.length === 0
          ? `<p class="muted" style="margin:6px 0 0;">${escapeHtml(t.noAttempts)}</p>`
          : attempts
              .map((a) => {
                const d = new Date(a.submittedAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                const r = a.report || {};
                return `
                  <div class="history-item">
                    <div class="history-top">
                      <div style="min-width:0;">
                        <strong style="color:var(--forest-900);">${escapeHtml(a.testTitle?.[lang] || a.testId)}</strong>
                        <div class="small">${escapeHtml(d)}</div>
                      </div>
                      <span class="badge ${r.qualified ? 'badge-ok' : 'badge-err'}">${escapeHtml(r.qualified ? t.qualified : t.needsWork)}</span>
                    </div>
                    <div class="chip-wrap" style="margin-bottom:8px;">
                      <span class="chip">Score: <strong>${r.score}/${r.totalMarks}</strong></span>
                      <span class="chip">✓ ${r.correct}</span>
                      <span class="chip">✗ ${r.wrong}</span>
                      <span class="chip">E ${r.optE}</span>
                      <span class="chip">Blank ${r.blank}</span>
                      <span class="chip">${formatDurationCompact(r.totalTimeSec)}</span>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm" data-open-attempt="${escapeHtml(a.id)}">
                      ${ICONS.fileText(14)} ${escapeHtml(t.viewReport)}
                    </button>
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;

  container.querySelectorAll('[data-open-attempt]').forEach((btn) => {
    btn.addEventListener('click', () => actions.openAttemptReport(btn.getAttribute('data-open-attempt')));
  });
}
