// Warden Vex: a readable opponent. He always telegraphs his next move as an
// intent, so every turn is a decision: race him, shield, heal, or stun him.

export const WARDEN_NAME = 'Warden Vex';

const INTENT_KINDS = {
  attack: { verb: 'Attack', hint: 'Raise shield or stun him' },
  heavy:  { verb: 'Crushing Blow', hint: 'Big hit — shield up or stun!' },
  guard:  { verb: 'Guard', hint: 'He shields — burst through or build up' },
  mend:   { verb: 'Mend', hint: 'He heals — press the attack' },
  charge: { verb: 'Charging…', hint: 'Next turn hurts. Stun or race him' },
  stunned:{ verb: 'Stunned', hint: 'His intent is cancelled' },
};

export function intentHeadline(intent) {
  if (!intent) return '—';
  const kind = INTENT_KINDS[intent.kind];
  if (intent.kind === 'charge' || intent.kind === 'stunned') return kind.verb;
  return `${kind.verb} ${intent.value}`;
}

export function intentHint(intent) {
  if (!intent) return '';
  return INTENT_KINDS[intent.kind].hint;
}

// Decide the intent Vex shows during the player's turn. Later rounds hit
// harder, a wounded Vex mends, and a charged Vex always cashes in.
export function chooseIntent(state, rng) {
  const round = state.round;
  if (state.wardenCharged) {
    return { kind: 'heavy', value: 13 + Math.min(6, round) };
  }
  const wounded = state.wardenLife <= state.wardenMaxLife * 0.38;
  const roll = rng();
  if (wounded && roll < 0.34) {
    return { kind: 'mend', value: 7 + Math.min(4, round) };
  }
  if (roll < 0.52) {
    return { kind: 'attack', value: 6 + Math.min(6, Math.floor(round * 0.8)) + Math.floor(rng() * 3) };
  }
  if (roll < 0.72) {
    return { kind: 'guard', value: 8 + Math.min(5, round) };
  }
  if (roll < 0.88) {
    return { kind: 'charge', value: 0 };
  }
  return { kind: 'attack', value: 8 + Math.min(6, round) };
}

// Vex keeps a visible hand of card backs; it refills as he acts, so its size
// tells the player how busy he has been.
export function wardenHandSizeAfterActing(state) {
  if (state.intent && state.intent.kind === 'stunned') return state.wardenHand;
  return Math.max(2, Math.min(6, state.wardenHand - 1 + (state.round % 2 === 0 ? 2 : 1)));
}
