import { aggregateWeakTopics } from '../engine/examEngine.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, state } from './store.js';

export function renderWeakTopicsView(container) {
  const lang = state.settings.language;
  const t = getT(lang);
  const topics = aggregateWeakTopics(state.attempts || []);

  container.innerHTML = `
    <div class="card">
      <div class="card-title" style="margin-bottom:4px;">${ICONS.target(18)} ${escapeHtml(t.weakTabTitle)}</div>
      <p class="small" style="margin-bottom:12px;">${escapeHtml(t.weakTabSub)}</p>
      ${
        topics.length === 0
          ? `<p class="muted">${escapeHtml(t.noAttempts)}</p>`
          : topics.slice(0, 15).map((tp) => {
              const fillCls = tp.accuracy < 45 ? 'low' : tp.accuracy < 75 ? 'mid' : '';
              return `
                <div style="padding:10px 0;border-bottom:1px solid var(--border);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                    <div style="min-width:0;">
                      <strong style="font-size:0.9rem;color:var(--forest-900);">${escapeHtml(tp.topicTag)}</strong>
                      <div class="small">${escapeHtml(lang === 'hi' ? tp.sectionHi : tp.sectionEn)}</div>
                    </div>
                    <span class="badge ${tp.accuracy < 45 ? 'badge-err' : tp.accuracy < 75 ? 'badge-warn' : 'badge-ok'}">${tp.accuracy}%</span>
                  </div>
                  <div class="prog-track">
                    <div class="prog-fill ${fillCls}" style="width:${Math.max(4, tp.accuracy)}%;"></div>
                  </div>
                  <div class="small" style="margin-top:4px;">
                    ✓ ${tp.correct} &nbsp;·&nbsp; ✗ ${tp.wrong} &nbsp;·&nbsp; Skip/Blank: ${tp.skippedOrBlank}
                  </div>
                </div>
              `;
            }).join('')
      }
    </div>
  `;
}
