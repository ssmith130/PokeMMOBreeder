// Checks for the GTL shopping list (My box): node test/shop.test.js
const assert = require('assert');
const Planner = require('../src/planner.js');
const Shop = require('../src/shop.js');
const dex = Planner.buildDex(require('../data/species.json'));
const alphas = require('../data/catch.json').alphas;
const market = { groups: { Field: 0.8, 'Water 1': 0.8, 'Water 2': 0.8, Bug: 0.8, Flying: 0.8, Grass: 0.8, Mineral: 1.3, Monster: 1.5, Fairy: 1.5, Dragon: 1.75 }, stats: [1, 1.15, 0.85, 1.15, 0.85, 1.3], rare31: 1.4, rare71: 2 };
const X = [20, 20, 20, 20, 20, 20];
const iv = (...s) => { const a = X.slice(); for (const i of s) a[i] = 31; return a; };
const m = (species, gender, ivs) => ({ species, gender, ivs });
const scan = (mons, o = {}) => Shop.scan(dex, mons, { alphas, market, ...o });

// a Monster female with no Monster males: the fathers come from a Field + Monster bridge (Rhyhorn), at Field prices
let r = scan([m('Larvitar', 'F', X)]);
assert.ok(r.picks.length && r.picks.every((p) => p.type === 'alpha'), 'alphas first');
assert.strictEqual(r.picks[0].species, 'Rhyhorn');
assert.ok(r.picks[0].groups.includes('Monster') && r.picks[0].groups.includes('Field'));
const monster = r.table.find((t) => t.group === 'Monster');
assert.ok(monster.adds.every(Boolean), 'every Monster stat gets a father');
// a full set of Monster fathers: nothing left to buy for Monster
r = scan([m('Larvitar', 'F', X), m('Rhyhorn', 'M', iv(0, 1, 2)), m('Rhyhorn', 'M', iv(3, 4, 5))]);
assert.ok(!r.picks.some((p) => p.groups.includes('Monster') && !p.startGroups.length), 'no Monster buys once covered');
// a line owned only as a male gets a mother (a Ditto); a genderless line gets Ditto 31s
r = scan([m('Tauros', 'M', iv(0, 1, 2, 3, 4, 5))]);
assert.ok(r.picks.some((p) => p.ditto && p.mothers.includes('Tauros')));
r = scan([m('Magnemite', 'N', X), m('Ditto', 'N', iv(0, 1, 2))]);
const gl = r.picks.filter((p) => p.genderless.includes('Magnemite')).flatMap((p) => p.stats).sort();
assert.deepStrictEqual(gl, [3, 4, 5]);
// an empty box gets a cheap, well connected start
r = scan([]);
assert.ok(r.empty && r.picks.length && r.picks.every((p) => p.startGroups.length));
// costs follow the alpha price and the group factors
const a = scan([m('Larvitar', 'F', X)], { prices: { alpha: 10000 } }).total, b = scan([m('Larvitar', 'F', X)], { prices: { alpha: 20000 } }).total;
assert.ok(b > a * 1.9);
console.log('shop tests pass');
