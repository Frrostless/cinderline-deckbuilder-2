// BOILERGAUGE UI — renders engine state, mouse + keyboard, localStorage save,
// ?shot=combat|map|title|boss staging for screenshots (real rules, staged state).
import { CARDS, FOES, RELICS, EVENTS, POTIONS, CARD_BY_ID, RELIC_BY_ID, FOE_BY_ID, cardText } from './data.js';
import * as E from './engine.js';
import { sfx, setHeat, toggleMute, isMuted, warmUp } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = null;
let showDeck = false;
let pickMode = null; // 'remove' | 'upgrade' for shop/rest deck picking
let eventNotes = [];
let stokePick = 0; // title-screen Stoke level (0-3 ascension)

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const NODE_ICON = { fight: '⚔️', elite: '💀', event: '❓', shop: '🛒', rest: '🔥', treasure: '🎁', boss: '🌋' };
const NODE_LABEL = { fight: 'Fight', elite: 'Elite', event: 'Event', shop: 'Shop', rest: 'Rest', treasure: 'Treasure', boss: 'BOSS' };

function meta() {
  try { return JSON.parse(localStorage.getItem('boilergauge-meta') || '{}'); } catch { return {}; }
}
function saveMeta(m) { try { localStorage.setItem('boilergauge-meta', JSON.stringify(m)); } catch {} }
function saveRun() {
  try {
    if (run && !run.over) localStorage.setItem('boilergauge-save', E.serialize(run));
    else localStorage.removeItem('boilergauge-save');
  } catch {}
}
function loadRun() {
  try {
    const j = localStorage.getItem('boilergauge-save');
    return j ? E.deserialize(j) : null;
  } catch { return null; }
}

function cardHtml(inst, opts = {}) {
  const def = CARD_BY_ID[inst.id];
  const playable = run?.combat ? E.playable(run, inst) : true;
  const heat = run?.combat ? run.combat.heat : null;
  const hot = heat != null && E.isHotForm(inst, heat);
  return `<button class="card ${def.t} ${playable ? '' : 'unplayable'} ${hot ? 'hotform' : ''}" ${opts.attrs || ''}>
    <span class="cost">${def.c > 9 ? '—' : def.c}</span>
    <div class="cname">${esc(def.n)}${inst.up ? '+' : ''}</div>
    <div class="ckind">${def.t === 'atk' ? 'Attack' : def.t === 'skl' ? 'Skill' : def.t === 'pow' ? 'Power' : 'Status'} · ${def.r}${def.hot ? ' · hot form' : ''}</div>
    <div class="ctext">${esc(cardText(def, inst.up, heat))}</div>
    ${opts.key != null ? `<span class="key">[${opts.key}]</span>` : ''}
  </button>`;
}
function topbar() {
  if (!run) return '';
  const relics = run.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.n)}: ${esc(r.txt)}">${r.glyph} ${esc(r.n)}</span>`;
  }).join('');
  const potions = run.potions.map((id, i) => {
    const p = POTIONS.find(x => x.id === id);
    return `<button class="potion" data-potion="${i}" title="${esc(p.txt)}">${p.glyph} ${esc(p.n)}</button>`;
  }).join('') || '<span class="stat">no potions</span>';
  return `<div class="topbar">
    <span class="logo">BOILERGAUGE</span>
    <span class="stat">${esc(E.ACTS[run.act - 1].n)}</span>
    <span class="stat">❤️ <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">🪙 <b>${run.gold}</b></span>
    <span class="stat">🃏 <b>${run.deck.length}</b> cards</span>
    <span class="stat">seed <b>${esc(run.seed)}</b></span>
    ${run.stoke ? `<span class="stat">🌡️ Stoke <b>${run.stoke}</b></span>` : ''}
    <span class="spacer"></span>
    <span class="potions">${potions}</span>
    <button class="btn ghost" id="deckBtn">Deck [D]</button>
    <button class="btn ghost" id="muteBtn">${isMuted() ? '🔇' : '🔊'} [M]</button>
    <button class="btn ghost" id="quitBtn">Abandon</button>
    ${relics ? `<div class="relics" style="width:100%">${relics}</div>` : ''}
  </div>`;
}

