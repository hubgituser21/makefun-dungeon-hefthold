/** Runs in the page: keeps many worlds in the graphics card's memory and steps them all at once, seven passes to a step. */
import { packWorld, sizeOf, structsAsShader, tableNumbers } from './a-world-as-plain-numbers.js';

const SHARED = ['1-dice-cells-and-weighing', '2-harm-and-new-things'];
const PASSES = [
  ['autopilotChooses', ['3a-nearest-use', '0-autopilot-chooses']],
  ['weigherTurn', ['3a-nearest-use', '3-weigher']],
  ['monstersTurn', ['4-monsters-take-their-turns', '5-brains', '6-bosses']],
  ['everythingMoves', ['7-everything-moves']],
  ['thingsBreak', ['8-things-break-and-run']],
  ['betweenRooms', ['9-between-rooms-and-floors']],
  ['runsEnd', ['10-rooms-drop-and-runs-end']],
  ['tell', ['10-rooms-drop-and-runs-end']],
];
export const TOLD = 12 + 96;
const rest = (ms) => new Promise((go) => setTimeout(go, ms));

/** The short names of the shader files, written out in full. */
const widen = (code) => code
  .replace(/\bme\./g, 'b[pi].').replace(/\bM\./g, 'b[mi].').replace(/\bme\b(?=;)/g, 'b[pi]')
  .replace(/\bb\[/g, 'R.b[').replace(/\bS\.(\w+)/g, 'P.s[S_$1]').replace(/\bN\./g, 'W.bot.').replace(/\bI\./g, 'W.inp.')
  .replace(/\bP\./g, 'W.p.').replace(/\bR\./g, 'W.rooms[h].').replace(/\bW\./g, 'worlds[w].');

const read = async (name) => (await fetch(new URL(`${name}.wgsl`, import.meta.url))).text();

export async function openCard(say = () => {}) {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  const biggest = Math.min(adapter.limits.maxStorageBufferBindingSize, adapter.limits.maxBufferSize, 1_600_000_000);
  const device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: biggest, maxBufferSize: biggest } });
  const troubles = [];
  device.addEventListener('uncapturederror', (e) => troubles.push(e.error.message));
  device.lost.then((l) => troubles.push(`card lost: ${l.message}`));
  const layout = device.createBindGroupLayout({ entries: [['storage', 0], ['read-only-storage', 1], ['storage', 2]].map(([type, binding]) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })) });
  const shared = [structsAsShader(), ...await Promise.all(SHARED.map(read))].join('\n');
  const pipes = {};
  for (const [name, files] of PASSES) {
    const t = performance.now();
    const code = widen([shared, ...await Promise.all(files.map(read))].join('\n'));
    const module = device.createShaderModule({ code });
    const info = await module.getCompilationInfo();
    const lines = code.split('\n');
    const wrong = info.messages.filter((m) => m.type === 'error');
    if (wrong.length) throw new Error(`${name}: ${wrong.slice(0, 6).map((m) => `${m.message}\n    ${lines[m.lineNum - 1]?.trim()}`).join('\n')}`);
    pipes[name] = await device.createComputePipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), compute: { module, entryPoint: name } });
    say(`${name} ${((performance.now() - t) / 1000).toFixed(1)} s`);
  }
  const { numbers } = tableNumbers();
  const table = device.createBuffer({ size: numbers.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(table, 0, numbers);
  return { device, layout, pipes, table, troubles, name: `${adapter.info.vendor} ${adapter.info.architecture}` };
}

/** Lays worlds into one buffer. `set` may write a few numbers of its own into each packed world. */
export function layWorlds(card, count, worldNo, set = () => {}) {
  const { device } = card;
  const size = sizeOf('World') * 4;
  const buffer = device.createBuffer({ size: size * count, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
  const told = device.createBuffer({ size: count * TOLD * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const words = new Int32Array(size / 4);
  for (let k = 0; k < count; k++) {
    words.fill(0);
    const world = worldNo(k);
    if (world) packWorld(world, words);
    set(words, k);
    device.queue.writeBuffer(buffer, k * size, words);
  }
  const group = device.createBindGroup({ layout: card.layout, entries: [buffer, card.table, told].map((b, binding) => ({ binding, resource: { buffer: b } })) });
  return { card, count, size, buffer, told, group, busy: 0, free: () => { buffer.destroy(); told.destroy(); } };
}

/** Steps every world n times. Between batches the card gets time off, so that it works no more than its share. */
export async function stepWorlds(lot, n, share = 0.5) {
  const { device, pipes } = lot.card;
  const t = performance.now();
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setBindGroup(0, lot.group);
  for (let k = 0; k < n; k++) {
    for (const [name] of PASSES) {
      if (name === 'tell') continue;
      pass.setPipeline(pipes[name]);
      pass.dispatchWorkgroups(Math.ceil(lot.count / 32));
    }
  }
  pass.end();
  device.queue.submit([encoder.finish()]);
  await device.queue.onSubmittedWorkDone();
  const ms = performance.now() - t;
  lot.busy += ms;
  if (share < 1) await rest(ms * (1 / share - 1));
  if (lot.card.troubles.length) throw new Error(lot.card.troubles[0]);
  return ms;
}

async function readBack(device, from, at, bytes) {
  const to = device.createBuffer({ size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const encoder = device.createCommandEncoder();
  encoder.copyBufferToBuffer(from, at, to, 0, bytes);
  device.queue.submit([encoder.finish()]);
  await to.mapAsync(GPUMapMode.READ);
  const out = new Int32Array(to.getMappedRange().slice(0));
  to.destroy();
  return out;
}

/** What each run has come to so far. */
export async function askWorlds(lot) {
  const { device, pipes } = lot.card;
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setBindGroup(0, lot.group);
  pass.setPipeline(pipes.tell);
  pass.dispatchWorkgroups(Math.ceil(lot.count / 32));
  pass.end();
  device.queue.submit([encoder.finish()]);
  const told = await readBack(device, lot.told, 0, lot.count * TOLD * 4);
  return Array.from({ length: lot.count }, (_, k) => told.subarray(k * TOLD, (k + 1) * TOLD));
}

export const readWorld = (lot, k) => readBack(lot.card.device, lot.buffer, k * lot.size, lot.size);
