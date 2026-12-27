/**
 * Lays a whole descent out as plain 32-bit numbers, so that a graphics card can hold hundreds of them.
 * One list of fields makes both the shader's structs and the packing of the game's own worlds: the two cannot drift apart.
 */
import { BOSSES, MONSTERS, foeOf, hardened } from '../../game/rules/24-monsters-answer-the-tilt.js';
import { FLOORS } from '../../game/rules/12-floors-each-on-fewer-chains.js';
import { BARE, GEAR, GEAR_IDS } from '../../game/rules/40-pieces-of-gear-change-the-fight.js';
import { gearGrip } from '../../game/sim/weights-thrown-and-picked-up.js';
import { ROOM_PITCH } from '../../game/rooms/hang-a-room.js';
import { BRAINS } from '../../game/monsters/each-monster-takes-its-turn.js';

export const CAP = { bodies: 112, cells: 204, shots: 12, doors: 6, shelves: 4, chains: 8, rooms: 60, keys: 12, shelfGear: 12, stays: 96 };
export const KINDS = ['none', 'player', 'foe', 'corpse', 'silver', 'tonic', 'gear', 'barrel', 'crate', 'anvil', 'brazier', 'statue', 'chest', 'stall'];
export const FOES = [...Object.keys(MONSTERS), ...Object.keys(BOSSES)];
export const BRAIN_IDS = Object.keys(BRAINS);
const CELLS = [' ', '.', '#', '=', ',', ':', 'L', '%'];
const SIDES = ['N', 'S', 'E', 'W'];
const SHAPES = ['', 'disc', 'cone', 'lane'];
const FX = ['', 'rush', 'leap', 'bite', 'coals', 'toll', 'gust', 'hook'];
const SHOTS = ['', 'oil', 'lead', 'ember', 'weight', 'water'];
/** Numbers of the weigher that gear may change, in table order, then the three worked out from the pack. */
const NUMBERS = ['vigor', 'speed', 'grip', 'brace', 'reach', 'swing', 'harm', 'knock', 'armor', 'slack', 'load', 'braceKg', 'hold', 'throwing', 'dash', 'pull', 'fallHarm', 'windage', 'steep', 'leech', 'scorch'];
const STATS = [...NUMBERS, 'carried', 'kg', 'flat'];
const FLAGS = ['anvil', 'hook', 'oilskin', 'wick', 'feather', 'bell', 'shield', 'mirror', 'ratchet', 'corpse', 'gust', 'plumb', 'miser', 'beggar', 'stomp', 'grease', 'saw', 'salt', 'dread', 'toll', 'nails', 'windlass', 'twin'];

const at = (list, v) => Math.max(0, list.indexOf(v));
const gearNo = (id) => (id === 'mend' ? -1 : id ? GEAR_IDS.indexOf(id) + 1 : 0);
const F = (name, get = (o) => o[name] ?? 0) => ({ name, type: 'f32', get });
const I = (name, get = (o) => Number(o[name] ?? 0)) => ({ name, type: 'i32', get });
const FS = (...names) => names.map((n) => F(n));
const IS = (...names) => names.map((n) => I(n));
const many = (name, type, n, get) => ({ name, type, n, get });
const OWN = (name, type = 'i32') => ({ name, type, get: () => 0, own: true });

