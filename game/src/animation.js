// Table feel: floating damage numbers, hit shakes, win confetti.
// All motion is CSS classes defined in table-style.css; this file only
// spawns and cleans up the elements that carry them.

export function floatNumber(layer, text, kind, leftPercent, topPercent) {
  const bubble = document.createElement('div');
  bubble.className = `float-number ${kind || ''}`;
  bubble.textContent = text;
  bubble.style.left = `${leftPercent}%`;
  bubble.style.top = `${topPercent}%`;
  layer.appendChild(bubble);
  window.setTimeout(() => bubble.remove(), 1250);
}

export function shakeElement(element) {
  if (!element) return;
  element.classList.remove('shake');
  // Restart the CSS animation even if it ran a moment ago.
  void element.offsetWidth;
  element.classList.add('shake');
  window.setTimeout(() => element.classList.remove('shake'), 480);
}

const CONFETTI_COLOURS = ['#ff9a5c', '#63c7ee', '#6fe3b0', '#f79ad8', '#ffe9a8'];

export function rainConfetti(stage, pieces) {
  for (let i = 0; i < (pieces || 70); i += 1) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    piece.style.animationDelay = `${Math.random() * 0.9}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    stage.appendChild(piece);
    window.setTimeout(() => piece.remove(), 3800);
  }
}

// Translate a rules event into something the eye can follow.
export function showEvent(event, refs) {
  if (event.type === 'warden-hit') {
    if (event.amount > 0) floatNumber(refs.floatLayer, `-${event.amount}`, '', 30, 2);
    if (event.blocked > 0) floatNumber(refs.floatLayer, `🛡 ${event.blocked}`, 'shielded', 42, 10);
    shakeElement(refs.wardenPortrait);
  } else if (event.type === 'player-hit') {
    if (event.amount > 0) floatNumber(refs.floatLayer, `-${event.amount}`, '', 16, 78);
    if (event.blocked > 0) floatNumber(refs.floatLayer, `🛡 ${event.blocked}`, 'shielded', 26, 70);
    shakeElement(refs.playerInfo);
  } else if (event.type === 'player-heal') {
    if (event.amount > 0) floatNumber(refs.floatLayer, `+${event.amount} ♥`, 'good', 14, 72);
  } else if (event.type === 'warden-heal') {
    if (event.amount > 0) floatNumber(refs.floatLayer, `+${event.amount} ♥`, 'good', 30, 0);
  } else if (event.type === 'player-shield') {
    floatNumber(refs.floatLayer, `🛡 +${event.amount}`, 'shielded', 20, 66);
  } else if (event.type === 'warden-shield') {
    floatNumber(refs.floatLayer, `🛡 +${event.amount}`, 'shielded', 36, 6);
  } else if (event.type === 'warden-charge') {
    floatNumber(refs.floatLayer, 'CHARGING!', '', 44, 4);
  } else if (event.type === 'energy') {
    floatNumber(refs.floatLayer, `+${event.amount} ⚡`, 'good', 24, 60);
  }
}
