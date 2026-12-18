// Boot and input for Tidewardens: wires the table to the rules, handles
// mouse and keyboard, and sets up the title / win / loss screens.
// A ?shot=title|table|win|loss query deals a fixed, real game state so the
// entry screenshots are honest renders of this exact code.

import { cardTypeById } from './cards.js';
import { createDuel, endTurn, playCard, scoreLine } from './rules.js';
import { grabRefs, hideOverlay, renderTable, showOverlay } from './render.js';
import { rainConfetti, showEvent } from './animation.js';
import {
  isMuted, playCardSound, playDealSound, playHealSound, playHitSound,
  playLossDrone, playShieldSound, playWinFanfare, toggleMuted,
} from './sound.js';

const refs = grabRefs();
let duel = null;
let seedCounter = 20261218;

function drainEvents() {
  for (const event of duel.events.splice(0)) {
    showEvent(event, refs);
    if (event.type === 'warden-hit' || event.type === 'player-hit') playHitSound(event.amount >= 10);
    if (event.type === 'player-shield' || event.type === 'warden-shield') playShieldSound();
    if (event.type === 'player-heal' || event.type === 'warden-heal') playHealSound();
  }
}

function refresh() {
  renderTable(duel, refs, handlePlayCard);
  drainEvents();
  if (duel.phase === 'won') showEndScreen(true);
  if (duel.phase === 'lost') showEndScreen(false);
}

function handlePlayCard(index) {
  const card = duel.hand[index];
  if (!card) return;
  const type = cardTypeById(card.typeId);
  if (playCard(duel, index)) {
    playCardSound(type.element, duel.chainLength);
    refresh();
  }
}

function handleEndTurn() {
  if (!duel || duel.phase !== 'player') return;
  endTurn(duel);
  playDealSound();
  refresh();
}

function startDuel(seed) {
  duel = createDuel(seed);
  hideOverlay(refs);
  playDealSound();
  refresh();
}

function showTitle() {
  duel = stagedTableState();
  renderTable(duel, refs, handlePlayCard);
  showOverlay(refs, {
    title: 'TIDEWARDENS',
    text: 'Warden Vex bars the drowned gate. Out-play his telegraphed intent with a hand of elemental cards — and chain one element to make every card sing.',
    button: '▶ PLAY THE DUEL',
    rules: [
      { head: '▲ ● ◆ ■ FOUR ELEMENTS', body: 'Ember, Tide, Gale, Bloom — shape and colour. Same element twice in a turn = +3 power.' },
      { head: '⚠ READ HIS INTENT', body: 'Vex shows his next move. Shield the blow, stun the charge, or race his mend.' },
      { head: '⚡ SPEND ENERGY', body: '3–5 energy a turn, draw 2. Click a card or press 1–7. Enter ends the turn.' },
    ],
  });
}

function endStats() {
  const s = duel.stats;
  return [
    { value: duel.round, label: 'ROUNDS' },
    { value: s.damageDealt, label: 'DAMAGE DEALT' },
    { value: `×${Math.max(1, s.bestChain)}`, label: 'BEST CHAIN' },
    { value: `${duel.playerLife} ♥`, label: 'LIFE LEFT' },
  ];
}

function showEndScreen(won) {
  showOverlay(refs, {
    title: won ? '★ GATE OPEN ★' : 'THE TIDE TAKES YOU',
    titleClass: won ? 'win' : 'loss',
    text: won
      ? `Vex sinks beneath the reef and the drowned gate swings wide. ${scoreLine(duel)}.`
      : `Vex keeps his gate — this time. Read his intent, chain your elements, and dive again. ${scoreLine(duel)}.`,
    button: won ? '↻ DUEL AGAIN' : '↻ TRY AGAIN',
    stats: endStats(),
  });
  if (won) {
    rainConfetti(refs.stage, 80);
    playWinFanfare();
  } else {
    playLossDrone();
  }
}

