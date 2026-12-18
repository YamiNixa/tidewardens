// Rendering the duel table: fighter panels, intent, played cards, your hand.
// Pure presentation — every number comes from the rules state.

import { ELEMENTS, cardTypeById, kindLabel } from './cards.js';
import { intentHeadline, intentHint } from './opponent.js';
import { canPlay, previewPower } from './rules.js';

export function grabRefs() {
  const byId = (id) => document.getElementById(id);
  return {
    stage: byId('stage'),
    roundNumber: byId('round-number'),
    wardenPortrait: byId('warden-portrait'),
    wardenLifeFill: byId('warden-life-fill'),
    wardenLifeText: byId('warden-life-text'),
    wardenBadges: byId('warden-badges'),
    intentMain: byId('intent-main'),
    intentHint: byId('intent-hint'),
    wardenHand: byId('warden-hand'),
    wardenPiles: byId('warden-piles'),
    playedRow: byId('played-row'),
    chainMeter: byId('chain-meter'),
    duelLog: byId('duel-log'),
    floatLayer: byId('float-layer'),
    playerInfo: byId('player-info'),
    playerLifeFill: byId('player-life-fill'),
    playerLifeText: byId('player-life-text'),
    playerBadges: byId('player-badges'),
    energyRow: byId('energy-row'),
    playerPiles: byId('player-piles'),
    playerHand: byId('player-hand'),
    endTurnButton: byId('end-turn'),
    soundToggle: byId('sound-toggle'),
    restartButton: byId('restart-button'),
    overlay: byId('overlay'),
    overlayTitle: byId('overlay-title'),
    overlayText: byId('overlay-text'),
    overlayRules: byId('overlay-rules'),
    overlayStats: byId('overlay-stats'),
    overlayButton: byId('overlay-button'),
  };
}

function badge(text, className) {
  const chip = document.createElement('span');
  chip.className = `badge ${className}`;
  chip.textContent = text;
  return chip;
}

function lifeBar(fill, text, life, maxLife) {
  fill.style.width = `${Math.max(0, (life / maxLife) * 100)}%`;
  text.textContent = `♥ ${life} / ${maxLife}`;
}

// One card face. `power` is the value it will have if played now, so a
// chained card visibly shows its boosted number before you commit.
export function cardFace(card, options) {
  const type = cardTypeById(card.typeId);
  const element = ELEMENTS[type.element];
  const face = document.createElement(options.asButton ? 'button' : 'div');
  face.className = `card ${type.element}${options.played ? ' played-card snap-in' : ''}`;
  if (options.asButton) face.type = 'button';
  const valueShown = options.power !== undefined ? options.power : type.value;
  const boosted = valueShown > type.value;
  face.innerHTML = `
    <span class="cost" title="Energy cost">${type.cost}</span>
    ${options.keyHint ? `<span class="key-hint">[${options.keyHint}]</span>` : ''}
    <div class="suit-glyph">${element.glyph}</div>
    <div class="card-name">${type.name}</div>
    <div class="card-kind">${element.label} · ${kindLabel(type.kind)}</div>
    <div class="card-text">${type.text}</div>
    <div class="card-value">${valueShown}${boosted ? '✦' : ''}</div>`;
  face.title = `${type.name} (${element.colourName}) — ${type.text}`;
  return face;
}

function renderWarden(state, refs) {
  lifeBar(refs.wardenLifeFill, refs.wardenLifeText, state.wardenLife, state.wardenMaxLife);
  refs.wardenBadges.replaceChildren();
  if (state.wardenShield > 0) refs.wardenBadges.appendChild(badge(`🛡 SHIELD ${state.wardenShield}`, 'shield'));
  if (state.wardenCharged) refs.wardenBadges.appendChild(badge('⚡ CHARGED', 'charge'));
  if (state.intent && state.intent.kind === 'stunned') refs.wardenBadges.appendChild(badge('💫 STUNNED', 'stun'));
  refs.intentMain.textContent = intentHeadline(state.intent);
  refs.intentHint.textContent = intentHint(state.intent);
  refs.wardenHand.replaceChildren();
  for (let i = 0; i < state.wardenHand; i += 1) {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '♆';
    refs.wardenHand.appendChild(back);
  }
  refs.wardenPiles.innerHTML = `VEX HAND <b>${state.wardenHand}</b><br>SHIELD <b>${state.wardenShield}</b>`;
}

