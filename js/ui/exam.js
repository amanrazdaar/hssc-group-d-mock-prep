import { MOCK_TESTS } from '../data/mockTest01.js';
import { SECTIONS, SECTION_MAP } from '../data/sections.js';
import { getT } from '../i18n/index.js';
import { ICONS } from '../utils/icons.js';
import { escapeHtml, formatClock, state } from './store.js';

function getActiveTest() {
  return MOCK_TESTS.find((m) => m.id === state.draft?.testId) || MOCK_TESTS[0];
}

function renderPaletteModal(test, draft, actions) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const lang = state.settings.language;
  const t = getT(lang);

  let answered = 0;
  let optE = 0;
  let marked = 0;
  let blank = 0;

  const cells = test.questions
    .map((q, idx) => {
      const ch = draft.answers[q.id];
      const isMarked = Boolean(draft.marked[q.id]);
      let cls = 'blank-warn';
      if (ch === 'E') {
        cls = 'opt-e';
        optE += 1;
      } else if (ch) {
        cls = 'answered';
        answered += 1;
      } else {
        blank += 1;
      }
      if (isMarked) {
        cls = 'marked';
        marked += 1;
      }
      if (idx === draft.currentIndex) cls += ' current';
      return `<button type="button" class="pal-btn ${cls}" data-jump="${idx}">${idx + 1}</button>`;
    })
    .join('');

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="pal-backdrop">
      <div class="modal-sheet">
        <div class="card-title-row">
          <h3>${ICONS.grid(18)} ${escapeHtml(t.paletteTitle)}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="pal-close">${ICONS.x(16)}</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <span class="badge badge-ok">A–D: ${answered}</span>
          <span class="badge badge-neutral">Opt E: ${optE}</span>
          <span class="badge badge-review">${escapeHtml(t.marked)}: ${marked}</span>
          <span class="badge badge-err">Blank (−1): ${blank}</span>
        </div>
        <div class="palette-grid">${cells}</div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#pal-close')?.addEventListener('click', () => (modalRoot.innerHTML = ''));
  modalRoot.querySelector('#pal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'pal-backdrop') modalRoot.innerHTML = '';
  });
  modalRoot.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-jump'));
      modalRoot.innerHTML = '';
      actions.goToQuestion(idx);
    });
  });
}

export function openSubmitModal(test, draft, actions) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  const lang = state.settings.language;
  const t = getT(lang);

  let answered = 0;
  let optE = 0;
  let blank = 0;
  for (const q of test.questions) {
    const ch = draft.answers[q.id];
    if (ch === 'E') optE += 1;
    else if (ch) answered += 1;
    else blank += 1;
  }

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="sub-backdrop">
      <div class="modal-sheet">
        <div class="card-title-row">
          <h3>${escapeHtml(t.blankWarningTitle)}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="sub-cancel-x">${ICONS.x(16)}</button>
        </div>
        <div class="rule-grid">
          <div class="rule-box ok"><div class="num">${answered}</div><div class="lbl">A–D</div></div>
          <div class="rule-box zero"><div class="num">${optE}</div><div class="lbl">Option E</div></div>
          <div class="rule-box err"><div class="num">${blank}</div><div class="lbl">${lang === 'hi' ? 'खाली (−1)' : 'Blank (−1)'}</div></div>
        </div>
        ${
          blank > 0
            ? `<div class="alert alert-err" style="margin-top:10px;">
                 ${ICONS.alert(18)}
                 <div style="font-size:0.86rem;">
                   ${
                     lang === 'hi'
                       ? `<strong>${blank} प्रश्न बिल्कुल खाली हैं!</strong> इससे <strong>−${blank} अंक</strong> की पेनल्टी कटेगी। आप चाहें तो वापस जाकर विकल्प E चुन सकते हैं।`
                       : `<strong>${blank} questions are completely blank!</strong> That adds a <strong>−${blank} mark penalty</strong>. Go back to mark Option E if unsure.`
                   }
                 </div>
               </div>`
            : `<div class="alert alert-info" style="margin-top:10px;">
                 ${ICONS.check(18)}
                 <div style="font-size:0.86rem;">${escapeHtml(t.allAttemptedMsg)}</div>
               </div>`
        }
        <div class="btn-row" style="margin-top:14px;">
          <button type="button" class="btn btn-outline" style="flex:1;" id="sub-cancel">${escapeHtml(t.cancel)}</button>
          <button type="button" class="btn btn-primary" style="flex:1;" id="sub-confirm">${escapeHtml(t.confirmSubmit)}</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#sub-cancel-x')?.addEventListener('click', close);
  modalRoot.querySelector('#sub-cancel')?.addEventListener('click', close);
  modalRoot.querySelector('#sub-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'sub-backdrop') close();
  });
  modalRoot.querySelector('#sub-confirm')?.addEventListener('click', () => {
    close();
    actions.submitExam(false);
  });
}

