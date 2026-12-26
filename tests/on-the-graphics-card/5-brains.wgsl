// What each of the 24 monsters wants, in the order of the game's own files.
fn uphillOf(metres: f32) -> vec2f {
  let pan = me.pan;
  let deg = steepness(pan);
  if (deg < 1.5) { return vec2f(me.x, me.z); }
  let x = me.x - (R.pan[pan].tx / deg) * metres;
  let z = me.z - (R.pan[pan].tz / deg) * metres;
  if (floorAt(x, z)) { return vec2f(x, z); }
  return vec2f(me.x, me.z);
}

fn keepAway(far: f32) {
  let gap = gapMe();
  if (gap < far - 1.0) { stepAway(1.0); }
  else if (gap > far + 1.5) { stepTo(me.x, me.z, 1.0); }
  else {
    faceMe();
    stand();
  }
}

// The nearest thing of a sort: 1 silver, 2 silver or a corpse to eat, 3 a corpse out of the weigher's reach.
fn nearestOf(sort: i32) -> i32 {
  var best = -1;
  var bestGap = 1e9;
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (kind != K_silver && kind != K_corpse) { continue; }
    if (b[i].gone != 0 || b[i].fall != 0 || b[i].y > 0.3) { continue; }
    if (sort == 1 && (kind != K_silver || b[i].fresh > 0.0)) { continue; }
    if (sort == 2 && (b[i].fresh > 0.0 || b[i].kg >= 100.0)) { continue; }
    if (sort == 3 && (kind != K_corpse || len(b[i].x - me.x, b[i].z - me.z) <= 3.0)) { continue; }
    let gap = gapTo(b[i].x, b[i].z);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return best;
}

fn crossed(first: f32, second: f32, third: f32) -> bool {
  let shares = vec4f(first, second, third, 0.0);
  if (M.phase < 3 && M.hp < M.maxHp * shares[M.phase]) {
    M.phase += 1;
    return true;
  }
  return false;
}

fn think1() {
  let brain = i32(tab[FOES_AT + M.sort * 8]);
  let busy = M.tHas != 0;
  switch (brain) {
    case BR_roll: { rollBrain(); }
    case BR_cling: { if (!busy) { M.guard = 1; closeIn(0.75, 0.6, 6.0); } }
    case BR_slick: { slickBrain(); }
    case BR_leech: { leechBrain(); }
    case BR_fly: { flyBrain(); }
    case BR_wedge: { wedgeBrain(); }
    case BR_split: { splitBrain(); }
    case BR_magnet: { magnetBrain(); }
    case BR_spit: {
      keepAway(5.0);
      if (M.cool <= 0.0) {
        let at = uphillOf(1.4);
        faceAfter(at.x, at.y);
        lob(SHOT_oil, at.x, at.y, 0.9, 0.9);
        M.cool = 3.2;
      }
    }
    case BR_lead: {
      keepAway(5.5);
      if (M.cool <= 0.0) {
        faceAfter(me.x, me.z);
        lob(SHOT_lead, me.x + me.wx * 0.35, me.z + me.wz * 0.35, 0.8, 0.7);
        M.cool = 2.4;
      }
    }
    case BR_tallowmother: { tallowBrain(); }
    default: { if (!busy) { restOfTheBrains(brain); } }
  }
  if (busy && go == GO_NOWHERE && brain != BR_leech && brain != BR_spit && brain != BR_lead) { stand(); }
}

fn restOfTheBrains(brain: i32) {
  switch (brain) {
    case BR_stalk: { closeIn(0.55, 0.0, 4.0); }
    case BR_thief: { thiefBrain(); }
    case BR_gnaw: { gnawBrain(); }
    case BR_ember: { emberBrain(); }
    case BR_gust: { gustBrain(); }
    case BR_hoard: { hoardBrain(); }
    case BR_hook: { hookBrain(); }
    case BR_ram: { ramBrain(); }
    case BR_reel: { reelBrain(); }
    case BR_twin: { twinBrain(); }
    case BR_sail: { sailBrain(); }
    case BR_dig: { digBrain(); }
    case BR_drag: { dragBrain(); }
    case BR_ring: {
      if (M.cool <= 0.0 && gapMe() < 6.0) {
        drawDisc(M.x, M.z, 5.0, 1.1, 2.0, FX_toll, M.harm);
        M.cool = 4.4;
      } else { closeIn(0.6, 0.0, 4.0); }
    }
    case BR_bailiff: { bailiffBrain(); }
    case BR_rainwright: { rainwrightBrain(); }
    case BR_lastweight: { lastweightBrain(); }
    default: {}
  }
}

