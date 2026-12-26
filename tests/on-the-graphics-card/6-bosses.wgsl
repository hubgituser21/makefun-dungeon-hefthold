// What the four bosses want.
fn tallowBrain() {
  M.drip -= DT;
  if (M.drip <= 0.0) {
    M.drip = 0.4;
    pour(0, M.x, M.z, 0.25);
  }
  if (M.tHas != 0) { return; }
  if (crossed(0.7, 0.35, -1.0)) { calls = vec2i(FT_dripcook, FT_censerape); }
  if (M.hp < M.maxHp * 0.9 && gapMe() > 2.2) {
    for (var i = 0; i < R.nb; i++) {
      if (b[i].kind != K_barrel || b[i].fall != 0 || b[i].gone != 0) { continue; }
      if (gapTo(b[i].x, b[i].z) > M.r + b[i].r + 0.2) {
        stepTo(b[i].x, b[i].z, 1.5);
        return;
      }
      b[i].gone = 1;
      M.kg += 40.0;
      M.hp = min(M.maxHp, M.hp + 45.0);
      return;
    }
  }
  if (M.cool > 0.0) {
    stepTo(me.x, me.z, 1.0);
    return;
  }
  M.turnNo += 1;
  if (gapMe() < M.r + 1.6) {
    claw(M.r + 1.9, 0.9, 0.8, 8.0);
    return;
  }
  if (M.turnNo % 3 == 0) {
    drawDisc(me.x, me.z, 2.0, 1.05, 7.0, FX_leap, M.harm * 1.2);
    M.cool = 2.2;
    return;
  }
  let at = uphillOf(1.6);
  face(at.x, at.y);
  lob(select(SHOT_ember, SHOT_oil, M.turnNo % 2 != 0), at.x, at.y, 0.95, 1.1);
  M.cool = 1.5;
}

fn bailiffBrain() {
  let rage = M.hp < M.maxHp * 0.5;
  let gap = gapMe();
  let apart = me.pan != M.pan;
  if (rage && M.called == 0) {
    M.called = 1;
    calls = vec2i(FT_page, FT_crabclerk);
    callPan = 1 - M.pan;
  }
  if (M.leapIn > 0.0) { M.leapIn -= DT; }
  if (R.npan > 1 && !(M.leapIn > 0.0) && M.cool <= 0.0) {
    let o = 1 - M.pan;
    if (R.pan[o].lift > R.pan[M.pan].lift + 0.7 || apart) {
      drawDisc(select(R.pan[o].cx, me.x, apart), select(R.pan[o].cz, me.z, apart), 2.3, select(1.0, 0.8, rage), 9.0, FX_leap, M.harm * 1.3);
      M.cool = 1.6;
      M.leapIn = select(5.0, 3.5, rage);
      return;
    }
  }
  if (apart || gap > 4.0) {
    if (M.cool <= 0.0) {
      faceMe();
      lob(SHOT_weight, me.x + me.wx * 0.4, me.z + me.wz * 0.4, 1.0, 1.0);
      lobKg = 30.0;
      M.cool = select(2.2, 1.6, rage);
      return;
    }
    if (apart) { stand(); } else { stepTo(me.x, me.z, 1.0); }
    return;
  }
  if (gap < M.r + 1.5 && M.cool <= 0.0) { claw(M.r + 2.0, 0.85, 0.75, 9.0); }
  else { stepTo(me.x, me.z, 1.0); }
}

fn rainwrightBrain() {
  if (crossed(0.75, 0.5, 0.25)) {
    if (M.phase < 3 && chainsLeft(-1) > 2) {
      let c = chainNear(me.x, me.z, 40.0);
      if (c >= 0) { strainChain(c, 999.0); }
    }
    calls = select(vec2i(FT_eel, FT_eel), vec2i(FT_reeler, FT_heron), M.phase == 2);
  }
  let gap = gapMe();
  if (M.cool <= 0.0) {
    M.turnNo += 1;
    if (gap < M.r + 1.5) {
      claw(M.r + 2.0, 0.8, 0.65, 8.0);
      return;
    }
    if (M.turnNo % 3 == 0) {
      faceMe();
      drawLane(9.0, 0.6, 0.8, -10.0, FX_hook, 0.0);
      M.cool = 2.0;
      return;
    }
    for (var k = 0; k < 3; k++) {
      let reach = select(select(3.4, 2.0, k == 1), 0.5, k == 0);
      let at = uphillOf(reach);
      lob(SHOT_water, at.x, at.y, 0.7 + reach * 0.12, 0.9);
    }
    M.cool = 1.9;
    return;
  }
  let pan = M.pan;
  let deg = steepness(pan);
  if (deg > 3.0) {
    let x = M.x - (R.pan[pan].tx / deg) * 1.6;
    let z = M.z - (R.pan[pan].tz / deg) * 1.6;
    if (floorAt(x, z)) {
      stepTo(x, z, 1.0);
      return;
    }
  }
  if (gap > 3.0) { stepTo(me.x, me.z, 1.0); } else { stand(); }
}

fn lastweightBrain() {
  if (crossed(0.75, 0.5, 0.25)) {
    if (M.phase == 1) { calls = vec2i(FT_sail, FT_leech); }
    else if (M.phase == 2) { calls = vec2i(FT_dragger, FT_leech); }
    else { calls = vec2i(FT_ringer, -1); }
  }
  if (M.cool <= 0.0) {
    M.turnNo += 1;
    if (gapMe() < M.r + 1.7) {
      claw(M.r + 2.2, 1.0, 0.85, 10.0);
      return;
    }
    if (M.turnNo % 4 == 0) {
      drawDisc(M.x, M.z, 5.5, 1.2, 3.0, FX_toll, M.harm);
      M.cool = 2.4;
      return;
    }
    if (M.turnNo % 4 == 2) {
      drawDisc(me.x, me.z, 2.4, 1.1, 9.0, FX_leap, M.harm * 1.1);
      M.cool = 2.2;
      return;
    }
    faceMe();
    lob(SHOT_weight, me.x + me.wx * 0.4, me.z + me.wz * 0.4, 0.95, 1.0);
    lobKg = 40.0;
    M.cool = 1.7;
    return;
  }
  if (R.tick % 45 == 0 || M.hasGoal == 0) {
    if (M.turnNo % 2 != 0) { wantsSpot = true; }
    else {
      M.hasGoal = 1;
      M.goalX = me.x;
      M.goalZ = me.z;
    }
  }
  go = GO_TO_GOAL;
}
