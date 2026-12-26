// Harm both ways, the dead turned into weight, and new things laid on the floor.
fn push(kind: i32, sort: i32, x: f32, z: f32, kg: f32, r: f32, grip: f32) -> i32 {
  var n = R.nb;
  if (n >= CAP_BODIES) {
    W.full = 1;
    n = CAP_BODIES - 1;
  } else { R.nb = n + 1; }
  R.ids += 1;
  b[n] = Body();
  b[n].kind = kind;
  b[n].sort = sort;
  b[n].id = (h + 1) * 16384 + R.ids;
  b[n].x = x;
  b[n].z = z;
  b[n].kg = kg;
  b[n].r = r;
  b[n].grip = grip;
  b[n].pan = panAt(x);
  b[n].flies = 2;
  b[n].windage = 1.0;
  b[n].bite = 1.2;
  b[n].orbit = roll() * 6.28;
  return n;
}

fn gearKg(id: i32) -> f32 { return tab[id * GEAR_WIDE]; }
fn gearGrip(id: i32) -> f32 { return tab[id * GEAR_WIDE + 1]; }

fn spill(x: f32, z: f32, kg: f32) {
  var left = kg;
  for (var guard = 0; left > 0.0 && guard < CAP_BODIES; guard++) {
    let heap = min(left, 3.0);
    left -= heap;
    let vx = between(-2.6, 2.6);
    let vz = between(-2.6, 2.6);
    let n = push(K_silver, 0, x, z, heap, 0.22, 9.0);
    b[n].vx = vx;
    b[n].vz = vz;
    b[n].fresh = 0.35;
  }
}

fn heal(amount: f32) { me.hp = min(S.vigor, me.hp + amount); }

fn hurtMonster(i: i32, harm: f32, softened: bool, bleeds: bool) {
  if (b[i].hp <= 0.0 || b[i].gone != 0) { return; }
  let dealt = max(1.0, near(harm * select(1.0, 0.25, softened && b[i].guard != 0)));
  b[i].hp -= dealt;
  b[i].awake = 1;
  if (bleeds) { b[i].bleed = 3.0; }
  if (b[i].hp > 0.0) { return; }
  b[i].kind = K_corpse;
  b[i].hp = 0.0;
  b[i].tHas = 0;
  b[i].wx = 0.0;
  b[i].wz = 0.0;
  b[i].grip = 9.0;
  b[i].y = max(0.0, b[i].y);
  if (b[i].kg == 0.0) { b[i].gone = 1; }
  if (b[i].held != 0) { P.lead = max(0.0, P.lead - b[i].heldKg); }
  b[i].died = 1;
  W.killed += 1;
}

// What the dead leave: stolen silver, their own, now and then a tonic. Done once after each part of a step.
fn emptyTheDead() {
  let n0 = R.nb;
  for (var i = 0; i < n0; i++) {
    if (b[i].died == 0) { continue; }
    b[i].died = 0;
    let boss = b[i].boss != 0;
    for (var part = 0; part < 2; part++) {
      var kg = b[i].stolen;
      if (part == 1) {
        kg = near((1.0 + b[i].kg * 0.022 + roll() * 2.0) * select(1.0, 1.5, b[i].angry != 0) * select(1.0, 5.0, boss));
      }
      spill(b[i].x, b[i].z, kg);
    }
    if (roll() < select(0.14, 1.0, boss)) { _ = push(K_tonic, 0, b[i].x, b[i].z, 1.0, 0.25, 8.0); }
    if (S.leech > 0.0 && h == W.here) { heal(S.leech); }
  }
}

fn hurtPlayer(harm: f32, fromX: f32, fromZ: f32, knock: f32) -> bool {
  if (me.hp <= 0.0 || P.safe > 0.0 || P.dashing > 0.0) { return false; }
  if (has(HAS_shield) && P.shieldIn <= 0.0) {
    P.shieldIn = 6.0;
    P.safe = 0.35;
    return false;
  }
  me.hp = max(0.0, me.hp - max(1.0, near(harm * S.armor)));
  P.safe = 0.45;
  P.run = 0.0;
  if (knock != 0.0) {
    let gap = orOne(len(me.x - fromX, me.z - fromZ));
    let push = (knock * 90.0) / (S.kg + select(0.0, 160.0, P.braced != 0));
    me.vx += ((me.x - fromX) / gap) * push;
    me.vz += ((me.z - fromZ) / gap) * push;
  }
  W.hurtHow = 1;
  return true;
}

fn chainNear(x: f32, z: f32, reach: f32) -> i32 {
  var best = -1;
  var bestGap = reach;
  for (var c = 0; c < R.nchain; c++) {
    if (R.chain[c].cut != 0) { continue; }
    let gap = len(R.chain[c].x - x, R.chain[c].z - z);
    if (gap < bestGap) {
      bestGap = gap;
      best = c;
    }
  }
  return best;
}
fn chainsLeft(pan: i32) -> i32 {
  var n = 0;
  for (var c = 0; c < R.nchain; c++) { if (R.chain[c].cut == 0 && (pan < 0 || R.chain[c].pan == pan)) { n++; } }
  return n;
}
fn strainChain(c: i32, harm: f32) {
  if (R.chain[c].cut != 0 || R.chain[c].sound != 0) { return; }
  R.chain[c].hp -= harm;
  if (R.chain[c].hp > 0.0) { return; }
  R.chain[c].hp = 0.0;
  R.chain[c].cut = 1;
  if (chainsLeft(R.chain[c].pan) == 0 && R.dropping == 0.0) { R.dropping = 0.0001; }
}

// The weigher's numbers with this pack on.
fn statsFrom() {
  for (var k = 0; k < NUMBERS; k++) { P.s[k] = tab[BARE_AT + k]; }
  var flags = 0;
  var carried = P.silver + P.lead;
  if (P.hoists != 0) { carried += W.hoist.kg; }
  for (var q = 0; q < P.npack; q++) {
    let at = P.pack[q] * GEAR_WIDE;
    carried += tab[at];
    flags |= i32(tab[at + 2]);
    for (var k = 0; k < NUMBERS; k++) { P.s[k] = P.s[k] * tab[at + 3 + k * 2] + tab[at + 4 + k * 2]; }
  }
  P.flags = flags;
  S.vigor += P.moreVigor;
  S.carried = carried;
  S.kg = BODY_KG + carried;
  S.speed *= min(1.12, max(0.6, 1.14 - carried / 330.0));
  if ((flags & HAS_beggar) != 0 && P.silver < 10.0) { S.harm *= 1.4; }
  S.flat = select(0.0, floor(P.silver / 8.0), (flags & HAS_miser) != 0);
}
