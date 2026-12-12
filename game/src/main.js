// Tidebound Abyss — game state, run structure, combat rules and input.
// Rendering lives in render.js, data in cards.js, sound in audio.js.
import { CARDS, ENEMIES, RELICS, REWARD_POOL, RELIC_POOL, defOf, needsTarget } from './cards.js';
import { draw, W, H } from './render.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || (Date.now() % 2147483647);
function rng() { // mulberry32 — deterministic per seed, handy for screenshots
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const G = {
  screen: 'title', help: false, deckView: false, muted: false,
  mouse: { x: -99, y: -99 }, hits: [], tooltip: null,
  player: null, map: null, reachable: [], floor: 0,
  combat: null, reward: null, shop: null, event: null, pick: null,
  floaters: [], particles: [], shake: 0, banner: null, message: '',
  stats: { kills: 0, cardsPlayed: 0 },
};

function floater(x, y, text, color = '#ffffff', size = 26) {
  G.floaters.push({ x: x + ri(-14, 14), y, text, color, size, life: 1.25 });
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, sp = 40 + rng() * 190;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + rng() * 4, color, life: 0.7 + rng() * 0.6 });
  }
}
function banner(text) { G.banner = { text, t: 1.6 }; }

// ---------------------------------------------------------------- run setup
function starterDeck() {
  const deck = [];
  for (let i = 0; i < 4; i++) deck.push({ id: 'brine_slash', up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'shell_guard', up: false });
  deck.push({ id: 'harpoon_toss', up: false }, { id: 'harpoon_toss', up: false });
  return deck;
}

function genMap() {
  const floors = [];
  for (let f = 0; f < 11; f++) {
    if (f === 10) { floors.push([{ type: 'boss', next: [] }]); continue; }
    const count = f === 0 ? 3 : ri(3, 4);
    const col = [];
    for (let i = 0; i < count; i++) {
      let type = 'battle';
      if (f === 9) type = 'rest';
      else if (f >= 2) {
        const roll = rng();
        if (roll < 0.52) type = 'battle';
        else if (roll < 0.66) type = 'event';
        else if (roll < 0.78) type = 'elite';
        else if (roll < 0.89) type = 'rest';
        else type = 'shop';
      } else if (f === 1 && rng() < 0.35) type = 'event';
      col.push({ type, next: [] });
    }
    floors.push(col);
  }
  // Guarantee at least one shop and one elite on the chart.
  floors[4][0].type = 'shop';
  floors[6][floors[6].length - 1].type = 'elite';
  floors[7][0].type = 'rest';
  for (let f = 0; f < 10; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    cur.forEach((node, i) => {
      const center = Math.round((i / Math.max(1, cur.length - 1)) * (nxt.length - 1));
      const targets = new Set([Math.min(nxt.length - 1, Math.max(0, center + ri(-1, 1)))]);
      if (rng() < 0.55) targets.add(Math.min(nxt.length - 1, Math.max(0, center + (rng() < 0.5 ? -1 : 1))));
      node.next = [...targets].sort((a, b) => a - b);
    });
    nxt.forEach((node, j) => { // no orphan rooms
      if (!cur.some((n) => n.next.includes(j))) {
        const i = Math.min(cur.length - 1, Math.round((j / Math.max(1, nxt.length - 1)) * (cur.length - 1)));
        cur[i].next = [...new Set([...cur[i].next, j])].sort((a, b) => a - b);
      }
    });
  }
  return { floors, current: null, visited: new Set() };
}

function updateReachable() {
  const map = G.map;
  if (!map.current) {
    G.reachable = map.floors[0].map((_, i) => ({ f: 0, i }));
  } else {
    const { f, i } = map.current;
    G.reachable = (map.floors[f][i].next || []).map((j) => ({ f: f + 1, i: j }));
  }
}

function newRun() {
  G.player = { hp: 75, maxHp: 75, gold: 99, deck: starterDeck(), relics: [] };
  G.map = genMap();
  G.floor = 0; G.stats = { kills: 0, cardsPlayed: 0 };
  G.combat = null; G.message = '';
  updateReachable();
}

function grantRelic(id) {
  if (!id || G.player.relics.includes(id)) return null;
  G.player.relics.push(id);
  if (id === 'coral_heart') { G.player.maxHp += 12; G.player.hp = Math.min(G.player.maxHp, G.player.hp + 12); }
  return id;
}
function randomRelic() {
  const unowned = RELIC_POOL.filter((id) => !G.player.relics.includes(id));
  return unowned.length ? pick(unowned) : null;
}
const hasRelic = (id) => G.player.relics.includes(id);

