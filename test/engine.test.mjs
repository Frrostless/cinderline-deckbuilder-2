// BOILERGAUGE self-test: data integrity, map guarantees, heat rules, and full
// bot-played runs. Run: node test/engine.test.mjs
import { CARDS, FOES, RELICS, EVENTS, POTIONS, CARD_BY_ID, cardText } from '../game/src/data.js';
import * as E from '../game/src/engine.js';

let assertions = 0, failures = 0;
function ok(cond, msg) {
  assertions++;
  if (!cond) { failures++; console.error('FAIL:', msg); }
}
function eq(a, b, msg) { ok(a === b, `${msg} (got ${a}, want ${b})`); }

// ---- data integrity ----
ok(CARDS.length >= 120, `at least 120 cards (${CARDS.length})`);
eq(CARDS.length, 124, 'exactly 124 cards (248 upgrade forms)');
ok(CARDS.filter(c => c.hot).length >= 15, `hot-form cards exist (${CARDS.filter(c => c.hot).length})`);
ok(FOES.length >= 36, `at least 36 foes (${FOES.length})`);
eq(FOES.filter(f => f.tier === 'boss').length, 3, 'exactly 3 bosses');
ok(RELICS.length >= 24, `at least 24 relics (${RELICS.length})`);
ok(EVENTS.length >= 18, `at least 18 events (${EVENTS.length})`);
ok(POTIONS.length >= 8, 'at least 8 potions');
eq(new Set(CARDS.map(c => c.id)).size, CARDS.length, 'card ids unique');
eq(new Set(FOES.map(f => f.id)).size, FOES.length, 'foe ids unique');
eq(new Set(RELICS.map(r => r.id)).size, RELICS.length, 'relic ids unique');
for (const c of CARDS) {
  ok(c.up && c.up.length > 0, `${c.id} has an upgrade`);
  ok(cardText(c, false).length > 3, `${c.id} has text`);
  ok(cardText(c, true).length > 3, `${c.id} upgraded has text`);
  if (c.t !== 'sta') ok(c.c >= 0 && c.c <= 3, `${c.id} cost sane`);
}
for (const act of [1, 2, 3]) {
  ok(FOES.some(f => f.act === act && f.tier === 'boss'), `act ${act} has a boss`);
  ok(FOES.filter(f => f.act === act && f.tier === 'elite').length >= 2, `act ${act} has elites`);
  ok(FOES.filter(f => f.act === act && f.tier === 'normal').length >= 4, `act ${act} has normals`);
}
for (const f of FOES) {
  ok(f.hp > 10, `${f.id} hp sane`);
  ok(f.moves.length >= 2, `${f.id} has moves`);
  for (const [kind, amt, w] of f.moves) ok(kind && amt >= 0 && w > 0, `${f.id} move ${kind} sane`);
}
for (const ev of EVENTS) ok(ev.choices.length >= 2, `${ev.id} has choices`);

// ---- map guarantees across seeds ----
for (let s = 0; s < 40; s++) {
  for (let act = 1; act <= 3; act++) {
    const map = E.genMap(E.makeRng(`map-${s}-${act}`), act);
    eq(map.rows.length, 9, 'nine rows');
    const flat = map.rows.flat();
    for (const need of ['elite', 'shop', 'event', 'rest', 'treasure']) {
      ok(flat.some(n => n.kind === need), `seed ${s} act ${act} map has ${need}`);
    }
    // reachability: BFS from row 0 reaches boss and every node
    const seen = new Set(map.rows[0].map(n => n.id));
    const queue = [...seen];
    while (queue.length) {
      const node = E.mapNode(map, queue.pop());
      for (const nx of node.next) if (!seen.has(nx)) { seen.add(nx); queue.push(nx); }
    }
    ok(seen.has(map.boss.id), `seed ${s} act ${act} boss reachable`);
    eq(seen.size, flat.length + 1, `seed ${s} act ${act} every stop reachable`);
    ok(map.rows[8].every(n => n.kind === 'rest'), 'pre-boss row is rest');
  }
}