fn rollBrain() {
  let speed = len(M.vx, M.vz);
  if (speed > 3.0 && gapMe() < M.r + me.r + 0.25) { _ = hurtPlayer(M.harm * min(1.6, speed / 5.0), M.x, M.z, 5.0); }
  if (M.tHas != 0) { return; }
  if (M.cool <= 0.0 && gapMe() < 6.0) {
    faceMe();
    drawLane(5.2, 0.55, 0.7, 4.0, FX_rush, 9.0);
    M.cool = 2.4;
    return;
  }
  stepTo(me.x, me.z, 0.8);
}

fn slickBrain() {
  M.wet -= DT;
  if (M.wet <= 0.0) {
    M.wet = 0.5;
    pour(1, M.x, M.z, 0.5);
  }
  if (M.tHas == 0) { closeIn(0.9, 0.8, 3.0); }
}

fn leechBrain() {
  if (M.held == 0) {
    if (gapMe() < 0.8 && M.cool <= 0.0 && !(P.dashing > 0.0)) {
      M.held = 1;
      M.heldKg = 0.0;
    } else { stepTo(me.x, me.z, 1.0); }
    return;
  }
  M.x = me.x - me.ax * 0.45;
  M.z = me.z - me.az * 0.45;
  M.pan = me.pan;
  M.wx = 0.0;
  M.wz = 0.0;
  let gain = min(6.0 * DT, 45.0 - M.heldKg);
  M.heldKg += gain;
  P.lead += gain;
  M.bite -= DT;
  if (M.bite <= 0.0) {
    M.bite = 1.6;
    _ = hurtPlayer(M.harm, 0.0, 0.0, 0.0);
  }
  if (P.dashing > 0.0 || me.fall != 0) {
    P.lead = max(0.0, P.lead - M.heldKg);
    M.held = 0;
    M.cool = 1.8;
    M.vx = -me.ax * 6.0;
    M.vz = -me.az * 6.0;
  }
}

fn flyBrain() {
  M.flies = 1;
  if (M.tHas != 0) { return; }
  M.orbit += DT * 0.9;
  if (M.cool <= 0.0 && gapMe() < 5.0) {
    faceMe();
    drawLane(5.5, 0.4, 0.6, 4.0, FX_rush, 9.0);
    M.cool = 2.6;
    return;
  }
  let reach = select(3.4, 4.6, M.cool > 1.2);
  stepTo(me.x + cos(M.orbit) * reach, me.z + sin(M.orbit) * reach, 1.0);
}

fn wedgeBrain() {
  M.guard = 1;
  if (M.tHas != 0) { return; }
  if (gapMe() < 2.1) {
    closeIn(0.8, 0.4, 9.0);
    return;
  }
  wantsSpot = M.hasGoal == 0 || R.tick % 30 == 0;
  go = GO_TO_GOAL;
  faceAfter(me.x, me.z);
}

fn splitBrain() {
  if (M.hp < M.maxHp * 0.55 && M.kg > 35.0) {
    let n = R.nb;
    if (n >= CAP_BODIES) { W.full = 1; }
    else {
      R.nb = n + 1;
      R.ids += 1;
      let hp = ceil(M.hp / 2.0);
      b[n] = b[mi];
      b[n].id = (h + 1) * 16384 + R.ids;
      b[n].kg = floor(M.kg / 2.0);
      b[n].hp = hp;
      b[n].maxHp = hp;
      b[n].r = M.r * 0.8;
      b[n].vx = -M.az * 5.0;
      b[n].vz = M.ax * 5.0;
      b[n].stolen = 0.0;
      b[n].tHas = 0;
      M.kg = ceil(M.kg / 2.0);
      M.hp = hp;
      M.maxHp = hp;
      M.r = b[n].r;
      M.vx = M.az * 5.0;
      M.vz = -M.ax * 5.0;
    }
  }
  if (M.tHas == 0) { closeIn(0.6, 0.0, 4.0); }
}

fn magnetBrain() {
  let pan = M.pan;
  let deg = steepness(pan);
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (i == mi || b[i].fall != 0 || kind == K_foe || kind == K_corpse || b[i].bolted != 0) { continue; }
    let gap = gapTo(b[i].x, b[i].z);
    if (gap > 6.5 || gap < 1.0) { continue; }
    var pull = 14.0 * DT;
    if (kind == K_player) { pull = select(7.0, 0.0, P.braced != 0) * DT; }
    b[i].vx += ((M.x - b[i].x) / gap) * pull;
    b[i].vz += ((M.z - b[i].z) / gap) * pull;
  }
  if (M.tHas != 0) { return; }
  if (gapMe() < 2.0) {
    closeIn(0.7, 0.0, 5.0);
    return;
  }
  stand();
  if (deg < 2.0) { return; }
  let ux = R.pan[pan].tx / deg;
  let uz = R.pan[pan].tz / deg;
  let x = M.x + ux * 1.4;
  let z = M.z + uz * 1.4;
  if (floorAt(x, z) && floorAt(x + ux, z + uz)) { stepTo(x, z, 1.0); }
}