// ---------------------------------------------------------------- combat
let enemySeq = 0;
function makeEnemy(kind, x) {
  const d = ENEMIES[kind];
  const hp = ri(d.hp[0], d.hp[1]) + (d.boss ? 0 : G.floor * 2);
  const e = {
    id: ++enemySeq, kind, name: d.name, hue: d.hue, scale: d.scale,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    intent: null, flash: 0, x, y: 432, boss: !!d.boss, elite: !!d.elite,
  };
  rollIntent(e);
  return e;
}
function rollIntent(e) {
  const moves = ENEMIES[e.kind].moves;
  const total = moves.reduce((s, m) => s + m.w, 0);
  let roll = rng() * total, move = moves[0];
  for (const m of moves) { roll -= m.w; if (roll <= 0) { move = m; break; } }
  const scaleBonus = e.boss ? 0 : (G.floor >= 6 ? 2 : G.floor >= 3 ? 1 : 0);
  e.intent = { ...move, dmg: move.dmg ? move.dmg + scaleBonus : 0 };
}

function encounterFor(type) {
  if (type === 'boss') return ['leviathan'];
  if (type === 'elite') {
    const elite = pick(['brute', 'broodmother']);
    return G.floor >= 6 && rng() < 0.6 ? [elite, 'jelly'] : [elite];
  }
  const early = ['angler', 'jelly', 'crab'];
  const mid = ['angler', 'eel', 'squid', 'crab', 'jelly'];
  const late = ['shark', 'squid', 'eel', 'angler', 'crab'];
  const pool = G.floor <= 1 ? early : G.floor <= 5 ? mid : late;
  const count = G.floor === 0 ? 1 : rng() < 0.45 ? 2 : (G.floor >= 5 && rng() < 0.3 ? 3 : 1);
  return Array.from({ length: count }, () => pick(pool));
}

function startCombat(type) {
  const kinds = encounterFor(type);
  const xs = kinds.length === 1 ? [kinds[0] === 'leviathan' ? 900 : 860]
    : kinds.length === 2 ? [700, 960] : [610, 820, 1030];
  G.combat = {
    type, enemies: kinds.map((k, i) => makeEnemy(k, xs[i])),
    hand: [], drawPile: shuffle(G.player.deck.map((c) => ({ ...c }))),
    discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 0, selected: null, busy: false,
    block: hasRelic('pressure_valve') ? 8 : 0,
    str: 0, dex: hasRelic('barnacle_plate') ? 1 : 0, thorns: 0,
    weak: 0, vuln: 0, powers: {}, playerFlash: 0, log: '',
  };
  G.screen = 'combat';
  banner(type === 'boss' ? 'THE ABYSSAL LEVIATHAN' : type === 'elite' ? 'ELITE!' : 'BATTLE!');
  startPlayerTurn(true);
}

function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.discard); c.discard = [];
      floater(150, 560, 'Reshuffled!', '#a8d8ee', 18);
    }
    c.hand.push(c.drawPile.pop());
  }
  if (n > 0) sfx.draw();
}

function startPlayerTurn(first = false) {
  const c = G.combat;
  c.turn++;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy + (first && hasRelic('biolume_lantern') ? 1 : 0);
  if (c.powers.block) { c.block += c.powers.block; floater(205, 300, `⛨ +${c.powers.block}`, '#57b8e8', 22); }
  if (c.powers.regen) healPlayer(c.powers.regen);
  let draw = 5 + (c.powers.draw || 0) + (first && hasRelic('abyssal_eye') ? 1 : 0);
  drawCards(draw);
  c.log = first ? 'The water goes still. Your move, diver.' : `Turn ${c.turn} — the trench watches.`;
  sfx.turn();
}

function healPlayer(n) {
  const before = G.player.hp;
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + n);
  if (G.player.hp > before) { floater(205, 270, `+${G.player.hp - before} HP`, '#6fd88f', 24); sfx.heal(); }
}