function renderTitle() {
  const m = meta();
  const saved = loadRun();
  const today = new Date().toISOString().slice(0, 10);
  app.innerHTML = `
    <h1 class="title">BOILERGAUGE</h1>
    <div class="tagline">every card stokes the furnace — ride the red line, or vent</div>
    <div class="rule">
      You drive a furnace-train across three acts of ash and glass. <b>Every card you play
      feeds the fire:</b> attacks gain <b>+1 damage per 3 heat</b> (pressure), and at
      <b>8+ heat your hot-form cards flip</b> into stronger forms — but end a turn
      <b>above 7 heat and the furnace burns you</b> for the excess, then cools by 2.
      <b>Melt</b> cards from your hand for permanent Strength, <b>pipe your heat</b>
      onto foes as Scorch, then <b>detonate the stacks</b> or let Scorch
      <b>spread</b> through the pack; <b>redline</b> cards pay out only in the red
      band. Each act hides <b>three bosses</b> — and the boss never waits alone,
      an attendant stokes beside it. Survived the line? Raise the <b>Stoke
      level</b>: hotter foes, richer gold.
    </div>
    <div class="counts">
      <div class="count"><div class="num">${CARDS.length}</div><div class="lbl">CARDS · ${CARDS.length * 2} FORMS</div></div>
      <div class="count"><div class="num">${FOES.length}</div><div class="lbl">FOES WITH INTENTS</div></div>
      <div class="count"><div class="num">${FOES.filter(f => f.tier === 'boss').length}</div><div class="lbl">BOSSES</div></div>
      <div class="count"><div class="num">${RELICS.length}</div><div class="lbl">RELICS</div></div>
      <div class="count"><div class="num">${EVENTS.length}</div><div class="lbl">EVENTS</div></div>
      <div class="count"><div class="num">30</div><div class="lbl">FLOORS · 3 ACTS</div></div>
      <div class="count"><div class="num">${POTIONS.length}</div><div class="lbl">POTIONS</div></div>
    </div>
    <div class="center">
      ${saved ? `<button class="btn big" id="continueBtn">Continue run (Act ${saved.act}, ❤️ ${saved.hp}/${saved.maxHp})</button><br><br>` : ''}
      <button class="btn big" id="newBtn">🚂 New run</button>
      <div class="stokerow">Stoke level (ascension):
        ${[0,1,2,3].map(i => `<button class="btn ghost stoke ${stokePick === i ? 'picked' : ''}" data-stoke="${i}">${'🔥'.repeat(i) || '0'}${i ? ' ' + i : ''}</button>`).join('')}
        <span class="stat">${stokePick ? `foes +${stokePick * 12}% HP, +${stokePick} Str · gold +${stokePick * 10}%` : 'the line as written'}</span>
      </div>
      <div class="seedrow">
        <input id="seedInput" placeholder="custom seed (optional)">
        <button class="btn ghost" id="dailyBtn">Daily seed ${today}</button>
      </div>
      <p class="stat">${m.runs ? `Runs ${m.runs} · Wins ${m.wins || 0} · Best score ${m.best || 0}` : 'No runs yet. The furnace is cold.'}</p>
    </div>
    <div class="footer">Keyboard: 1–9 play card · ←/→ target · E end turn · D deck · M mute<br>
    Sound is synthesized live — the furnace drone rises with your heat. No assets, no network.</div>`;
  document.getElementById('newBtn').onclick = () => {
    warmUp();
    const seed = document.getElementById('seedInput').value.trim()
      || 'gauge-' + Math.random().toString(36).slice(2, 8);
    startRun(seed);
  };
  document.getElementById('dailyBtn').onclick = () => { warmUp(); startRun('daily-' + today); };
  app.querySelectorAll('[data-stoke]').forEach(b => b.onclick = () => { stokePick = +b.dataset.stoke; render(); });
  const cont = document.getElementById('continueBtn');
  if (cont) cont.onclick = () => { warmUp(); run = saved; render(); };
}
function startRun(seed) {
  run = E.newRun(seed, stokePick);
  const m = meta(); m.runs = (m.runs || 0) + 1; saveMeta(m);
  saveRun(); render();
}