fn thiefBrain() {
  if (M.stolen < 14.0) {
    let i = nearestOf(1);
    if (i >= 0) {
      if (gapTo(b[i].x, b[i].z) > 0.55) {
        stepTo(b[i].x, b[i].z, 1.1);
        return;
      }
      M.stolen += b[i].kg;
      M.kg += b[i].kg;
      b[i].gone = 1;
      return;
    }
  }
  if (M.stolen > 0.0) { stepAway(1.0); } else { closeIn(0.4, 0.0, 4.0); }
}

fn gnawBrain() {
  closeIn(0.4, 0.0, 4.0);
  if (gapMe() < 1.7) { return; }
  let c = chainNear(M.x, M.z, 40.0);
  if (c < 0) { return; }
  if (R.chain[c].sound != 0) { return; }
  if (gapTo(R.chain[c].x, R.chain[c].z) > M.r + 0.75) {
    stepTo(R.chain[c].x, R.chain[c].z, 1.0);
    return;
  }
  stand();
  face(R.chain[c].x, R.chain[c].z);
  M.gnawing += DT;
  if (M.gnawing > 0.5) {
    M.gnawing = 0.0;
    strainChain(c, 5.0);
  }
}

fn emberBrain() {
  let gap = gapMe();
  if (M.cool <= 0.0 && gap > 2.4) {
    var wet = false;
    for (var k = 0; k < R.w * R.d; k++) { if (R.oil[k] > 0.25) { wet = true; break; } }
    if (wet) {
      let at = uphillOf(1.0);
      face(at.x, at.y);
      lob(SHOT_ember, at.x, at.y, 0.85, 0.8);
      M.cool = 3.4;
      return;
    }
  }
  if (gap < 2.2 && M.cool <= 0.0) {
    faceMe();
    drawDisc(M.x + M.ax, M.z + M.az, 1.7, 0.7, 6.0, FX_coals, M.harm);
    M.cool = 1.8;
    return;
  }
  closeIn(0.6, 0.0, 4.0);
}

fn gustBrain() {
  if (M.hasEdge == 0 || M.cool > 1.8) {
    let drop = nearestDrop(me.x, me.z);
    M.hasEdge = 1;
    M.edgeX = drop.x;
    M.edgeZ = drop.y;
  }
  let dx = me.x - M.edgeX;
  let dz = me.z - M.edgeZ;
  let gap = orOne(len(dx, dz));
  let x = me.x + (dx / gap) * 3.0;
  let z = me.z + (dz / gap) * 3.0;
  if (M.cool <= 0.0 && gapMe() < 5.0) {
    faceMe();
    draw(SH_cone, M.x, M.z, 5.4, 0.55, 0.8, 11.0, FX_gust, 0.0, M.harm);
    M.cool = 2.8;
    return;
  }
  let there = floorAt(x, z);
  stepTo(select(me.x, x, there), select(me.z, z, there), 1.0);
}

fn hoardBrain() {
  closeIn(0.7, 0.0, 6.0);
  let i = nearestOf(2);
  if (i < 0) { return; }
  let gap = gapTo(b[i].x, b[i].z);
  if (gap >= 6.0 || M.stolen >= 60.0) { return; }
  if (gap > M.r + 0.4) {
    stepTo(b[i].x, b[i].z, 1.0);
    return;
  }
  go = GO_NOWHERE;
  let kg = min(30.0, b[i].kg);
  if (b[i].kind == K_silver) { M.stolen += kg; }
  M.kg += kg;
  M.hp += kg * 0.5;
  M.speed = max(1.1, M.speed - kg * 0.012);
  b[i].gone = 1;
}

fn hookBrain() {
  let gap = gapMe();
  if (M.cool <= 0.0 && gap < 6.5) {
    faceMe();
    drawLane(6.8, 0.32, 0.75, -9.0, FX_hook, 0.0);
    M.cool = 3.0;
    return;
  }
  if (gap < 3.0) { stepAway(1.0); } else if (gap > 6.0) { stepTo(me.x, me.z, 1.0); } else { stand(); }
}