function dealDamage(e, base, opts = {}) {
  if (e.hp <= 0) return;
  let amount = base;
  if (!opts.pierce && e.vuln > 0) amount = Math.floor(amount * 1.5);
  let blocked = 0;
  if (!opts.pierce && e.block > 0) {
    blocked = Math.min(e.block, amount);
    e.block -= blocked; amount -= blocked;
  }
  e.hp -= amount; e.flash = 0.22;
  burst(e.x, e.y - 95 * e.scale, opts.poison ? '#7fe86a' : '#ffd9a8', amount > 0 ? 18 : 6);
  if (amount > 0) floater(e.x, e.y - 185 * e.scale, `-${amount}`, opts.poison ? '#7fe86a' : '#ffdf6a', amount >= 18 ? 36 : 27);
  if (blocked > 0) floater(e.x, e.y - 150 * e.scale, `⛨ ${blocked}`, '#57b8e8', 20);
  if (e.hp <= 0) {
    G.stats.kills++;
    burst(e.x, e.y - 90 * e.scale, e.hue, 42);
    floater(e.x, e.y - 210 * e.scale, 'DEFEATED!', '#ffe27a', 30);
    sfx.die();
  } else if (amount > 0) sfx.hit();
}

function damagePlayer(base, source) {
  const c = G.combat;
  let amount = base;
  if (c.vuln > 0) amount = Math.floor(amount * 1.5);
  let blocked = 0;
  if (c.block > 0) { blocked = Math.min(c.block, amount); c.block -= blocked; amount -= blocked; }
  if (blocked > 0) { floater(205, 300, `⛨ ${blocked}`, '#57b8e8', 22); sfx.block(); }
  if (amount > 0) {
    G.player.hp -= amount; c.playerFlash = 0.25; G.shake = 9;
    floater(205, 262, `-${amount}`, '#ff8a7a', 30);
    burst(205, 360, '#ff8a7a', 16);
    sfx.hurt();
  }
  if (source && c.thorns > 0 && source.hp > 0) dealDamage(source, c.thorns, { pierce: true });
}

function playCard(index, target) {
  const c = G.combat;
  if (!c || c.busy) return;
  const inst = c.hand[index];
  if (!inst) return;
  const d = defOf(inst);
  if (d.cost > c.energy) { floater(150, 570, 'Not enough Energy!', '#ff8a7a', 20); return; }
  if (needsTarget(inst) && !target) { c.selected = index; sfx.click(); return; }
  c.energy -= d.cost;
  c.hand.splice(index, 1);
  c.selected = null;
  G.stats.cardsPlayed++;
  sfx.card();
  const targets = d.all ? c.enemies.filter((e) => e.hp > 0) : (target ? [target] : []);
  if (d.dmg) {
    sfx.slash();
    const per = Math.max(0, d.dmg + c.str + (hasRelic('shark_tooth') ? 1 : 0));
    const adjusted = c.weak > 0 ? Math.floor(per * 0.75) : per;
    for (const e of targets) {
      for (let h = 0; h < (d.hits || 1); h++) {
        let dmg = adjusted;
        if (d.bonusVuln && e.vuln > 0) dmg += d.bonusVuln;
        dealDamage(e, dmg);
      }
    }
  }
  for (const e of targets) {
    if (e.hp <= 0) continue;
    if (d.vuln) { e.vuln += d.vuln; floater(e.x, e.y - 160 * e.scale, `VULN +${d.vuln}`, '#e86ad8', 20); }
    if (d.weak) { e.weak += d.weak; floater(e.x, e.y - 160 * e.scale, `WEAK +${d.weak}`, '#c99aff', 20); }
    if (d.poison) { e.poison += d.poison; floater(e.x, e.y - 160 * e.scale, `POISON +${d.poison}`, '#7fe86a', 20); sfx.poison(); }
  }
  if (d.block) { const b = d.block + c.dex; c.block += b; floater(205, 300, `⛨ +${b}`, '#57b8e8', 24); sfx.block(); }
  if (d.draw) drawCards(d.draw);
  if (d.energy) { c.energy += d.energy; floater(150, 570, `+${d.energy} Energy`, '#7fe0f2', 22); }
  if (d.heal) healPlayer(d.heal);
  if (d.str) { c.str += d.str; floater(205, 300, `STR +${d.str}`, '#f2a03d', 24); sfx.power(); }
  if (d.dex) { c.dex += d.dex; floater(205, 300, `DEX +${d.dex}`, '#6fd88f', 24); sfx.power(); }
  if (d.thorns) { c.thorns += d.thorns; floater(205, 300, `THORNS +${d.thorns}`, '#a8d86f', 24); sfx.power(); }
  if (d.power) {
    if (d.power === 'draw1') c.powers.draw = (c.powers.draw || 0) + 1;
    if (d.power.startsWith('block')) c.powers.block = (c.powers.block || 0) + Number(d.power.slice(5));
    if (d.power.startsWith('regen')) c.powers.regen = (c.powers.regen || 0) + Number(d.power.slice(5));
    floater(205, 300, d.name + '!', '#c99aff', 22); sfx.power();
  }
  if (d.type === 'Power' || d.exhaust) c.exhaustPile.push(inst);
  else c.discard.push(inst);
  c.log = `Played ${d.name}${inst.up ? '+' : ''}.`;
  checkCombatEnd();
}

