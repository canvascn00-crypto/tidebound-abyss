// Tidebound Abyss — card, enemy and relic definitions.
// Every card is plain data; main.js interprets the effect fields:
//   dmg/hits   damage per hit and number of hits (strength adds to each hit)
//   all        true = hits every enemy, no target needed
//   block      block gained (dexterity adds)      draw   cards drawn
//   energy     energy gained                      heal   HP restored
//   vuln/weak/poison  stacks applied to the target (or all enemies if `all`)
//   str/dex    permanent-for-combat stat gain     thorns reflect damage
//   power      a named ongoing effect (see main.js start-of-turn hooks)
//   exhaust    removed for the rest of the combat after playing
//   bonusVuln  extra damage if the target is Vulnerable
// `up` overrides fields when the card is upgraded at a rest site.

export const CARDS = {
  // ---- starter deck ----
  brine_slash: { name: 'Brine Slash', cost: 1, type: 'Attack', rarity: 'starter', dmg: 6, icon: 'slash',
    text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  shell_guard: { name: 'Shell Guard', cost: 1, type: 'Skill', rarity: 'starter', block: 5, icon: 'shield',
    text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  harpoon_toss: { name: 'Harpoon Toss', cost: 1, type: 'Attack', rarity: 'starter', dmg: 7, icon: 'harpoon',
    text: 'Deal 7 damage.', up: { dmg: 10, text: 'Deal 10 damage.' } },

  // ---- common ----
  riptide: { name: 'Riptide', cost: 1, type: 'Attack', rarity: 'common', dmg: 4, hits: 2, icon: 'wave',
    text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  barnacle_bash: { name: 'Barnacle Bash', cost: 2, type: 'Attack', rarity: 'common', dmg: 11, block: 4, icon: 'shell',
    text: 'Deal 11 damage. Gain 4 Block.', up: { dmg: 15, block: 6, text: 'Deal 15 damage. Gain 6 Block.' } },
  jelly_sting: { name: 'Jelly Sting', cost: 0, type: 'Attack', rarity: 'common', dmg: 3, poison: 2, icon: 'jelly',
    text: 'Deal 3 damage. Apply 2 Poison.', up: { dmg: 5, poison: 3, text: 'Deal 5 damage. Apply 3 Poison.' } },
  chum_the_water: { name: 'Chum the Water', cost: 1, type: 'Skill', rarity: 'common', vuln: 2, icon: 'drop',
    text: 'Apply 2 Vulnerable.', up: { vuln: 3, text: 'Apply 3 Vulnerable.' } },
  murk_cloud: { name: 'Murk Cloud', cost: 1, type: 'Skill', rarity: 'common', weak: 2, icon: 'cloud',
    text: 'Apply 2 Weak.', up: { weak: 3, text: 'Apply 3 Weak.' } },
  tide_pool: { name: 'Tide Pool', cost: 1, type: 'Skill', rarity: 'common', block: 6, draw: 1, icon: 'pool',
    text: 'Gain 6 Block. Draw 1 card.', up: { block: 9, text: 'Gain 9 Block. Draw 1 card.' } },
  brace_hull: { name: 'Brace Hull', cost: 1, type: 'Skill', rarity: 'common', block: 9, icon: 'hull',
    text: 'Gain 9 Block.', up: { block: 13, text: 'Gain 13 Block.' } },
  swift_current: { name: 'Swift Current', cost: 0, type: 'Skill', rarity: 'common', draw: 2, exhaust: true, icon: 'current',
    text: 'Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  kelp_mend: { name: 'Kelp Mend', cost: 1, type: 'Skill', rarity: 'common', heal: 5, exhaust: true, icon: 'kelp',
    text: 'Heal 5 HP. Exhaust.', up: { heal: 8, text: 'Heal 8 HP. Exhaust.' } },
  anchor_drop: { name: 'Anchor Drop', cost: 2, type: 'Attack', rarity: 'common', dmg: 14, icon: 'anchor',
    text: 'Deal 14 damage.', up: { dmg: 19, text: 'Deal 19 damage.' } },
  venom_dart: { name: 'Venom Dart', cost: 1, type: 'Attack', rarity: 'common', dmg: 4, poison: 4, icon: 'dart',
    text: 'Deal 4 damage. Apply 4 Poison.', up: { dmg: 6, poison: 6, text: 'Deal 6 damage. Apply 6 Poison.' } },

  // ---- uncommon ----
  abyssal_lance: { name: 'Abyssal Lance', cost: 2, type: 'Attack', rarity: 'uncommon', dmg: 15, vuln: 2, icon: 'lance',
    text: 'Deal 15 damage. Apply 2 Vulnerable.', up: { dmg: 20, vuln: 3, text: 'Deal 20 damage. Apply 3 Vulnerable.' } },
  whirlpool: { name: 'Whirlpool', cost: 2, type: 'Attack', rarity: 'uncommon', dmg: 8, all: true, icon: 'swirl',
    text: 'Deal 8 damage to ALL enemies.', up: { dmg: 11, text: 'Deal 11 damage to ALL enemies.' } },
  venom_sac: { name: 'Venom Sac', cost: 1, type: 'Skill', rarity: 'uncommon', poison: 6, icon: 'sac',
    text: 'Apply 6 Poison.', up: { poison: 9, text: 'Apply 9 Poison.' } },
  pressure_wall: { name: 'Pressure Wall', cost: 2, type: 'Skill', rarity: 'uncommon', block: 16, icon: 'wall',
    text: 'Gain 16 Block.', up: { block: 22, text: 'Gain 22 Block.' } },
  oxygen_surge: { name: 'Oxygen Surge', cost: 0, type: 'Skill', rarity: 'uncommon', energy: 2, exhaust: true, icon: 'bubble',
    text: 'Gain 2 Energy. Exhaust.', up: { energy: 3, text: 'Gain 3 Energy. Exhaust.' } },
  deep_breath: { name: 'Deep Breath', cost: 1, type: 'Skill', rarity: 'uncommon', draw: 3, icon: 'breath',
    text: 'Draw 3 cards.', up: { cost: 0, text: 'Draw 3 cards.' } },
  predator_instinct: { name: 'Predator Instinct', cost: 1, type: 'Power', rarity: 'uncommon', str: 2, icon: 'fang',
    text: 'Gain 2 Strength.', up: { str: 3, text: 'Gain 3 Strength.' } },
  barnacle_armor: { name: 'Barnacle Armor', cost: 1, type: 'Power', rarity: 'uncommon', dex: 2, icon: 'armor',
    text: 'Gain 2 Dexterity.', up: { dex: 3, text: 'Gain 3 Dexterity.' } },
  spined_shell: { name: 'Spined Shell', cost: 1, type: 'Power', rarity: 'uncommon', thorns: 3, icon: 'spike',
    text: 'Gain 3 Thorns.', up: { thorns: 5, text: 'Gain 5 Thorns.' } },
  undertow: { name: 'Undertow', cost: 1, type: 'Attack', rarity: 'uncommon', dmg: 6, weak: 1, draw: 1, icon: 'undertow',
    text: 'Deal 6 damage. Apply 1 Weak. Draw 1.', up: { dmg: 9, weak: 2, text: 'Deal 9 damage. Apply 2 Weak. Draw 1.' } },
  twin_harpoons: { name: 'Twin Harpoons', cost: 2, type: 'Attack', rarity: 'uncommon', dmg: 7, hits: 2, icon: 'twin',
    text: 'Deal 7 damage twice.', up: { dmg: 10, text: 'Deal 10 damage twice.' } },
  bioluminescence: { name: 'Bioluminescence', cost: 1, type: 'Power', rarity: 'uncommon', power: 'draw1', icon: 'glow',
    text: 'At the start of your turn, draw 1 extra card.', up: { cost: 0, text: 'At the start of your turn, draw 1 extra card.' } },

  // ---- rare ----
  leviathan_strike: { name: 'Leviathan Strike', cost: 3, type: 'Attack', rarity: 'rare', dmg: 26, icon: 'leviathan',
    text: 'Deal 26 damage.', up: { dmg: 34, text: 'Deal 34 damage.' } },
  maelstrom: { name: 'Maelstrom', cost: 3, type: 'Attack', rarity: 'rare', dmg: 11, all: true, weak: 2, icon: 'maelstrom',
    text: 'Deal 11 damage and 2 Weak to ALL enemies.', up: { dmg: 15, weak: 3, text: 'Deal 15 damage and 3 Weak to ALL enemies.' } },
  heart_of_the_deep: { name: 'Heart of the Deep', cost: 2, type: 'Power', rarity: 'rare', str: 2, dex: 2, icon: 'heart',
    text: 'Gain 2 Strength and 2 Dexterity.', up: { str: 3, dex: 3, text: 'Gain 3 Strength and 3 Dexterity.' } },
  pressurized_hull: { name: 'Pressurized Hull', cost: 2, type: 'Power', rarity: 'rare', power: 'block4', icon: 'hull2',
    text: 'At the start of your turn, gain 4 Block.', up: { power: 'block7', text: 'At the start of your turn, gain 7 Block.' } },
  trench_regeneration: { name: 'Trench Regeneration', cost: 2, type: 'Power', rarity: 'rare', power: 'regen3', icon: 'regen',
    text: 'At the start of your turn, heal 3 HP.', up: { power: 'regen5', text: 'At the start of your turn, heal 5 HP.' } },
  executioners_hook: { name: "Executioner's Hook", cost: 2, type: 'Attack', rarity: 'rare', dmg: 12, bonusVuln: 12, icon: 'hook',
    text: 'Deal 12 damage. +12 if the target is Vulnerable.', up: { dmg: 16, bonusVuln: 16, text: 'Deal 16 damage. +16 if the target is Vulnerable.' } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'rare', energy: 1, draw: 2, icon: 'wind',
    text: 'Gain 1 Energy. Draw 2 cards.', up: { draw: 3, text: 'Gain 1 Energy. Draw 3 cards.' } },
  abyssal_maw: { name: 'Abyssal Maw', cost: 2, type: 'Attack', rarity: 'rare', dmg: 9, heal: 6, icon: 'maw',
    text: 'Deal 9 damage. Heal 6 HP.', up: { dmg: 13, heal: 9, text: 'Deal 13 damage. Heal 9 HP.' } },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// A card instance in a deck: { id, up } — def() resolves upgraded fields.
export function defOf(inst) {
  const base = CARDS[inst.id];
  if (!inst.up || !base.up) return base;
  return Object.assign({}, base, base.up);
}
export function needsTarget(inst) {
  const d = defOf(inst);
  return !d.all && (d.dmg || d.vuln || d.weak || d.poison);
}

// Enemies: move tables are picked by weight; `intent` is rolled each turn.
// move kinds: atk (dmg, optional hits), block, buff (strength), debuff (weak/vuln on you)
export const ENEMIES = {
  angler: { name: 'Lantern Angler', hp: [42, 50], hue: '#e8a34c', scale: 1,
    moves: [{ kind: 'atk', dmg: 9, w: 5 }, { kind: 'atk', dmg: 13, w: 2 }, { kind: 'debuff', weak: 1, w: 2 }] },
  jelly: { name: 'Drift Jelly', hp: [30, 38], hue: '#e58fd0', scale: 0.9,
    moves: [{ kind: 'atk', dmg: 6, hits: 2, w: 4 }, { kind: 'debuff', vuln: 1, w: 3 }, { kind: 'block', block: 8, w: 2 }] },
  crab: { name: 'Ironclad Crab', hp: [48, 58], hue: '#d96a4e', scale: 1.05,
    moves: [{ kind: 'atk', dmg: 10, w: 4 }, { kind: 'block', block: 12, w: 3 }, { kind: 'buff', str: 2, w: 2 }] },
  eel: { name: 'Volt Eel', hp: [36, 44], hue: '#7fd8c9', scale: 0.95,
    moves: [{ kind: 'atk', dmg: 5, hits: 3, w: 4 }, { kind: 'atk', dmg: 12, w: 3 }, { kind: 'debuff', weak: 2, w: 1 }] },
  squid: { name: 'Ink Squid', hp: [40, 48], hue: '#9a8fe8', scale: 1,
    moves: [{ kind: 'atk', dmg: 11, w: 4 }, { kind: 'debuff', weak: 2, w: 2 }, { kind: 'block', block: 10, w: 2 }] },
  shark: { name: 'Trench Shark', hp: [55, 66], hue: '#8fb6c9', scale: 1.15,
    moves: [{ kind: 'atk', dmg: 14, w: 5 }, { kind: 'buff', str: 3, w: 2 }, { kind: 'atk', dmg: 8, hits: 2, w: 2 }] },
  brute: { name: 'Trench Brute', hp: [105, 120], hue: '#c9553e', scale: 1.35, elite: true,
    moves: [{ kind: 'atk', dmg: 16, w: 4 }, { kind: 'atk', dmg: 9, hits: 2, w: 3 }, { kind: 'buff', str: 3, w: 2 }, { kind: 'block', block: 16, w: 2 }] },
  broodmother: { name: 'Broodmother', hp: [95, 110], hue: '#b06fd8', scale: 1.3, elite: true,
    moves: [{ kind: 'atk', dmg: 12, w: 4 }, { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'debuff', weak: 2, w: 2 }, { kind: 'block', block: 14, w: 2 }] },
  leviathan: { name: 'THE ABYSSAL LEVIATHAN', hp: [210, 210], hue: '#4fd8e8', scale: 1.9, boss: true,
    moves: [{ kind: 'atk', dmg: 18, w: 4 }, { kind: 'atk', dmg: 10, hits: 3, w: 3 }, { kind: 'buff', str: 3, w: 2 },
            { kind: 'debuff', weak: 2, vuln: 1, w: 2 }, { kind: 'block', block: 24, w: 2 }] },
};

export const RELICS = {
  coral_heart: { name: 'Coral Heart', icon: '♥', text: '+12 Max HP, heal 12.' },
  brass_compass: { name: 'Brass Compass', icon: '✦', text: 'Gain 40% more gold from battles.' },
  biolume_lantern: { name: 'Biolume Lantern', icon: '☀', text: '+1 Energy on the first turn of each combat.' },
  shark_tooth: { name: 'Shark Tooth', icon: '▼', text: 'Your attacks deal +1 damage.' },
  kelp_charm: { name: 'Kelp Charm', icon: '❧', text: 'Heal 3 HP after each battle.' },
  pressure_valve: { name: 'Pressure Valve', icon: '◎', text: 'Start each combat with 8 Block.' },
  golden_pearl: { name: 'Golden Pearl', icon: '●', text: 'Shop prices are 25% lower.' },
  abyssal_eye: { name: 'Abyssal Eye', icon: '◉', text: 'Draw 1 extra card on the first turn.' },
  barnacle_plate: { name: 'Barnacle Plate', icon: '⬣', text: '+1 Dexterity in every combat.' },
};
export const RELIC_POOL = Object.keys(RELICS);
