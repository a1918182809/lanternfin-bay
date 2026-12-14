/* Lanternfin Bay — the bay's fish, all invented for this game */
import { FG } from './util.js';

FG.ZONES = [
  { name: 'Sunlit Shallows', from: 0, to: 30, color: '#4fc3d9' },
  { name: 'Kelp Forest', from: 30, to: 65, color: '#3f9e7a' },
  { name: 'Twilight Drop', from: 65, to: 105, color: '#4a5fa8' },
  { name: 'Lantern Abyss', from: 105, to: 150, color: '#3a2a6a' },
];
FG.zoneAt = function (m) {
  for (const z of FG.ZONES) if (m < z.to) return z;
  return FG.ZONES[FG.ZONES.length - 1];
};

// shape: fish | deep | round | long | eel | ray | angler
// weight: how common in the water column. strength: fight power.
FG.SPECIES = [
  {
    id: 'minnow', name: 'Pebble Minnow', shape: 'fish', depth: [1, 20], len: [26, 36], kg: [0.04, 0.18],
    value: 4, weight: 10, strength: 0.32, speed: 85, c1: '#7f9cab', c2: '#eef6f4', fin: '#9fb7c2', pattern: 'speck',
    desc: 'Darting schools flash like thrown coins over the pale sand. Every young angler\'s first catch.',
  },
  {
    id: 'sunstripe', name: 'Sunstripe Perch', shape: 'fish', depth: [2, 26], len: [38, 54], kg: [0.3, 1.1],
    value: 9, weight: 8, strength: 0.5, speed: 80, c1: '#e09a2e', c2: '#fff1c2', fin: '#f06a3a', pattern: 'bars', mark: '#6b3410',
    desc: 'Wears seven dark bars across a sun-yellow coat. Bites hard in the morning glare.',
  },
  {
    id: 'copperback', name: 'Copperback Bream', shape: 'deep', depth: [8, 36], len: [52, 70], kg: [0.8, 2.6],
    value: 15, weight: 6, strength: 0.6, speed: 65, c1: '#a9552b', c2: '#f3cda0', fin: '#c4703c', pattern: 'scales',
    desc: 'A tall, coin-sided fish that grazes the reef. Its scales were once used as buttons by bay folk.',
  },
  {
    id: 'ribbon', name: 'Ribbon Eel', shape: 'eel', depth: [22, 58], len: [95, 135], kg: [0.9, 3.2],
    value: 24, weight: 5, strength: 0.72, speed: 70, c1: '#2f8a58', c2: '#d4f0a0', fin: '#f2e36b', pattern: 'spots', mark: '#0f3a26',
    desc: 'Threads itself through the kelp stems. Twists violently once hooked — keep the line tight.',
  },
  {
    id: 'mosslip', name: 'Mosslip Grouper', shape: 'deep', depth: [28, 62], len: [80, 108], kg: [3, 9],
    value: 38, weight: 4, strength: 0.88, speed: 50, c1: '#566634', c2: '#cfc98a', fin: '#6d7a40', pattern: 'mottle', mark: '#2c3519',
    desc: 'Lurks in kelp shade with a lip fringed like moss. Patient, heavy and stubborn.',
  },
  {
    id: 'glasswing', name: 'Glasswing Ray', shape: 'ray', depth: [36, 78], len: [88, 118], kg: [4, 11],
    value: 52, weight: 3, strength: 0.82, speed: 55, c1: '#6fa7cf', c2: '#eaf7ff', fin: '#9cc8e8', pattern: 'rings', mark: '#2d5f86',
    desc: 'Its wings are so thin that sunlight passes through them in soft blue sheets.',
  },
  {
    id: 'lantern', name: 'Lantern Snapper', shape: 'fish', depth: [58, 98], len: [64, 86], kg: [2, 6],
    value: 66, weight: 3, strength: 0.92, speed: 75, c1: '#c9344f', c2: '#ffd2c4', fin: '#ff7a6b', pattern: 'glowdots', glow: '#ffd36b',
    desc: 'A row of golden photophores glows along each flank, guiding it through the dim water.',
  },
  {
    id: 'moonfish', name: 'Velvet Moonfish', shape: 'round', depth: [62, 108], len: [76, 98], kg: [5, 14],
    value: 82, weight: 2.4, strength: 0.95, speed: 40, c1: '#56458c', c2: '#ddd2f7', fin: '#8f7ad4', pattern: 'gradient', glow: '#bca8ff',
    desc: 'A slow, round drifter with a soft violet sheen. Said to rise only when the bay is quiet.',
  },
  {
    id: 'ghostpike', name: 'Ghost Pike', shape: 'long', depth: [70, 118], len: [118, 150], kg: [6, 15],
    value: 98, weight: 2, strength: 1.1, speed: 95, c1: '#9fc3c7', c2: '#f4ffff', fin: '#cdeef2', pattern: 'translucent', glow: '#c4fbff',
    desc: 'Nearly see-through; you spot its pale spine before the fish itself. Strikes like lightning.',
  },
  {
    id: 'ember', name: 'Ember Anglerfish', shape: 'angler', depth: [96, 145], len: [66, 92], kg: [4, 12],
    value: 148, weight: 1.5, strength: 1.15, speed: 35, c1: '#3b1e2b', c2: '#7d3d3a', fin: '#5a2833', pattern: 'mottle', mark: '#1c0d14', glow: '#ff9a3c',
    desc: 'Dangles a smouldering lure above a jaw of glass teeth. Your lure may be mistaken for a rival.',
  },
  {
    id: 'lanternjaw', name: 'Abyssal Lanternjaw', shape: 'long', depth: [106, 150], len: [138, 168], kg: [10, 26],
    value: 215, weight: 1, strength: 1.3, speed: 70, c1: '#12213a', c2: '#3e5f8c', fin: '#1f3a63', pattern: 'glowline', glow: '#55f0ff',
    desc: 'A living blade of the deep with a cyan seam of light from jaw to tail.',
  },
  {
    id: 'tidewarden', name: 'The Tidewarden', shape: 'deep', depth: [118, 150], len: [190, 230], kg: [60, 120],
    value: 640, weight: 0.22, strength: 1.65, speed: 40, c1: '#1b4a4f', c2: '#a2e6cb', fin: '#2f7a73', pattern: 'runes', glow: '#7dffd0', legendary: true,
    desc: 'An ancient guardian whose flanks carry glowing tide-marks. Old keepers swear it tends the lighthouse beam.',
  },
];

