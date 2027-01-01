import { MOCK_TEST_01 } from './mockTest01.js';
import { MOCK_TEST_02 } from './mockTest02.js';

export const MOCK_TESTS = [MOCK_TEST_01, MOCK_TEST_02];
export const TOTAL_BANK_QUESTIONS = MOCK_TESTS.reduce((sum, t) => sum + t.questions.length, 0);
