// Duel rules for Tidewardens. Pure state transitions, no DOM: the same code
// runs in the browser and in headless play-tests.
//
// The combo heart of the game is the RESONANCE CHAIN: playing a card whose
// element matches the previous card you played this turn adds +3 power to it
// (damage, shield or healing) and grows the chain. A different element
// restarts the chain at one. Sequencing a hand is the decision every turn.

import { buildDeck, cardTypeById, seededRng, shuffleInPlace } from './cards.js';
import { chooseIntent, wardenHandSizeAfterActing } from './opponent.js';

export const PLAYER_MAX_LIFE = 30;
export const WARDEN_MAX_LIFE = 34;
export const HAND_LIMIT = 7;
export const CHAIN_BONUS = 3;

export function createDuel(seed) {
  const rng = seededRng(seed);
  const state = {
    seed,
    rng,
    phase: 'player', // 'player' | 'won' | 'lost'
    round: 1,
    playerLife: PLAYER_MAX_LIFE,
    playerMaxLife: PLAYER_MAX_LIFE,
    playerShield: 0,
    wardenLife: WARDEN_MAX_LIFE,
    wardenMaxLife: WARDEN_MAX_LIFE,
    wardenShield: 0,
    wardenCharged: false,
    wardenHand: 4,
    energy: 3,
    energyMax: 3,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    playedThisTurn: [],
    chainElement: null,
    chainLength: 0,
    intent: null,
    log: 'Vex bars the drowned gate. Play cards, then end your turn.',
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, bestChain: 0, shieldRaised: 0 },
    events: [],
  };
  drawCards(state, 5);
  state.intent = chooseIntent(state, rng);
  return state;
}

export function drawCards(state, count) {
  for (let drawn = 0; drawn < count; drawn += 1) {
    if (state.hand.length >= HAND_LIMIT) return;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffleInPlace(state.discard.splice(0), state.rng);
      state.log = 'Your discard swirls back into the deck.';
    }
    state.hand.push(state.deck.pop());
  }
}

// Power a card will have if played right now, chain bonus included.
export function previewPower(state, card) {
  const type = cardTypeById(card.typeId);
  const chained = state.chainElement === type.element && state.chainLength > 0;
  return { value: type.value + (chained ? CHAIN_BONUS : 0), chained };
}

export function canPlay(state, card) {
  if (state.phase !== 'player') return false;
  return cardTypeById(card.typeId).cost <= state.energy;
}

function hurtWarden(state, amount) {
  const blocked = Math.min(state.wardenShield, amount);
  state.wardenShield -= blocked;
  const through = amount - blocked;
  state.wardenLife = Math.max(0, state.wardenLife - through);
  state.stats.damageDealt += through;
  state.events.push({ type: 'warden-hit', amount: through, blocked });
  if (state.wardenLife <= 0) state.phase = 'won';
  return through;
}

function hurtPlayer(state, amount) {
  const blocked = Math.min(state.playerShield, amount);
  state.playerShield -= blocked;
  const through = amount - blocked;
  state.playerLife = Math.max(0, state.playerLife - through);
  state.stats.damageTaken += through;
  state.events.push({ type: 'player-hit', amount: through, blocked });
  if (state.playerLife <= 0) state.phase = 'lost';
  return through;
}