function renderMap() {
  const open = new Set(E.reachable(run));
  const rowsHtml = [...run.map.rows].reverse().map(row => `<div class="maprow">${row.map(n => `
    <button class="node ${n.done ? 'done' : ''} ${open.has(n.id) ? 'open' : ''}" data-node="${n.id}"
      ${open.has(n.id) ? '' : 'disabled'} title="${NODE_LABEL[n.kind]}">${NODE_ICON[n.kind]}
      <span class="nlbl">${NODE_LABEL[n.kind]}</span></button>`).join('')}</div>`).join('');
  const boss = run.map.boss;
  app.innerHTML = topbar() + `
    <h2 class="center" style="color:var(--ember2);margin:8px 0 4px">${esc(E.ACTS[run.act - 1].n)}</h2>
    <p class="center stat">Choose your next stop. The road ahead is always visible — plan your heat.</p>
    <div class="mapwrap">
      <div class="maprow"><button class="node boss ${open.has(boss.id) ? 'open' : ''}" data-node="${boss.id}"
        ${open.has(boss.id) ? '' : 'disabled'}>${NODE_ICON.boss}<span class="nlbl">BOSS</span></button></div>
      ${rowsHtml}
    </div>`;
  app.querySelectorAll('[data-node]').forEach(b => b.onclick = () => {
    sfx.click(); E.enterNode(run, b.dataset.node); saveRun(); render();
  });
  wireTopbar();
}

function heatHtml(c) {
  const segs = Array.from({ length: E.HEAT_MAX }, (_, i) =>
    `<div class="heatseg ${i < c.heat ? 'on' : ''} ${i >= E.HEAT_SAFE ? 'danger' : ''}"></div>`).join('');
  const per = E.relicAmt(run, 'pressure') ? 2 : 3;
  const warn = c.heat > E.HEAT_SAFE
    ? `<span class="warn">⚠ OVERPRESSURE — ending the turn burns you for ${Math.max(0, c.heat - E.HEAT_SAFE - c.insulation)}</span>`
    : `safe ≤ ${E.HEAT_SAFE}`;
  return `<div class="heatwrap">
    <div class="heatlbl">🔥 HEAT <b>${c.heat}/${E.HEAT_MAX}</b> · pressure <b>+${E.pressureOf(c.heat, per)}</b> dmg · ${warn}</div>
    <div class="heatbar">${segs}</div></div>`;
}
function renderCombat() {
  const c = run.combat;
  setHeat(c.heat);
  const aliveIdx = c.foes.map((f, i) => f.dead ? -1 : i).filter(i => i >= 0);
  if (!aliveIdx.includes(c.target)) c.target = aliveIdx[0] ?? 0;
  const foes = c.foes.map((f, i) => `
    <div class="foe ${f.dead ? 'dead' : ''} ${i === c.target && !f.dead ? 'targeted' : ''}" data-foe="${i}">
      <div class="intent">${f.dead ? '💀' : esc(E.intentText(f))}</div>
      <div class="glyph">${f.glyph}</div>
      <div class="fname">${esc(f.n)}${f.tier !== 'normal' ? ' · ' + f.tier.toUpperCase() : ''}</div>
      <div class="hpbar"><div style="width:${Math.max(0, f.hp / f.maxHp * 100)}%"></div></div>
      <div class="hptext">❤️ ${Math.max(0, f.hp)}/${f.maxHp}${f.block ? ` · 🛡 ${f.block}` : ''}</div>
      <div class="badges">${[
        f.str ? `Str +${f.str}` : '', f.vuln ? `Vuln ${f.vuln}` : '',
        f.weak ? `Weak ${f.weak}` : '', f.scorch ? `🔥 Scorch ${f.scorch}` : '',
        f.charged ? '⏳ CHARGED ×2' : ''].filter(Boolean).join(' · ')}</div>
    </div>`).join('');
  const hand = c.hand.map((inst, i) => cardHtml(inst, { key: i + 1, attrs: `data-hand="${i}"` })).join('');
  const buffs = [
    c.block ? `🛡 Block ${c.block}` : '', c.str ? `Str +${c.str}` : '', c.dex ? `Dex +${c.dex}` : '',
    c.thorns ? `Thorns ${c.thorns}` : '', c.plate ? `Plate ${c.plate}` : '',
    c.forge ? `Forge +${c.forge}/turn` : '', c.weak ? `Weak ${c.weak}` : '', c.vuln ? `Vuln ${c.vuln}` : '',
  ].filter(Boolean).join(' · ');
  const scene = ['🌋🏭🔥🚂💨', '🏜️💎🔥🚂💨', '🌌🚉🔥🚂💨'][run.act - 1] || '🔥🚂';
  app.innerHTML = topbar() + `
    <div class="scene ${c.heat >= 8 ? 'redband' : ''}"><span class="sceneglyphs">${scene}</span>
      <span class="scenelbl">${esc(E.ACTS[run.act - 1].n)}${c.tier === 'boss' ? ' — THE BOSS AND ITS ATTENDANT' : c.tier === 'elite' ? ' — ELITE' : ''}${c.heat >= 8 ? ' · 🔥 RED BAND: HOT FORMS FLIPPED' : ''}</span>
      <span class="sceneglyphs">${scene}</span></div>
    <div class="foes ${c.heat >= 8 ? 'redband' : ''}">${foes}</div>
    <div class="gauges">
      <span class="energy">⚡ ${c.energy} energy</span>
      ${heatHtml(c)}
      <span class="stat">Turn ${c.turn}${buffs ? ' · ' + buffs : ''}</span>
      <button class="btn big" id="endBtn">End turn [E]</button>
    </div>
    <div class="hand">${hand || '<p class="stat">No cards in hand.</p>'}</div>
    <div class="piles"><span>Draw pile ${c.drawPile.length}</span><span>Discard ${c.discard.length}</span>
      <span>Exhaust ${c.exhaustPile.length}</span><span>Click a foe to target · ←/→ switches</span></div>
    <div class="log">${c.log.slice(-3).map(esc).join('<br>') || 'The furnace roars.'}</div>`;
  app.querySelectorAll('[data-foe]').forEach(el => el.onclick = () => {
    const i = +el.dataset.foe;
    if (!c.foes[i].dead) { c.target = i; sfx.click(); render(); }
  });
  app.querySelectorAll('[data-hand]').forEach(el => el.onclick = () => playFromHand(+el.dataset.hand));
  document.getElementById('endBtn').onclick = () => { sfx.vent(); E.endTurn(run); afterAction(); };
  wireTopbar();
}
function playFromHand(i) {
  const c = run.combat;
  const inst = c.hand[i];
  if (!inst || !E.playable(run, inst)) return;
  const def = CARD_BY_ID[inst.id];
  if (def.t === 'atk') sfx.hit(); else if (def.fx.some(([op]) => op === 'vent')) sfx.vent();
  else if (def.fx.some(([op]) => op === 'heat')) sfx.stoke(); else sfx.play();
  E.playCard(run, i, c.target);
  afterAction();
}
function afterAction() {
  if (run.screen === 'reward') sfx.gold();
  if (run.over) {
    const m = meta();
    if (run.won) { m.wins = (m.wins || 0) + 1; sfx.win(); } else sfx.lose();
    m.best = Math.max(m.best || 0, run.score);
    saveMeta(m);
  }
  saveRun(); render();
}

