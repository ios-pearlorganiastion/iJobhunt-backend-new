const test = require('node:test');
const assert = require('node:assert');
const { FilterSetting, Taxonomy } = require('../src/models');
FilterSetting.find = () => ({ lean: async () => [] });
Taxonomy.findOne = () => ({ lean: async () => null });
const { buildMatch } = require('../src/services/filterEngine.service');
const boolean = require('../src/services/booleanSearch.service');
require('../src/app');

test('unknown keys and operators are dropped', async () => {
  const m = await buildMatch('jobs', { $where: 'x', city: { $ne: null }, hack: 1 }, { status: 'live' });
  assert.ok(!JSON.stringify(m).includes('$ne'));
  assert.ok(!JSON.stringify(m).includes('$where'));
});
test('experience and skills', async () => {
  const m = await buildMatch('jobs', { exp: '4', skills: ['Node','Mongo'], skillsMode: 'all' });
  assert.deepStrictEqual(m.$and[1], { skills: { $all: ['node','mongo'] } });
  assert.deepStrictEqual(m.$and[2], { expMin: { $lte: 4 }, expMax: { $gte: 4 } });
});
test('boolean search', () => {
  assert.ok(boolean('(node OR express) AND mongodb NOT intern', ['headline']).$and);
  assert.throws(() => boolean('(node OR', ['headline']));
});
test('admin job status filter is applied', async () => {
  const m = await buildMatch('adminJobs', { status: 'pending' });
  assert.deepStrictEqual(m.$and[1], { status: { $in: ['pending'] } });
});
