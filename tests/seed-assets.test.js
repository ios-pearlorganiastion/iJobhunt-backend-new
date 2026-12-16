const test = require('node:test');
const assert = require('node:assert/strict');
const mammoth = require('mammoth');
const { createDummyLogo, createDummyResumeDocx } = require('../scripts/seed');

test('dummy resume is a parseable DOCX with synthetic resume content', async () => {
  const parsed = await mammoth.extractRawText({ buffer: createDummyResumeDocx() });
  assert.match(parsed.value, /Sample Seed Resume/);
  assert.match(parsed.value, /Node\.js and MongoDB/);
});

test('dummy company logo is a valid PNG image buffer', () => {
  const png = createDummyLogo();
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(png.readUInt32BE(16), 64);
  assert.equal(png.readUInt32BE(20), 64);
});
