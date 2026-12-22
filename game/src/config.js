// Pasar Malam Kart GP — shared constants: racers, items, race shape.
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per colour band
export const ROAD_W = 2100;          // road half-width in world units
export const CAM_H = 1150;           // camera height
export const CAM_DEPTH = 0.84;       // 1 / tan(fov/2)
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const DRAW_DIST = 110;        // segments drawn ahead
export const MAX_SPEED = SEG_LEN * 62;
export const LAPS = 3;
export const RACER_COUNT = 8;

export const RACERS = [
  { name: 'YOU',     kart: '#ffcf3f', suit: '#e63b2e', skin: '#8a5a3b', skill: 1.00 },
  { name: 'SARI',    kart: '#ff5d8f', suit: '#7b2ff7', skin: '#c98a5e', skill: 0.965 },
  { name: 'BIMO',    kart: '#2ec4b6', suit: '#114b5f', skin: '#6e452a', skill: 0.955 },
  { name: 'DEWI',    kart: '#7bd747', suit: '#f25c05', skin: '#a06a42', skill: 0.945 },
  { name: 'RAKA',    kart: '#4d96ff', suit: '#ffd23f', skin: '#7a4b2a', skill: 0.935 },
  { name: 'PUTRI',   kart: '#b983ff', suit: '#ff8fab', skin: '#d9a066', skill: 0.925 },
  { name: 'AGUS',    kart: '#ff8c42', suit: '#2a9d8f', skin: '#5d3a22', skill: 0.915 },
  { name: 'LALA',    kart: '#f15bb5', suit: '#00bbf9', skin: '#b57a4e', skill: 0.905 },
];

export const ITEMS = {
  chili:  { label: 'CABAI BOOST', icon: '🌶', blurb: 'speed burst' },
  shield: { label: 'PAYUNG SHIELD', icon: '☂', blurb: 'blocks one hit' },
  peel:   { label: 'KULIT PISANG', icon: '🍌', blurb: 'dropped behind you' },
  rocket: { label: 'MERCON ROCKET', icon: '🧨', blurb: 'spins the kart ahead' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

export const fmtTime = (t) => {
  if (!isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const h1 = w1 * pct / 2, h2 = w2 * pct / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
};
