// Build center: which builds can you breed from the Pokémon in your boxes?
// For each breeding line in the boxes it climbs a ladder of IV goals, easiest first, and asks the
// planner (planner.js) whether the boxes can make each one. Every rung asks for everything the rung
// below did and more, so the climb stops at the first rung the boxes can't make.
// Physical or special comes from the base stats of the line's fully evolved Pokémon (species.json s).
(function (root) {
  const Planner = root.Planner || (typeof require !== 'undefined' ? require('./planner.js') : null);
  const HP = 0, ATK = 1, DEF = 2, SPA = 3, SPD = 4, SPE = 5;
  const LABEL = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
  // Natures worth breeding in for each role (the Everstone version of the top rung).
  const NATURES = { phys: ['Adamant', 'Jolly'], spec: ['Modest', 'Timid'], wall: ['Bold', 'Calm', 'Impish', 'Careful'] };
  const ROLE_LABEL = { phys: 'Physical attacker', spec: 'Special attacker', wall: 'Defensive' };
  // Bump when the suggestions change for the same box (rules, ladders, the work cap), so answers the
  // page remembered from an older version are checked again.
  const VERSION = 17;
  // How much searching each check gets: a fixed amount of work rather than a time limit, so the same box
  // gives the same answer on every computer and every run. The clock is only there to stop a runaway check.
  // Two depths. The quick one (the default) keeps a scan of 4 full boxes around half a minute: QUICK_WORK per
  // rung of the ladder (a tenth to a quarter of a second on a laptop) and QUICK_CHECK for a card's own picks, its
  // starting nature included. "Check deeper" on a card runs its line again with DEEP_WORK per rung (twice what
  // every scan got before), and its picks with CHECK_WORK and, when that finds nothing, BIG_WORK (a few seconds).
  // FULL_POOL: the most Pokémon the planner takes at once (a retry when the usual 24 can't make a goal).
  const FULL_POOL = 63;
  const QUICK_WORK = 750000, DEEP_WORK = 3000000, QUICK_CHECK = 3000000, CHECK_WORK = 6000000, BIG_WORK = 24000000;
  // Abilities that change which attacking stat counts: Huge Power and Pure Power double Attack, which is
  // why Azumarill and Medicham are physical attackers whatever their base stats say.
  const ABILITY_BOOST = { 'Huge Power': [ATK, 2], 'Pure Power': [ATK, 2] };
  function boosted(s) {
    const b = s.s.slice();
    for (const a of [...(s.a || []), s.h]) if (ABILITY_BOOST[a]) { b[ABILITY_BOOST[a][0]] *= ABILITY_BOOST[a][1]; return [b, a]; }
    return [b, ''];
  }

  // What each fully evolved Pokémon is really bred for, where its base stats alone would guess wrong: close
  // Attack and Sp. Atk (Ninetales is a special attacker and sun setter, never a physical one), or a defensive
  // Pokémon whose stats don't look like a wall's (Ferrothorn, Amoonguss, Gastrodon). Picked from how each one
  // is used in PokeMMO's Showdown tiers (the same StratDex as data/presets.json; every set there fits its role
  // here, test/builds.test.js checks). Species not listed go by their stats (rolesOf).
  const USE = {
    Blastoise: 'wall spec', Raichu: 'spec', Nidoqueen: 'spec wall', Nidoking: 'spec', Ninetales: 'spec wall', Wigglytuff: 'spec',
    Persian: 'phys', Arcanine: 'phys', Poliwrath: 'phys', Politoed: 'spec wall', Victreebel: 'spec', Dewgong: 'wall',
    Hypno: 'wall', Lickilicky: 'phys wall', Weezing: 'wall', Tangrowth: 'wall', Kingdra: 'spec phys', Lapras: 'spec',
    Meganium: 'wall', Jumpluff: 'phys', Wobbuffet: 'wall', Dunsparce: 'phys', Shuckle: 'wall', Octillery: 'spec',
    Smeargle: 'phys', Blaziken: 'phys', Shiftry: 'phys', Exploud: 'spec', Volbeat: 'wall', Illumise: 'wall', Swalot: 'wall',
    Wailord: 'spec', Camerupt: 'spec', Torkoal: 'wall spec', Spinda: 'phys', Cacturne: 'phys', Altaria: 'phys wall',
    Whiscash: 'phys', Claydol: 'wall', Cradily: 'wall', Castform: 'spec', Tropius: 'wall', Glalie: 'phys', Froslass: 'spec',
    Huntail: 'phys', Gorebyss: 'spec', Bastiodon: 'wall', Vespiquen: 'wall', Pachirisu: 'wall', Gastrodon: 'wall',
    Spiritomb: 'wall', Carnivine: 'phys', Lumineon: 'spec', Serperior: 'spec', Liepard: 'phys', Simisear: 'spec',
    Simipour: 'spec', Audino: 'wall', Seismitoad: 'spec', Swanna: 'spec', Emolga: 'spec', Amoonguss: 'wall',
    Clefable: 'wall spec', Tentacruel: 'wall', Slowbro: 'wall', Slowking: 'wall spec', Cloyster: 'phys', Blissey: 'wall',
    Vaporeon: 'wall', Jolteon: 'spec', Flareon: 'phys', Espeon: 'spec', Umbreon: 'wall', Leafeon: 'phys', Glaceon: 'spec',
    Snorlax: 'phys wall', Ledian: 'wall', Quagsire: 'wall', Forretress: 'wall', Gliscor: 'wall phys', Corsola: 'wall',
    Delibird: 'phys', Mantine: 'wall', Skarmory: 'wall', Miltank: 'wall', Swampert: 'wall phys', Beautifly: 'spec',
    Dustox: 'wall', Probopass: 'wall', Sableye: 'wall', Milotic: 'wall spec', Luvdisc: 'spec', Mothim: 'spec',
    Wormadam: 'spec', Bronzong: 'wall phys', Hippowdon: 'wall', Musharna: 'wall', Cofagrigus: 'wall', Jellicent: 'wall',
    Alomomola: 'wall', Ferrothorn: 'wall', Mandibuzz: 'wall', Zebstrika: 'spec', Dusknoir: 'wall phys', Throh: 'wall',
    Whimsicott: 'spec wall', Xatu: 'spec wall', Togekiss: 'spec wall', Lanturn: 'spec wall', Pelipper: 'wall spec',
    Garchomp: 'phys wall', Excadrill: 'phys wall', Donphan: 'phys wall', Salamence: 'phys spec', Starmie: 'spec wall',
    Reuniclus: 'spec wall', Rotom: 'spec wall', Steelix: 'wall phys', Aggron: 'phys wall',
  };
  const SPECIAL_WALLS = new Set(['Weezing', 'Amoonguss', 'Sableye', 'Volbeat', 'Audino', 'Dustox', 'Umbreon', 'Alomomola', 'Swalot',
    'Hypno', 'Dewgong', 'Wobbuffet', 'Spiritomb']);
  // Egg moves that only make sense for one kind of attacker (Flail on a special Ninetales doesn't). Status moves,
  // Rapid Spin and fixed-damage moves (Mirror Coat, Metal Burst, Final Gambit, Sonic Boom) suit any role.
  const PHYS_MOVES = new Set(('Aqua Jet|Astonish|Bite|Bullet Punch|Chip Away|Constrict|Cross Chop|Crush Claw|Dizzy Punch|Double Kick|'
    + 'Double Slap|Dragon Rush|Drill Peck|Extreme Speed|Feint|Flail|Flame Wheel|Force Palm|Fury Attack|Fury Swipes|Hammer Arm|'
    + 'Head Smash|Heart Stamp|High Jump Kick|Horn Attack|Ice Shard|Icicle Crash|Karate Chop|Lick|Mach Punch|Magnitude|Meteor Mash|'
    + 'Peck|Poison Sting|Present|Punishment|Pursuit|Quick Attack|Razor Leaf|Rock Throw|Rolling Kick|Sacred Sword|Shadow Sneak|'
    + 'Sky Uppercut|Slam|Slash|Smelling Salts|Spark|Stomp|Thrash|Twineedle|Vine Whip|Vital Throw|Volt Tackle|Wake-Up Slap|'
    + 'Wing Attack|Wood Hammer|Wrap').toLowerCase().split('|'));
  const SPEC_MOVES = new Set(('Acid|Aurora Beam|Clear Smog|Confusion|Extrasensory|Flame Burst|Gust|Inferno|Mud Bomb|Octazooka|'
    + 'Powder Snow|Sludge|Smog|Spit Up|Synchronoise|Trump Card|Water Spout|Wring Out').toLowerCase().split('|'));
  // Whether an egg move is worth breeding into a build for this role: a wall can use any of them.
  const moveFits = (role, mv) => role === 'wall' || !(role === 'phys' ? SPEC_MOVES : PHYS_MOVES).has(String(mv).toLowerCase());

  // The line's last stages: the members with the highest base stat total (Eevee has seven), plus the branch
  // finals that PokeMMO's newer base stats left a little below their sibling (Poliwrath 510, Politoed 500;
  // Beautifly 405, Dustox 385).
  const ALSO_FINAL = new Set(['Politoed', 'Dustox']);
  function finals(dex, line) {
    const members = [...dex.byName.values()].filter((s) => s.s && dex.lineOf(s.n) === line);
    const bst = (s) => s.s.reduce((a, b) => a + b, 0);
    const top = Math.max(...members.map(bst));
    return members.filter((s) => bst(s) === top || ALSO_FINAL.has(s.n));
  }
  // Which roles a line is built for. A line whose evolutions differ (Eevee, Ralts) can have several.
  // Each role's list of species also says which ability decided it (.ability), if one did.
  function rolesOf(dex, line) {
    const roles = new Map(); // role -> the final species it's for
    for (const s of finals(dex, line)) {
      const [b, ability] = boosted(s), atk = b[ATK], spa = b[SPA];
      const add = (r) => {
        if (!roles.has(r)) roles.set(r, Object.assign([], { ability: '' }));
        roles.get(r).push(s.n);
        if (ability && r === 'phys') roles.get(r).ability = ability;
      };
      // The ones listed in USE go by how they're really used. The rest get the ladder of their better
      // attacking stat (both when they're close), and walls, with a defence well above either attacking stat,
      // a defensive one too. Huge Power and Pure Power make an attacker physical whatever USE says.
      // (USE lists the main role first, which is the card's first tab and where its recommended natures start)
      if (USE[s.n] && !ability) { roles.byUse = true; for (const r of USE[s.n].split(' ')) add(r); continue; }
      if (atk >= spa * 0.9) add('phys');
      if (spa >= atk * 0.9) add('spec');
      if (Math.max(b[DEF], b[SPD]) >= 1.6 * Math.max(atk, spa)) add('wall');
    }
    return roles;
  }
  const ivs = (pairs) => { const a = [null, null, null, null, null, null]; for (const [s, v] of pairs) a[s] = v; return a; };
  // The rungs for one role, easiest first. Each one needs everything the one before it needs.
  function ladder(dex, line, role) {
    // the stats of the species this role is for (Umbreon's for an Eevee wall, not Vaporeon's)
    const roles = rolesOf(dex, line), own = (roles.get(role) || [])[0], f = (own && dex.byName.get(own.toLowerCase())) || finals(dex, line)[0];
    const b = f ? boosted(f)[0] : [1, 1, 1, 1, 1, 1];
    const bulk = b[DEF] >= b[SPD] ? DEF : SPD, other = bulk === DEF ? SPD : DEF;
    // 6×31 only for a Pokémon that attacks both ways (Lucario, Infernape): for anything else the sixth 31 is
    // an attacking stat it never uses (a 31 Atk on a special Ninetales).
    const mixed = !!f && ['phys', 'spec'].every((r) => (roles.get(r) || []).includes(f.n));
    const six = mixed ? [{ label: '6×31', ivs: [31, 31, 31, 31, 31, 31] }] : [];
    if (role === 'wall') {
      const keep = f && wallKeepsAtk(f.n, b, roles) ? ATK : SPA;
      return [
        { label: `HP and ${LABEL[bulk]}`, ivs: ivs([[HP, 31], [bulk, 31]]) },
        { label: 'HP, Def and SpD', ivs: ivs([[HP, 31], [DEF, 31], [SPD, 31]]) },
        { label: '4×31, no attacking stats', ivs: ivs([[HP, 31], [DEF, 31], [SPD, 31], [SPE, 31]]) },
        { label: `5×31, no ${keep === ATK ? 'SpA' : 'Atk'}`, ivs: ivs([[HP, 31], [keep, 31], [DEF, 31], [SPD, 31], [SPE, 31]]) },
        ...six,
      ];
    }
    const a = role === 'phys' ? ATK : SPA, off = role === 'phys' ? SPA : ATK;
    return [
      { label: `${LABEL[a]} and Spe`, ivs: ivs([[a, 31], [SPE, 31]]) },
      { label: `HP, ${LABEL[a]} and Spe`, ivs: ivs([[HP, 31], [a, 31], [SPE, 31]]) },
      { label: `HP, ${LABEL[a]} and Spe, 25+ Def and SpD`, ivs: ivs([[HP, 31], [a, 31], [SPE, 31], [DEF, 25], [SPD, 25]]) },
      { label: `4×31 with ${LABEL[bulk]}, 25+ ${LABEL[other]}`, ivs: ivs([[HP, 31], [a, 31], [SPE, 31], [bulk, 31], [other, 25]]) },
      { label: `5×31, no ${LABEL[off]}`, ivs: ivs([[HP, 31], [a, 31], [DEF, 31], [SPD, 31], [SPE, 31]]) },
      ...six,
    ];
  }
  // Which attacking stat a wall keeps (its 5×31 rung and the nature it lowers): Attack for a wall that's also
  // a physical attacker, Sp. Atk for a special one, else the stats decide, except for walls listed in
  // SPECIAL_WALLS that hit with special moves or not at all whatever their Attack (Weezing, Amoonguss, Sableye).
  function wallKeepsAtk(name, b, roles) {
    const phys = (roles.get('phys') || []).includes(name), spec = (roles.get('spec') || []).includes(name);
    if (phys !== spec) return phys;
    return !SPECIAL_WALLS.has(name) && b[ATK] >= b[SPA];
  }
  const goalText = (g) => g.map((v, i) => (v == null ? null : `${v === 31 ? '' : v === 0 ? '0 ' : v + '+ '}${LABEL[i]}`)).filter(Boolean).join(' / ');

  // The box Pokémon that can take part in breeding this line, best for the goal first, at most 63.
  // mons: [{species, gender, ivs, nature, ability, moves, boxId}]; ability and moves are the goal's, if any.
  // A line can come with a costume, as "Riolu@Pharaoh": a build of that line in that costume, which has to
  // come down from a Pokémon of the line wearing it (lineKey splits it).
  function poolFor(dex, key, goal, nature, mons, cap, ability, moves, diverse) {
    const [line, cos] = lineKey(key), L = dex.lines.get(line);
    const want = moves && moves.length ? moves : null;
    const scored = [];
    for (const m of mons) {
      const s = dex.byName.get(String(m.species).toLowerCase());
      if (!s) continue;
      const ditto = s.n === 'Ditto', ml = ditto ? 'Ditto' : dex.lineOf(s.n), M = dex.lines.get(ml);
      if (!ditto && (!M || (s.e.includes('Undiscovered') && !dex.evolveInto(s.n)))) continue; // babies count once evolved
      const same = ml === line;
      if (!ditto && !same && ![...M.groups].some((g) => L.groups.has(g))) continue;
      // another costume, or a costumed Pokémon in a build without its costume, can't take part
      const wears = !!cos && same && m.costume === cos;
      if (m.costume && !wears) continue;
      let score = same ? 3 : ditto ? 2 : 1, hits = 0;
      if (wears) { hits++; score += 1000; } // the costume comes from it alone
      m.ivs.forEach((v, i) => { if (Planner.meets(v, goal[i])) { hits++; score += 4; } });
      if (nature && m.nature === nature) { hits++; score += 6; } // worth more than one IV: only an owned one saves buying it
      // the goal's ability (from its own line) or egg moves: without them in the pool there's no plan at all
      if (ability && same && dex.sameAbility(s.n, m.ability, line, ability)) { hits++; score += 8; } // by slot: a Justified Lucario for Prankster
      if (want && !ditto && want.every((mv) => knows(m, mv))) { hits++; score += 8; }
      // A Pokémon with nothing the goal needs only helps as the species' mother (or its only partner).
      if (!hits && !same) continue;
      scored.push([score, m]);
    }
    scored.sort((x, y) => y[0] - x[0]);
    // What each one brings, so a full box still gives the planner mothers, fathers and every stat the goal needs.
    const keysOf = ([, m]) => {
      const ditto = m.species === 'Ditto', who = ditto ? 'D' : (dex.lineOf(m.species) === line ? '' : 'x') + m.gender, out = [who];
      if (m.costume) out.push('cos' + m.boxId);
      m.ivs.forEach((v, i) => { if (Planner.meets(v, goal[i])) out.push(who + i); });
      if (nature && m.nature === nature) out.push(who + 'n');
      return out;
    };
    // diverse: a mix (see pickDiverse) rather than the top scores, the best pool for a box of mostly one species
    const picked = (diverse ? Planner.pickDiverse(scored, cap || 63, keysOf) : scored.slice(0, cap || 63)).map((x) => ({ species: x[1].species, isDitto: x[1].species === 'Ditto', gender: x[1].species === 'Ditto' ? 'N' : x[1].gender,
      ivs: x[1].ivs.slice(), nature: x[1].nature || '', ability: x[1].ability || '', moves: want ? want.filter((mv) => knows(x[1], mv)) : [], costume: x[1].costume || '', boxId: x[1].boxId }));
    picked.left = scored.length - picked.length; // how many more could have helped
    return picked;
  }
  const lineKey = (key) => { const i = String(key).indexOf('@'); return i < 0 ? [key, ''] : [key.slice(0, i), key.slice(i + 1)]; };
  const knows = (m, mv) => (m.moves || []).some((x) => String(x).toLowerCase() === mv.toLowerCase());

  // The line's hidden ability (from the species the line is named after).
  function hiddenOf(dex, line) { const s = dex.byName.get(line.toLowerCase()); return (s && s.h) || ''; }
  // What the boxes can add to a build of this line: the hidden ability, when a Pokémon of the line has it, and
  // the line's egg moves that a Pokémon able to breed with it knows (most known first).
  function extrasFor(dex, line, mons) {
    const L = dex.lines.get(line), ha = hiddenOf(dex, line), count = new Map();
    const egg = new Map([...(L.moves || []), ...(L.movesM || [])].map((mv) => [mv.toLowerCase(), mv]));
    let hasHa = false;
    for (const m of mons) {
      const s = dex.byName.get(String(m.species).toLowerCase());
      if (!s || s.n === 'Ditto') continue;
      const ml = dex.lineOf(s.n), M = dex.lines.get(ml);
      if (ml === line && ha && dex.sameAbility(s.n, m.ability, line, ha)) hasHa = true; // any of the line with its own hidden ability
      if (!M || (ml !== line && ![...M.groups].some((g) => L.groups.has(g)))) continue;
      // A Pokémon of another line only passes a move on as the father (a mother's egg is her own species), or
      // through a chain of its own line when the move is an egg move there too (a female Croagunk can't give
      // Zubat Nasty Plot, but a male can). Moves no one can pass aren't offered.
      const ownEgg = ml === line || M.ratio === 'N' ? null : new Set([...(M.moves || []), ...(M.movesM || [])].map((x) => x.toLowerCase()));
      for (const mv of new Set((m.moves || []).map((x) => String(x).toLowerCase()))) {
        if (!egg.has(mv) || (ownEgg && m.gender !== 'M' && !ownEgg.has(mv)) || (ml !== line && M.ratio === 'N')) continue;
        count.set(egg.get(mv), (count.get(egg.get(mv)) || 0) + 1);
      }
    }
    return { ha: hasHa ? ha : '', moves: [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((x) => x[0]) };
  }

  // A quick check before the planner runs: something in the pool has each IV the goal needs (and the
  // nature), and there's a Pokémon of the line itself. When buying is allowed a 1×31 fills any one gap.
  function missing(dex, line, goal, nature, pool, buy, ability, moves, cos) {
    const gaps = [];
    goal.forEach((v, i) => { if (v != null && !pool.some((p) => Planner.meets(p.ivs[i], v))) gaps.push(i); });
    const noNature = !!nature && !pool.some((p) => p.nature === nature);
    const noLine = !pool.some((p) => !p.isDitto && dex.lineOf(p.species) === line);
    // an ability or egg move can't be bought, so these block even with buying allowed
    const noExtra = (!!ability && !pool.some((p) => dex.lineOf(p.species) === line && dex.sameAbility(p.species, p.ability, line, ability)))
      || (!!(moves && moves.length) && !pool.some((p) => moves.every((mv) => p.moves.includes(mv))))
      || (!!cos && !pool.some((p) => p.costume === cos && dex.lineOf(p.species) === line));
    return { gaps, noNature, noLine, blocked: noExtra || (!buy && (gaps.length > 0 || noNature || noLine)) };
  }

  // One short planner run. A plan found before the time runs out means yes (maybe not the fewest
  // breeds: the planner tab looks longer); no plan and time to spare means no; no plan in time, maybe.
  function tryGoal(dex, key, goal, nature, mons, prices, opts, ability = '', moves = []) {
    const cap = opts.cap || 24, [line, cos] = lineKey(key);
    let pool = poolFor(dex, key, goal, nature, mons, cap, ability, moves);
    // A box with more Pokémon than the pool takes (a box of 60 Pawniard) can still have what a goal needs
    // when the best-scoring 24 don't (all males, or no one with the goal's Speed): then a mix of them.
    let miss = missing(dex, line, goal, nature, pool, opts.buy, ability, moves, cos), mixed = false;
    if (miss.blocked && pool.left) {
      const mix = poolFor(dex, key, goal, nature, mons, cap, ability, moves, true);
      const m2 = missing(dex, line, goal, nature, mix, opts.buy, ability, moves, cos);
      if (!m2.blocked) { pool = mix; miss = m2; mixed = true; }
      else miss = missing(dex, line, goal, nature, poolFor(dex, key, goal, nature, mons, FULL_POOL, ability, moves, true), opts.buy, ability, moves, cos);
    }
    if (miss.blocked) return { ok: false, miss, ms: 0 };
    const t0 = Date.now();
    const run = (p) => Planner.plan({ dex, prices, pool: p,
      target: { species: line, ivs: goal.slice(), gender: 'A', nature: nature || '', ability, abilityHidden: !!ability && ability === hiddenOf(dex, line), moves: moves.slice(), costume: cos },
      opts: { mode: opts.mode || 'breeds', buy: !!opts.buy, buyIV: opts.buyIV, buyNat: opts.buyNat, work: opts.work || (opts.deep ? DEEP_WORK : QUICK_WORK), timeLimit: opts.timeLimit || 10000, ditto: !!opts.ditto } });
    let out = run(pool);
    // No plan from the 24 picked, but more could help: try a mix of 24, then up to 63 (a 5×31 with a nature
    // from 1×31s takes about 30 breeds, so it needs more parents than 24).
    if (!out.result && !out.truncated && pool.left) {
      if (!mixed) out = run(poolFor(dex, key, goal, nature, mons, cap, ability, moves, true));
      // the wide run only counts when it finds a plan: running out of work there isn't worth a "cut short"
      if (!out.result && !out.truncated) { const wide = run(poolFor(dex, key, goal, nature, mons, FULL_POOL, ability, moves, true)); if (wide.result) out = wide; }
    }
    const ms = Date.now() - t0;
    if (!out.result) return { ok: false, miss, ms, slow: !!out.truncated };
    const r = out.result, uses = [], buys = [], buyList = [];
    (function walk(x) {
      const n = x.node;
      if (n.t === 'own') uses.push(n.p.src.boxId);
      else if (n.t === 'buy') {
        buys.push(n.ditto ? 'Ditto' : n.line);
        // what to look for on the GTL: species, how many 31s, with your nature or not, and the gender
        buyList.push({ species: n.ditto ? 'Ditto' : n.line, count: n.count || 1, nat: n.nat ? nature : '', gender: n.ditto ? 'N' : n.gender, any: n.kind === 'C', stats: (n.stats || [n.stat]).filter((x) => x != null) });
      } else if (n.t === 'breed') { walk(n.a); walk(n.b); }
    })(r);
    return { ok: true, ms, breeds: r.breeds, cost: r.cost, chance: r.chance, uses, buys, buyList, rough: !!out.truncated };
  }
  // The highest rung the boxes can make, found by halving (the rungs are nested, so the answers go
  // yes, yes, ..., no, no). Returns [rung, result, the first rung that failed and why].
  function climb(rungs, nature, attempt) {
    let lo = -1, hi = rungs.length, best = null;
    const test = (k) => attempt(rungs[k].ivs, nature);
    // Start at the bottom: most boxes can't make the hard rungs, and those are the slow ones to rule out.
    while (hi - lo > 1) {
      const k = lo === -1 ? 0 : Math.floor((lo + hi) / 2);
      const r = test(k);
      if (r.ok) { lo = k; best = r; } else hi = k;
    }
    // A rung that ran out of work isn't a no (the 25+ rungs are often harder to search than the 5×31 above
    // them), so the rungs above it get a try too, until one is a plain no.
    let fail = hi < rungs.length ? { at: hi, res: test(hi) } : null;
    for (let k = hi + 1; fail && fail.res.slow && k < rungs.length; k++) {
      const r = test(k);
      if (r.ok) { lo = k; best = r; fail = k + 1 < rungs.length ? { at: k + 1, res: test(k + 1) } : null; k++; } else if (!r.slow) break;
    }
    return [lo, best, fail];
  }

  // Every suggestion for one line: per role, the highest rung the boxes can make, the Everstone
  // version of it when a fitting nature is in the boxes, and what the next rung up is missing.
  // key: a line, or a line in a costume ("Riolu@Pharaoh"); its cards keep the key as their line, with the
  // line itself as base and the costume.
  function scanLine(dex, key, mons, prices, opts = {}) {
    const [line, cos] = lineKey(key), L = dex.lines.get(line);
    if (!L || !L.groups.size || line === 'Ditto') return [];
    const out = [], stats = { ms: 0, runs: 0 }, tried = new Map();
    // Both roles of a line share goals (6×31), so each goal is only checked once.
    const attempt = (goal, nature, ability = '', moves = []) => {
      const k = [goal.join(), nature, ability, moves.join('+')].join('|');
      if (!tried.has(k)) { const r = tryGoal(dex, key, goal, nature, mons, prices, opts, ability, moves); stats.ms += r.ms; stats.runs += r.ms ? 1 : 0; tried.set(k, r); }
      return tried.get(k);
    };
    const extra = extrasFor(dex, line, mons);
    for (const [role, forSpecies] of rolesOf(dex, line)) {
      const rungs = ladder(dex, line, role), eggMoves = extra.moves.filter((mv) => moveFits(role, mv));
      const [k, res, fail] = climb(rungs, '', attempt);
      const next = fail && { at: fail.at, label: rungs[fail.at].label, ivs: rungs[fail.at].ivs,
        gaps: fail.res.miss.gaps.map((i) => LABEL[i]), noLine: fail.res.miss.noLine, slow: !!fail.res.slow };
      if (k < 0) { if (next && !next.noLine) out.push({ line: key, base: line, costume: cos, role, roleLabel: ROLE_LABEL[role], forSpecies, ability: forSpecies.ability || '', eggMoves, rung: -1, of: rungs.length, next }); continue; }
      const sug = { line: key, base: line, costume: cos, role, roleLabel: ROLE_LABEL[role], forSpecies, ability: forSpecies.ability || '', eggMoves, rung: k, of: rungs.length, label: rungs[k].label,
        ivs: rungs[k].ivs, nature: '', abil: '', move: '', ...res, next };
      out.push(sug);
      // No nature versions here: each card starts on its recommended nature, which the page checks on its own.
      // The hidden-ability version when a Pokémon of the line has it, and egg-move versions for the egg moves
      // the boxes can pass on (the two most known; any other can be picked on the card).
      const goal = rungs[k].ivs;
      let haOk = '', mvOk = '';
      if (extra.ha) { const r = attempt(goal, '', extra.ha); if (r.ok) { haOk = extra.ha; out.push({ ...sug, ...r, abil: haOk, next: null }); } }
      for (const mv of eggMoves.slice(0, 2)) { const r = attempt(goal, '', '', [mv]); if (r.ok) { mvOk = mvOk || mv; out.push({ ...sug, ...r, move: mv, next: null }); } }
      // The card starts on everything that worked on its own, together, if that works too (else without the
      // nature, else the egg move or hidden ability alone). That one is marked best.
      if (haOk && mvOk) {
        const r = attempt(goal, '', haOk, [mvOk]);
        if (r.ok) out.push({ ...sug, ...r, abil: haOk, move: mvOk, next: null, best: true });
      }
      if (!out.some((x) => x.role === role && x.best)) {
        const one = out.find((x) => x.role === role && x !== sug && x.move) || out.find((x) => x.role === role && x !== sug && x.abil);
        if (one) one.best = true;
      }
    }
    // A line built both ways can land on the same goal (6×31) twice: keep one, for both roles.
    const kept = [];
    for (const s of out) {
      const twin = s.ivs && kept.find((k) => k.ivs && k.ivs.join() === s.ivs.join() && k.nature === s.nature && k.abil === s.abil && k.move === s.move);
      // (only the egg moves that suit both roles, so a Ninetales card for either isn't offered Flail)
      if (twin) { twin.roleLabel = twin.role === 'wall' || s.role === 'wall' ? 'Attacker or wall' : 'Any attacker'; twin.forSpecies = [...new Set([...twin.forSpecies, ...s.forSpecies])]; twin.eggMoves = twin.eggMoves.filter((mv) => s.eggMoves.includes(mv)); twin.ability = twin.ability || s.ability; continue; }
      if (s.rung < 0 && kept.some((k) => k.rung < 0)) continue;
      kept.push(s);
    }
    kept.forEach((s) => { s.deep = !!opts.deep; s.scan = stats; s.goalText = s.ivs ? goalText(s.ivs) : ''; s.ha = hiddenOf(dex, line); s.eggMoves = s.eggMoves || extra.moves; s.hasHa = !!extra.ha; });
    return kept;
  }

  // One goal with the picks the player made (nature, ability, egg move). If the boxes can't make it, try again with
  // GTL buys allowed, so the card can say what it would take.
  const GTL_FALLBACK = { buy: true, buyIV: [1, 2, 3], buyNat: [1, 2, 3], mode: 'cost' };
  // opts.deep: a goal that ran out of work before any plan turned up gets a second, longer run (BIG_WORK) first.
  // cut: the box-only search was cut short, so a deeper check might do better.
  function checkGoal(dex, line, goal, nature, mons, prices, opts = {}, ability = '', moves = []) { // line: as in scanLine
    opts = { ...opts, work: opts.work || (opts.deep ? CHECK_WORK : QUICK_CHECK), timeLimit: opts.timeLimit || 20000 };
    let r = tryGoal(dex, line, goal, nature, mons, prices, opts, ability, moves);
    if (opts.deep && !r.ok && r.slow && opts.work < BIG_WORK) r = tryGoal(dex, line, goal, nature, mons, prices, { ...opts, work: BIG_WORK, timeLimit: 40000 }, ability, moves);
    const cut = !!(r.slow || r.rough);
    // opts.noFallback: your own Pokémon only (the Build center's "Allow buying from the GTL" is off)
    if (r.ok || opts.buy || opts.noFallback) return { ...r, miss: undefined, cut };
    // Then the cheapest plan that may buy 1×31 to 3×31 parents (with the nature or without) off the GTL: buying
    // fills the gaps and makes the search far smaller, so this finds one in a second or two where the box alone
    // was too big to check (a 5×31 with a nature, mostly). An ability or egg move can't be bought, so a build
    // missing one stays without a plan.
    // opts.sizes: the buy sizes the Build center allows (1, 2 and/or 3 31s); all three when not given
    const b = tryGoal(dex, line, goal, nature, mons, prices, { ...opts, ...GTL_FALLBACK, ...(opts.sizes ? { buyIV: opts.sizes, buyNat: opts.sizes } : {}) }, ability, moves);
    // boxSlow: the box-only run was cut short rather than finding nothing, so the card says which
    return b.ok ? { ...b, bought: true, boxSlow: !!r.slow, cut } : { ok: false, slow: !!(r.slow || b.slow), cut };
  }

  // The natures worth giving a species, best first: the ones for what its line is built for (rolesOf), with a
  // +Spe nature first for a fast Pokémon (base Speed 80 or more) and the +attack one first for a slow one. A
  // defensive line gets the nature that raises its better defence and lowers the attacking stat it doesn't use.
  // A species that is one of its line's last stages goes by its own role (Gallade, not Gardevoir).
  // Wall natures come first for a line that has a defensive role, unless USE says it's mainly an attacker.
  function recommendNatures(dex, species) {
    const s = dex.byName.get(String(species || '').toLowerCase());
    const line = s && dex.lineOf(s.n);
    if (!line || !dex.lines.get(line) || !dex.lines.get(line).groups.size) return [];
    // a wall's defensive natures come first: Skarmory and Blissey are built to take hits
    // (a line listed in USE keeps its own order: Ninetales is a special attacker first)
    const all = rolesOf(dex, line), roles = all.byUse ? [...all] : [...all].sort((x, y) => (y[0] === 'wall') - (x[0] === 'wall')), own = roles.filter(([, f]) => f.includes(s.n));
    const out = [];
    for (const [role, forSpecies] of own.length ? own : roles) {
      const f = dex.byName.get(String(forSpecies.includes(s.n) ? s.n : forSpecies[0]).toLowerCase());
      if (!f || !f.s) continue;
      const [b] = boosted(f), fast = b[SPE] >= 80;
      let list;
      if (role === 'phys') list = fast ? ['Jolly', 'Adamant'] : ['Adamant', 'Jolly'];
      else if (role === 'spec') list = fast ? ['Timid', 'Modest'] : ['Modest', 'Timid'];
      else {
        const offPhys = wallKeepsAtk(f.n, b, all); // keeps Attack, so SpA goes down
        list = b[DEF] >= b[SPD] ? (offPhys ? ['Impish', 'Careful'] : ['Bold', 'Calm']) : (offPhys ? ['Careful', 'Impish'] : ['Calm', 'Bold']);
      }
      for (const n of list) if (!out.includes(n)) out.push(n);
    }
    return out;
  }

  // The lines worth scanning: every breeding line with a Pokémon in the boxes (not counting Ditto; a baby
  // counts for its line, since it breeds once evolved).
  function linesIn(dex, mons) {
    const seen = new Map();
    for (const m of mons) {
      const s = dex.byName.get(String(m.species).toLowerCase());
      if (!s || s.n === 'Ditto' || (s.e.includes('Undiscovered') && !dex.evolveInto(s.n))) continue;
      const line = dex.lineOf(s.n), L = dex.lines.get(line);
      if (!L || !L.groups.size) continue;
      seen.set(line, (seen.get(line) || 0) + 1);
    }
    return [...seen.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }

  // Best first: the highest rung, then fewest breeds, then the cheapest.
  function rank(a, b) {
    const fa = a.rung < 0 ? -1 : a.rung / Math.max(1, a.of - 1), fb = b.rung < 0 ? -1 : b.rung / Math.max(1, b.of - 1);
    return (fb - fa) || ((a.breeds || 0) - (b.breeds || 0)) || ((a.cost || 0) - (b.cost || 0)) || (a.nature ? 1 : 0) - (b.nature ? 1 : 0);
  }

  const api = { VERSION, rolesOf, recommendNatures, ladder, poolFor, scanLine, checkGoal, linesIn, rank, goalText, hiddenOf, extrasFor, ROLE_LABEL, ROLE_NATURES: NATURES, lineKey, moveFits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Builds = api;
})(typeof window !== 'undefined' ? window : globalThis);
