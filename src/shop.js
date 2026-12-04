// "Find buys for my boxes" (My box): what to buy on the GTL so the boxes can breed more things later.
//
// What a box needs to breed well (PokeMMO breeding, see the planner's rules):
// - fathers: any male of an egg group can father any line of that group, so for each egg group the user breeds in,
//   a male with a 31 in every stat. One male per stat is enough to start; more 31s on one male saves breeds.
// - mothers: an egg is the mother's line, so a line owned only as males (or a male-only line like Tauros) needs a
//   female of it or a Ditto.
// - genderless lines (Magnemite, Beldum...) breed only with Ditto or their own line, so they need those 31s.
// - cheap, well connected groups (Field above all) are worth a male or two even when nothing in the box needs them
//   yet: their breeders are cheap and a male of a two-group species (Rhyhorn, Field and Monster) carries 31s from
//   the cheap group into a dear one.
//
// Alphas are the thing to buy: every caught alpha has two 31s and its hidden ability, and they sell cheap since
// 2025 ("alphas set the floor price for 2x31s", forum, Feb 2026). A 1x31 Ditto is the cheapest single 31.
// The buy list is a greedy cover: each pick is the buy that fills the most weighted gaps per Pokéyen, and a male
// of a species in two groups fills both. Prices are the planner's (alpha price, Ditto price, 2x31 price) times
// the "Use cheaper plan" egg group and stat factors (opts.market). Node-testable: node test/shop.test.js
(function (root) {
  'use strict';
  const STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
  // Common, cheap males players use first in each group (price research 2026-12-03); ties go to these.
  const PREFER = ['Rattata', 'Zigzagoon', 'Patrat', 'Lillipup', 'Rhyhorn', 'Whismur', 'Mareep', 'Ekans', 'Skitty', 'Snubbull', 'Spinda', 'Buneary',
    'Psyduck', 'Poliwag', 'Wooper', 'Wingull', 'Magikarp', 'Carvanha', 'Caterpie', 'Venipede', 'Pidgey', 'Spearow', 'Starly', 'Zubat',
    'Hoppip', 'Shroomish', 'Bellsprout', 'Cottonee', 'Drowzee', 'Geodude', 'Shuppet', 'Krabby', 'Tentacool', 'Shellder', 'Horsea', 'Swablu', 'Marill'];

  // dex: Planner.buildDex(species). mons: [{ species, gender 'M'|'F'|'N'|other, ivs[6], alpha }], only the
  // Pokémon that may breed (no eggs, shinies or benched ones). opts: { alphas: { swarm: [[names]], event: [[names]] },
  // prices: { alpha, ditto (1x31 Ditto), plain2 (2x31) }, market: { groups, stats, rare31, rare71 }, limit }.
  function scan(dex, mons, opts = {}) {
    const market = opts.market || {};
    const fac = (f) => (typeof f === 'number' && isFinite(f) && f > 0 ? f : 1);
    const groupF = (g) => fac(market.groups && market.groups[g]);
    const statF = (s) => fac(market.stats && market.stats[s]);
    const price = { alpha: 6000, ditto: 4000, plain2: 8000, ...(opts.prices || {}) };
    const limit = opts.limit || 8;
    const lineOf = (name) => dex.lineOf(name);
    const L = (line) => dex.lines.get(line);
    const allGroups = new Set();
    for (const x of dex.lines.values()) for (const g of x.groups) allGroups.add(g);

    // ---- what the box has ----
    const groups = new Map(); // group -> { lines:Set, males:[count per stat], maleN, femaleN, femLines:Set }
    const G = (g) => { if (!groups.has(g)) groups.set(g, { lines: new Set(), males: [0, 0, 0, 0, 0, 0], maleN: 0, femaleN: 0 }); return groups.get(g); };
    const ditto = [0, 0, 0, 0, 0, 0];
    let dittoN = 0;
    const lineMons = new Map(); // line -> { M, F, N, stats:[count per stat] }
    for (const m of mons) {
      const s = dex.byName.get(String(m.species || '').toLowerCase());
      if (!s) continue;
      const ivs = m.ivs || [];
      if (s.n === 'Ditto') { dittoN++; ivs.forEach((v, i) => { if (v === 31) ditto[i]++; }); continue; }
      const line = lineOf(s.n), info = L(line);
      if (!info || !info.groups.size) continue; // legendaries and the like
      if (!lineMons.has(line)) lineMons.set(line, { M: 0, F: 0, N: 0, stats: [0, 0, 0, 0, 0, 0] });
      const lm = lineMons.get(line), gd = m.gender === 'M' || m.gender === 'F' ? m.gender : info.ratio === 'N' ? 'N' : '';
      if (gd) lm[gd]++;
      ivs.forEach((v, i) => { if (v === 31) lm.stats[i]++; });
      for (const g of info.groups) {
        const e = G(g);
        if (info.ratio !== 'N') e.lines.add(line);
        if (gd === 'M') { e.maleN++; ivs.forEach((v, i) => { if (v === 31) e.males[i]++; }); }
        if (gd === 'F') e.femaleN++;
      }
    }

    // How well connected a group is: how many other groups its 1:1 species also belong to. Field and Water 1
    // reach the most, so their cheap males feed the most other groups.
    const reach = new Map();
    for (const x of dex.lines.values()) {
      if (x.ratio !== 0.5 || x.male) continue;
      for (const g of x.groups) { if (!reach.has(g)) reach.set(g, new Set()); for (const h of x.groups) if (h !== g) reach.get(g).add(h); }
    }
    const cheapStarters = [...allGroups].filter((g) => groupF(g) < 1 && !(groups.get(g) && groups.get(g).lines.size))
      .sort((a, b) => (reach.get(b) || new Set()).size - (reach.get(a) || new Set()).size || (a < b ? -1 : 1)).slice(0, 2);

    // ---- the gaps, each with a weight ----
    // key -> { w, kind: 'father'|'mother'|'gl'|'start', group?, line?, stat? }
    const needs = new Map();
    const add = (key, n) => { if (n.w > 0) needs.set(key, n); };
    for (const [g, e] of groups) {
      if (!e.lines.size) continue;
      const w = 1 + 0.5 * Math.min(4, e.lines.size - 1);
      e.males.forEach((c, i) => { if (!c) add(`f|${g}|${i}`, { kind: 'father', group: g, stat: i, w }); });
    }
    for (const g of cheapStarters) STATS.forEach((_, i) => add(`f|${g}|${i}`, { kind: 'start', group: g, stat: i, w: 0.5 }));
    for (const [line, lm] of lineMons) {
      const info = L(line);
      if (info.ratio === 'N') {
        // a genderless line: its 31s come from Ditto or another of its own line
        STATS.forEach((_, i) => { if (!ditto[i] && lm.stats[i] < 1) add(`g|${line}|${i}`, { kind: 'gl', line, stat: i, w: 1 }); });
      } else if (!lm.F && !dittoN && info.ratio !== 0) {
        // no mother for this line in the box (a male-only line like Tauros always needs a Ditto)
        add(`m|${line}`, { kind: 'mother', line, w: 1.5 });
      }
    }

    // ---- what could be bought ----
    const alphaKind = new Map(); // line -> 'swarm' | 'event'
    const al = opts.alphas || {};
    for (const k of ['swarm', 'event']) for (const names of al[k] || []) for (const n of names) {
      const line = lineOf(n);
      if (line && !alphaKind.has(line)) alphaKind.set(line, k);
    }
    const cheapestGroup = (info) => [...info.groups].sort((a, b) => groupF(a) - groupF(b) || (a < b ? -1 : 1))[0];
    const genderF = (info, gender) => {
      if (typeof info.ratio !== 'number') return 1;
      const share = gender === 'M' ? info.ratio : 1 - info.ratio;
      return share < 0.25 ? fac(market.rare71) : share < 0.5 ? fac(market.rare31) : 1;
    };
    // what a buy fills: the needs it covers (keys), given its line, gender and the 31s it has
    function fills(b, stats) {
      const out = [];
      if (b.ditto) {
        for (const [k, n] of needs) {
          if (n.kind === 'mother') out.push(k);
          else if (n.kind === 'gl' && stats.includes(n.stat)) out.push(k);
        }
        return out;
      }
      const info = L(b.line);
      for (const [k, n] of needs) {
        if ((n.kind === 'father' || n.kind === 'start') && b.gender === 'M' && info.groups.has(n.group) && stats.includes(n.stat)) out.push(k);
        else if (n.kind === 'mother' && n.line === b.line && b.gender === 'F') out.push(k);
        else if (n.kind === 'gl' && n.line === b.line && stats.includes(n.stat)) out.push(k);
      }
      return out;
    }
    const cands = [];
    const pairs = [];
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) pairs.push([a, b]);
    for (const [line, kind] of alphaKind) {
      const info = L(line);
      if (!info || !info.groups.size) continue;
      const base = price.alpha * groupF(cheapestGroup(info)) * (kind === 'event' ? 3 : 1);
      const genders = info.ratio === 'N' ? ['N'] : [info.ratio > 0 ? 'M' : null, info.ratio < 1 ? 'F' : null].filter(Boolean);
      for (const gender of genders) cands.push({ type: 'alpha', line, gender, alphaKind: kind, base: base * genderF(info, gender), n: 2 });
    }
    if (alphaKind.has('Ditto')) cands.push({ type: 'alpha', line: 'Ditto', ditto: true, gender: 'N', alphaKind: alphaKind.get('Ditto'), base: price.alpha, n: 2 });
    cands.push({ type: 'plain', line: 'Ditto', ditto: true, gender: 'N', base: price.ditto, n: 1 });
    // a plain 2x31 male for groups with no alpha species to buy
    for (const g of allGroups) {
      if ([...alphaKind.keys()].some((l) => L(l) && L(l).groups.has(g) && L(l).ratio !== 'N' && L(l).ratio > 0)) continue;
      const pick = [...dex.lines.values()].filter((x) => x.groups.has(g) && x.ratio === 0.5 && !x.male)
        .sort((a, b) => groupF(cheapestGroup(a)) - groupF(cheapestGroup(b)) || pref(a.name) - pref(b.name) || (a.name < b.name ? -1 : 1))[0];
      if (pick) cands.push({ type: 'plain', line: pick.name, gender: 'M', base: price.plain2 * groupF(cheapestGroup(pick)), n: 2 });
    }
    function pref(name) { const i = PREFER.indexOf(name); return i < 0 ? 99 : i; }

    // ---- greedy: the buy with the most weight filled per Pokéyen, until nothing worth a whole gap is left ----
    const picks = [];
    while (picks.length < limit && needs.size) {
      let best = null;
      for (const c of cands) {
        const options = c.n === 2 ? pairs : STATS.map((_, i) => [i]);
        for (const stats of options) {
          const keys = fills(c, stats);
          if (!keys.length) continue;
          const value = keys.reduce((t, k) => t + needs.get(k).w, 0);
          // the stats that matter: the ones filling a stat gap (the other 31 is a bonus)
          const used = stats.filter((s) => keys.some((k) => needs.get(k).stat === s));
          const sf = used.length ? used.reduce((t, s) => t + statF(s), 0) / used.length : 1;
          const cost = Math.round(c.base * sf / 100) * 100;
          const score = value / Math.max(1, cost);
          const better = !best || score > best.score * 1.0001 || (Math.abs(score - best.score) <= best.score * 1e-4 && (value > best.value || (value === best.value && pref(c.line) < pref(best.c.line))));
          if (better) best = { c, stats: used.length ? used : stats.slice(0, 0), keys, value, cost, score };
        }
      }
      if (!best || best.value < 1) break;
      const filled = best.keys.map((k) => needs.get(k));
      best.keys.forEach((k) => needs.delete(k));
      const c = best.c, info = c.ditto ? null : L(c.line);
      const groupsFilled = [...new Set(filled.filter((n) => n.group).map((n) => n.group))];
      picks.push({
        type: c.type, species: c.line, gender: c.gender, ditto: !!c.ditto, alphaKind: c.alphaKind || '', count: c.n,
        stats: best.stats, cost: best.cost, value: best.value,
        groups: groupsFilled, // the egg groups it gives fathers to
        startGroups: [...new Set(filled.filter((n) => n.kind === 'start').map((n) => n.group))],
        mothers: filled.filter((n) => n.kind === 'mother').map((n) => n.line),
        genderless: [...new Set(filled.filter((n) => n.kind === 'gl').map((n) => n.line))],
        helps: groupsFilled.flatMap((g) => (groups.get(g) ? [...groups.get(g).lines] : [])).filter((x, i, a) => a.indexOf(x) === i),
        lineGroups: info ? [...info.groups] : [],
      });
    }

    // ---- the coverage table: every group the box breeds in, plus the cheap ones suggested ----
    const shown = new Set([...groups.keys()].filter((g) => groups.get(g).lines.size));
    for (const p of picks) for (const g of p.groups) shown.add(g);
    const table = [...shown].sort((a, b) => (groups.get(b) ? groups.get(b).lines.size : 0) - (groups.get(a) ? groups.get(a).lines.size : 0) || (a < b ? -1 : 1)).map((g) => {
      const e = groups.get(g) || { lines: new Set(), males: [0, 0, 0, 0, 0, 0], maleN: 0, femaleN: 0 };
      return { group: g, lines: [...e.lines], males: e.males.slice(), maleN: e.maleN, femaleN: e.femaleN, factor: groupF(g),
        adds: STATS.map((_, i) => picks.some((p) => p.gender === 'M' && p.groups.includes(g) && p.stats.includes(i))) };
    });
    return { picks, table, ditto: { n: dittoN, stats: ditto, adds: STATS.map((_, i) => picks.some((p) => p.ditto && p.stats.includes(i))) },
      left: [...needs.values()].filter((n) => n.kind !== 'start').length, total: picks.reduce((t, p) => t + p.cost, 0), empty: !mons.length };
  }

  const api = { scan, STATS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Shop = api;
})(typeof window !== 'undefined' ? window : globalThis);
