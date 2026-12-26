/**
 * TORCHES SWING WITH THE ROOM.
 * A torch hangs from an iron arm bolted to the floor. When the floor tips, the arm carries the hook sideways and the
 * torch swings after it, always hanging straight down in the end. Its light, and every shadow it throws, goes along.
 */
const PULL = 9.8;
export const ROPE = 1.15;

export const hangTorch = (hook) => ({ x: hook[0], y: hook[1] - ROPE, z: hook[2], px: hook[0], py: hook[1] - ROPE, pz: hook[2] });

/** Moves one torch a step: it keeps its motion, falls, and is held at a rope's length from the hook. */
export function swingTorch(torch, hook, dt) {
  const keep = 1 - 0.55 * dt;
  const vx = (torch.x - torch.px) * keep;
  const vy = (torch.y - torch.py) * keep;
  const vz = (torch.z - torch.pz) * keep;
  torch.px = torch.x;
  torch.py = torch.y;
  torch.pz = torch.z;
  torch.x += vx;
  torch.y += vy - PULL * dt * dt;
  torch.z += vz;
  const dx = torch.x - hook[0];
  const dy = torch.y - hook[1];
  const dz = torch.z - hook[2];
  const far = Math.hypot(dx, dy, dz) || 1;
  torch.x = hook[0] + (dx / far) * ROPE;
  torch.y = hook[1] + (dy / far) * ROPE;
  torch.z = hook[2] + (dz / far) * ROPE;
  return torch;
}
