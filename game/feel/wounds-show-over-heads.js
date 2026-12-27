/** A short bar over every monster that has been hurt, and only over those: how much of it is left to push. */
const WIDE = 46;
const HIGH = 7;
/** How high the bar hangs over those that stand lower than a man. */
const LOW = { kegboar: 1.5, crabclerk: 1.6, linkrat: 1.1 };

export function drawWounds(pen, camera, foes, placeOf, width, height) {
  const scale = height / 800;
  let drawn = false;
  for (const m of foes) {
    if (m.boss || m.fall || m.hp >= m.maxHp) continue;
    const spot = camera.onScreen(...placeOf(m.x, m.z, (LOW[m.type] ?? 2.1 + m.r) + m.y), width, height);
    if (!spot.shown) continue;
    const w = WIDE * scale * (0.8 + m.r * 0.6);
    const h = HIGH * scale;
    const left = Math.max(0, m.hp / m.maxHp);
    pen.fillStyle = '#2b1712';
    pen.fillRect(spot.x - w / 2 - 2, spot.y - 2, w + 4, h + 4);
    pen.fillStyle = '#f6ead0';
    pen.fillRect(spot.x - w / 2, spot.y, w, h);
    pen.fillStyle = '#d8402a';
    pen.fillRect(spot.x - w / 2, spot.y, w * left, h);
    drawn = true;
  }
  return drawn;
}