function checkCombatEnd() {
  const c = G.combat;
  if (!c || c.enemies.some((e) => e.hp > 0)) return false;
  c.busy = true; c.selected = null;
  setTimeout(() => {
    const type = c.type;
    if (hasRelic('kelp_charm')) healPlayer(3);
    let gold = type === 'boss' ? 100 : type === 'elite' ? ri(45, 65) : ri(18, 32);
    if (hasRelic('brass_compass')) gold = Math.floor(gold * 1.4);
    G.player.gold += gold;
    const cards = [];
    while (cards.length < 3) {
      const roll = rng();
      const rarity = roll < 0.58 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
      const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !cards.some((x) => x.id === id));
      if (pool.length) cards.push({ id: pick(pool), up: false });
    }
    const relic = type === 'elite' || type === 'boss' ? grantRelic(randomRelic()) : null;
    G.reward = { gold, cards, relic, boss: type === 'boss' };
    G.screen = 'reward';
    sfx.victory(); sfx.coin();
  }, 750);
  return true;
}

async function endTurn() {
  const c = G.combat;
  if (!c || c.busy || G.screen !== 'combat') return;
  c.busy = true; c.selected = null;
  c.discard.push(...c.hand); c.hand = [];
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  c.log = 'The deep strikes back…';
  await sleep(420);
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.poison > 0) {
      dealDamage(e, e.poison, { pierce: true, poison: true });
      e.poison--;
      await sleep(480);
      if (e.hp <= 0) { if (checkCombatEnd()) return; continue; }
    }
    const it = e.intent;
    e.block = 0; // last turn's block fades as it acts
    e.flash = 0.12;
    if (it.kind === 'atk') {
      const per = Math.max(0, it.dmg + e.str);
      const adjusted = e.weak > 0 ? Math.floor(per * 0.75) : per;
      c.log = `${e.name} attacks for ${adjusted}${it.hits > 1 ? '×' + it.hits : ''}!`;
      for (let h = 0; h < (it.hits || 1); h++) {
        damagePlayer(adjusted, e);
        await sleep(380);
        if (G.player.hp <= 0) return gameOver();
        if (e.hp <= 0) break; // thorns kill
      }
    } else if (it.kind === 'block') {
      e.block += it.block;
      floater(e.x, e.y - 170 * e.scale, `⛨ +${it.block}`, '#57b8e8', 22);
      c.log = `${e.name} braces behind ${it.block} Block.`;
      sfx.block();
    } else if (it.kind === 'buff') {
      e.str += it.str;
      floater(e.x, e.y - 170 * e.scale, `STR +${it.str}`, '#f2a03d', 24);
      c.log = `${e.name} grows stronger!`;
      sfx.power();
    } else {
      if (it.weak) { c.weak += it.weak; floater(205, 300, `WEAK +${it.weak}`, '#c99aff', 22); }
      if (it.vuln) { c.vuln += it.vuln; floater(205, 332, `VULN +${it.vuln}`, '#e86ad8', 22); }
      c.log = `${e.name} clouds the water around you.`;
      sfx.poison();
    }
    if (checkCombatEnd()) return;
    await sleep(420);
  }
  for (const e of c.enemies) {
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    if (e.hp > 0) rollIntent(e);
  }
  c.busy = false;
  startPlayerTurn();
}

function gameOver() {
  G.screen = 'over';
  sfx.defeat();
}

// ---------------------------------------------------------------- map nodes
function enterNode(f, i) {
  const node = G.map.floors[f][i];
  G.map.current = { f, i };
  G.map.visited.add(f + ':' + i);
  G.floor = f;
  G.message = '';
  updateReachable();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'rest') { G.screen = 'rest'; sfx.heal(); }
  else if (node.type === 'shop') openShop();
  else if (node.type === 'event') openEvent();
}

