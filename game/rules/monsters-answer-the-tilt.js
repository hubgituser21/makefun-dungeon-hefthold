/**
 * MONSTERS ANSWER THE TILT, each in its own way. `brain` names the answer; the files in monsters/ carry it out.
 * grip: the slope in degrees at which it starts to slide. kg: what it adds to the floor, alive or dead.
 */
export const MONSTERS = {
  page: { name: 'PEWTER PAGE', brain: 'stalk', kg: 55, hp: 26, harm: 8, speed: 2.7, grip: 12, r: 0.42, land: 1, says: 'walks straight at you and slides like anyone' },
  kegboar: { name: 'KEG BOAR', brain: 'roll', kg: 90, hp: 38, harm: 13, speed: 2.0, grip: 3, r: 0.56, land: 1, says: 'rolls downhill and cannot stop' },
  snitch: { name: 'SNITCH', brain: 'thief', kg: 30, hp: 18, harm: 4, speed: 4.3, grip: 15, r: 0.36, land: 1, says: 'carries your ballast away' },
  crabclerk: { name: 'CRAB CLERK', brain: 'cling', kg: 110, hp: 48, harm: 13, speed: 1.4, grip: 40, r: 0.62, land: 1, says: 'grips any slope and weighs down your side' },
  linkrat: { name: 'LINK RAT', brain: 'gnaw', kg: 25, hp: 14, harm: 5, speed: 3.5, grip: 20, r: 0.34, land: 1, says: 'eats the chains' },
  kitelet: { name: 'KITELET', brain: 'fly', kg: 0, hp: 13, harm: 7, speed: 3.4, grip: 90, r: 0.42, land: 1, says: 'weighs nothing, falls nowhere' },
  dripcook: { name: 'DRIP COOK', brain: 'spit', kg: 70, hp: 30, harm: 6, speed: 1.9, grip: 13, r: 0.5, land: 2, says: 'pours oil uphill of you' },
  censerape: { name: 'EMBER APE', brain: 'ember', kg: 95, hp: 44, harm: 13, speed: 2.4, grip: 14, r: 0.58, land: 2, says: 'swings coals and lights the oil' },
  ooze: { name: 'INGOT OOZE', brain: 'split', kg: 120, hp: 58, harm: 10, speed: 1.6, grip: 9, r: 0.64, land: 2, says: 'splits in two, never loses a kilo' },
  leadcaster: { name: 'LEAD CASTER', brain: 'lead', kg: 75, hp: 34, harm: 5, speed: 2.0, grip: 15, r: 0.48, land: 2, says: 'sticks 10 kg of lead to you' },
  bellows: { name: 'SOOT BELLOWS', brain: 'gust', kg: 60, hp: 36, harm: 3, speed: 1.9, grip: 13, r: 0.52, land: 2, says: 'blows everyone toward the edge' },
  coffertoad: { name: 'COFFER TOAD', brain: 'hoard', kg: 80, hp: 54, harm: 12, speed: 2.1, grip: 12, r: 0.6, land: 2, says: 'eats loot and grows heavier' },
  heron: { name: 'HOOK HERON', brain: 'hook', kg: 50, hp: 32, harm: 8, speed: 2.4, grip: 17, r: 0.44, land: 3, says: 'hooks you downhill from afar' },
  ram: { name: 'GUTTER RAM', brain: 'ram', kg: 130, hp: 60, harm: 19, speed: 2.2, grip: 11, r: 0.64, land: 3, says: 'charges, and overshoots on a slope' },
  snail: { name: 'RAIN SNAIL', brain: 'slick', kg: 85, hp: 50, harm: 8, speed: 1.1, grip: 38, r: 0.56, land: 3, says: 'leaves a wet trail nothing can stand on' },
  bollard: { name: 'BOLLARD', brain: 'wedge', kg: 170, hp: 70, harm: 12, speed: 1.5, grip: 24, r: 0.62, land: 3, says: 'walks to wherever its weight tips you off' },
  reeler: { name: 'REEL WIDOW', brain: 'reel', kg: 65, hp: 38, harm: 9, speed: 2.8, grip: 30, r: 0.5, land: 3, says: 'winds a chain and lifts its corner' },
  eel: { name: 'GUTTER EEL', brain: 'twin', kg: 45, hp: 28, harm: 10, speed: 3.1, grip: 9, r: 0.44, land: 3, says: 'hunts in pairs, one on each side' },
  sail: { name: 'SAIL WRAITH', brain: 'sail', kg: 20, hp: 34, harm: 11, speed: 3.0, grip: 10, r: 0.5, land: 4, says: 'rides the wind through you' },
  stoneeater: { name: 'STONE EATER', brain: 'dig', kg: 140, hp: 78, harm: 17, speed: 1.6, grip: 24, r: 0.66, land: 4, says: 'bites holes in the floor' },
  dragger: { name: 'DEAD DRAGGER', brain: 'drag', kg: 90, hp: 58, harm: 13, speed: 2.3, grip: 19, r: 0.56, land: 4, says: 'drags corpses to your side' },
  lodestone: { name: 'LODESTONE', brain: 'magnet', kg: 150, hp: 72, harm: 9, speed: 1.2, grip: 21, r: 0.6, land: 4, says: 'pulls silver, gear and you' },
  leech: { name: 'PLUMB LEECH', brain: 'leech', kg: 15, hp: 18, harm: 3, speed: 3.8, grip: 30, r: 0.32, land: 4, says: 'hangs on you and gains weight' },
  ringer: { name: 'TOLL RINGER', brain: 'ring', kg: 100, hp: 64, harm: 11, speed: 1.8, grip: 18, r: 0.56, land: 4, says: 'its bell lifts everyone off the floor' },
};

export const BOSSES = {
  bailiff: { name: 'THE TWO-PAN BAILIFF', brain: 'bailiff', kg: 260, hp: 300, harm: 14, speed: 2.0, grip: 26, r: 1.05, land: 1, says: 'fights from whichever pan is higher' },
  tallowmother: { name: 'MOTHER TALLOW', brain: 'tallowmother', kg: 300, hp: 520, harm: 18, speed: 1.6, grip: 22, r: 1.2, land: 2, says: 'grows with every barrel she drinks' },
  rainwright: { name: 'THE RAINWRIGHT', brain: 'rainwright', kg: 210, hp: 640, harm: 19, speed: 2.4, grip: 30, r: 1.0, land: 3, says: 'floods the high side and cuts the low one' },
  lastweight: { name: 'THE LAST COUNTERWEIGHT', brain: 'lastweight', kg: 420, hp: 860, harm: 24, speed: 1.7, grip: 20, r: 1.3, land: 4, says: 'outweighs the whole floor' },
};

/** Deeper floors breed tougher monsters. */
export const hardened = (floor) => ({ hp: 1.5 + 0.16 * (floor - 1), harm: 1.15 + 0.07 * (floor - 1) });

export const foeOf = (type) => MONSTERS[type] ?? BOSSES[type];
