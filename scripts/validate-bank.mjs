import { MOCK_TESTS } from '../js/data/mockTest01.js';
import { SECTIONS } from '../js/data/sections.js';

let hasError = false;
for (const test of MOCK_TESTS) {
  const counts = Object.fromEntries(SECTIONS.map((s) => [s.id, 0]));
  const seen = new Set();
  for (const q of test.questions) {
    if (seen.has(q.id)) {
      console.error(`[FAIL] Duplicate ID ${q.id} in ${test.id}`);
      hasError = true;
    }
    seen.add(q.id);
    if (q.section in counts) counts[q.section] += 1;
    else {
      console.error(`[FAIL] Unknown section ${q.section} on ${q.id}`);
      hasError = true;
    }
  }
  console.log(`Validated ${test.id}: ${test.questions.length} questions`, counts);
}
if (hasError) process.exit(1);
console.log('Question bank validation PASSED.');