function renderArena(state, refs) {
  refs.playedRow.replaceChildren();
  if (state.playedThisTurn.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'played-empty';
    empty.textContent = '— cards you play land here —';
    refs.playedRow.appendChild(empty);
  } else {
    for (const card of state.playedThisTurn) {
      refs.playedRow.appendChild(cardFace(card, { played: true }));
    }
  }
  if (state.chainLength > 0) {
    const element = ELEMENTS[state.chainElement];
    refs.chainMeter.textContent =
      `${element.glyph} RESONANCE CHAIN ×${state.chainLength} — next ${element.label} card gains +3 ✦`;
  } else {
    refs.chainMeter.textContent = 'Play two cards of one element in a row to start a resonance chain (+3)';
  }
  refs.duelLog.textContent = state.log;
}

function renderPlayer(state, refs, onPlayCard) {
  lifeBar(refs.playerLifeFill, refs.playerLifeText, state.playerLife, state.playerMaxLife);
  refs.playerBadges.replaceChildren();
  if (state.playerShield > 0) refs.playerBadges.appendChild(badge(`🛡 SHIELD ${state.playerShield}`, 'shield'));
  refs.energyRow.replaceChildren();
  const label = document.createElement('span');
  label.textContent = '⚡ ENERGY';
  refs.energyRow.appendChild(label);
  for (let pip = 0; pip < Math.max(state.energyMax, state.energy); pip += 1) {
    const dot = document.createElement('span');
    dot.className = `energy-pip${pip < state.energy ? '' : ' spent'}`;
    dot.textContent = '⚡';
    refs.energyRow.appendChild(dot);
  }
  refs.playerPiles.innerHTML =
    `DECK <b>${state.deck.length}</b> · DISCARD <b>${state.discard.length}</b>`;
  refs.playerHand.replaceChildren();
  state.hand.forEach((card, index) => {
    const preview = previewPower(state, card);
    const face = cardFace(card, { asButton: true, keyHint: index + 1, power: preview.value });
    face.classList.add('deal-in');
    face.style.animationDelay = `${index * 70}ms`;
    face.disabled = !canPlay(state, card);
    face.addEventListener('click', () => onPlayCard(index));
    refs.playerHand.appendChild(face);
  });
  refs.endTurnButton.disabled = state.phase !== 'player';
}

export function renderTable(state, refs, onPlayCard) {
  refs.roundNumber.textContent = String(state.round);
  renderWarden(state, refs);
  renderArena(state, refs);
  renderPlayer(state, refs, onPlayCard);
}

export function showOverlay(refs, view) {
  refs.overlay.hidden = false;
  refs.overlayTitle.textContent = view.title;
  refs.overlayTitle.className = view.titleClass || '';
  refs.overlayText.textContent = view.text;
  refs.overlayButton.textContent = view.button;
  refs.overlayRules.replaceChildren();
  for (const rule of view.rules || []) {
    const chip = document.createElement('div');
    chip.className = 'rule-chip';
    chip.innerHTML = `<b>${rule.head}</b>${rule.body}`;
    refs.overlayRules.appendChild(chip);
  }
  refs.overlayStats.replaceChildren();
  for (const stat of view.stats || []) {
    const chip = document.createElement('div');
    chip.className = 'stat-chip';
    chip.innerHTML = `<b>${stat.value}</b><span>${stat.label}</span>`;
    refs.overlayStats.appendChild(chip);
  }
}

export function hideOverlay(refs) {
  refs.overlay.hidden = true;
}
