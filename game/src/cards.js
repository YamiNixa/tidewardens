// Card catalogue for Tidewardens: four elements, told apart by shape AND colour.
// Ember is a red triangle, Tide a blue circle, Gale a green diamond, Bloom a pink square.

export const ELEMENTS = {
  ember: { glyph: '▲', label: 'EMBER', colourName: 'red triangle' },
  tide:  { glyph: '●', label: 'TIDE',  colourName: 'blue circle' },
  gale:  { glyph: '◆', label: 'GALE',  colourName: 'green diamond' },
  bloom: { glyph: '■', label: 'BLOOM', colourName: 'pink square' },
};

// kind: strike (damage), guard (shield), mend (heal), draw, surge (energy),
//       stun (cancel the warden's intent), drain (damage + heal), ward (shield + draw)
export const CARD_TYPES = [
  { id: 'ember-jab',    name: 'Ember Jab',    element: 'ember', cost: 1, kind: 'strike', value: 6,  copies: 3, text: 'Deal 6 damage.' },
  { id: 'cinder-arc',   name: 'Cinder Arc',   element: 'ember', cost: 2, kind: 'strike', value: 10, copies: 2, text: 'Deal 10 damage.' },
  { id: 'sunfall',      name: 'Sunfall',      element: 'ember', cost: 3, kind: 'strike', value: 16, copies: 1, text: 'Deal 16 damage. The reef remembers.' },
  { id: 'tide-wall',    name: 'Tide Wall',    element: 'tide',  cost: 1, kind: 'guard',  value: 8,  copies: 3, text: 'Gain 8 shield.' },
  { id: 'deep-current', name: 'Deep Current', element: 'tide',  cost: 1, kind: 'draw',   value: 2,  copies: 2, text: 'Draw 2 cards.' },
  { id: 'undertow',     name: 'Undertow',     element: 'tide',  cost: 2, kind: 'stun',   value: 4,  copies: 2, text: 'Deal 4, cancel his intent.' },
  { id: 'gale-dart',    name: 'Gale Dart',    element: 'gale',  cost: 0, kind: 'strike', value: 3,  copies: 3, text: 'Deal 3 damage. Free as weather.' },
  { id: 'tailwind',     name: 'Tailwind',     element: 'gale',  cost: 0, kind: 'surge',  value: 1,  copies: 2, text: 'Gain 1 energy this turn.' },
  { id: 'sky-ward',     name: 'Sky Ward',     element: 'gale',  cost: 2, kind: 'ward',   value: 7,  copies: 2, text: 'Gain 7 shield, draw 1.' },
  { id: 'bloom-mend',   name: 'Bloom Mend',   element: 'bloom', cost: 1, kind: 'mend',   value: 7,  copies: 2, text: 'Heal 7 life.' },
  { id: 'thorn-sip',    name: 'Thorn Sip',    element: 'bloom', cost: 2, kind: 'drain',  value: 7,  copies: 2, text: 'Deal 7, heal 4.' },
  { id: 'petal-guard',  name: 'Petal Guard',  element: 'bloom', cost: 1, kind: 'guard',  value: 6,  copies: 2, text: 'Gain 6 shield.' },
];

export function cardTypeById(id) {
  return CARD_TYPES.find((type) => type.id === id);
}

// A fresh shuffled deck of card instances. rng is a function returning [0,1).
export function buildDeck(rng) {
  const deck = [];
  let serial = 0;
  for (const type of CARD_TYPES) {
    for (let copy = 0; copy < type.copies; copy += 1) {
      serial += 1;
      deck.push({ uid: `${type.id}-${serial}`, typeId: type.id });
    }
  }
  return shuffleInPlace(deck, rng);
}

export function shuffleInPlace(items, rng) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = items[i];
    items[i] = items[j];
    items[j] = held;
  }
  return items;
}

// Small deterministic generator so a duel seed always deals the same duel.
export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function kindLabel(kind) {
  const labels = {
    strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', draw: 'DRAW',
    surge: 'SURGE', stun: 'STUN', drain: 'DRAIN', ward: 'WARD',
  };
  return labels[kind] || kind.toUpperCase();
}