function renderReward() {
  const r = run.reward;
  const cards = r.cards.map((id, i) => cardHtml({ id, up: false }, { attrs: `data-reward="${i}"` })).join('');
  app.innerHTML = topbar() + `<div class="panel center">
    <h2>${r.tier === 'treasure' ? '🎁 Treasure' : r.tier === 'boss' ? '🌋 Boss felled!' : 'Victory'}</h2>
    <p>+${r.gold} gold${r.relic ? ` · Relic: <b>${RELIC_BY_ID[r.relic].glyph} ${esc(RELIC_BY_ID[r.relic].n)}</b> — ${esc(RELIC_BY_ID[r.relic].txt)}` : ''}
    ${r.potion ? ` · Potion: <b>${esc(POTIONS.find(p => p.id === r.potion).n)}</b>` : ''}</p>
    ${r.cards.length ? '<p>Choose a card for your deck:</p><div class="choices">' + cards + '</div>' : ''}
    <button class="btn" id="skipBtn">${r.cards.length ? 'Skip card' : 'Continue'}</button>
  </div>`;
  app.querySelectorAll('[data-reward]').forEach(el => el.onclick = () => {
    sfx.gold(); E.takeRewardCard(run, +el.dataset.reward); saveRun(); render();
  });
  document.getElementById('skipBtn').onclick = () => { E.takeRewardCard(run, null); saveRun(); render(); };
  wireTopbar();
}
function renderShop() {
  const s = run.shop;
  if (pickMode === 'remove') return renderDeckPick('Choose a card to remove', idx => {
    if (E.shopRemove(run, idx)) sfx.gold();
    pickMode = null; saveRun(); render();
  });
  const cards = s.cards.map((item, i) => `<div class="center">
    ${cardHtml({ id: item.id, up: false }, { attrs: `data-buy="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}` })}
    <div class="price">${item.sold ? 'SOLD' : '🪙 ' + item.price}</div></div>`).join('');
  app.innerHTML = topbar() + `<div class="panel">
    <h2 class="center">🛒 Lineside Shop</h2>
    <div class="shopgrid">${cards}</div>
    <div class="choices">
      ${s.relic ? `<button class="btn" id="buyRelic" ${s.relic.sold || run.gold < s.relic.price ? 'disabled' : ''}>
        ${RELIC_BY_ID[s.relic.id].glyph} ${esc(RELIC_BY_ID[s.relic.id].n)} — ${esc(RELIC_BY_ID[s.relic.id].txt)}
        <span class="price">${s.relic.sold ? 'SOLD' : '🪙 ' + s.relic.price}</span></button>` : ''}
      <button class="btn" id="buyPotion" ${s.potion.sold || run.gold < s.potion.price ? 'disabled' : ''}>
        ${POTIONS.find(p => p.id === s.potion.id).glyph} ${esc(POTIONS.find(p => p.id === s.potion.id).n)}
        <span class="price">${s.potion.sold ? 'SOLD' : '🪙 ' + s.potion.price}</span></button>
      <button class="btn" id="removeBtn" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>
        ✂️ Remove a card <span class="price">${s.removed ? 'DONE' : '🪙 ' + s.removePrice}</span></button>
    </div>
    <div class="center"><button class="btn big" id="leaveBtn">Leave shop</button></div>
  </div>`;
  app.querySelectorAll('[data-buy]').forEach(el => el.onclick = () => {
    if (E.shopBuy(run, 'card', +el.dataset.buy)) sfx.gold();
    saveRun(); render();
  });
  const br = document.getElementById('buyRelic');
  if (br) br.onclick = () => { if (E.shopBuy(run, 'relic')) sfx.gold(); saveRun(); render(); };
  document.getElementById('buyPotion').onclick = () => { if (E.shopBuy(run, 'potion')) sfx.gold(); saveRun(); render(); };
  document.getElementById('removeBtn').onclick = () => { pickMode = 'remove'; render(); };
  document.getElementById('leaveBtn').onclick = () => { E.leaveShop(run); saveRun(); render(); };
  wireTopbar();
}
function renderDeckPick(title, onPick) {
  app.innerHTML = topbar() + `<div class="panel"><h2 class="center">${esc(title)}</h2>
    <div class="deckgrid">${run.deck.map((inst, i) =>
      cardHtml(inst, { attrs: `data-pick="${i}"` })).join('')}</div>
    <div class="center" style="margin-top:16px"><button class="btn ghost" id="cancelPick">Cancel</button></div></div>`;
  app.querySelectorAll('[data-pick]').forEach(el => el.onclick = () => onPick(+el.dataset.pick));
  document.getElementById('cancelPick').onclick = () => { pickMode = null; render(); };
  wireTopbar();
}
function renderRest() {
  if (pickMode === 'upgrade') return renderDeckPick('Choose a card to upgrade', idx => {
    if (run.deck[idx].up) return;
    E.restUpgrade(run, idx); pickMode = null; sfx.gold(); saveRun(); render();
  });
  const pct = 45 + E.relicAmt(run, 'restHeal');
  app.innerHTML = topbar() + `<div class="panel center">
    <h2>🔥 Rest Stop</h2>
    <p>The crew banks the fire. Steam sighs. For one quiet hour, nobody is trying to kill the train.</p>
    <div class="choices">
      <button class="btn big" id="healBtn">💤 Rest — heal ${pct}%</button>
      <button class="btn big" id="smithBtn">⚒️ Smith — upgrade a card</button>
    </div></div>`;
  document.getElementById('healBtn').onclick = () => { E.restHeal(run); saveRun(); render(); };
  document.getElementById('smithBtn').onclick = () => { pickMode = 'upgrade'; render(); };
  wireTopbar();
}
function renderEvent() {
  const ev = run.event;
  app.innerHTML = topbar() + `<div class="panel">
    <h2>❓ ${esc(ev.n)}</h2><p>${esc(ev.txt)}</p>
    ${eventNotes.length ? `<p class="stat">${eventNotes.map(esc).join(' ')}</p>` : ''}
    ${ev.choices.map((ch, i) => `<button class="choicebtn" data-choice="${i}">${esc(ch.label)}</button>`).join('')}
  </div>`;
  app.querySelectorAll('[data-choice]').forEach(el => el.onclick = () => {
    eventNotes = E.applyEvent(run, +el.dataset.choice);
    sfx.click(); saveRun(); render();
  });
  wireTopbar();
}
function renderOver() {
  app.innerHTML = `<div class="panel center" style="margin-top:60px">
    <h2 style="font-size:40px">${run.won ? '🌅 THE LINE ENDS IN DAWN' : '💀 THE FURNACE GOES COLD'}</h2>
    <p>${run.won
      ? 'The Station at the End of Heat folds like a paper timetable. Beyond it: morning, and a road that asks nothing of you.'
      : `The train stops in Act ${run.act}. Ash settles on the gauge. Somewhere, a new fire is already being lit.`}</p>
    <p class="stat">Score <b>${run.score}</b> · Kills <b>${run.kills}</b> · Floors <b>${run.floors}</b> ·
      Deck <b>${run.deck.length}</b> cards · Relics <b>${run.relics.length}</b> · Seed <b>${esc(run.seed)}</b></p>
    <br><button class="btn big" id="againBtn">🚂 Stoke a new run</button>
  </div>`;
  document.getElementById('againBtn').onclick = () => { run = null; render(); };
}
function deckOverlay() {
  if (!showDeck || !run) return '';
  return `<div class="overlay"><h2>Your deck (${run.deck.length}) — press D or click to close</h2>
    <div class="deckgrid">${run.deck.map(inst => cardHtml(inst)).join('')}</div></div>`;
}
function wireTopbar() {
  const d = document.getElementById('deckBtn');
  if (d) d.onclick = () => { showDeck = !showDeck; render(); };
  const m = document.getElementById('muteBtn');
  if (m) m.onclick = () => { toggleMute(); render(); };
  const q = document.getElementById('quitBtn');
  if (q) q.onclick = () => { run = null; try { localStorage.removeItem('boilergauge-save'); } catch {} render(); };
  app.querySelectorAll('[data-potion]').forEach(el => el.onclick = () => {
    if (run?.screen === 'combat' && E.usePotion(run, +el.dataset.potion)) { sfx.play(); afterAction(); }
  });
}
function render() {
  if (!run) { renderTitle(); return; }
  if (run.screen === 'map') renderMap();
  else if (run.screen === 'combat') renderCombat();
  else if (run.screen === 'reward') renderReward();
  else if (run.screen === 'shop') renderShop();
  else if (run.screen === 'rest') renderRest();
  else if (run.screen === 'event') renderEvent();
  else if (run.screen === 'over') renderOver();
  if (showDeck) {
    app.insertAdjacentHTML('beforeend', deckOverlay());
    app.querySelector('.overlay').onclick = () => { showDeck = false; render(); };
  }
}
document.addEventListener('keydown', e => {
  if (e.key === 'm' || e.key === 'M') { toggleMute(); if (run) render(); return; }
  if (!run) return;
  if (e.key === 'd' || e.key === 'D') { showDeck = !showDeck; render(); return; }
  if (run.screen !== 'combat' || showDeck) return;
  const c = run.combat;
  if (e.key >= '1' && e.key <= '9') playFromHand(+e.key - 1);
  else if (e.key === 'e' || e.key === 'E') { sfx.vent(); E.endTurn(run); afterAction(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const alive = c.foes.map((f, i) => f.dead ? -1 : i).filter(i => i >= 0);
    const pos = alive.indexOf(c.target);
    const next = alive[(pos + (e.key === 'ArrowRight' ? 1 : -1) + alive.length) % alive.length];
    if (next != null) { c.target = next; render(); }
  }
});

// ---- screenshot staging: real engine, arranged mid-run state ----
// The first screenshot must show the governing rule working: heat in the red
// band, hot forms flipped, several foes with intents, a full hand.
function stageFoe(id, hpFrac, intent, badges = {}) {
  const def = FOE_BY_ID[id];
  return {
    defId: def.id, n: def.n, glyph: def.glyph, tier: def.tier,
    hp: Math.round(def.hp * hpFrac), maxHp: def.hp, block: badges.block || 0,
    str: badges.str || 0, vuln: badges.vuln || 0, weak: badges.weak || 0,
    scorch: badges.scorch || 0, charged: !!badges.charged, intent,
  };
}
function stageShot(kind) {
  run = E.newRun(params.get('seed') || 'boilergauge');
  if (kind === 'title') { run = null; render(); return; }
  // give the run some history: cards, relics, potions, gold, act progress
  run.stoke = 2;
  run.deck.push({ id: 'backdraft', up: true }, { id: 'muscle', up: false },
    { id: 'spike', up: true }, { id: 'coolant', up: false }, { id: 'chain', up: false },
    { id: 'meltfurnace', up: true }, { id: 'bandmaster', up: false },
    { id: 'heatthief', up: false }, { id: 'rivetgun', up: true }, { id: 'scorchsun', up: false },
    { id: 'scorchnova', up: false }, { id: 'redlinerush', up: true }, { id: 'furnacegod', up: false });
  for (const r of ['kettle', 'gaugeR', 'bell', 'meltcrucible', 'bandchart', 'ventchime', 'thornapron', 'draftfan']) E.grantRelic(run, r);
  run.potions = ['scorchbomb', 'redlinetonic', 'tonic'];
  run.gold = 412; run.hp = 64;
  if (kind === 'map') {
    run.act = 2; run.map = E.genMap(E.makeRng(run.seed + ':act2'), 2);
    run.at = run.map.rows[3][1].id;
    run.map.rows.slice(0, 4).forEach(row => row.forEach(n => { n.done = true; }));
    run.screen = 'map';
  } else if (kind === 'boss') {
    run.act = 3; run.hp = 52;
    E.startCombat(run, 'boss');
    const c = run.combat;
    c.heat = 10; c.turn = 5; c.block = 16; c.str = 4; c.dex = 1; c.thorns = 4; c.plate = 2; c.energy = 4;
    c.foes[0].hp = Math.round(c.foes[0].maxHp * 0.58);
    c.foes[0].vuln = 2; c.foes[0].scorch = 9; c.foes[0].str = 3;
    if (c.foes[1]) { c.foes[1].scorch = 5; c.foes[1].intent = ['stoke', 3]; }
    c.hand = [{id:'scorchnova',up:false},{id:'rivetgun',up:true},{id:'meltcathedral',up:false},
      {id:'furnacegod',up:false},{id:'bandmaster',up:true},{id:'redlinerush',up:true},{id:'coolant',up:false}];
    c.log.push('Scorch 9 on the boss — detonate it, or spread it. Heat 10: HOT FORMS flipped. Vent or burn.');
  } else { // combat: red-band heat, three foes, full hand of flipped forms
    run.act = 2; run.floors = 14;
    E.startCombat(run, 'elite');
    const c = run.combat;
    c.foes = [
      stageFoe('kilnknight', 0.66, ['atk', 16], { vuln: 2, scorch: 8, block: 8 }),
      stageFoe('ashsphinx', 0.78, ['drain', 12], { str: 2, scorch: 4 }),
      stageFoe('glasswidow', 0.82, ['vuln', 2], { weak: 1, scorch: 3 }),
      stageFoe('dunepriestess', 0.55, ['stoke', 3], { str: 2, scorch: 6 }),
    ];
    c.target = 0;
    c.heat = 11; c.turn = 4; c.block = 16; c.str = 4; c.dex = 1; c.thorns = 4; c.plate = 2; c.energy = 4;
    c.hand = [{id:'scorchnova',up:false},{id:'rivetgun',up:true},{id:'redlinerush',up:true},
      {id:'meltfurnace',up:true},{id:'furnacegod',up:false},{id:'bandmaster',up:false},{id:'valve',up:false}];
    c.log.push('Scorch stacked on all four foes. Heat 11/12 — HOT FORMS flipped; detonate, spread, or vent before you burn.');
  }
  render();
}
if (params.get('shot')) stageShot(params.get('shot'));
else render();
