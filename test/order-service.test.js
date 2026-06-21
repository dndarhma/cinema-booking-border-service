const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/server');

test('GET /health should return service up status', async () => {
  const response = await request(app).get('/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.service, 'OrderService');
});

test('GET /api/orders should return order list', async () => {
  const response = await request(app).get('/api/orders');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(Array.isArray(response.body.data));
});

test('POST /api/orders should reject missing required fields', async () => {
  const response = await request(app)
    .post('/api/orders')
    .send({ userId: 1, quantity: 2 });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'userId, productId, and quantity are required');
});

test('POST /api/orders should reject non-numeric IDs', async () => {
  const response = await request(app)
    .post('/api/orders')
    .send({ userId: 'abc', productId: 'xyz', quantity: 2 });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'userId must be a positive integer');
});

test('POST /api/orders should reject invalid quantity', async () => {
  const response = await request(app)
    .post('/api/orders')
    .send({ userId: 1, productId: 101, quantity: 0 });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'quantity must be a positive integer');
});
