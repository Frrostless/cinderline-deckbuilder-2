// BOILERGAUGE engine — pure run & combat logic, no DOM. Deterministic per seed.
import { CARDS, CARD_BY_ID, FOES, FOE_BY_ID, RELICS, RELIC_BY_ID, POTIONS, EVENTS, ACTS, STARTER_DECK, HOT_FORM_HEAT } from './data.js';

export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seedStr) {
  let a = hashSeed(seedStr) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
function shuffled(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

export const HEAT_MAX = 12, HEAT_SAFE = 7; // end turn above 7 -> overpressure burn
export const pressureOf = (heat, per = 3) => Math.floor(heat / per);

// ---------- map ----------
// 10 rows per act (30 floors), 3-4 stops per row, edges to next row; boss row on top.
// Guarantees at least one elite, shop, event, rest and treasure per act.
export function genMap(rng, act) {
  const rows = [];
  for (let r = 0; r < 10; r++) {
    const width = r === 0 ? 3 : ri(rng, 3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = 'fight';
      if (r > 0) {
        const roll = rng();
        kind = roll < 0.42 ? 'fight' : roll < 0.58 ? 'event' : roll < 0.70 ? 'elite'
          : roll < 0.82 ? 'rest' : roll < 0.92 ? 'shop' : 'treasure';
      }
      row.push({ id: `${act}-${r}-${i}`, row: r, col: i, kind, next: [], done: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < 9; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1].filter(t => Math.abs(t.col - node.col) <= 1);
      const chosen = shuffled(rng, targets).slice(0, ri(rng, 1, Math.min(2, targets.length)));
      node.next = chosen.map(t => t.id);
    }
    // every node in next row reachable from somewhere
    for (const t of rows[r + 1]) {
      if (!rows[r].some(n => n.next.includes(t.id))) {
        const from = rows[r].reduce((best, n) => Math.abs(n.col - t.col) < Math.abs(best.col - t.col) ? n : best, rows[r][0]);
        from.next.push(t.id);
      }
    }
  }
  // guarantees
  const flat = rows.slice(1, 9).flat();
  for (const need of ['elite', 'shop', 'event', 'rest', 'treasure']) {
    if (!flat.some(n => n.kind === need)) {
      const cands = flat.filter(n => n.kind === 'fight');
      if (cands.length) pick(rng, cands).kind = need;
    }
  }
  rows[9].forEach(n => { n.kind = 'rest'; }); // breather before the boss
  const boss = { id: `${act}-boss`, row: 10, col: 1, kind: 'boss', next: [], done: false };
  rows[9].forEach(n => { n.next = [boss.id]; });
  return { rows, boss, act };
}
export function mapNode(map, id) {
  if (id === map.boss.id) return map.boss;
  for (const row of map.rows) for (const n of row) if (n.id === id) return n;
  return null;
}

// ---------- run ----------
export function newRun(seedStr, stoke = 0) { // stoke 0-3: hotter foes, richer gold
  const rng = makeRng(seedStr);
  const run = {
    seed: seedStr, stoke: Math.max(0, Math.min(3, stoke | 0)), rngState: 0, act: 1, hp: 104, maxHp: 104, gold: 120,
    deck: STARTER_DECK.map(id => ({ id, up: false })),
    relics: [], potions: ['tonic'], potionSlots: 2,
    map: null, at: null, screen: 'map', score: 0, kills: 0, floors: 0,
    combat: null, reward: null, shop: null, event: null, log: [],
    revived: false, over: false, won: false,
  };
  run._rng = rng;
  run.map = genMap(rng, 1);
  return run;
}
// rng is kept on the run object but excluded from saves; reseed from progress.
export function rngOf(run) {
  if (!run._rng) run._rng = makeRng(run.seed + ':' + run.floors + ':' + run.kills + ':' + run.deck.length);
  return run._rng;
}
export function relicAmt(run, hook) {
  return run.relics.reduce((s, id) => s + (RELIC_BY_ID[id]?.hook === hook ? RELIC_BY_ID[id].amt : 0), 0);
}
export function reachable(run) {
  if (!run.at) return run.map.rows[0].map(n => n.id);
  const cur = mapNode(run.map, run.at);
  return cur ? cur.next : [];
}

function foePool(act, tier) { return FOES.filter(f => f.act === act && f.tier === tier); }
function spawnFoe(rng, def, act, stoke = 0, hpFrac = 1) {
  const scale = (1 + (act - 1) * 0.04) * (1 + stoke * 0.12);
  const hp = Math.max(8, Math.round(def.hp * scale * hpFrac * (0.92 + rng() * 0.16)));
  return {
    defId: def.id, n: def.n, glyph: def.glyph, tier: def.tier,
    hp, maxHp: hp, block: 0, str: stoke, vuln: 0, weak: 0, scorch: 0,
    charged: false, intent: null,
  };
}
function rollIntent(rng, foe) {
  const def = FOE_BY_ID[foe.defId];
  let moves = def.moves;
  if (foe.charged) { foe.intent = ['atk', Math.max(...moves.filter(m => m[0] === 'atk').map(m => m[1]), 10)]; return; }
  if (foe.hp > foe.maxHp * 0.6) moves = moves.filter(m => m[0] !== 'heal');
  const total = moves.reduce((s, m) => s + m[2], 0);
  let roll = rng() * total;
  for (const m of moves) { roll -= m[2]; if (roll <= 0) { foe.intent = [m[0], m[1]]; return; } }
  foe.intent = [moves[0][0], moves[0][1]];
}
export function intentText(foe) {
  if (!foe.intent) return '';
  const [kind, amt] = foe.intent;
  const dmg = Math.max(0, Math.floor((amt + foe.str) * (foe.weak > 0 ? 0.75 : 1))) * (foe.charged ? 2 : 1);
  switch (kind) {
    case 'atk': return `⚔ ${dmg}`;
    case 'multi': return `⚔ ${Math.max(0, Math.floor((amt + foe.str) * (foe.weak > 0 ? 0.75 : 1)))}×3`;
    case 'block': return `🛡 ${amt}`;
    case 'buff': return `⬆ +${amt} Str`;
    case 'weak': return `🌀 Weak ${amt}`;
    case 'vuln': return `💥 Vuln ${amt}`;
    case 'curse': return `🃏 +${amt} Slag`;
    case 'stoke': return `🔥 +${amt} heat`;
    case 'heal': return `💚 ${amt}`;
    case 'drain': return `🩸 drain ${dmg}`;
    case 'shatter': return `🧨 shatter ${amt} Block`;
    case 'charge': return '⏳ charging…';
    default: return kind;
  }
}

// ---------- combat ----------
export function startCombat(run, tier) {
  const rng = rngOf(run);
  const stoke = run.stoke || 0;
  let foes;
  if (tier === 'boss') {
    // the boss never waits alone: an attendant stokes beside it (55% HP)
    foes = [spawnFoe(rng, FOE_BY_ID[pick(rng, ACTS[run.act - 1].bosses)], run.act, stoke),
      spawnFoe(rng, pick(rng, foePool(run.act, 'normal')), run.act, stoke, 0.38)];
  } else if (tier === 'elite') {
    foes = [spawnFoe(rng, pick(rng, foePool(run.act, 'elite')), run.act, stoke)];
    if (rng() < 0.3) foes.push(spawnFoe(rng, pick(rng, foePool(run.act, 'normal')), run.act, stoke, 0.38));
  } else {
    const roll = rng();
    const count = run.floors < 2 ? 1 : run.floors < 6 ? (roll < 0.45 ? 2 : 1)
      : (roll < 0.18 ? 3 : roll < 0.63 ? 2 : 1);
    foes = Array.from({ length: count }, () => spawnFoe(rng, pick(rng, foePool(run.act, 'normal')), run.act, stoke));
  }
  const c = {
    tier, foes, turn: 1, energy: 3 + relicAmt(run, 'startEnergy'), heat: relicAmt(run, 'startHeat') + (run.relics.includes('crownR') ? 2 : 0),
    block: relicAmt(run, 'startBlock') + relicAmt(run, 'turnBlock'), str: relicAmt(run, 'startStr'), dex: relicAmt(run, 'startDex'), thorns: relicAmt(run, 'startThorns'),
    vuln: 0, weak: 0, plate: 0, forge: 0, bellows: 0, energyTurn: relicAmt(run, 'turnEnergy'),
    insulation: relicAmt(run, 'overpressure'), momentum: 0, emberHeart: 0,
    drawPile: shuffled(rng, run.deck.map((d, i) => ({ ...d, uid: i }))),
    hand: [], discard: [], exhaustPile: [], target: 0, log: [],
  };
  run.combat = c;
  foes.forEach(f => rollIntent(rng, f));
  drawCards(run, 5 + relicAmt(run, 'startDraw'));
  run.screen = 'combat';
  return c;
}
export function drawCards(run, n) {
  const c = run.combat, rng = rngOf(run);
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffled(rng, c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}
function damageFoe(run, foe, raw) {
  const c = run.combat;
  let dmg = Math.max(0, raw);
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg;
  if (foe.hp <= 0 && !foe.dead) {
    foe.dead = true; run.kills++;
    const heal = c.emberHeart + relicAmt(run, 'killHeal');
    if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
    c.log.push(`${foe.n} melts down.`);
  }
  return dmg;
}
function damagePlayer(run, raw, ignoreBlock = false) {
  const c = run.combat;
  let dmg = Math.max(0, raw);
  if (c && !ignoreBlock) { const b = Math.min(c.block, dmg); c.block -= b; dmg -= b; }
  run.hp -= dmg;
  if (run.hp <= 0) {
    if (run.relics.includes('feather') && !run.revived) {
      run.revived = true; run.hp = Math.ceil(run.maxHp * 0.3);
      if (c) c.log.push('The Phoenix Feather flares — you refuse to die.');
    } else { run.hp = 0; run.over = true; run.screen = 'over'; }
  }
  return dmg;
}
function ventHeat(run, amt) {
  const c = run.combat;
  const vented = Math.min(c.heat, amt);
  c.heat -= vented;
  if (vented > 0) {
    const vb = relicAmt(run, 'ventBlock');
    if (vb) c.block += vb;
    const vh = relicAmt(run, 'ventHeal');
    if (vh) run.hp = Math.min(run.maxHp, run.hp + vented * vh);
    if (c.momentum) drawCards(run, c.momentum);
  }
  return vented;
}
export function cardFx(inst, heat = 0) {
  const def = CARD_BY_ID[inst.id];
  // Hot form: played in the overpressure zone (heat >= 8), the card flips.
  if (def.hot && heat >= HOT_FORM_HEAT) return inst.up ? (def.hotUp || def.hot) : def.hot;
  return inst.up ? def.up : def.fx;
}
export function isHotForm(inst, heat = 0) {
  return !!(CARD_BY_ID[inst.id].hot && heat >= HOT_FORM_HEAT);
}
export function playable(run, inst) {
  const def = CARD_BY_ID[inst.id];
  return def.t !== 'sta' && run.combat && def.c <= run.combat.energy;
}
export function playCard(run, handIdx, targetIdx = null) {
  const c = run.combat;
  const inst = c.hand[handIdx];
  if (!inst || !playable(run, inst)) return false;
  const def = CARD_BY_ID[inst.id];
  c.energy -= def.c;
  c.hand.splice(handIdx, 1);
  const alive = () => c.foes.filter(f => !f.dead);
  let tgt = targetIdx != null && c.foes[targetIdx] && !c.foes[targetIdx].dead
    ? c.foes[targetIdx] : (alive()[c.target] || alive()[0]);
  const per = relicAmt(run, 'pressure') ? 2 : 3;
  const pressure = pressureOf(c.heat, per);
  let pendingHits = 1, lastDmg = 0;
  const strike = (foe, base) => {
    let d = base + c.str + pressure;
    if (c.weak > 0) d = Math.floor(d * 0.75);
    lastDmg = damageFoe(run, foe, Math.max(0, d));
  };
  const heatAtPlay = c.heat; // hot-form flip is decided by heat when played
  if (isHotForm(inst, heatAtPlay)) c.log.push(`${def.n} flips to its HOT FORM.`);
  for (const [op, v] of cardFx(inst, heatAtPlay)) {
    switch (op) {
      case 'dmg': for (let h = 0; h < pendingHits; h++) if (tgt && !tgt.dead) strike(tgt, v); pendingHits = 1; break;
      case 'hits': { // repeat the strike that just happened (v-1 extra times)
        for (let h = 1; h < v; h++) if (tgt && !tgt.dead) strike(tgt, lastBaseOf(inst, heatAtPlay)); break; }
      case 'dmgAll': alive().forEach(f => strike(f, v)); break;
      case 'dmgHeat': if (tgt) strike(tgt, v + c.heat); break;
      case 'dmgAllHeat': alive().forEach(f => strike(f, v + c.heat)); break;
      case 'dmgVent': { const vented = ventHeat(run, 99); if (tgt) strike(tgt, vented * v); break; }
      case 'block': c.block += v + c.dex; break;
      case 'blockHeat': c.block += c.heat + c.dex; break;
      case 'draw': drawCards(run, v); break;
      case 'energy': c.energy += v; break;
      case 'heat': c.heat = Math.min(HEAT_MAX, c.heat + v); break;
      case 'vent': ventHeat(run, v); break;
      case 'str': c.str += v; break;
      case 'dex': c.dex += v; break;
      case 'vuln': if (tgt) tgt.vuln += v; break;
      case 'vulnAll': alive().forEach(f => { f.vuln += v; }); break;
      case 'weak': if (tgt) tgt.weak += v; break;
      case 'weakAll': alive().forEach(f => { f.weak += v; }); break;
      case 'scorch': if (tgt) tgt.scorch += v; break;
      case 'scorchAll': alive().forEach(f => { f.scorch += v; }); break;
      case 'heal': run.hp = Math.min(run.maxHp, run.hp + v); break;
      case 'thorns': c.thorns += v; break;
      case 'loseHp': damagePlayer(run, v, true); break;
      case 'gold': run.gold += v; break;
      case 'plate': c.plate += v; break;
      case 'forge': c.forge += v; break;
      case 'bellows': c.bellows += v; break;
      case 'energyTurn': c.energyTurn += v; break;
      case 'insulation': c.insulation += v; break;
      case 'momentum': c.momentum += v; break;
      case 'emberHeart': c.emberHeart += v; break;
      case 'dmgEqBlock': if (tgt) strike(tgt, c.block); break;
      case 'dmgHand': if (tgt) strike(tgt, v * c.hand.length); break;
      case 'ventHeal': { const vented = ventHeat(run, 99); run.hp = Math.min(run.maxHp, run.hp + vented * v); break; }
      case 'scorchHeat': if (tgt) tgt.scorch += Math.min(c.heat, v); break;
      case 'blockFoes': c.block += v * alive().length + c.dex; break;
      case 'melt': { // exhaust a random other card in hand, keep its strength
        if (c.hand.length) {
          const idx = Math.floor(rngOf(run)() * c.hand.length);
          const [gone] = c.hand.splice(idx, 1);
          c.exhaustPile.push(gone);
          c.str += v;
          c.log.push(`Melted ${CARD_BY_ID[gone.id].n} for +${v} Strength.`);
        } else c.log.push('Nothing left to melt.');
        break; }
      case 'heatToScorch': { // transfer your heat onto the target as Scorch
        const moved = ventHeat(run, v);
        if (tgt && moved) { tgt.scorch += moved; c.log.push(`Piped ${moved} heat into ${tgt.n} as Scorch.`); }
        break; }
      case 'bandReward': { // the gauge pays by pressure band
        if (c.heat >= HOT_FORM_HEAT) { drawCards(run, 1 + v); c.energy += 1; c.log.push('Red band: the gauge pays in cards and energy.'); }
        else if (c.heat >= 4) { c.block += 6 + 2 * v + c.dex; drawCards(run, 1); c.log.push('Amber band: block and a card.'); }
        else { c.block += 4 + 2 * v + c.dex; c.log.push('Green band: a little block.'); }
        break; }
      case 'dmgScorch': if (tgt) strike(tgt, v * tgt.scorch); break; // detonate the stacks
      case 'scorchSpread': { // contagion: half the target's scorch jumps to the rest
        if (tgt) { const jump = Math.ceil(tgt.scorch / 2) + v;
          alive().forEach(f => { if (f !== tgt) f.scorch += jump; });
          tgt.scorch += v; c.log.push(`Scorch spreads (+${jump} to the rest).`); }
        break; }
      case 'blockScorch': c.block += v * alive().reduce((sum, f) => sum + f.scorch, 0) + c.dex; break;
      case 'redline': { // the red band pays; below it, stoke toward it
        if (c.heat >= HOT_FORM_HEAT) { drawCards(run, v); c.energy += 1; c.str += 1; c.log.push('Redline: cards, energy and Strength.'); }
        else { c.heat = Math.min(HEAT_MAX, c.heat + 2); c.log.push('Redline check: stoking toward the red.'); }
        break; }
    }
    if (!tgt || tgt.dead) tgt = alive()[0];
  }
  if (def.t === 'pow' || def.x) c.exhaustPile.push(inst); else c.discard.push(inst);
  c.log.push(`Played ${def.n}${inst.up ? '+' : ''}.`);
  checkCombatEnd(run);
  return true;
}
function lastBaseOf(inst, heat = 0) {
  const fx = cardFx(inst, heat);
  const d = fx.find(([op]) => op === 'dmg');
  return d ? d[1] : 0;
}
export function usePotion(run, idx) {
  const c = run.combat;
  const id = run.potions[idx];
  if (!id || !c) return false;
  run.potions.splice(idx, 1);
  if (id === 'tonic') run.hp = Math.min(run.maxHp, run.hp + 14);
  else if (id === 'foam') c.block += 16;
  else if (id === 'nitro') { c.energy += 2; drawCards(run, 2); }
  else if (id === 'napalm') c.foes.filter(f => !f.dead).forEach(f => { damageFoe(run, f, 14); f.scorch += 4; });
  else if (id === 'cool') { ventHeat(run, 99); c.str += 2; }
  else if (id === 'rivetbrew') { c.block += 12; c.dex += 2; }
  else if (id === 'overclock') { c.heat = Math.min(HEAT_MAX, c.heat + 4); c.energy += 2; drawCards(run, 1); }
  else if (id === 'antidote') { c.weak = 0; c.vuln = 0; run.hp = Math.min(run.maxHp, run.hp + 6); }
  else if (id === 'gaugeoil') { c.heat = Math.min(HEAT_MAX, c.heat + 3); drawCards(run, 3); }
  else if (id === 'pressurepop') { const h = c.heat; ventHeat(run, 99); c.foes.filter(f => !f.dead).forEach(f => damageFoe(run, f, h * 3)); }
  else if (id === 'ironbroth') { c.dex += 2; c.block += 10; run.hp = Math.min(run.maxHp, run.hp + 4); }
  else if (id === 'stokerdraught') { c.heat = Math.min(HEAT_MAX, c.heat + 6); c.energy += 1; }
  else if (id === 'cruciblebrew') { c.str += 2; c.dex += 2; }
  else if (id === 'scorchbomb') c.foes.filter(f => !f.dead).forEach(f => { f.scorch += 8; damageFoe(run, f, 6); });
  else if (id === 'redlinetonic') { c.heat = Math.max(c.heat, 10); drawCards(run, 2); }
  else if (id === 'phoenixsip') { run.hp = Math.min(run.maxHp, run.hp + 8); c.block += 20; }
  c.log.push(`Used ${POTIONS.find(p => p.id === id).n}.`);
  checkCombatEnd(run);
  return true;
}
export function endTurn(run) {
  const c = run.combat, rng = rngOf(run);
  if (!c || run.over) return;
  // status cards in hand bite at end of turn
  for (const inst of c.hand) {
    for (const [op, v] of cardFx(inst)) {
      if (op === 'endHeat') c.heat = Math.min(HEAT_MAX, c.heat + v);
      if (op === 'endWeak' && v) c.weak += v;
      if (op === 'endLoseHp' && v) damagePlayer(run, v, true);
    }
  }
  // overpressure: the furnace burns you, then cools
  if (c.heat > HEAT_SAFE) {
    const burn = Math.max(0, (c.heat - HEAT_SAFE) - c.insulation);
    if (burn > 0) { damagePlayer(run, burn, true); c.log.push(`Overpressure! The furnace burns you for ${burn}.`); }
  }
  c.heat = Math.max(0, c.heat - 2);
  c.discard.push(...c.hand); c.hand = [];
  if (run.over) return;
  // foes act
  for (const foe of c.foes) {
    if (foe.dead) continue;
    if (foe.scorch > 0) { damageFoe(run, foe, foe.scorch); foe.scorch = Math.max(0, foe.scorch - 1); if (foe.dead) continue; }
    foe.block = 0;
    const [kind, amt] = foe.intent || ['atk', 5];
    const hit = (base) => {
      let d = Math.max(0, Math.floor((base + foe.str) * (foe.weak > 0 ? 0.75 : 1)));
      if (foe.charged) { d *= 2; foe.charged = false; }
      damagePlayer(run, d);
      if (c.thorns) damageFoe(run, foe, c.thorns);
    };
    if (kind === 'atk') hit(amt);
    else if (kind === 'multi') { hit(amt); if (!foe.dead && !run.over) hit(amt); if (!foe.dead && !run.over) hit(amt); }
    else if (kind === 'block') foe.block += amt;
    else if (kind === 'buff') foe.str += amt;
    else if (kind === 'weak') c.weak += amt;
    else if (kind === 'vuln') c.vuln += amt;
    else if (kind === 'curse') for (let i = 0; i < amt; i++) c.discard.push({ id: 'slag', up: false, uid: 900 + c.turn * 10 + i });
    else if (kind === 'stoke') c.heat = Math.min(HEAT_MAX, c.heat + amt);
    else if (kind === 'heal') foe.hp = Math.min(foe.maxHp, foe.hp + amt);
    else if (kind === 'drain') { hit(amt); if (!foe.dead) foe.hp = Math.min(foe.maxHp, foe.hp + Math.ceil(amt / 2)); }
    else if (kind === 'shatter') { c.block = Math.max(0, c.block - amt); hit(Math.floor(amt / 2)); }
    else if (kind === 'charge') foe.charged = true;
    if (foe.vuln > 0) foe.vuln--;
    if (foe.weak > 0) foe.weak--;
    if (run.over) return;
  }
  if (checkCombatEnd(run)) return;
  // new turn
  c.turn++;
  c.block = c.plate + relicAmt(run, 'turnBlock');
  c.energy = 3 + c.energyTurn;
  if (c.forge) c.str += c.forge;
  if (c.bellows) c.heat = Math.min(HEAT_MAX, c.heat + c.bellows);
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  c.foes.forEach(f => { if (!f.dead) rollIntent(rng, f); });
  drawCards(run, 5 + relicAmt(run, 'turnDraw'));
}
function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || run.over) return false;
  if (c.foes.every(f => f.dead)) { winCombat(run); return true; }
  return false;
}
function rewardCards(run, tier) {
  const rng = rngOf(run);
  const n = 3 + relicAmt(run, 'rewardChoice');
  const pool = CARDS.filter(c => ['common', 'uncommon', 'rare'].includes(c.r));
  const out = [];
  for (let i = 0; i < n; i++) {
    const roll = rng();
    const rar = tier === 'boss' ? (roll < 0.7 ? 'rare' : 'uncommon')
      : tier === 'elite' ? (roll < 0.25 ? 'rare' : roll < 0.7 ? 'uncommon' : 'common')
        : (roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common');
    let card = pick(rng, pool.filter(c => c.r === rar));
    let guard = 0;
    while (out.includes(card.id) && guard++ < 8) card = pick(rng, pool.filter(c => c.r === rar));
    out.push(card.id);
  }
  return out;
}
export function randomRelic(run) {
  const rng = rngOf(run);
  const left = RELICS.filter(r => !run.relics.includes(r.id));
  return left.length ? pick(rng, left).id : null;
}
export function grantRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (RELIC_BY_ID[id]?.hook === 'maxHp') { run.maxHp += RELIC_BY_ID[id].amt; run.hp += RELIC_BY_ID[id].amt; }
  if (id === 'pouch') run.potionSlots += 1;
}
function winCombat(run) {
  const rng = rngOf(run);
  const tier = run.combat.tier;
  let gold = tier === 'boss' ? ri(rng, 90, 120) : tier === 'elite' ? ri(rng, 55, 80) : ri(rng, 18, 34);
  gold = Math.round(gold * (1 + relicAmt(run, 'goldBonus') / 100 + (run.stoke || 0) * 0.1));
  run.gold += gold;
  run.score += tier === 'boss' ? 300 : tier === 'elite' ? 120 : 40;
  const reward = { gold, cards: rewardCards(run, tier), relic: null, potion: null, tier };
  if (tier === 'elite' || tier === 'boss') reward.relic = randomRelic(run);
  if (rng() < 0.45 && run.potions.length < run.potionSlots) reward.potion = pick(rng, POTIONS).id;
  run.reward = reward;
  run.combat = null;
  run.screen = 'reward';
}
export function takeRewardCard(run, idx) {
  if (idx != null && run.reward?.cards[idx]) run.deck.push({ id: run.reward.cards[idx], up: false });
  finishReward(run);
}
function finishReward(run) {
  if (run.reward?.relic) grantRelic(run, run.reward.relic);
  if (run.reward?.potion && run.potions.length < run.potionSlots) run.potions.push(run.reward.potion);
  const wasBoss = run.reward?.tier === 'boss';
  run.reward = null;
  if (wasBoss) {
    if (run.act >= 3) { run.won = true; run.over = true; run.score += 1000 + run.hp * 5; run.screen = 'over'; return; }
    run.act++;
    run.hp = Math.min(run.maxHp, run.hp + Math.ceil(run.maxHp * 0.5));
    run.map = genMap(rngOf(run), run.act);
    run.at = null;
  }
  run.screen = 'map';
}

// ---------- nodes ----------
export function enterNode(run, nodeId) {
  const rng = rngOf(run);
  const node = mapNode(run.map, nodeId);
  if (!node || node.done) return false;
  run.at = nodeId; node.done = true; run.floors++; run.score += 10;
  if (node.kind === 'fight') startCombat(run, 'normal');
  else if (node.kind === 'elite') startCombat(run, 'elite');
  else if (node.kind === 'boss') startCombat(run, 'boss');
  else if (node.kind === 'shop') { run.shop = genShop(run); run.screen = 'shop'; }
  else if (node.kind === 'rest') run.screen = 'rest';
  else if (node.kind === 'treasure') {
    const relic = randomRelic(run);
    run.reward = { gold: ri(rng, 30, 60), cards: [], relic, potion: null, tier: 'treasure' };
    run.gold += run.reward.gold;
    run.screen = 'reward';
  } else if (node.kind === 'event') {
    run.event = pick(rng, EVENTS);
    run.screen = 'event';
  }
  return true;
}
export function genShop(run) {
  const rng = rngOf(run);
  const disc = 1 - relicAmt(run, 'shopDiscount') / 100;
  const pool = CARDS.filter(c => ['common', 'uncommon', 'rare'].includes(c.r));
  const cards = shuffled(rng, pool).slice(0, 5).map(c => ({
    id: c.id, price: Math.round((c.r === 'rare' ? 160 : c.r === 'uncommon' ? 95 : 55) * disc * (0.9 + rng() * 0.2)), sold: false,
  }));
  const relicId = randomRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(170 * disc), sold: false } : null,
    potion: { id: pick(rng, POTIONS).id, price: Math.round(50 * disc), sold: false },
    removePrice: Math.round(75 * disc), removed: false,
  };
}
export function shopBuy(run, what, idx) {
  const s = run.shop;
  if (!s) return false;
  if (what === 'card' && s.cards[idx] && !s.cards[idx].sold && run.gold >= s.cards[idx].price) {
    run.gold -= s.cards[idx].price; s.cards[idx].sold = true;
    run.deck.push({ id: s.cards[idx].id, up: false }); return true;
  }
  if (what === 'relic' && s.relic && !s.relic.sold && run.gold >= s.relic.price) {
    run.gold -= s.relic.price; s.relic.sold = true; grantRelic(run, s.relic.id); return true;
  }
  if (what === 'potion' && s.potion && !s.potion.sold && run.gold >= s.potion.price
    && run.potions.length < run.potionSlots) {
    run.gold -= s.potion.price; s.potion.sold = true; run.potions.push(s.potion.id); return true;
  }
  return false;
}
export function shopRemove(run, deckIdx) {
  const s = run.shop;
  if (!s || s.removed || run.gold < s.removePrice || !run.deck[deckIdx]) return false;
  run.gold -= s.removePrice; s.removed = true;
  run.deck.splice(deckIdx, 1);
  return true;
}
export function leaveShop(run) { run.shop = null; run.screen = 'map'; }
export function restHeal(run) {
  const pct = 0.45 + relicAmt(run, 'restHeal') / 100;
  run.hp = Math.min(run.maxHp, run.hp + Math.ceil(run.maxHp * pct));
  run.screen = 'map';
}
export function restUpgrade(run, deckIdx) {
  if (!run.deck[deckIdx] || run.deck[deckIdx].up) return false;
  run.deck[deckIdx].up = true;
  run.screen = 'map';
  return true;
}
export function applyEvent(run, choiceIdx) {
  const rng = rngOf(run);
  const ev = run.event;
  const choice = ev?.choices[choiceIdx];
  if (!choice) return [];
  const notes = [];
  let fight = false;
  for (const [op, v] of choice.fx) {
    if (op === 'heal') { run.hp = Math.min(run.maxHp, run.hp + v); notes.push(`Healed ${v}.`); }
    else if (op === 'loseHp') { run.hp -= v; notes.push(`Lost ${v} HP.`); }
    else if (op === 'gold') { run.gold = Math.max(0, run.gold + v); notes.push(`${v >= 0 ? '+' : ''}${v} gold.`); }
    else if (op === 'maxHp') { run.maxHp += v; run.hp += v; notes.push(`+${v} max HP.`); }
    else if (op === 'card') for (let i = 0; i < v; i++) {
      const c = pick(rng, CARDS.filter(x => ['common', 'uncommon'].includes(x.r)));
      run.deck.push({ id: c.id, up: false }); notes.push(`Gained ${c.n}.`);
    }
    else if (op === 'relic') { const r = randomRelic(run); if (r) { grantRelic(run, r); notes.push(`Gained relic: ${RELIC_BY_ID[r].n}.`); } }
    else if (op === 'potion') if (run.potions.length < run.potionSlots) { const p = pick(rng, POTIONS); run.potions.push(p.id); notes.push(`Gained ${p.n}.`); }
    else if (op === 'remove') {
      const idx = run.deck.findIndex(d => CARD_BY_ID[d.id].r === 'starter' || CARD_BY_ID[d.id].r === 'status');
      if (idx >= 0) { notes.push(`Removed ${CARD_BY_ID[run.deck[idx].id].n}.`); run.deck.splice(idx, 1); }
    }
    else if (op === 'upgrade') for (let i = 0; i < v; i++) {
      const cands = run.deck.filter(d => !d.up);
      if (cands.length) { const d = pick(rng, cands); d.up = true; notes.push(`Upgraded ${CARD_BY_ID[d.id].n}.`); }
    }
    else if (op === 'curse') { run.deck.push({ id: 'slag', up: false }); notes.push('A Slag joins your deck.'); }
    else if (op === 'curseDoubt') { run.deck.push({ id: 'doubt', up: false }); notes.push('Doubt joins your deck.'); }
    else if (op === 'curseRust') { run.deck.push({ id: 'rust', up: false }); notes.push('Rust joins your deck.'); }
    else if (op === 'gamble') {
      if (run.gold >= v && rng() < 0.5) { run.gold += v; notes.push(`You win ${v} gold!`); }
      else { run.gold = Math.max(0, run.gold - v); notes.push(`You lose ${v} gold.`); }
    }
    else if (op === 'fight') fight = true;
  }
  run.event = null;
  if (run.hp <= 0) { run.hp = 0; run.over = true; run.screen = 'over'; }
  else if (fight) startCombat(run, 'elite');
  else run.screen = 'map';
  return notes;
}
export function serialize(run) {
  const { _rng, ...rest } = run;
  return JSON.stringify(rest);
}
export function deserialize(json) {
  const run = JSON.parse(json);
  run._rng = null;
  return run;
}
export { ACTS };