// ---- heat / pressure / overpressure rules ----
eq(E.pressureOf(0), 0, 'pressure at 0 heat');
eq(E.pressureOf(3), 1, 'pressure at 3 heat');
eq(E.pressureOf(7), 2, 'pressure at 7 heat');
eq(E.pressureOf(12), 4, 'pressure at 12 heat');
{
  const run = E.newRun('rules-1');
  E.startCombat(run, 'normal');
  const c = run.combat;
  c.foes[0].hp = c.foes[0].maxHp = 200;
  c.hand = [{ id: 'shovel', up: false }];
  c.energy = 3; c.heat = 6;
  const before = c.foes[0].hp;
  E.playCard(run, 0, 0); // 6 base + 2 pressure = 8, heat -> 7
  eq(before - c.foes[0].hp, 8, 'attack gains pressure damage');
  eq(c.heat, 7, 'playing stokes heat');
  const hpBefore = run.hp;
  E.endTurn(run); // heat 7 is safe; foe may hit, but no overpressure burn
  ok(run.hp >= hpBefore - 20, 'no catastrophic burn at safe heat');
  ok(c.heat <= 7, 'furnace cooled after turn');
}
{
  const run = E.newRun('rules-2');
  E.startCombat(run, 'normal');
  const c = run.combat;
  c.foes.forEach(f => { f.intent = ['block', 5]; });
  c.hand = [];
  c.heat = 10; // excess 3 over safe 7
  const hpBefore = run.hp;
  E.endTurn(run);
  eq(hpBefore - run.hp, 3, 'overpressure burns for the excess');
  eq(c.heat, 8, 'heat cools by 2 after burning'); // 10-2, foe blocked
}
{
  const run = E.newRun('rules-3');
  E.startCombat(run, 'normal');
  const c = run.combat;
  c.hand = [{ id: 'valve', up: false }]; // vent 3, block 3
  c.energy = 3; c.heat = 9; c.block = 0;
  E.playCard(run, 0, 0);
  eq(c.heat, 6, 'venting lowers heat');
  ok(c.block >= 3, 'vent card grants block');
  // unplayable status
  c.hand = [{ id: 'slag', up: false }];
  eq(E.playable(run, c.hand[0]), false, 'Slag is unplayable');
  eq(E.playCard(run, 0, 0), false, 'Slag cannot be played');
}
{
  // hot forms flip at heat >= 8, and only there
  const run = E.newRun('hot-1');
  E.startCombat(run, 'normal');
  const c = run.combat;
  c.foes[0].hp = c.foes[0].maxHp = 300;
  c.hand = [{ id: 'rivetgun', up: false }]; // base 5 dmg, hot form 9
  c.energy = 3; c.heat = 7; // pressure +2, not hot yet
  let before = c.foes[0].hp;
  E.playCard(run, 0, 0);
  eq(before - c.foes[0].hp, 7, 'rivet gun base form at heat 7 (5+2 pressure)');
  c.hand = [{ id: 'rivetgun', up: false }];
  c.energy = 3; c.heat = 8; // pressure +2, hot form 9
  before = c.foes[0].hp;
  E.playCard(run, 0, 0);
  eq(before - c.foes[0].hp, 11, 'rivet gun HOT FORM at heat 8 (9+2 pressure)');
  eq(E.isHotForm({ id: 'rivetgun', up: false }, 8), true, 'isHotForm at 8');
  eq(E.isHotForm({ id: 'rivetgun', up: false }, 7), false, 'not hot at 7');
  ok(cardText(CARD_BY_ID.rivetgun, false, 8).includes('HOT FORM'), 'card text shows hot form');
  ok(cardText(CARD_BY_ID.rivetgun, false, 3).includes('Hot form at 8+'), 'card text advertises hot form');
}
{
  // v2 ops: dmgEqBlock, dmgHand, ventHeal, scorchHeat, blockFoes
  const run = E.newRun('ops-1');
  E.startCombat(run, 'normal');
  const c = run.combat;
  c.foes[0].hp = c.foes[0].maxHp = 300;
  c.block = 14; c.energy = 9; c.heat = 6;
  c.hand = [{ id: 'rivetstorm', up: false }];
  let before = c.foes[0].hp;
  E.playCard(run, 0, 0); // dmg = block 14 + pressure 2
  eq(before - c.foes[0].hp, 16, 'rivet storm deals block+pressure');
  c.hand = [{ id: 'fullhand', up: false }, { id: 'brace', up: false }, { id: 'brace', up: false }];
  before = c.foes[0].hp;
  E.playCard(run, 0, 0); // 2 per remaining card (2) + pressure 2 = 6
  eq(before - c.foes[0].hp, 6, 'full hand scales with hand size');
  run.hp = 50; c.heat = 9;
  c.hand = [{ id: 'ventmend', up: false }];
  E.playCard(run, 0, 0); // heat 9 = hot form: vent 9, heal 2 per heat
  eq(c.heat, 0, 'vent mend vents all heat');
  eq(run.hp, 68, 'vent mend hot form heals 2 per heat vented');
  c.heat = 10; c.hand = [{ id: 'scorchbrand', up: false }];
  E.playCard(run, 0, 0); // hot form scorch min(heat,10)
  eq(c.foes[0].scorch, 10, 'scorch brand hot form scorches by heat');
  c.hand = [{ id: 'bulwark', up: false }]; c.block = 0;
  E.playCard(run, 0, 0);
  ok(c.block >= 4, 'bulwark blocks per foe');
  // new potions
  run.potions = ['overclock', 'antidote', 'rivetbrew'];
  c.heat = 2; c.energy = 0; c.weak = 2; c.vuln = 1;
  E.usePotion(run, 0);
  eq(c.heat, 6, 'overclock draught stokes heat');
  eq(c.energy, 2, 'overclock draught gives energy');
  E.usePotion(run, 0);
  eq(c.weak + c.vuln, 0, 'antidote clears debuffs');
  c.block = 0;
  E.usePotion(run, 0);
  eq(c.block, 12, 'rivet brew blocks');
}
{
  // serialize round-trip (save/resume)
  const run = E.newRun('save-1');
  E.enterNode(run, E.reachable(run)[0]);
  const back = E.deserialize(E.serialize(run));
  eq(back.seed, run.seed, 'save keeps seed');
  eq(back.deck.length, run.deck.length, 'save keeps deck');
  eq(back.screen, run.screen, 'save keeps screen');
}