function leaveNode() { G.screen = 'map'; G.message = ''; updateReachable(); }

function priceFor(inst) {
  const rarity = CARDS[inst.id].rarity;
  let p = rarity === 'rare' ? ri(130, 160) : rarity === 'uncommon' ? ri(75, 95) : ri(45, 60);
  if (hasRelic('golden_pearl')) p = Math.floor(p * 0.75);
  return p;
}
function openShop() {
  const ids = shuffle([...REWARD_POOL]).slice(0, 3);
  const relicId = randomRelic();
  let relicPrice = 150;
  if (hasRelic('golden_pearl')) relicPrice = Math.floor(relicPrice * 0.75);
  G.shop = {
    cards: ids.map((id) => { const inst = { id, up: false }; return { inst, price: priceFor(inst), sold: false }; }),
    relic: relicId ? { id: relicId, price: relicPrice, sold: false } : null,
    removePrice: hasRelic('golden_pearl') ? 56 : 75,
    removed: false,
  };
  G.screen = 'shop';
  sfx.coin();
}

const EVENTS = [
  { id: 'shrine', title: 'The Sunken Shrine',
    text: 'A coral altar hums with old light. An offering bowl waits, carved with a single word: GIVE.',
    choices: [
      { label: 'Pray at the altar', desc: 'Heal 25% of your Max HP.' },
      { label: 'Offer your blood', desc: 'Lose 8 HP. Gain a random relic.' },
    ] },
  { id: 'rift', title: 'The Pressure Rift',
    text: 'A crack in the trench floor exhales warm water — and something glitters far inside, just past where the pressure starts to sing.',
    choices: [
      { label: 'Dive into the rift', desc: 'Lose 10 HP. Gain a random RARE card.' },
      { label: 'Seal it and salvage', desc: 'Gain 60 gold.' },
    ] },
  { id: 'turtle', title: 'The Old Turtle',
    text: 'A turtle the size of a rowboat regards you with ancient patience. A pearl the size of your fist rests on her shell.',
    choices: [
      { label: 'Trade 50 gold for her blessing', desc: 'Heal 30 HP.' },
      { label: 'Bow and take the pearl', desc: 'Gain a random relic.' },
    ] },
  { id: 'chest', title: 'The Whispering Chest',
    text: 'A captain’s chest, chained shut, whispers your name in a voice like bubbles. The lock is already open.',
    choices: [
      { label: 'Open it', desc: 'Gain 80 gold, but the trap bites: lose 6 HP.' },
      { label: 'Leave it whispering', desc: 'Rest a moment. Heal 8 HP.' },
    ] },
];
function openEvent() {
  const ev = pick(EVENTS);
  G.event = { ...ev, done: false };
  G.screen = 'event';
}
function resolveEvent(index) {
  const ev = G.event;
  if (ev.done) { leaveNode(); return; }
  const p = G.player;
  let msg = '';
  if (ev.id === 'shrine' && index === 0) { healPlayer(Math.floor(p.maxHp * 0.25)); msg = 'Warmth spreads through your suit. Healed!'; }
  else if (ev.id === 'shrine') {
    p.hp -= 8;
    const r = grantRelic(randomRelic());
    msg = r ? `The altar accepts. Relic gained: ${RELICS[r].name}!` : 'The altar accepts… and gives nothing. All relics are yours already.';
    sfx.power();
  } else if (ev.id === 'rift' && index === 0) {
    p.hp -= 10;
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare');
    const card = pick(rares);
    p.deck.push({ id: card, up: false });
    msg = `You surface clutching ${CARDS[card].name}! It joins your deck.`;
    sfx.power();
  } else if (ev.id === 'rift') { p.gold += 60; msg = 'Salvage secured: +60 gold.'; sfx.coin(); }
  else if (ev.id === 'turtle' && index === 0) {
    if (p.gold < 50) { G.message = 'You cannot afford her blessing.'; return; }
    p.gold -= 50; healPlayer(30); msg = 'She nods, slow as geology. Healed!';
  } else if (ev.id === 'turtle') {
    const r = grantRelic(randomRelic());
    msg = r ? `Relic gained: ${RELICS[r].name}!` : 'The pearl is only a pearl. You leave it be.';
    sfx.power();
  } else if (ev.id === 'chest' && index === 0) {
    p.gold += 80; p.hp -= 6; msg = 'Gold! And teeth. +80 gold, −6 HP.'; sfx.coin();
  } else { healPlayer(8); msg = 'You drift, breathe, and move on. +8 HP.'; }
  if (p.hp <= 0) { gameOver(); return; }
  ev.done = true;
  ev.choices = [{ label: 'Continue ▸', desc: '' }];
  G.message = msg;
}

