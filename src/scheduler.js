/** Simple, transparent spaced-repetition scheduler used by Sural. */
export function isCardDue(card, now = Date.now()) {
  if (!card || card.known) return false;
  return !Number.isFinite(Number(card.dueAt)) || Number(card.dueAt) <= now;
}

export function getDueCards(cards = [], now = Date.now()) {
  return cards.filter(card => isCardDue(card, now));
}

/**
 * Return a new review state for a card.
 * Again: 10 minutes; Hard: ~1 day; Good: 1, 3, then 2.1x; Easy: 4 then 2.5x.
 * This is a deliberately small, explainable MVP scheduler, not FSRS.
 */
export function scheduleCardReview(card, rating, now = Date.now()) {
  if (!card || !['again', 'hard', 'good', 'easy'].includes(rating)) {
    throw new TypeError('A card and a valid rating are required.');
  }
  const previous = Math.max(0, Number(card.intervalDays) || 0);
  const repetitions = Math.max(0, Number(card.repetitions) || 0);
  let intervalDays = previous;
  let dueAt;
  let nextRepetitions = repetitions;
  let lapses = Math.max(0, Number(card.lapses) || 0);

  if (rating === 'again') {
    intervalDays = 0;
    nextRepetitions = 0;
    lapses += 1;
    dueAt = now + 10 * 60 * 1000;
  } else {
    if (rating === 'hard') intervalDays = Math.max(1, Math.round((previous || 1) * 1.2));
    if (rating === 'good') intervalDays = previous === 0 ? 1 : previous === 1 ? 3 : Math.max(4, Math.round(previous * 2.1));
    if (rating === 'easy') intervalDays = previous === 0 ? 4 : Math.max(6, Math.round(previous * 2.5));
    nextRepetitions += 1;
    dueAt = now + intervalDays * 24 * 60 * 60 * 1000;
  }

  return {
    intervalDays,
    repetitions: nextRepetitions,
    lapses,
    dueAt,
    known: false,
    reviewCount: Math.max(0, Number(card.reviewCount) || 0) + 1,
    lastReviewedAt: now,
  };
}
