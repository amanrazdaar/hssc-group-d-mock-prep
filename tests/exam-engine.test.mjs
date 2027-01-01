import assert from 'node:assert/strict';
import test from 'node:test';
import { MOCK_TESTS, TOTAL_BANK_QUESTIONS } from '../js/data/mockTests.js';
import { MOCK_TEST_01 } from '../js/data/mockTest01.js';
import { SECTIONS } from '../js/data/sections.js';
import { evaluateAttempt, aggregateWeakTopics } from '../js/engine/examEngine.js';
import { isValidKeyFormat, verifyAndBindKey, LICENSE_CONFIG } from '../js/engine/licenseEngine.js';

test('All mock tests have exact 100 questions, official 7-section counts, and unique global IDs', () => {
  assert.equal(TOTAL_BANK_QUESTIONS, MOCK_TESTS.length * 100);
  const globalIds = new Set();

  for (const mockTest of MOCK_TESTS) {
    assert.equal(mockTest.questions.length, 100, `${mockTest.id} should have 100 questions`);
    const counts = Object.fromEntries(SECTIONS.map((s) => [s.id, 0]));

    for (const q of mockTest.questions) {
      assert.ok(!globalIds.has(q.id), `Duplicate ID across bank: ${q.id}`);
      globalIds.add(q.id);
      assert.ok(q.section in counts, `Unknown section: ${q.section}`);
      counts[q.section] += 1;
      assert.ok(q.question.en && q.question.hi, `Missing bilingual question for ${q.id}`);
      assert.ok(['A', 'B', 'C', 'D'].includes(q.correctOption), `Invalid answer for ${q.id}`);
      assert.ok(q.explanation.en && q.explanation.hi, `Missing bilingual explanation for ${q.id}`);
      for (const k of ['A', 'B', 'C', 'D']) {
        assert.ok(q.options[k]?.en && q.options[k]?.hi, `Missing option ${k} for ${q.id}`);
      }
    }

    for (const s of SECTIONS) {
      assert.equal(counts[s.id], s.count, `${mockTest.id} section ${s.id} count mismatch`);
    }
  }
});

test('5th-bubble scoring: +1 correct, 0 wrong, 0 Option E, -1 blank', () => {
  const miniTest = {
    id: 'mini',
    totalMarks: 4,
    durationMinutes: 10,
    questions: MOCK_TEST_01.questions.slice(0, 4),
  };
  const [q1, q2, q3, q4] = miniTest.questions;
  const wrongOpt = q2.correctOption === 'A' ? 'B' : 'A';

  const report = evaluateAttempt({
    test: miniTest,
    answers: {
      [q1.id]: q1.correctOption, // +1
      [q2.id]: wrongOpt,         // 0
      [q3.id]: 'E',              // 0
      // q4 left blank           // -1
    },
    timings: { [q2.id]: 120 },
    totalTimeSec: 180,
    category: 'general',
  });

  assert.equal(report.correct, 1);
  assert.equal(report.wrong, 1);
  assert.equal(report.optE, 1);
  assert.equal(report.blank, 1);
  assert.equal(report.blankPenalty, 1);
  assert.equal(report.score, 0);
  assert.equal(report.accuracy, 50);
  assert.equal(report.qualified, false);
  assert.equal(report.excessTimeFlags.length, 1);
});

test('General (50%) vs Reserved (40%) qualifying thresholds', () => {
  const answers = {};
  MOCK_TEST_01.questions.forEach((q, idx) => {
    if (idx < 45) answers[q.id] = q.correctOption;
    else answers[q.id] = 'E';
  });

  const gen = evaluateAttempt({ test: MOCK_TEST_01, answers, category: 'general' });
  const res = evaluateAttempt({ test: MOCK_TEST_01, answers, category: 'reserved' });

  assert.equal(gen.score, 45);
  assert.equal(gen.qualified, false);
  assert.equal(res.qualified, true);
});

test('Weak topic aggregation combines across attempts', () => {
  const mini = { id: 'mini', totalMarks: 2, durationMinutes: 5, questions: MOCK_TEST_01.questions.slice(0, 2) };
  const wrong0 = mini.questions[0].correctOption === 'A' ? 'B' : 'A';
  const r = evaluateAttempt({
    test: mini,
    answers: { [mini.questions[0].id]: wrong0, [mini.questions[1].id]: mini.questions[1].correctOption },
  });
  const agg = aggregateWeakTopics([{ report: r }, { report: r }]);
  assert.ok(agg.length >= 2);
  assert.equal(agg[0].wrong, 2);
});

test('License key format and demo verification', async () => {
  assert.equal(isValidKeyFormat('HSSC-2026-DEMO'), true);
  assert.equal(isValidKeyFormat('INVALID'), false);
  const res = await verifyAndBindKey(LICENSE_CONFIG.DEMO_KEY, 'AND-TEST-1234');
  assert.equal(res.ok, true);
  assert.equal(res.mode, 'demo');
});
