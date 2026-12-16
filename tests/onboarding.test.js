const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');

test('guest onboarding is available without authentication', async t => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/onboarding/guest`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.audience, 'guest');
  assert.ok(body.data.guestFeatures.some(feature => feature.endpoint === '/api/v1/jobs'));
  assert.ok(body.data.signupBenefits.some(feature => feature.id === 'apply-and-track'));
  assert.ok(body.data.actions.some(action => action.endpoint === '/api/v1/auth/register'));
});
