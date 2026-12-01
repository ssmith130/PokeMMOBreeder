// Adds base stats to data/species.json as s: [hp, atk, def, spa, spd, spe] (used by the Build center to tell
// physical attackers from special ones). PokeMMO uses today's base stats, Gen 6 and 7 buffs included (Pikachu
// 40 Def, Beartic 130 Atk...; checked against every species page of the PokeMMO Wiki on 2026-11-30), so this
// takes Showdown's current data/pokedex.ts, saved in dl/ as pokedex.ts. Run from the repo root:
//   node src/extract-stats.js
const fs = require('fs');
function load(f) {
  if (!fs.existsSync(f)) return {};
  let s = fs.readFileSync(f, 'utf8').replace(/^export const \w+:[^=]+=/m, 'module.exports=');
  const m = { exports: {} }; new Function('module', s)(m); return m.exports;
}
const dex = load('dl/pokedex.ts');
const byName = new Map(Object.values(dex).map((d) => [d.name, d]));
const species = JSON.parse(fs.readFileSync('data/species.json', 'utf8'));
let missing = 0;
for (const sp of species) {
  const d = byName.get(sp.n);
  if (!d) { missing++; console.log('no stats for', sp.n); continue; }
  const b = d.baseStats;
  sp.s = [b.hp, b.atk, b.def, b.spa, b.spd, b.spe];
}
fs.writeFileSync('data/species.json', JSON.stringify(species));
console.log(species.length, 'species,', missing, 'missing', JSON.stringify(species.find((x) => x.n === 'Pawniard')));
