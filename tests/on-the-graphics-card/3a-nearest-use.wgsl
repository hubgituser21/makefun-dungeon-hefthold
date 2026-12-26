// The thing E would act on now.
fn nearestUse() -> i32 {
  var best = -1;
  var bestGap = 1.75;
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (i == pi || b[i].fall != 0 || b[i].y > 0.3 || b[i].gone != 0) { continue; }
    let hoistable = kind == K_corpse || kind == K_barrel || kind == K_crate || kind == K_anvil;
    if (!(kind == K_gear || kind == K_tonic || kind == K_chest || kind == K_stall || (hoistable && P.hoists == 0 && b[i].kg <= 130.0))) { continue; }
    if ((kind == K_chest && b[i].opened != 0) || (kind == K_stall && b[i].sold != 0)) { continue; }
    let gap = len(b[i].x - me.x, b[i].z - me.z) - select(0.5, 0.0, hoistable);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return best;
}
