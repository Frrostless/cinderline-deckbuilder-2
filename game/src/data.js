// EMBERLINE data tables. Cards are tuples:
// [id, name, kind, cost, rarity, effects, upgradedEffects, exhaust?]
// kind: atk | skl | pow | sta    rarity: starter | common | uncommon | rare | status
// effect ops: dmg, dmgAll, hits (repeat previous dmg), block, draw, energy,
// heat (stoke), vent, str, dex, vuln, weak, scorch (burn stacks on foe),
// heal, thorns, loseHp, gold, plate (block retained each turn), power flags:
// forge (str/turn), bellows (heat/turn), insulation (less overpressure),
// momentum (draw when venting), emberHeart (heal on kill)
const C = (id, n, t, c, r, fx, up, x) => ({ id, n, t, c, r, fx, up, x: !!x });

export const CARDS = [
  // ---- starters ----
  C('shovel', 'Coal Shovel', 'atk', 1, 'starter', [['dmg', 6], ['heat', 1]], [['dmg', 9], ['heat', 1]]),
  C('brace', 'Brace the Boiler', 'skl', 1, 'starter', [['block', 5]], [['block', 8]]),
  C('stoke', 'Stoke', 'skl', 0, 'starter', [['heat', 3]], [['heat', 4], ['draw', 1]]),
  // ---- commons ----
  C('jab', 'Poker Jab', 'atk', 1, 'common', [['dmg', 5], ['heat', 1], ['draw', 1]], [['dmg', 7], ['heat', 1], ['draw', 1]]),
  C('swing', 'Sledge Swing', 'atk', 2, 'common', [['dmg', 13], ['heat', 2]], [['dmg', 17], ['heat', 2]]),
  C('twin', 'Twin Pokers', 'atk', 1, 'common', [['dmg', 4], ['hits', 2], ['heat', 1]], [['dmg', 5], ['hits', 2], ['heat', 1]]),
  C('sweep', 'Ash Sweep', 'atk', 1, 'common', [['dmgAll', 5], ['heat', 1]], [['dmgAll', 7], ['heat', 1]]),
  C('plateup', 'Rivet Plating', 'skl', 1, 'common', [['block', 7]], [['block', 10]]),
  C('valve', 'Crack the Valve', 'skl', 0, 'common', [['vent', 3], ['block', 3]], [['vent', 4], ['block', 5]]),
  C('bellows1', 'Hand Bellows', 'skl', 1, 'common', [['heat', 2], ['draw', 2]], [['heat', 2], ['draw', 3]]),
  C('shove', 'Shove into the Firebox', 'atk', 1, 'common', [['dmg', 7], ['vuln', 1]], [['dmg', 9], ['vuln', 2]]),
  C('soot', 'Soot in the Eyes', 'skl', 1, 'common', [['weak', 2]], [['weak', 3]]),
  C('kindle', 'Kindling', 'atk', 0, 'common', [['dmg', 3], ['heat', 2]], [['dmg', 5], ['heat', 2]]),
  C('bucket', 'Bucket of Slag', 'atk', 1, 'common', [['dmg', 8], ['loseHp', 2]], [['dmg', 12], ['loseHp', 2]]),
  C('gauge', 'Read the Gauge', 'skl', 1, 'common', [['draw', 2], ['vent', 1]], [['draw', 3], ['vent', 1]]),
  C('shieldheat', 'Heat Shield', 'skl', 1, 'common', [['blockHeat', 1]], [['blockHeat', 1], ['draw', 1]]),
  C('spike', 'Pressure Spike', 'atk', 1, 'common', [['dmgHeat', 2]], [['dmgHeat', 3]]),
  C('patch', 'Patch the Hull', 'skl', 1, 'common', [['block', 4], ['heal', 2]], [['block', 6], ['heal', 3]], true),
  C('shunt', 'Shunt', 'skl', 0, 'common', [['vent', 2], ['energy', 1]], [['vent', 3], ['energy', 1]]),
  C('embertoss', 'Ember Toss', 'atk', 1, 'common', [['dmg', 4], ['scorch', 3]], [['dmg', 6], ['scorch', 4]]),
  C('railspike', 'Rail Spike', 'atk', 1, 'common', [['dmg', 6], ['block', 4]], [['dmg', 8], ['block', 6]]),
  C('furnacekick', 'Furnace Kick', 'atk', 2, 'common', [['dmg', 10], ['vent', 3]], [['dmg', 14], ['vent', 3]]),
  // ---- uncommons ----
  C('backdraft', 'Backdraft', 'atk', 2, 'uncommon', [['dmgAll', 8], ['vent', 4]], [['dmgAll', 11], ['vent', 4]]),
  C('overdrive', 'Overdrive', 'skl', 1, 'uncommon', [['energy', 2], ['heat', 3]], [['energy', 2], ['heat', 2]]),
  C('muscle', 'Fireman\u2019s Muscle', 'pow', 1, 'uncommon', [['str', 2]], [['str', 3]]),
  C('footwork', 'Catwalk Footwork', 'pow', 1, 'uncommon', [['dex', 2]], [['dex', 3]]),
  C('thorns', 'Bristle Plating', 'pow', 1, 'uncommon', [['thorns', 3]], [['thorns', 4]]),
  C('forge', 'Living Forge', 'pow', 2, 'uncommon', [['forge', 1]], [['forge', 1], ['draw', 1]]),
  C('insulate', 'Asbestos Lining', 'pow', 1, 'uncommon', [['insulation', 2]], [['insulation', 3]]),
  C('momentum', 'Steam Momentum', 'pow', 1, 'uncommon', [['momentum', 1]], [['momentum', 1], ['draw', 1]]),
  C('scorchwave', 'Scorch Wave', 'atk', 2, 'uncommon', [['dmgAll', 6], ['scorchAll', 3], ['heat', 2]], [['dmgAll', 8], ['scorchAll', 4], ['heat', 2]]),
  C('execute', 'Coup de Furnace', 'atk', 2, 'uncommon', [['dmg', 16], ['heat', 3]], [['dmg', 21], ['heat', 3]]),
  C('whistle', 'Screaming Whistle', 'skl', 1, 'uncommon', [['weakAll', 2], ['vent', 2]], [['weakAll', 3], ['vent', 2]], true),
  C('expose', 'Expose the Seams', 'skl', 1, 'uncommon', [['vuln', 3]], [['vuln', 4]]),
  C('siphon', 'Siphon Steam', 'atk', 1, 'uncommon', [['dmg', 7], ['heal', 3]], [['dmg', 9], ['heal', 4]]),
  C('barricade', 'Barricade of Sleepers', 'skl', 2, 'uncommon', [['block', 14], ['vent', 2]], [['block', 18], ['vent', 2]]),
  C('chain', 'Chain Lightning Rod', 'atk', 1, 'uncommon', [['dmg', 5], ['hits', 3], ['heat', 2]], [['dmg', 6], ['hits', 3], ['heat', 2]]),
  C('reignite', 'Reignite', 'skl', 0, 'uncommon', [['heat', 2], ['energy', 1], ['draw', 1]], [['heat', 2], ['energy', 1], ['draw', 2]], true),
  C('coolant', 'Coolant Flush', 'skl', 1, 'uncommon', [['vent', 6], ['heal', 3]], [['vent', 8], ['heal', 4]], true),
  C('plated', 'Plated Hull', 'pow', 2, 'uncommon', [['plate', 3]], [['plate', 4]]),
  C('grease', 'Grease the Wheels', 'skl', 1, 'uncommon', [['draw', 3], ['heat', 1]], [['draw', 4], ['heat', 1]]),
  C('slagheap', 'Slag Heap', 'atk', 2, 'uncommon', [['dmg', 9], ['block', 9], ['heat', 1]], [['dmg', 12], ['block', 12], ['heat', 1]]),
  C('frenzy', 'Stoking Frenzy', 'skl', 1, 'uncommon', [['heat', 4], ['str', 1]], [['heat', 4], ['str', 2]]),
  C('ventblast', 'Vent Blast', 'atk', 1, 'uncommon', [['dmgVent', 2]], [['dmgVent', 3]]),
  // ---- rares ----
  C('meltdown', 'MELTDOWN', 'atk', 3, 'rare', [['dmgAllHeat', 3], ['vent', 12]], [['dmgAllHeat', 4], ['vent', 12]], true),
  C('heart', 'Ember Heart', 'pow', 2, 'rare', [['emberHeart', 3]], [['emberHeart', 4]]),
  C('bellowsP', 'Great Bellows', 'pow', 2, 'rare', [['bellows', 2], ['energyTurn', 1]], [['bellows', 2], ['energyTurn', 1], ['draw', 1]]),
  C('inferno', 'Inferno Draft', 'atk', 2, 'rare', [['dmg', 8], ['hits', 3], ['scorch', 4], ['heat', 3]], [['dmg', 10], ['hits', 3], ['scorch', 5], ['heat', 3]]),
  C('phoenix', 'Phoenix Valve', 'skl', 2, 'rare', [['heal', 10], ['vent', 5]], [['heal', 14], ['vent', 5]], true),
  C('juggernaut', 'Juggernaut Boiler', 'pow', 3, 'rare', [['str', 3], ['dex', 2], ['thorns', 2]], [['str', 4], ['dex', 3], ['thorns', 3]]),
  C('whitehot', 'White-Hot', 'skl', 1, 'rare', [['heat', 6], ['draw', 3], ['energy', 1]], [['heat', 6], ['draw', 4], ['energy', 1]], true),
  C('derail', 'Derail', 'atk', 3, 'rare', [['dmg', 28], ['loseHp', 4], ['heat', 2]], [['dmg', 36], ['loseHp', 4], ['heat', 2]]),
  C('glassstorm', 'Glass Storm', 'atk', 2, 'rare', [['dmgAll', 12], ['vulnAll', 2], ['heat', 2]], [['dmgAll', 15], ['vulnAll', 2], ['heat', 2]]),
  C('secondwind', 'Second Wind', 'skl', 1, 'rare', [['block', 8], ['draw', 2], ['energy', 1]], [['block', 11], ['draw', 3], ['energy', 1]]),
  C('crown', 'Crown of Cinders', 'pow', 2, 'rare', [['forge', 1], ['insulation', 2], ['thorns', 2]], [['forge', 2], ['insulation', 2], ['thorns', 2]]),
  C('laststop', 'Last Stop', 'atk', 2, 'rare', [['dmg', 14], ['heal', 5], ['vent', 3]], [['dmg', 18], ['heal', 7], ['vent', 3]], true),
  C('coalheart', 'Coal Heart', 'pow', 1, 'uncommon', [['bellows', 1], ['insulation', 1]], [['bellows', 1], ['insulation', 2]]),
  C('ashenblade', 'Ashen Blade', 'atk', 1, 'common', [['dmg', 6], ['scorch', 2]], [['dmg', 8], ['scorch', 3]]),
  C('timetable', 'Burning Timetable', 'skl', 0, 'rare', [['draw', 2], ['energy', 1], ['heat', 2]], [['draw', 3], ['energy', 1], ['heat', 2]], true),
  // ---- status / curses (unplayable-ish, clog the deck; upgrade softens them) ----
  C('slag', 'Slag', 'sta', 99, 'status', [['clog', 1]], [['clog', 0]]),
  C('cinder', 'Cinder in the Eye', 'sta', 99, 'status', [['clog', 1], ['endHeat', 1]], [['clog', 0]]),
  C('doubt', 'Doubt', 'sta', 99, 'status', [['clog', 1], ['endWeak', 1]], [['clog', 0], ['endWeak', 0]]),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

// Enemies: [id, name, act, tier, hp, moves]  move: [kind, amount, weight]
// kinds: atk, multi (amount = per-hit, hits fixed by name suffix in amt2), block,
// buff (+str), weak, vuln, curse (add Slag), stoke (raise your heat), heal, charge
const E = (id, n, act, tier, hp, moves, glyph) => ({ id, n, act, tier, hp, moves, glyph });
export const FOES = [
  // Act 1 — the Ashen Yard
  E('rat', 'Cinder Rat', 1, 'normal', 26, [['atk', 6, 3], ['atk', 4, 2], ['buff', 1, 1]], '🐀'),
  E('golem1', 'Slag Golem', 1, 'normal', 40, [['atk', 9, 3], ['block', 8, 2], ['charge', 0, 1]], '🗿'),
  E('imp', 'Soot Imp', 1, 'normal', 24, [['atk', 5, 2], ['stoke', 2, 2], ['weak', 1, 1]], '👺'),
  E('hound', 'Ash Hound', 1, 'normal', 30, [['multi', 3, 3], ['atk', 8, 2]], '🐺'),
  E('cultist', 'Furnace Acolyte', 1, 'normal', 32, [['buff', 2, 2], ['atk', 7, 3]], '🧙'),
  E('spider', 'Boiler Spider', 1, 'normal', 28, [['atk', 6, 2], ['vuln', 1, 2], ['curse', 1, 1]], '🕷️'),
  E('wraith1', 'Yard Wraith', 1, 'elite', 62, [['atk', 11, 3], ['weak', 2, 1], ['multi', 4, 2]], '👻'),
  E('brute', 'Foreman Brute', 1, 'elite', 78, [['atk', 13, 3], ['buff', 2, 1], ['block', 12, 1]], '🦍'),
  E('mother', 'Mother of Furnaces', 1, 'boss', 106, [['atk', 12, 3], ['stoke', 3, 2], ['buff', 2, 1], ['multi', 5, 2], ['heal', 10, 1]], '🔥'),
  // Act 2 — the Glass Flats
  E('scorpion', 'Glass Scorpion', 2, 'normal', 44, [['atk', 10, 3], ['vuln', 2, 1], ['multi', 4, 2]], '🦂'),
  E('mirage', 'Heat Mirage', 2, 'normal', 38, [['weak', 2, 2], ['atk', 9, 3], ['stoke', 2, 1]], '🌫️'),
  E('knight', 'Vitrum Knight', 2, 'normal', 56, [['block', 14, 2], ['atk', 12, 3]], '♞'),
  E('siren', 'Dune Siren', 2, 'normal', 42, [['curse', 1, 2], ['atk', 9, 2], ['heal', 8, 1]], '🧜'),
  E('beetle', 'Kiln Beetle', 2, 'normal', 50, [['atk', 11, 2], ['buff', 2, 2], ['block', 10, 1]], '🪲'),
  E('shard', 'Shard Revenant', 2, 'normal', 46, [['multi', 5, 3], ['atk', 13, 2]], '💎'),
  E('leviathanPup', 'Glass Leviathan Pup', 2, 'elite', 96, [['atk', 15, 3], ['charge', 0, 1], ['weak', 2, 1]], '🐋'),
  E('warden', 'Flats Warden', 2, 'elite', 104, [['atk', 14, 2], ['block', 16, 1], ['buff', 3, 1], ['multi', 6, 2]], '🛡️'),
  E('leviathan', 'The Glass Leviathan', 2, 'boss', 150, [['atk', 16, 3], ['multi', 7, 2], ['vuln', 2, 1], ['charge', 0, 1], ['heal', 14, 1]], '🐉'),
  // Act 3 — the Terminus That Isn\u2019t
  E('conductor', 'Pale Conductor', 3, 'normal', 62, [['curse', 1, 2], ['atk', 14, 3], ['weak', 2, 1]], '🎩'),
  E('engine', 'Runaway Engine', 3, 'normal', 74, [['charge', 0, 2], ['atk', 15, 3], ['stoke', 3, 1]], '🚂'),
  E('angel', 'Ash Angel', 3, 'normal', 66, [['heal', 12, 1], ['atk', 15, 3], ['buff', 2, 1]], '🪽'),
  E('twin2', 'Twin Stokers', 3, 'normal', 58, [['multi', 6, 3], ['stoke', 2, 2]], '👥'),
  E('void', 'Cold Void', 3, 'normal', 70, [['weak', 2, 2], ['vuln', 2, 1], ['atk', 16, 3]], '🕳️'),
  E('saint', 'Saint of Soot', 3, 'elite', 116, [['atk', 18, 3], ['curse', 2, 1], ['heal', 16, 1], ['multi', 7, 2]], '⛪'),
  E('dread', 'Dreadnought', 3, 'elite', 128, [['block', 20, 1], ['atk', 19, 3], ['buff', 3, 1]], '⚙️'),
  E('station', 'The Station at the End of Heat', 3, 'boss', 198, [['atk', 19, 3], ['multi', 8, 2], ['stoke', 4, 2], ['buff', 3, 1], ['charge', 0, 1], ['heal', 18, 1]], '🌋'),
];
export const FOE_BY_ID = Object.fromEntries(FOES.map(f => [f.id, f]));

// Relics: hooks read by the engine via `hook` + `amt`.
const R = (id, n, hook, amt, txt, glyph) => ({ id, n, hook, amt, txt, glyph });
export const RELICS = [
  R('kettle', 'Singing Kettle', 'startBlock', 6, 'Start each fight with 6 Block.', '🫖'),
  R('gloves', 'Asbestos Gloves', 'overpressure', 1, 'Overpressure burns 1 less.', '🧤'),
  R('gaugeR', 'Brass Gauge', 'pressure', 2, 'Pressure: +1 damage per 2 heat instead of 3.', '🧭'),
  R('coalbag', 'Bottomless Coal Bag', 'startHeat', 3, 'Start each fight at 3 heat.', '🪨'),
  R('valveR', 'Safety Valve', 'ventBlock', 2, 'Venting grants 2 Block.', '🔩'),
  R('lantern', 'Signal Lantern', 'startDraw', 1, 'Draw 1 extra card on turn 1.', '🏮'),
  R('boots', 'Iron Boots', 'maxHp', 12, '+12 max HP.', '🥾'),
  R('wrench', 'Golden Wrench', 'shopDiscount', 25, 'Shop prices 25% off.', '🔧'),
  R('thermos', 'Thermos of Broth', 'restHeal', 15, 'Rest healing +15%.', '🍲'),
  R('bell', 'Station Bell', 'killHeal', 2, 'Heal 2 when a foe dies.', '🔔'),
  R('ticket', 'Golden Ticket', 'rewardChoice', 1, 'Card rewards offer 1 extra choice.', '🎟️'),
  R('pouch', 'Potion Pouch', 'potionSlots', 1, '+1 potion slot.', '👝'),
  R('anvil', 'Pocket Anvil', 'startStr', 1, 'Start each fight with 1 Strength.', '⚒️'),
  R('feather', 'Phoenix Feather', 'revive', 1, 'Once: survive death at 30% HP.', '🪶'),
  R('compass', 'Ash Compass', 'goldBonus', 30, '+30% gold from fights.', '🧲'),
  R('crownR', 'Cinder Crown', 'turnEnergy', 1, '+1 energy each turn. Start fights at +2 heat.', '👑'),
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

export const POTIONS = [
  { id: 'tonic', n: 'Boiler Tonic', txt: 'Heal 14 HP.', glyph: '🧪' },
  { id: 'foam', n: 'Fire Foam', txt: 'Gain 16 Block.', glyph: '🫧' },
  { id: 'nitro', n: 'Nitro Sip', txt: '+2 energy, draw 2.', glyph: '⚡' },
  { id: 'napalm', n: 'Napalm Flask', txt: 'Deal 14 to all foes, scorch 4.', glyph: '🍾' },
  { id: 'cool', n: 'Liquid Coolant', txt: 'Vent all heat, +2 Strength.', glyph: '🧊' },
];

// Events: choices apply outcome ops in the engine:
// heal, loseHp, gold, maxHp, card (random), relic, potion, remove, upgrade, curse, fight
const EV = (id, n, txt, choices) => ({ id, n, txt, choices });
export const EVENTS = [
  EV('shrine', 'Shrine of the First Fire', 'A brazier that has burned since before the rails. It asks for blood or coal.', [
    { label: 'Offer blood (−8 HP): gain a relic', fx: [['loseHp', 8], ['relic', 1]] },
    { label: 'Offer coal (−40 gold): heal 20', fx: [['gold', -40], ['heal', 20]] },
    { label: 'Walk away', fx: [] }]),
  EV('depot', 'Abandoned Depot', 'Crates of unsorted freight. Something glints; something else ticks.', [
    { label: 'Pry a crate: random card + 30 gold', fx: [['card', 1], ['gold', 30]] },
    { label: 'Search carefully: upgrade a card', fx: [['upgrade', 1]] },
    { label: 'Leave it', fx: [] }]),
  EV('widow', 'The Signal Widow', 'She tends a lamp for a train that never came. She will trade memories for weight.', [
    { label: 'Give her a memory: remove a card', fx: [['remove', 1]] },
    { label: 'Sit with her: heal 12', fx: [['heal', 12]] },
    { label: 'Hurry past', fx: [] }]),
  EV('gambler', 'Dice on the Footplate', 'A stoker with ash-white eyes offers a wager.', [
    { label: 'Bet 50 gold: double or nothing', fx: [['gamble', 50]] },
    { label: 'Decline politely', fx: [] }]),
  EV('spring', 'Boiling Spring', 'Mineral water, far too hot, smelling of iron and mercy.', [
    { label: 'Soak: heal 18, gain a Slag', fx: [['heal', 18], ['curse', 1]] },
    { label: 'Bottle it: gain a potion', fx: [['potion', 1]] },
    { label: 'Move on', fx: [] }]),
  EV('statue', 'Statue of the Engineer', 'Her hand rests on a lever. The plaque: PULL, IF YOU DARE.', [
    { label: 'Pull: +6 max HP, −10 HP', fx: [['maxHp', 6], ['loseHp', 10]] },
    { label: 'Polish her boots: +45 gold', fx: [['gold', 45]] },
    { label: 'Bow and go', fx: [] }]),
  EV('library', 'Burned Library Car', 'One shelf survived. The books are warm to the touch.', [
    { label: 'Read: gain 2 random cards', fx: [['card', 2]] },
    { label: 'Burn for warmth: heal 10, +30 gold', fx: [['heal', 10], ['gold', 30]] }]),
  EV('toll', 'The Toll Bridge', 'A toll-keeper made of rivets demands payment in kind.', [
    { label: 'Pay 60 gold', fx: [['gold', -60]] },
    { label: 'Pay in blood (−12 HP): gain a relic', fx: [['loseHp', 12], ['relic', 1]] },
    { label: 'Fight your way through', fx: [['fight', 1]] }]),
  EV('garden', 'Cinder Garden', 'Flowers of black glass, blooming in the ash. They hum faintly.', [
    { label: 'Pick one: +4 max HP and heal 4', fx: [['maxHp', 4], ['heal', 4]] },
    { label: 'Crush for pigment: +70 gold', fx: [['gold', 70]] }]),
  EV('mirror', 'Mirror of Steam', 'Your reflection stokes a fire you cannot see.', [
    { label: 'Trade places: upgrade 2 cards, gain Doubt', fx: [['upgrade', 2], ['curseDoubt', 1]] },
    { label: 'Wipe the steam: remove a card', fx: [['remove', 1]] },
    { label: 'Look away', fx: [] }]),
  EV('feast', 'Feast of the Line Workers', 'Ghosts of the old crew share salt pork and stories.', [
    { label: 'Eat: heal 22', fx: [['heal', 22]] },
    { label: 'Trade stories: gain a potion and 25 gold', fx: [['potion', 1], ['gold', 25]] }]),
];

export const ACTS = [
  { n: 'Act I — The Ashen Yard', boss: 'mother' },
  { n: 'Act II — The Glass Flats', boss: 'leviathan' },
  { n: 'Act III — The Terminus That Isn\u2019t', boss: 'station' },
];

const OP_TEXT = {
  dmg: v => `Deal ${v}`, hits: v => `×${v}`, dmgAll: v => `Deal ${v} to ALL`,
  dmgHeat: v => `Deal ${v} + heat`, dmgAllHeat: v => `Deal ${v} + heat to ALL`,
  dmgVent: v => `Vent all heat: deal ${v} per heat vented`,
  block: v => `Gain ${v} Block`, blockHeat: () => 'Gain Block equal to heat',
  draw: v => `Draw ${v}`, energy: v => `+${v} energy`, heat: v => `Stoke +${v} heat`,
  vent: v => `Vent ${v} heat`, str: v => `+${v} Strength`, dex: v => `+${v} Dexterity`,
  vuln: v => `Apply ${v} Vulnerable`, vulnAll: v => `Apply ${v} Vulnerable to ALL`,
  weak: v => `Apply ${v} Weak`, weakAll: v => `Apply ${v} Weak to ALL`,
  scorch: v => `Scorch ${v}`, scorchAll: v => `Scorch ALL ${v}`,
  heal: v => `Heal ${v}`, thorns: v => `+${v} Thorns`, loseHp: v => `Lose ${v} HP`,
  gold: v => `+${v} gold`, plate: v => `Retain ${v} Block each turn`,
  forge: v => `+${v} Strength each turn`, bellows: v => `Stoke +${v} each turn`,
  energyTurn: v => `+${v} energy each turn`, insulation: v => `Overpressure −${v}`,
  momentum: () => 'Draw 1 when you vent', emberHeart: v => `Heal ${v} on kill`,
  clog: () => 'Unplayable', endHeat: v => `End of turn: +${v} heat`,
  endWeak: v => `End of turn: ${v} Weak`,
};
export function cardText(card, upgraded) {
  const fx = upgraded ? card.up : card.fx;
  const parts = fx.filter(([op, v]) => !(op === 'clog' && v === 0) && !(op === 'endWeak' && v === 0))
    .map(([op, v]) => (OP_TEXT[op] ? OP_TEXT[op](v) : op));
  if (card.x) parts.push('Exhaust');
  return parts.length ? parts.join('. ') + '.' : 'Harmless now — the upgrade burned the curse out.';
}
export const STARTER_DECK = ['shovel', 'shovel', 'shovel', 'shovel', 'brace', 'brace', 'brace', 'brace', 'stoke', 'stoke'];