// ---- bot: full runs ----
function botCombat(run) {
  let guard = 0;
  while (run.screen === 'combat' && !run.over && guard++ < 200) {
    const c = run.combat;
    // potion when desperate
    if (run.hp < run.maxHp * 0.3 && run.potions.length) E.usePotion(run, 0);
    let played = true, inner = 0;
    while (played && run.screen === 'combat' && inner++ < 30) {
      played = false;
      const c2 = run.combat;
      if (!c2) break;
      // order: vent if overheating, powers, attacks (focus weakest), block if threatened, draw/stoke
      const incoming = c2.foes.filter(f => !f.dead && f.intent?.[0] === 'atk')
        .reduce((s, f) => s + f.intent[1], 0);
      const score = inst => {
        const def = CARD_BY_ID[inst.id];
        const fx = E.cardFx(inst);
        const has = op => fx.some(([o]) => o === op);
        if (c2.heat > E.HEAT_SAFE && has('vent')) return 100;
        if (def.t === 'pow') return 80;
        if (def.t === 'atk') return 70;
        if (has('block') || has('blockHeat')) return incoming > c2.block ? 65 : 30;
        if (has('draw') || has('energy')) return 55;
        if (has('vent')) return 40;
        return 50;
      };
      const order = c2.hand.map((inst, i) => [score(inst), i])
        .filter(([, i]) => E.playable(run, c2.hand[i]))
        .sort((a, b) => b[0] - a[0]);
      if (order.length) {
        const weakest = c2.foes.map((f, i) => [f.dead ? 1e9 : f.hp, i]).sort((a, b) => a[0] - b[0])[0][1];
        played = E.playCard(run, order[0][1], weakest);
      }
    }
    if (run.screen === 'combat' && !run.over) E.endTurn(run);
  }
}
function botRun(seed) {
  const run = E.newRun(seed);
  const rng = E.makeRng(seed + ':bot');
  let guard = 0;
  while (!run.over && guard++ < 400) {
    if (run.screen === 'map') {
      const open = E.reachable(run);
      if (!open.length) break;
      const nodes = open.map(id => E.mapNode(run.map, id));
      const prefer = run.hp > run.maxHp * 0.55
        ? ['elite', 'treasure', 'fight', 'event', 'shop', 'rest', 'boss']
        : ['rest', 'shop', 'treasure', 'event', 'fight', 'elite', 'boss'];
      nodes.sort((a, b) => prefer.indexOf(a.kind) - prefer.indexOf(b.kind));
      E.enterNode(run, nodes[0].id);
    } else if (run.screen === 'combat') botCombat(run);
    else if (run.screen === 'reward') {
      const cards = run.reward.cards;
      if (cards.length && run.deck.length < 34) {
        const rank = id => ({ rare: 3, uncommon: 2, common: 1 }[CARD_BY_ID[id].r] || 0)
          + (CARD_BY_ID[id].t === 'atk' ? 0.4 : 0);
        const best = cards.map((id, i) => [rank(id), i]).sort((a, b) => b[0] - a[0])[0][1];
        E.takeRewardCard(run, best);
      } else E.takeRewardCard(run, null);
    } else if (run.screen === 'shop') {
      // buy best affordable card, relic if rich, remove a starter
      let bought = true, inner = 0;
      while (bought && inner++ < 6) {
        bought = false;
        const s = run.shop;
        const cand = s.cards.map((it, i) => [it, i]).filter(([it]) => !it.sold && run.gold >= it.price)
          .sort((a, b) => b[0].price - a[0].price)[0];
        if (cand && E.shopBuy(run, 'card', cand[1])) bought = true;
        else if (s.relic && !s.relic.sold && run.gold >= s.relic.price && E.shopBuy(run, 'relic')) bought = true;
        else if (!s.removed && run.gold >= s.removePrice + 40) {
          const idx = run.deck.findIndex(d => CARD_BY_ID[d.id].r === 'starter' && !d.up);
          if (idx >= 0 && E.shopRemove(run, idx)) bought = true;
        }
      }
      E.leaveShop(run);
    } else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.62) E.restHeal(run);
      else {
        const idx = run.deck.findIndex(d => !d.up && CARD_BY_ID[d.id].r !== 'status');
        if (idx >= 0) E.restUpgrade(run, idx); else E.restHeal(run);
      }
    } else if (run.screen === 'event') {
      const ev = run.event;
      let choice = ev.choices.length - 1;
      ev.choices.forEach((ch, i) => {
        const fx = ch.fx;
        if (fx.some(([op]) => op === 'relic') && run.hp > 30) choice = i;
        else if (fx.some(([op]) => op === 'heal') && run.hp < run.maxHp * 0.5) choice = i;
        else if (fx.some(([op]) => op === 'remove' || op === 'upgrade')) choice = i;
      });
      E.applyEvent(run, choice);
      void rng;
    } else break;
  }
  return run;
}
let wins = 0, actSum = 0;
const RUNS = 60;
for (let i = 0; i < RUNS; i++) {
  const run = botRun('bot-' + i);
  ok(run.over, `bot run ${i} terminates (act ${run.act}, screen ${run.screen})`);
  ok(run.floors > 0, `bot run ${i} made progress`);
  if (run.won) wins++;
  actSum += run.act;
}
// determinism: same seed, same outcome
{
  const a = botRun('bot-7'), b = botRun('bot-7');
  eq(a.won, b.won, 'deterministic win/loss');
  eq(a.score, b.score, 'deterministic score');
  eq(a.kills, b.kills, 'deterministic kills');
}
console.log(`cards=${CARDS.length} foes=${FOES.length} relics=${RELICS.length} events=${EVENTS.length} potions=${POTIONS.length}`);
console.log(`bot: ${wins}/${RUNS} wins, avg act reached ${(actSum / RUNS).toFixed(2)}`);
console.log(`${assertions} assertions, ${failures} failures`);
process.exit(failures ? 1 : 0);