let keys = new Map();
/** A thing's name as a number: its first room, its count there, and one more for each time it was hoisted. */
const idNo = (id) => {
  if (!id || id === 'weigher') return 0;
  const [key, rest] = id.split(':');
  return (keys.get(key) + 1) * 16384 + parseInt(rest, 10) + (rest.match(/'/g)?.length ?? 0) * (1 << 21);
};

const sortOf = (b) => {
  if (b.kind === 'foe' || b.kind === 'corpse') return at(FOES, b.type);
  if (b.kind === 'gear') return GEAR_IDS.indexOf(b.type);
  return b.kind === 'barrel' && b.type === 'water' ? 1 : 0;
};
const tele = (name, key = name, list = null) => (list ? I(name, (b) => at(list, b.tele?.[key] ?? '')) : F(name, (b) => b.tele?.[key] ?? 0));

export const STRUCTS = {
  Body: [
    I('kind', (b) => at(KINDS, b.kind)), I('sort', sortOf), I('id', (b) => idNo(b.id)),
    ...FS('x', 'z', 'y', 'vx', 'vy', 'vz', 'wx', 'wz', 'r', 'kg', 'grip'), I('pan'),
    ...IS('gone', 'fall', 'bolted', 'thrown', 'sack', 'awake', 'guard', 'angry', 'boss', 'tipped', 'sold', 'passed', 'twice', 'called', 'leftHanded'),
    I('flies', (b) => (b.flies === undefined ? 2 : Number(b.flies))), I('opened', (b) => (!b.opened ? 0 : b.opened === 1 ? 2 : 1)),
    ...FS('hp', 'maxHp', 'speed', 'harm', 'cool', 'ax', 'az', 'bleed', 'stun', 'sliding', 'gripNow'), F('windage', (b) => b.windage ?? 1),
    ...FS('fresh', 'rammed', 'heat', 'cracking', 'bumped', 'stolen', 'heldKg'), I('held', (b) => (b.held ? 1 : 0)), F('orbit', (b) => b.orbit ?? b.turn ?? 0),
    F('gnawing'), I('corner'), I('hasGoal', (b) => (b.goal ? 1 : 0)), F('goalX', (b) => b.goal?.x ?? 0), F('goalZ', (b) => b.goal?.z ?? 0),
    I('hasEdge', (b) => (b.edge ? 1 : 0)), F('edgeX', (b) => b.edge?.x ?? 0), F('edgeZ', (b) => b.edge?.z ?? 0),
    F('wet'), F('bite', (b) => b.bite ?? 1.2), I('towing', (b) => idNo(b.towing)), F('drip'), I('phase'), I('turnNo'), F('leapIn'), F('stood'),
    F('silverIn', (b) => (b.kind === 'chest' ? b.silver ?? 0 : 0)), I('holds', (b) => gearNo(b.kind === 'stall' ? b.sells : b.holds)), F('price'),
    I('tHas', (b) => (b.tele ? 1 : 0)), tele('tShape', 'shape', SHAPES), tele('tX', 'x'), tele('tZ', 'z'), tele('tAx', 'ax'), tele('tAz', 'az'), tele('tR', 'r'),
    tele('tHalf', 'half'), tele('tT', 't'), tele('tTime', 'time'), tele('tHarm', 'harm'), tele('tKnock', 'knock'), tele('tFx', 'fx', FX), tele('tRush', 'rush'),
    OWN('died'), OWN('fell'),
  ],
  Pan: FS('cx', 'cz', 'slabKg', 'lift', 'vl', 'tx', 'tz', 'vx', 'vz', 'kg'),
  Chain: [...FS('x', 'z', 'hp', 'max', 'reel'), ...IS('pan', 'cut', 'sound')],
  Door: [...FS('x', 'z', 'nx', 'nz', 'bridge'), I('pan'), I('to', (d) => keys.get(d.to)), I('side', (d) => at(SIDES, d.side)), I('toSide', (d) => at(SIDES, d.toSide)), I('barred')],
  Shelf: [...FS('x', 'z', 'nx', 'nz', 'h'), ...IS('pan', 'number', 'found')],
  Shot: [I('kind', (s) => at(SHOTS, s.kind)), ...FS('fromX', 'fromZ', 'toX', 'toZ', 't', 'air', 'r', 'harm', 'kg')],
  Room: [
    ...IS('w', 'd', 'floor', 'gx', 'gz'), ...FS('ox', 'oz', 'hold'), F('keel', (r) => r.keel ?? 1), ...FS('leanX', 'leanZ', 'wind', 'windX', 'windZ', 'gust'),
    { name: 'dice', type: 'u32', get: (r) => r.dice }, ...IS('ids', 'tick'), F('time'), I('waiting'), F('dropping'), ...IS('seen', 'cleared', 'hadFoes', 'hasLift', 'asked', 'weigherFell'),
    I('boss', (r) => (r.boss ? 1 : 0)), F('liftX', (r) => r.liftAt?.x ?? 0), F('liftZ', (r) => r.liftAt?.z ?? 0), F('startX', (r) => r.startAt?.x ?? 0), F('startZ', (r) => r.startAt?.z ?? 0),
    I('npan', (r) => r.pans.length), I('nchain', (r) => r.chains.length), I('ndoor', (r) => r.doors.length), I('nshelf', (r) => r.shelves.length), I('nshot', (r) => r.shots.length), I('nb', (r) => r.bodies.length),
    many('pan', 'Pan', 2, (r) => r.pans), many('chain', 'Chain', CAP.chains, (r) => r.chains), many('door', 'Door', CAP.doors, (r) => r.doors),
    many('shelf', 'Shelf', CAP.shelves, (r) => r.shelves), many('shot', 'Shot', CAP.shots, (r) => r.shots),
    many('cell', 'i32', CAP.cells, (r) => r.rows.flatMap((row) => [...row].map((c) => CELLS.indexOf(c)))),
    many('oil', 'f32', CAP.cells, (r) => r.pools.oil), many('water', 'f32', CAP.cells, (r) => r.pools.water), many('fire', 'f32', CAP.cells, (r) => r.pools.fire),
    many('b', 'Body', CAP.bodies, (r) => r.bodies),
  ],
  Floor: [I('n', (f) => f.keys.length), I('start', (f) => keys.get(f.start)), many('keys', 'i32', CAP.keys, (f) => f.keys.map((k) => keys.get(k)))],
  Weigher: [
    many('pack', 'i32', 5, (p) => p.pack.map((id) => GEAR_IDS.indexOf(id))), I('npack', (p) => p.pack.length), ...FS('silver', 'lead', 'moreVigor'), ...IS('slot', 'stop'),
    I('hoists', (p) => (p.hoist ? 1 : 0)), I('swings', (p) => (p.swing ? 1 : 0)), F('swT', (p) => p.swing?.t ?? 0), F('swTime', (p) => p.swing?.time ?? 0), I('swStop', (p) => p.swing?.stop ?? 0),
    I('swLanded', (p) => (p.swing?.landed ? 1 : 0)), F('swAgain', (p) => p.swing?.again ?? 0), F('swAx', (p) => p.swing?.ax ?? 0), F('swAz', (p) => p.swing?.az ?? 0),
    ...FS('dashing', 'dashIn', 'dashX', 'dashZ', 'safe', 'run', 'runFor', 'shieldIn', 'scorchIn', 'load'), ...IS('braced', 'leaping', 'mirror'),
    I('flags', (p) => FLAGS.reduce((n, f, k) => n | (p.stats[f] ? 1 << k : 0), 0)), many('s', 'f32', STATS.length, (p) => STATS.map((k) => p.stats[k] ?? 0)),
  ],
  Bot: [
    { name: 'dice', type: 'u32', get: (b) => b.dice }, ...FS('reaction', 'dodges', 'aimError'), ...IS('braces', 'knows', 'wants'), ...FS('dodgeIn', 'stuck', 'pressIn', 'inRoom', 'braced'),
    I('room', (b) => keys.get(b.room) ?? -1), ...IS('throws', 'light'),
  ],
  Input: [...FS('mx', 'mz', 'ax', 'az').map((f) => ({ ...f, own: true, get: () => 0 })), ...['swing', 'dash', 'brace', 'throwIt', 'useIt', 'stop', 'slot'].map((n) => OWN(n))],
  World: [
    I('here', (w) => keys.get(w.here)), OWN('was'), OWN('pi'), I('floor'), ...IS('killed', 'tippedOff', 'secretsFound', 'fallenRooms', 'windlassUsed', 'won'),
    I('nshelfGear', (w) => w.shelfGear.length), many('shelfGear', 'i32', CAP.shelfGear, (w) => w.shelfGear.map((id) => GEAR_IDS.indexOf(id))),
    ...['on', 'done', 'steps', 'limit', 'since', 'hurtHow', 'hurtRoom', 'full', 'leaves', 'nstay'].map((n) => OWN(n)), { ...many('stay', 'i32', CAP.stays, () => []), own: true },
    many('floors', 'Floor', 12, (w) => w.floors), { name: 'p', type: 'Weigher', get: (w) => w.weigher }, { name: 'hoist', type: 'Body', get: (w) => w.weigher.hoist ?? {} },
    { name: 'tmp', type: 'Body', get: () => ({}), own: true }, { name: 'bot', type: 'Bot', get: (w) => w.bot }, { name: 'inp', type: 'Input', get: () => ({}), own: true },
    many('rooms', 'Room', CAP.rooms, (w) => Object.values(w.rooms)),
  ],
};

const sizes = {};
export const sizeOf = (type) => (sizes[type] ??= STRUCTS[type] ? STRUCTS[type].reduce((n, f) => n + sizeOf(f.type) * (f.n ?? 1), 0) : 1);
export const offsetOf = (type, name) => {
  let n = 0;
  for (const f of STRUCTS[type]) {
    if (f.name === name) return n;
    n += sizeOf(f.type) * (f.n ?? 1);
  }
  throw new Error(`${type} has no ${name}`);
};

/** Writes one of the game's worlds, with its autopilot in world.bot, at a word offset. The words must be zero before. */
export function packWorld(world, words, start = 0) {
  keys = new Map(Object.keys(world.rooms).map((k, i) => [k, i]));
  const floats = new Float32Array(words.buffer, words.byteOffset, words.length);
  write('World', world, words, floats, start);
  const here = world.rooms[world.here];
  words[start + offsetOf('World', 'pi')] = here.bodies.indexOf(world.weigher);
  words[start + offsetOf('World', 'on')] = 1;
}

function write(type, from, words, floats, start) {
  let o = start;
  for (const f of STRUCTS[type]) {
    const size = sizeOf(f.type);
    const got = f.get(from);
    const list = f.n ? got : [got];
    if (list.length > (f.n ?? 1)) throw new Error(`${type}.${f.name} holds ${list.length}, room for ${f.n}`);
    for (let k = 0; k < list.length; k++) {
      if (STRUCTS[f.type]) write(f.type, list[k], words, floats, o + k * size);
      else if (f.type === 'f32') floats[o + k] = list[k];
      else words[o + k] = list[k];
    }
    o += size * (f.n ?? 1);
  }
}

/** Numbers that mean nothing while their owner is not at it: a warning not drawn, a swing not begun. */
const idle = (type, name, words, base) => (type === 'Body' && /^t[A-Z]/.test(name) && name !== 'tHas' && !words[base + offsetOf('Body', 'tHas')])
  || (type === 'Weigher' && /^sw[A-Z]/.test(name) && !words[base + offsetOf('Weigher', 'swings')]);

const COUNTS = { b: 'nb', pan: 'npan', chain: 'nchain', door: 'ndoor', shelf: 'nshelf', shot: 'nshot', keys: 'n', shelfGear: 'nshelfGear', pack: 'npack' };

/** Walks two packed worlds side by side and reports every number that is not the same, by name. */
export function differences(a, b, near = 2e-3, startA = 0, startB = 0) {
  const fa = new Float32Array(a.buffer, a.byteOffset, a.length);
  const fb = new Float32Array(b.buffer, b.byteOffset, b.length);
  const out = [];
  const walk = (type, oa, ob, path) => {
    const base = oa;
    for (const f of STRUCTS[type]) {
      const size = sizeOf(f.type);
      let n = f.n ?? 1;
      if (f.n && COUNTS[f.name]) n = Math.min(n, a[base + offsetOf(type, COUNTS[f.name])]);
      if (f.name === 'hoist' && !a[base + offsetOf('World', 'p') + offsetOf('Weigher', 'hoists')]) n = 0;
      if (!f.own && !idle(type, f.name, a, base)) for (let k = 0; k < n; k++) {
        const name = `${path}${f.name}${f.n ? `[${k}]` : ''}`;
        if (STRUCTS[f.type]) walk(f.type, oa + k * size, ob + k * size, `${name}.`);
        else if (f.type === 'f32') {
          const [x, y] = [fa[oa + k], fb[ob + k]];
          if (!(Math.abs(x - y) <= near * Math.max(1, Math.abs(x)))) out.push({ name, game: x, card: y });
        } else if (a[oa + k] !== b[ob + k]) out.push({ name, game: a[oa + k], card: b[ob + k] });
      }
      oa += size * (f.n ?? 1);
      ob += size * (f.n ?? 1);
    }
  };
  walk('World', startA, startB, '');
  return out;
}

/** What gear, monsters and floors are, read out of the game's own tables. Each piece of gear is a line a*x+b for every number. */
export function tableNumbers() {
  const out = [];
  for (const id of GEAR_IDS) {
    const one = Object.fromEntries(NUMBERS.map((k) => [k, 1]));
    const two = Object.fromEntries(NUMBERS.map((k) => [k, 2]));
    GEAR[id].do(one);
    GEAR[id].do(two);
    out.push(GEAR[id].kg, gearGrip(id), FLAGS.reduce((n, f, k) => n + (one[f] === true ? 2 ** k : 0), 0));
    for (const k of NUMBERS) out.push(two[k] - one[k], 2 * one[k] - two[k]);
  }
  const foes = out.length;
  for (const type of FOES) {
    const m = foeOf(type);
    out.push(BRAIN_IDS.indexOf(m.brain), m.kg, m.hp, m.harm, m.speed, m.grip, m.r, m.brain === type ? 1 : 0);
  }
  const floors = out.length;
  FLOORS.forEach((f, k) => out.push(f.lift, f.chains === 1 ? 1 : 0, hardened(k + 1).hp, hardened(k + 1).harm));
  const bare = out.length;
  out.push(...NUMBERS.map((k) => BARE[k] ?? 0));
  return { numbers: new Float32Array(out), foes, floors, bare };
}

/** The shader's structs and named numbers, made from the lists above. */
export function structsAsShader() {
  const { foes, floors, bare } = tableNumbers();
  const c = [];
  const names = (list, before) => list.forEach((n, k) => n && c.push(`const ${before}${n} = ${k};`));
  names(KINDS, 'K_');
  names(FOES, 'FT_');
  names(BRAIN_IDS, 'BR_');
  names(SHAPES, 'SH_');
  names(FX, 'FX_');
  names(SHOTS, 'SHOT_');
  names(STATS, 'S_');
  FLAGS.forEach((f, k) => c.push(`const HAS_${f} = ${1 << k};`));
  c.push(`const CAP_BODIES = ${CAP.bodies}; const CAP_CELLS = ${CAP.cells}; const CAP_SHOTS = ${CAP.shots}; const CAP_STAYS = ${CAP.stays}; const NUMBERS = ${NUMBERS.length};`);
  c.push(`const GEAR_WIDE = ${3 + NUMBERS.length * 2}; const FOES_AT = ${foes}; const FLOORS_AT = ${floors}; const BARE_AT = ${bare}; const LAST = ${FLOORS.length};`);
  c.push(`const PITCH_X = ${ROOM_PITCH.x}.0; const PITCH_Z = ${ROOM_PITCH.z}.0; const COUNTERPOISE = ${GEAR_IDS.indexOf('counterpoise')}; const BODY_KG = ${BARE.body}.0;`);
  const structs = Object.entries(STRUCTS).map(([type, fields]) => `struct ${type} { ${fields.map((f) => `${f.name}: ${f.n ? `array<${f.type}, ${f.n}>` : f.type}`).join(', ')} }`);
  return [...c, ...structs].join('\n');
}
