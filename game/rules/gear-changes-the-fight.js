/**
 * GEAR CHANGES THE FIGHT, and it does so by what it weighs.
 * Everything carried is in use and everything carried tips the room. Any piece can also be thrown down as ballast.
 * Each entry: kg, the words shown for it, and what it does to the weigher's numbers and rules.
 */
export const BARE = {
  body: 70, vigor: 100, speed: 1, grip: 17, brace: 34, reach: 0, swing: 1, harm: 1, knock: 1, armor: 1, slack: 1,
  load: 1, braceKg: 0, hold: 1, throwing: 1, dash: 1, pull: 0, fallHarm: 1, windage: 1,
};

export const GEAR = {
  anvilhead: { name: 'ANVIL HEAD', kg: 40, tier: 1, says: 'ROOT BLOWS LAND LIKE AN ANVIL', do: (s) => { s.anvil = true; s.swing *= 1.15; } },
  spikedboots: { name: 'SPIKED BOOTS', kg: 6, tier: 1, says: 'STAND ON SLOPES 12° STEEPER', do: (s) => { s.grip += 12; } },
  kitecloak: { name: 'KITE CLOAK', kg: 2, tier: 1, says: 'FALLS DO NOT HURT', do: (s) => { s.fallHarm = 0; s.windage = 2; } },
  draghook: { name: 'DRAG HOOK', kg: 9, tier: 1, says: 'TIP BLOWS PULL INSTEAD OF PUSH', do: (s) => { s.hook = true; } },
  leadpouch: { name: 'LEAD POUCH', kg: 25, tier: 1, says: 'BRACING ADDS 80 KG', do: (s) => { s.braceKg += 80; } },
  corksoles: { name: 'CORK SOLES', kg: 1, tier: 1, says: 'THE ROOM FEELS HALF YOUR WEIGHT', do: (s) => { s.load *= 0.5; } },
  chainmail: { name: 'LINK COAT', kg: 18, tier: 1, says: 'TAKE 30% LESS HARM', do: (s) => { s.armor *= 0.7; } },
  oilskin: { name: 'OILSKIN', kg: 4, tier: 2, says: 'OIL NEVER SLIDES OR BURNS YOU', do: (s) => { s.oilskin = true; } },
  wicktip: { name: 'WICK TIP', kg: 3, tier: 2, says: 'HEAVY BLOWS SET FIRE', do: (s) => { s.wick = true; } },
  featherpoise: { name: 'FEATHER POISE', kg: 1, tier: 1, says: 'TIP BLOWS ARE 40% FASTER', do: (s) => { s.feather = true; } },
  bellbob: { name: 'BELL BOB', kg: 14, tier: 2, says: 'HEAVY BLOWS STUN ALL NEARBY', do: (s) => { s.bell = true; } },
  quicksilver: { name: 'QUICKSILVER BOB', kg: 8, tier: 2, says: '+3% HARM FOR EACH DEGREE OF TILT', do: (s) => { s.steep = 0.03; } },
  doorwedge: { name: 'DOOR WEDGE', kg: 5, tier: 1, says: 'DOORS OPEN AT TWICE THE GAP', do: (s) => { s.slack *= 2; } },
  tallowboots: { name: 'TALLOW BOOTS', kg: 2, tier: 1, says: 'DASH TWICE AS FAR', do: (s) => { s.dash *= 1.8; } },
  magnetstone: { name: 'MAGNET STONE', kg: 12, tier: 1, says: 'SILVER SLIDES TO YOU', do: (s) => { s.pull = 5; } },
  scaleshield: { name: 'PAN SHIELD', kg: 16, tier: 2, says: 'BLOCKS A BLOW EVERY 6 SECONDS', do: (s) => { s.shield = true; } },
  counterpoise: { name: 'COUNTERPOISE', kg: 20, tier: 3, says: 'YOUR WEIGHT PULLS THE FAR SIDE', do: (s) => { s.mirror = true; } },
  ratchet: { name: 'RATCHET GLOVE', kg: 7, tier: 2, says: 'EACH HIT IN A ROW: +10% HARM', do: (s) => { s.ratchet = true; } },
  corpsehook: { name: 'CORPSE HOOK', kg: 6, tier: 2, says: 'THROWN BODIES HIT TWICE AS HARD', do: (s) => { s.corpse = true; } },
  gravebellows: { name: 'GRAVE BELLOWS', kg: 10, tier: 2, says: 'DASHING BLOWS EVERYTHING BACK', do: (s) => { s.gust = true; } },
  plumbline: { name: 'PLUMB LINE', kg: 3, tier: 2, says: 'WHAT YOU TIP OFF LANDS TWICE AS HARD', do: (s) => { s.plumb = true; } },
  miserstooth: { name: "MISER'S TOOTH", kg: 4, tier: 2, says: '+1 HARM FOR EACH 8 KG OF SILVER', do: (s) => { s.miser = true; } },
  beggarscup: { name: "BEGGAR'S CUP", kg: 1, tier: 2, says: '+40% HARM UNDER 10 KG OF SILVER', do: (s) => { s.beggar = true; } },
  springheel: { name: 'SPRING HEEL', kg: 5, tier: 2, says: 'DASHES LAND WITH A SHOCK', do: (s) => { s.stomp = true; } },
  chaingrease: { name: 'CHAIN GREASE', kg: 3, tier: 2, says: 'STRAINED CHAINS SLOWLY RECOVER', do: (s) => { s.grease = true; } },
  sawbeam: { name: 'SAW BEAM', kg: 11, tier: 2, says: 'CUTS CHAINS FAST, MAKES BLOWS BLEED', do: (s) => { s.saw = true; } },
  glassbob: { name: 'GLASS BOB', kg: 3, tier: 3, says: 'DOUBLE HARM, BOTH WAYS', do: (s) => { s.harm *= 2; s.armor *= 1.7; } },
  thirdhand: { name: 'THIRD HAND', kg: 8, tier: 1, says: 'THROW TWICE AS FAR', do: (s) => { s.throwing *= 2; } },
  saltbag: { name: 'SALT BAG', kg: 10, tier: 2, says: 'PUTS OUT FIRE AND DRIES OIL UNDERFOOT', do: (s) => { s.salt = true; s.grip += 4; } },
  longbeam: { name: 'LONG BEAM', kg: 9, tier: 1, says: 'REACH 0.8 M FARTHER', do: (s) => { s.reach += 0.8; } },
  shortbeam: { name: 'STUB BEAM', kg: 5, tier: 1, says: 'SWING 25% FASTER, 0.4 M SHORTER', do: (s) => { s.reach -= 0.4; s.swing *= 0.75; } },
  mournermask: { name: "MOURNER'S MASK", kg: 3, tier: 2, says: 'THE FALLEN FEAR YOU', do: (s) => { s.dread = true; } },
  keelstone: { name: 'KEEL STONE', kg: 30, tier: 2, says: 'YOUR ROOM TILTS 40% LESS', do: (s) => { s.hold *= 1.66; } },
  mercuryheart: { name: 'MERCURY HEART', kg: 6, tier: 3, says: 'YOUR ROOM TILTS 50% MORE', do: (s) => { s.hold *= 0.66; s.grip += 6; } },
  tollpurse: { name: 'TOLL PURSE', kg: 5, tier: 1, says: 'WHAT YOU TIP OFF PAYS 4 KG AT ONCE', do: (s) => { s.toll = true; } },
  apron: { name: "FLENSER'S APRON", kg: 5, tier: 2, says: 'EACH KILL HEALS 4', do: (s) => { s.leech = 4; } },
  icenails: { name: 'GLAZE NAILS', kg: 4, tier: 2, says: 'GLAZE GRIPS LIKE GRATING', do: (s) => { s.nails = true; } },
  windlass: { name: 'WINDLASS BELT', kg: 12, tier: 3, says: 'WINDS YOU BACK UP ONCE A FLOOR', do: (s) => { s.windlass = true; } },
  lampyoke: { name: 'LAMP YOKE', kg: 7, tier: 3, says: 'SCORCHES WHATEVER STANDS NEAR', do: (s) => { s.scorch = 7; } },
  twinbobs: { name: 'TWIN BOBS', kg: 13, tier: 3, says: 'EVERY BLOW LANDS TWICE', do: (s) => { s.twin = true; } },
};

export const GEAR_IDS = Object.keys(GEAR);
export const PACK_SLOTS = 5;

/** Kilograms carried: every piece, the silver, and any lead that monsters stuck on. */
export const carriedKg = (p) => p.pack.reduce((n, id) => n + GEAR[id].kg, 0) + p.silver + (p.lead ?? 0) + (p.hoist?.kg ?? 0);

/** The weigher's numbers with this pack on. Heavy packs walk slowly, light ones quickly. */
export function statsFrom(p) {
  const s = { ...BARE };
  for (const id of p.pack) GEAR[id].do(s);
  const carried = carriedKg(p);
  s.vigor += p.moreVigor ?? 0;
  s.carried = carried;
  s.kg = s.body + carried;
  s.speed *= Math.min(1.12, Math.max(0.6, 1.14 - carried / 330));
  if (s.beggar && p.silver < 10) s.harm *= 1.4;
  s.flat = s.miser ? Math.floor(p.silver / 8) : 0;
  return s;
}
