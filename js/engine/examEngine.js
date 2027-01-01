import { SECTIONS, SECTION_MAP, EXAM_DURATION_SECONDS } from '../data/sections.js';

export const QUALIFY_THRESHOLD = {
  general: 50,
  reserved: 40,
};

export const EXCESS_TIME_SECONDS = 90;

/**
 * Evaluates a mock test attempt using the authentic Haryana CET Group D 5th-bubble rule:
 * - Correct (A–D): +1 mark
 * - Wrong (A–D): 0 marks
 * - Option E ("Not Attempted"): 0 marks
 * - Left completely blank (no option selected): -1 mark penalty
 */
export function evaluateAttempt({
  test,
  answers = {},
  marked = {},
  timings = {},
  totalTimeSec = 0,
  category = 'general',
}) {
  const questions = test.questions || [];
  let correct = 0;
  let wrong = 0;
  let optE = 0;
  let blank = 0;

  const sectionBuckets = Object.fromEntries(
    SECTIONS.map((s) => [
      s.id,
      {
        id: s.id,
        en: s.en,
        hi: s.hi,
        total: 0,
        attempted: 0,
        correct: 0,
        wrong: 0,
        optE: 0,
        blank: 0,
        score: 0,
        timeSec: 0,
      },
    ])
  );

  const topicBuckets = {};
  const excessTimeFlags = [];
  const itemResults = [];

  for (const item of questions) {
    const choice = answers[item.id] || null;
    const spent = Math.max(0, Math.round(timings[item.id] || 0));
    const isMarked = Boolean(marked[item.id]);

    const sec = sectionBuckets[item.section];
    if (sec) {
      sec.total += 1;
      sec.timeSec += spent;
    }

    const topicKey = `${item.section}::${item.topicTag}`;
    if (!topicBuckets[topicKey]) {
      topicBuckets[topicKey] = {
        key: topicKey,
        sectionId: item.section,
        sectionEn: SECTION_MAP[item.section]?.en || item.section,
        sectionHi: SECTION_MAP[item.section]?.hi || item.section,
        topicTag: item.topicTag,
        total: 0,
        attempted: 0,
        correct: 0,
        wrong: 0,
        skippedOrBlank: 0,
      };
    }
    const tb = topicBuckets[topicKey];
    tb.total += 1;

    let status = 'blank';
    let marks = -1;

    if (choice === 'E') {
      status = 'opt_e';
      marks = 0;
      optE += 1;
      if (sec) sec.optE += 1;
      tb.skippedOrBlank += 1;
    } else if (!choice) {
      status = 'blank';
      marks = -1;
      blank += 1;
      if (sec) {
        sec.blank += 1;
        sec.score -= 1;
      }
      tb.skippedOrBlank += 1;
    } else if (choice === item.correctOption) {
      status = 'correct';
      marks = 1;
      correct += 1;
      if (sec) {
        sec.attempted += 1;
        sec.correct += 1;
        sec.score += 1;
      }
      tb.attempted += 1;
      tb.correct += 1;
    } else {
      status = 'wrong';
      marks = 0;
      wrong += 1;
      if (sec) {
        sec.attempted += 1;
        sec.wrong += 1;
      }
      tb.attempted += 1;
      tb.wrong += 1;
    }

    if (status === 'wrong' && spent >= EXCESS_TIME_SECONDS) {
      excessTimeFlags.push({
        id: item.id,
        section: item.section,
        topicTag: item.topicTag,
        timeSec: spent,
        userChoice: choice,
        correctOption: item.correctOption,
      });
    }

    itemResults.push({
      id: item.id,
      section: item.section,
      topicTag: item.topicTag,
      userChoice: choice,
      correctOption: item.correctOption,
      status,
      marks,
      timeSec: spent,
      marked: isMarked,
    });
  }

  const totalMarks = test.totalMarks || questions.length || 100;
  const blankPenalty = blank;
  const rawScore = correct - blankPenalty;
  const percentage = totalMarks > 0 ? Math.round((rawScore / totalMarks) * 1000) / 10 : 0;
  const attemptedCount = correct + wrong;
  const accuracy = attemptedCount > 0 ? Math.round((correct / attemptedCount) * 1000) / 10 : 0;
  const threshold = QUALIFY_THRESHOLD[category] ?? QUALIFY_THRESHOLD.general;
  const qualified = percentage >= threshold;
  const avgSecPerQ = questions.length > 0 ? Math.round(totalTimeSec / questions.length) : 0;

  const sectionBreakdown = SECTIONS.map((s) => {
    const b = sectionBuckets[s.id];
    const acc = b.attempted > 0 ? Math.round((b.correct / b.attempted) * 1000) / 10 : 0;
    return { ...b, accuracy: acc };
  });

  const topicStats = Object.values(topicBuckets)
    .map((t) => {
      const acc = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0;
      const weaknessScore = (t.wrong * 2) + (t.skippedOrBlank * 1.5) - (t.correct * 0.4);
      return { ...t, accuracy: acc, weaknessScore };
    })
    .sort((a, b) => b.weaknessScore - a.weaknessScore || a.accuracy - b.accuracy);

  const weakTopics = topicStats.filter((t) => t.wrong > 0 || t.skippedOrBlank > 0).slice(0, 3);

  return {
    totalQuestions: questions.length,
    totalMarks,
    score: rawScore,
    correct,
    wrong,
    optE,
    blank,
    blankPenalty,
    attempted: attemptedCount,
    accuracy,
    percentage,
    category,
    threshold,
    qualified,
    totalTimeSec,
    durationSec: (test.durationMinutes || 105) * 60 || EXAM_DURATION_SECONDS,
    avgSecPerQ,
    sectionBreakdown,
    weakTopics,
    topicStats,
    excessTimeFlags,
    itemResults,
  };
}

export function aggregateWeakTopics(attempts = []) {
  const map = {};
  for (const att of attempts) {
    const list = att.report?.topicStats || [];
    for (const t of list) {
      if (!map[t.key]) {
        map[t.key] = {
          key: t.key,
          sectionId: t.sectionId,
          sectionEn: t.sectionEn,
          sectionHi: t.sectionHi,
          topicTag: t.topicTag,
          total: 0,
          attempted: 0,
          correct: 0,
          wrong: 0,
          skippedOrBlank: 0,
        };
      }
      const m = map[t.key];
      m.total += t.total;
      m.attempted += t.attempted;
      m.correct += t.correct;
      m.wrong += t.wrong;
      m.skippedOrBlank += t.skippedOrBlank;
    }
  }

  return Object.values(map)
    .map((m) => ({
      ...m,
      accuracy: m.attempted > 0 ? Math.round((m.correct / m.attempted) * 100) : 0,
      weaknessScore: (m.wrong * 2) + (m.skippedOrBlank * 1.5) - (m.correct * 0.4),
    }))
    .sort((a, b) => b.weaknessScore - a.weaknessScore || a.accuracy - b.accuracy);
}
