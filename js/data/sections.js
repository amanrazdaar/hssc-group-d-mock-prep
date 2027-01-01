// Official Haryana CET Group D 7-Section Blueprint (Total: 100 Qs, 100 Marks, 105 Min)
export const EXAM_DURATION_SECONDS = 105 * 60;
export const TOTAL_QUESTIONS = 100;

export const SECTIONS = [
  { id: 'haryana_gk', count: 25, en: 'Haryana GK', hi: 'हरियाणा GK' },
  { id: 'ga', count: 15, en: 'General Awareness', hi: 'सामान्य जागरूकता' },
  { id: 'science', count: 15, en: 'General Science', hi: 'सामान्य विज्ञान' },
  { id: 'maths', count: 15, en: 'Quantitative Ability', hi: 'गणित' },
  { id: 'reasoning', count: 10, en: 'Reasoning', hi: 'तर्कशक्ति' },
  { id: 'hindi', count: 10, en: 'Hindi', hi: 'हिन्दी' },
  { id: 'english', count: 10, en: 'English', hi: 'अंग्रेज़ी' },
];

export const SECTION_MAP = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