export function renderExamView(container, actions) {
  const draft = state.draft;
  if (!draft) {
    actions.navigate('home');
    return;
  }
  const test = getActiveTest();
  const lang = state.settings.language;
  const t = getT(lang);
  const idx = Math.max(0, Math.min(test.questions.length - 1, draft.currentIndex || 0));
  const item = test.questions[idx];
  const sec = SECTION_MAP[item.section];
  const selected = draft.answers[item.id] || null;
  const isMarked = Boolean(draft.marked[item.id]);
  const rem = Math.max(0, Math.floor((draft.endTimeMs - Date.now()) / 1000));

  container.innerHTML = `
    <div class="exam-topbar">
      <div class="timer-pill ${rem <= 300 ? 'low' : ''}" id="exam-timer">
        ${ICONS.clock(16)} <span>${formatClock(rem)}</span>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="btn btn-outline btn-sm" id="btn-palette">
          ${ICONS.grid(15)} ${idx + 1}/${test.questions.length}
        </button>
        <button type="button" class="btn btn-danger btn-sm" id="btn-submit-top">
          ${escapeHtml(t.submitTest)}
        </button>
      </div>
    </div>

    <div class="watermark-tag">PROTECTED • ${escapeHtml(state.deviceId)}</div>

    <div class="sec-tabs" aria-label="Exam sections">
      ${SECTIONS.map((s) => {
        const firstIdx = test.questions.findIndex((q) => q.section === s.id);
        return `<button type="button" class="sec-tab ${item.section === s.id ? 'active' : ''}" data-sec-jump="${firstIdx}">
          ${escapeHtml(lang === 'hi' ? s.hi : s.en)} (${s.count})
        </button>`;
      }).join('')}
    </div>

    <div class="card">
      <div class="q-meta">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="badge badge-ok">Q${idx + 1}</span>
          <span class="badge badge-neutral">${escapeHtml(lang === 'hi' ? sec?.hi : sec?.en)}</span>
          <span class="small">${escapeHtml(item.topicTag)}</span>
        </div>
        <button type="button" class="btn btn-sm ${isMarked ? 'btn-review' : 'btn-outline'}" id="btn-mark-review">
          ${ICONS.flag(14)} ${escapeHtml(isMarked ? t.marked : t.markReview)}
        </button>
      </div>

      <div class="q-text">${escapeHtml(item.question[lang])}</div>

      <div class="opt-list">
        ${['A', 'B', 'C', 'D'].map((letter) => `
          <button type="button" class="opt-btn ${selected === letter ? 'selected' : ''}" data-opt="${letter}">
            <span class="opt-letter">${letter}</span>
            <span>${escapeHtml(item.options[letter][lang])}</span>
          </button>
        `).join('')}

        <button type="button" class="opt-btn opt-e ${selected === 'E' ? 'selected' : ''}" data-opt="E">
          <span class="opt-letter">E</span>
          <span><strong>${escapeHtml(t.optELabel)}</strong> <span class="small" style="display:block;">0 marks (avoids −1 blank penalty)</span></span>
        </button>
      </div>
    </div>

    <div class="exam-footer-bar">
      <button type="button" class="btn btn-outline" id="btn-prev" ${idx === 0 ? 'disabled' : ''}>
        ${ICONS.arrowLeft(16)} ${escapeHtml(t.prev)}
      </button>
      <button type="button" class="btn btn-outline" id="btn-clear" ${!selected ? 'disabled' : ''}>
        ${escapeHtml(t.clearChoice)}
      </button>
      ${
        idx < test.questions.length - 1
          ? `<button type="button" class="btn btn-primary" id="btn-next">${escapeHtml(t.next)} ${ICONS.arrowRight(16)}</button>`
          : `<button type="button" class="btn btn-primary" id="btn-submit-bottom">${escapeHtml(t.submitTest)}</button>`
      }
    </div>
  `;

  container.querySelector('#btn-palette')?.addEventListener('click', () => renderPaletteModal(test, draft, actions));
  container.querySelector('#btn-submit-top')?.addEventListener('click', () => openSubmitModal(test, draft, actions));
  container.querySelector('#btn-submit-bottom')?.addEventListener('click', () => openSubmitModal(test, draft, actions));
  container.querySelector('#btn-mark-review')?.addEventListener('click', () => actions.toggleMarkReview(item.id));
  container.querySelector('#btn-prev')?.addEventListener('click', () => actions.goToQuestion(idx - 1));
  container.querySelector('#btn-next')?.addEventListener('click', () => actions.goToQuestion(idx + 1));
  container.querySelector('#btn-clear')?.addEventListener('click', () => actions.selectOption(item.id, null));

  container.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', () => actions.selectOption(item.id, btn.getAttribute('data-opt')));
  });
  container.querySelectorAll('[data-sec-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-sec-jump'));
      if (target >= 0) actions.goToQuestion(target);
    });
  });
}