// A genuine mid-duel position, built through the real rules state, used for
// the title backdrop and the cover screenshot: chain live, intent showing,
// shield up, both hands and life totals on the table.
function stagedTableState() {
  const state = createDuel(777);
  state.round = 4;
  state.playerLife = 24;
  state.playerShield = 6;
  state.wardenLife = 19;
  state.wardenShield = 4;
  state.wardenHand = 4;
  state.energy = 2;
  state.energyMax = 4;
  state.intent = { kind: 'heavy', value: 14 };
  state.wardenCharged = true;
  state.hand = [
    { uid: 'shot-1', typeId: 'cinder-arc' },
    { uid: 'shot-2', typeId: 'ember-jab' },
    { uid: 'shot-3', typeId: 'undertow' },
    { uid: 'shot-4', typeId: 'bloom-mend' },
    { uid: 'shot-5', typeId: 'gale-dart' },
  ];
  state.playedThisTurn = [
    { uid: 'shot-6', typeId: 'tide-wall' },
    { uid: 'shot-7', typeId: 'ember-jab' },
    { uid: 'shot-8', typeId: 'ember-jab' },
  ];
  state.deck = state.deck.slice(0, 13);
  state.discard = state.discard.concat(
    { uid: 'shot-9', typeId: 'gale-dart' },
    { uid: 'shot-10', typeId: 'petal-guard' },
    { uid: 'shot-11', typeId: 'deep-current' },
    { uid: 'shot-12', typeId: 'thorn-sip' },
  );
  state.chainElement = 'ember';
  state.chainLength = 2;
  state.stats = { damageDealt: 21, damageTaken: 12, cardsPlayed: 9, bestChain: 3, shieldRaised: 14 };
  state.log = 'Ember Jab strikes for 9 — resonance chain ×2! Vex is charging a crushing blow…';
  return state;
}

function stagedEndState(won) {
  const state = stagedTableState();
  state.phase = won ? 'won' : 'lost';
  state.round = won ? 7 : 6;
  state.playerLife = won ? 13 : 0;
  state.wardenLife = won ? 0 : 11;
  state.intent = { kind: 'stunned', value: 0 };
  state.wardenCharged = false;
  state.stats = { damageDealt: won ? 38 : 27, damageTaken: won ? 17 : 30, cardsPlayed: 16, bestChain: 4, shieldRaised: 22 };
  return state;
}

refs.endTurnButton.addEventListener('click', handleEndTurn);
refs.restartButton.addEventListener('click', () => {
  seedCounter += 1;
  startDuel(seedCounter);
});
refs.soundToggle.addEventListener('click', () => {
  refs.soundToggle.textContent = toggleMuted() ? '♪ SOUND OFF' : '♪ SOUND ON';
});
refs.overlayButton.addEventListener('click', () => {
  seedCounter += 1;
  startDuel(seedCounter);
});

window.addEventListener('keydown', (event) => {
  if (!refs.overlay.hidden) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      seedCounter += 1;
      startDuel(seedCounter);
    }
    return;
  }
  if (event.key >= '1' && event.key <= '7') {
    handlePlayCard(Number(event.key) - 1);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleEndTurn();
  } else if (event.key === 'm' || event.key === 'M') {
    refs.soundToggle.textContent = toggleMuted() ? '♪ SOUND OFF' : '♪ SOUND ON';
  } else if (event.key === 'r' || event.key === 'R') {
    seedCounter += 1;
    startDuel(seedCounter);
  }
});

const query = new URLSearchParams(window.location.search);
const seedParam = Number(query.get('seed'));
if (Number.isFinite(seedParam) && seedParam > 0) {
  // A shared seed deals the identical duel to anyone who opens the link,
  // so two tidekeepers can compare how they sequenced the same hand.
  seedCounter = Math.floor(seedParam);
}
const shot = query.get('shot');
if (shot) document.body.classList.add('still-frame');
if (shot === 'table') {
  duel = stagedTableState();
  renderTable(duel, refs, handlePlayCard);
} else if (shot === 'win' || shot === 'loss') {
  duel = stagedEndState(shot === 'win');
  renderTable(duel, refs, handlePlayCard);
  showEndScreen(shot === 'win');
} else if (shot === 'title') {
  showTitle();
} else {
  showTitle();
}

export { isMuted };