// ---------------------------------------------------------------- actions
function handleAction(action, data) {
  switch (action) {
    case 'start': newRun(); G.screen = 'map'; banner('CHART THE DESCENT'); sfx.click(); break;
    case 'restart': newRun(); G.screen = 'map'; sfx.click(); break;
    case 'help': G.help = !G.help; sfx.click(); break;
    case 'mute':
      G.muted = !G.muted; setMuted(G.muted); break;
    case 'deck': G.deckView = true; sfx.click(); break;
    case 'deck-close': G.deckView = false; sfx.click(); break;
    case 'node': sfx.click(); enterNode(data.f, data.i); break;
    case 'card': {
      const c = G.combat, inst = c.hand[data];
      if (c.selected === data) { c.selected = null; break; }
      if (needsTarget(inst)) {
        if (defOf(inst).cost > c.energy) { floater(150, 570, 'Not enough Energy!', '#ff8a7a', 20); break; }
        c.selected = data; sfx.click();
      } else playCard(data, null);
      break;
    }
    case 'target': {
      const c = G.combat;
      if (c.selected !== null) {
        const e = c.enemies.find((x) => x.id === data);
        playCard(c.selected, e);
      }
      break;
    }
    case 'end-turn': endTurn(); break;
    case 'reward-card':
      G.player.deck.push(G.reward.cards[data]);
      sfx.card();
      if (G.reward.boss) { G.screen = 'victory'; sfx.victory(); } else leaveNode();
      break;
    case 'reward-skip':
      if (G.reward.boss) { G.screen = 'victory'; sfx.victory(); } else leaveNode();
      break;
    case 'rest-heal': healPlayer(Math.floor(G.player.maxHp * 0.3)); leaveNode(); break;
    case 'rest-upgrade':
      G.pick = { mode: 'upgrade', title: 'Choose a card to upgrade', returnTo: 'map' };
      G.screen = 'pick'; break;
    case 'shop-card': {
      const slot = G.shop.cards[data];
      if (!slot.sold && G.player.gold >= slot.price) {
        G.player.gold -= slot.price; slot.sold = true;
        G.player.deck.push(slot.inst);
        G.message = `${CARDS[slot.inst.id].name} added to your deck.`;
        sfx.coin();
      }
      break;
    }
    case 'shop-relic': {
      const slot = G.shop.relic;
      if (slot && !slot.sold && G.player.gold >= slot.price) {
        G.player.gold -= slot.price; slot.sold = true;
        grantRelic(slot.id);
        G.message = `Relic gained: ${RELICS[slot.id].name}!`;
        sfx.power();
      }
      break;
    }
    case 'shop-remove':
      G.pick = { mode: 'remove', title: 'Choose a card to remove', returnTo: 'shop' };
      G.screen = 'pick'; break;
    case 'pick-card': {
      const inst = G.player.deck[data];
      if (G.pick.mode === 'upgrade') {
        inst.up = true;
        sfx.power();
        leaveNode();
      } else {
        G.player.gold -= G.shop.removePrice;
        G.shop.removed = true;
        G.player.deck.splice(data, 1);
        G.message = `${CARDS[inst.id].name} removed from your deck.`;
        G.screen = 'shop';
        sfx.coin();
      }
      break;
    }
    case 'pick-cancel':
      G.screen = G.pick.returnTo === 'shop' ? 'shop' : 'rest';
      break;
    case 'event-choice': resolveEvent(data); break;
    case 'leave-node': leaveNode(); break;
  }
}

