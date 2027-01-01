import { MOCK_TESTS, TOTAL_BANK_QUESTIONS } from '../js/data/mockTests.js';
import { SECTIONS } from '../js/data/sections.js';

let hasError = false;
const globalIds = new Set();

for (const test of MOCK_TESTS) {
  const counts = Object.fromEntries(SECTIONS.map((s) => [s.id, 0]));
  for (const q of test.questions) {
    if (globalIds.has(q.id)) {
      console.error(`[FAIL] Duplicate global ID ${q.id} in ${test.id}`);
      hasError = true;
    }
    globalIds.add(q.id);
    if (q.section in counts) counts[q.section] += 1;
    else {
      console.error(`[FAIL] Unknown section ${q.section} on ${q.id}`);
      hasError = true;
    }
  }
  console.log(`Validated ${test.id}: ${test.questions.length} questions`, counts);
}
if (hasError) process.exit(1);
console.log(`Question bank validation PASSED. Total questions across ${MOCK_TESTS.length} mock test(s): ${TOTAL_BANK_QUESTIONS}`);