// Play the hand card at index. Returns true when the play was legal.
export function playCard(state, index) {
  const card = state.hand[index];
  if (!card || !canPlay(state, card)) return false;
  const type = cardTypeById(card.typeId);
  const { value, chained } = previewPower(state, card);
  state.energy -= type.cost;
  state.hand.splice(index, 1);
  state.playedThisTurn.push(card);
  state.stats.cardsPlayed += 1;
  if (chained) {
    state.chainLength += 1;
  } else {
    state.chainElement = type.element;
    state.chainLength = 1;
  }
  state.stats.bestChain = Math.max(state.stats.bestChain, state.chainLength);
  const chainNote = chained ? ` Resonance chain ×${state.chainLength} (+${CHAIN_BONUS})!` : '';

  if (type.kind === 'strike') {
    const dealt = hurtWarden(state, value);
    state.log = `${type.name} strikes for ${value}${dealt < value ? ` (${value - dealt} shielded)` : ''}.${chainNote}`;
  } else if (type.kind === 'guard' || type.kind === 'ward') {
    state.playerShield += value;
    state.stats.shieldRaised += value;
    state.events.push({ type: 'player-shield', amount: value });
    if (type.kind === 'ward') drawCards(state, 1);
    state.log = `${type.name} raises ${value} shield.${chainNote}`;
  } else if (type.kind === 'mend') {
    const healed = Math.min(state.playerMaxLife - state.playerLife, value);
    state.playerLife += healed;
    state.events.push({ type: 'player-heal', amount: healed });
    state.log = `${type.name} mends ${healed} life.${chainNote}`;
  } else if (type.kind === 'draw') {
    drawCards(state, value);
    state.log = `${type.name}: draw ${value}. Plan the chain.${chainNote}`;
  } else if (type.kind === 'surge') {
    state.energy += value;
    state.events.push({ type: 'energy', amount: value });
    state.log = `${type.name}: +${value} energy. Keep the chain going!${chainNote}`;
  } else if (type.kind === 'stun') {
    hurtWarden(state, value);
    if (state.phase === 'player') {
      state.intent = { kind: 'stunned', value: 0 };
      state.wardenCharged = false;
    }
    state.log = `${type.name} drags Vex under — his intent is cancelled!${chainNote}`;
  } else if (type.kind === 'drain') {
    hurtWarden(state, value);
    const healed = Math.min(state.playerMaxLife - state.playerLife, 4 + (chained ? CHAIN_BONUS : 0));
    state.playerLife += healed;
    state.events.push({ type: 'player-heal', amount: healed });
    state.log = `${type.name} deals ${value} and sips back ${healed} life.${chainNote}`;
  }
  if (state.phase === 'won') {
    state.log = 'Vex sinks beneath the reef. The gate is yours!';
  }
  return true;
}

// End the player's turn: Vex performs his telegraphed intent, then a new
// round begins with fresh energy, two drawn cards and a new intent.
export function endTurn(state) {
  if (state.phase !== 'player') return false;
  state.discard.push(...state.playedThisTurn.splice(0));
  state.chainElement = null;
  state.chainLength = 0;
  const intent = state.intent;
  state.wardenHand = wardenHandSizeAfterActing(state);

  if (intent.kind === 'attack' || intent.kind === 'heavy') {
    const dealt = hurtPlayer(state, intent.value);
    state.wardenCharged = false;
    state.log = dealt > 0
      ? `Vex hits you for ${dealt}${dealt < intent.value ? ` (${intent.value - dealt} shielded)` : ''}.`
      : `Your shield swallows Vex’s ${intent.value} whole. Beautiful.`;
  } else if (intent.kind === 'guard') {
    state.wardenShield += intent.value;
    state.events.push({ type: 'warden-shield', amount: intent.value });
    state.log = `Vex armours himself with ${intent.value} shield.`;
  } else if (intent.kind === 'mend') {
    const healed = Math.min(state.wardenMaxLife - state.wardenLife, intent.value);
    state.wardenLife += healed;
    state.events.push({ type: 'warden-heal', amount: healed });
    state.log = `Vex mends ${healed} life. Don’t let him breathe.`;
  } else if (intent.kind === 'charge') {
    state.wardenCharged = true;
    state.events.push({ type: 'warden-charge', amount: 0 });
    state.log = 'Vex is charging a crushing blow. Shield, stun, or finish him!';
  } else if (intent.kind === 'stunned') {
    state.log = 'Vex surfaces, sputtering. You bought a free turn.';
  }
  if (state.phase !== 'player') return true;

  state.round += 1;
  state.energyMax = Math.min(5, 3 + Math.floor((state.round - 1) / 3));
  state.energy = state.energyMax;
  drawCards(state, 2);
  state.intent = chooseIntent(state, state.rng);
  return true;
}

export function scoreLine(state) {
  const s = state.stats;
  return `Round ${state.round} · ${s.damageDealt} damage dealt · best chain ×${Math.max(1, s.bestChain)}`;
}
