const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

const app = require('../src/app');
const { Job, FilterSetting, SearchLog } = require('../src/models');

test('guest mode can fetch jobs without a token via /jobs and /seeker/jobs', async t => {
  const sampleJob = { _id: '660000000000000000000010', title: 'Seed Backend Engineer', status: 'live' };
  const orig = {
    findJob: Job.find,
    findOneJob: Job.findOne,
    countJobs: Job.countDocuments,
    aggJobs: Job.aggregate,
    findFilters: FilterSetting.find,
    createLog: SearchLog.create
  };
  t.after(() => {
    Job.find = orig.findJob;
    Job.findOne = orig.findOneJob;
    Job.countDocuments = orig.countJobs;
    Job.aggregate = orig.aggJobs;
    FilterSetting.find = orig.findFilters;
    SearchLog.create = orig.createLog;
  });

  const chain = data => ({
    sort() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => data
  });
  Job.find = () => chain([sampleJob]);
  Job.findOne = () => ({ select: async () => sampleJob });
  Job.countDocuments = async () => 1;
  Job.aggregate = async () => [];
  FilterSetting.find = () => ({ lean: async () => [] });
  SearchLog.create = async () => ({});

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}/api/v1`;

  for (const [path, headers] of [
    ['/jobs', {}],
    ['/seeker/jobs', {}],
    ['/seeker/jobs', { authorization: 'Bearer null' }]
  ]) {
    const res = await fetch(`${base}${path}`, { headers });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].title, 'Seed Backend Engineer');
  }

  for (const path of [`/jobs/${sampleJob._id}`, `/seeker/jobs/${sampleJob._id}`]) {
    const res = await fetch(`${base}${path}`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.title, 'Seed Backend Engineer');
  }
});