fn ramBrain() {
  let pan = M.pan;
  let deg = steepness(pan);
  let gap = gapMe();
  if (M.cool <= 0.0 && gap < 7.5 && gap > 1.4) {
    faceMe();
    drawLane(6.5, 0.7, 0.8, 4.0, FX_rush, 10.0 + deg * 0.12);
    M.cool = 3.0;
    return;
  }
  var ux = -M.ax;
  var uz = -M.az;
  if (deg > 2.0) {
    ux = -R.pan[pan].tx / deg;
    uz = -R.pan[pan].tz / deg;
  }
  stepTo(me.x + ux * 4.5, me.z + uz * 3.0, 1.0);
}

fn reelBrain() {
  closeIn(0.5, 0.0, 4.0);
  var again = M.corner == 0 || M.corner > R.nchain;
  if (!again) { again = R.chain[M.corner - 1].cut != 0; }
  if (again) {
    var best = 0;
    var far = -1e9;
    for (var c = 0; c < R.nchain; c++) {
      let gap = select(len(R.chain[c].x - me.x, R.chain[c].z - me.z), -1.0, R.chain[c].cut != 0);
      if (gap > far) {
        far = gap;
        best = c + 1;
      }
    }
    M.corner = best;
  }
  let c = M.corner - 1;
  if (c < 0 || gapMe() < 1.9) { return; }
  if (gapTo(R.chain[c].x, R.chain[c].z) > M.r + 0.8) {
    stepTo(R.chain[c].x, R.chain[c].z, 1.0);
    return;
  }
  stand();
  face(R.pan[M.pan].cx, R.pan[M.pan].cz);
  M.gripNow = 60.0;
  R.chain[c].reel = min(3.5, R.chain[c].reel + 0.9 * DT);
}

fn twinBrain() {
  var o = -1;
  for (var i = 0; i < R.nb; i++) {
    if (b[i].kind == K_foe && b[i].sort == FT_eel && i != mi && b[i].fall == 0) {
      o = i;
      break;
    }
  }
  if (o < 0) {
    closeIn(0.4, 0.0, 4.0);
    return;
  }
  let gap = len(me.x - b[o].x, me.z - b[o].z);
  if (gapMe() < 2.0 && M.cool <= 0.0) {
    faceMe();
    drawLane(2.6, 0.4, 0.5, 5.0, 0, 0.0);
    M.cool = 1.6;
    if (gap < 2.6) { b[o].cool = min(b[o].cool, 0.05); }
    return;
  }
  stepTo(me.x - ((b[o].x - me.x) / orOne(gap)) * 1.6, me.z - ((b[o].z - me.z) / orOne(gap)) * 1.6, 1.0);
}

fn sailBrain() {
  M.windage = select(1.0, 2.2, R.gust > 0.0);
  if (R.gust > 0.0 && gapMe() > 1.6) {
    let x = me.x - R.windX * 3.0;
    let z = me.z - R.windZ * 3.0;
    let there = floorAt(x, z);
    stepTo(select(me.x, x, there), select(me.z, z, there), 1.3);
    return;
  }
  closeIn(0.45, 0.0, 5.0);
}

fn digBrain() {
  if (gapMe() < 3.0 && M.cool <= 0.0) {
    faceMe();
    drawDisc(floor(me.x) + 0.5, floor(me.z) + 0.5, 0.95, 0.95, 3.0, FX_bite, M.harm);
    M.cool = 3.2;
    return;
  }
  closeInNear(0.7, 0.0, 4.0, 1.2);
}

fn dragBrain() {
  closeIn(0.6, 0.0, 6.0);
  var i = -1;
  if (M.towing != 0) { for (var k = 0; k < R.nb; k++) { if (b[k].id == M.towing && b[k].gone == 0 && b[k].fall == 0) { i = k; break; } } }
  if (i >= 0) {
    if (gapMe() < 2.4) {
      M.towing = 0;
      return;
    }
    let cx = R.pan[M.pan].cx;
    b[i].x = M.x - M.ax * (M.r + b[i].r);
    b[i].z = M.z - M.az * (M.r + b[i].r);
    b[i].vx = 0.0;
    b[i].vz = 0.0;
    stepTo(cx + sign(me.x - cx) * max(1.5, abs(me.x - cx)), me.z, 0.7);
    return;
  }
  M.towing = 0;
  if (gapMe() <= 2.6) { return; }
  i = nearestOf(3);
  if (i < 0) { return; }
  if (gapTo(b[i].x, b[i].z) > M.r + b[i].r + 0.15) {
    stepTo(b[i].x, b[i].z, 1.0);
    return;
  }
  M.towing = b[i].id;
  go = GO_NOWHERE;
}