FG.SPECIES_BY_ID = {};
FG.SPECIES.forEach((s, i) => { s.index = i; FG.SPECIES_BY_ID[s.id] = s; });

FG.rarityOf = function (sp) {
  if (sp.legendary) return { label: 'Legendary', stars: 5, color: '#ffcf4a' };
  if (sp.value >= 140) return { label: 'Epic', stars: 4, color: '#d68cff' };
  if (sp.value >= 60) return { label: 'Rare', stars: 3, color: '#6fc3ff' };
  if (sp.value >= 20) return { label: 'Uncommon', stars: 2, color: '#7fe08a' };
  return { label: 'Common', stars: 1, color: '#d8d2c0' };
};

FG.UPGRADES = {
  rod: {
    name: 'Rod', icon: 'rod', levels: ['Driftwood Rod', 'Ash Rod', 'Carbon Rod', 'Whale-bone Rod', 'Keeper\'s Rod'],
    cost: [0, 70, 200, 460, 950], stat: [1, 1.18, 1.38, 1.62, 1.9],
    blurb: 'Absorbs strain — tension climbs slower in a fight.', fmt: (v) => 'Strain ×' + (1 / v).toFixed(2),
  },
  reel: {
    name: 'Reel', icon: 'reel', levels: ['Tin Reel', 'Brass Reel', 'Geared Reel', 'Twin-drag Reel', 'Tide Reel'],
    cost: [0, 60, 180, 420, 880], stat: [95, 118, 142, 170, 200],
    blurb: 'Winds line faster when you hold to reel.', fmt: (v) => 'Retrieve ' + (v / 10).toFixed(1) + ' m/s',
  },
  line: {
    name: 'Line', icon: 'line', levels: ['Cotton Line', 'Braided Line', 'Silk Line', 'Steel Leader', 'Star-thread'],
    cost: [0, 80, 230, 520, 1000], stat: [40, 70, 100, 128, 150],
    blurb: 'Longer line reaches deeper zones and rarer fish.', fmt: (v) => 'Max ' + v + ' m',
  },
  lure: {
    name: 'Lure', icon: 'lure', levels: ['Tin Spoon', 'Feather Jig', 'Glow Bead', 'Lantern Spinner', 'Moon Lure'],
    cost: [0, 65, 190, 450, 920], stat: [120, 150, 185, 220, 260],
    blurb: 'Draws fish from further away and tempts rare species.', fmt: (v) => 'Pull ' + v,
  },
};