// ---------------------------------------------------------------- input
function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('mousemove', (ev) => {
  G.mouse = toGameCoords(ev);
  G.tooltip = null;
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.action === 'relic-tip' && G.mouse.x >= h.x && G.mouse.x <= h.x + h.w && G.mouse.y >= h.y && G.mouse.y <= h.y + h.h) {
      const r = RELICS[h.data];
      G.tooltip = `${r.icon} ${r.name} — ${r.text}`;
      break;
    }
  }
});
canvas.addEventListener('click', (ev) => {
  const m = toGameCoords(ev);
  G.mouse = m;
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.action === 'relic-tip') continue;
    if (m.x >= h.x && m.x <= h.x + h.w && m.y >= h.y && m.y <= h.y + h.h) {
      handleAction(h.action, h.data);
      return;
    }
  }
  if (G.screen === 'combat' && G.combat) G.combat.selected = null;
});
canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  if (G.combat) G.combat.selected = null;
});
window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'm') { handleAction('mute'); return; }
  if (key === 'escape') {
    if (G.deckView) G.deckView = false;
    else if (G.combat) G.combat.selected = null;
    else if (G.help) G.help = false;
    return;
  }
  if (G.screen === 'title' && (key === ' ' || key === 'enter')) { ev.preventDefault(); handleAction('start'); return; }
  if (G.screen !== 'combat' || !G.combat || G.combat.busy) return;
  if (key === ' ' || key === 'enter') { ev.preventDefault(); endTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 9) {
    const inst = G.combat.hand[n - 1];
    if (!inst) return;
    if (needsTarget(inst)) {
      const alive = G.combat.enemies.filter((e) => e.hp > 0);
      const target = alive.reduce((a, b) => (b.hp < a.hp ? b : a), alive[0]);
      playCard(n - 1, target);
    } else playCard(n - 1, null);
  }
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---------------------------------------------------------------- screenshot states
// ?shot=title|combat|map|reward&seed=7 jumps straight to a real, playable
// game state (used for the store screenshots; everything is rendered live).
function setupShot(kind) {
  newRun();
  if (kind === 'title') { G.screen = 'title'; return; }
  // pretend a few rooms are behind us so the chart tells a story
  let f = 0, i = 1 % G.map.floors[0].length;
  for (; f < 3; f++) {
    G.map.visited.add(f + ':' + i);
    i = G.map.floors[f][i].next[0];
  }
  G.map.current = { f: 3, i };
  G.map.visited.add('3:' + i);
  G.floor = 3;
  G.player.gold = 147;
  G.player.hp = 58;
  grantRelic('shark_tooth');
  grantRelic('biolume_lantern');
  G.player.deck.push({ id: 'whirlpool', up: false }, { id: 'venom_dart', up: true }, { id: 'tide_pool', up: false });
  updateReachable();
  if (kind === 'map') { G.screen = 'map'; return; }
  if (kind === 'reward') {
    G.reward = {
      gold: 34, boss: false, relic: null,
      cards: [{ id: 'abyssal_lance', up: false }, { id: 'bioluminescence', up: false }, { id: 'maelstrom', up: false }],
    };
    G.screen = 'reward';
    return;
  }
  // combat: a mid-fight tableau with two enemies, statuses and a full hand
  startCombat('battle');
  const c = G.combat;
  c.enemies = [makeEnemy('angler', 700), makeEnemy('eel', 960)];
  c.enemies[0].hp = 31; c.enemies[0].vuln = 2; c.enemies[0].intent = { kind: 'atk', dmg: 9, hits: 1 };
  c.enemies[1].hp = 27; c.enemies[1].poison = 4; c.enemies[1].block = 6;
  c.enemies[1].intent = { kind: 'block', block: 8 };
  c.hand = [
    { id: 'brine_slash', up: false }, { id: 'whirlpool', up: false },
    { id: 'venom_dart', up: true }, { id: 'shell_guard', up: false },
    { id: 'oxygen_surge', up: false },
  ];
  c.drawPile = G.player.deck.slice(0, 7).map((x) => ({ ...x }));
  c.discard = [{ id: 'harpoon_toss', up: false }, { id: 'shell_guard', up: false }, { id: 'brine_slash', up: false }];
  c.energy = 3; c.block = 5; c.turn = 3;
  c.log = 'Turn 3 — the angler’s lure sways closer…';
  G.banner = null;
}

if (shot) setupShot(shot);
else { newRun(); G.screen = 'title'; }

// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const f of G.floaters) { f.y -= 44 * dt; f.life -= dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 130 * dt; p.life -= dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  if (G.combat) {
    if (G.combat.playerFlash > 0) G.combat.playerFlash -= dt;
    for (const e of G.combat.enemies) if (e.flash > 0) e.flash -= dt;
  }
  draw(ctx, G, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
