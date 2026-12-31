const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET ||= 'test_secret_for_http_tests_at_least_32_characters';

const app = require('../src/app');

let server;
let baseUrl;

before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('GET / returns the standard success response', async () => {
    const response = await fetch(baseUrl);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, 'Welcome to Cinema Watchlist API');
});

test('unknown routes return a consistent 404 response', async () => {
    const response = await fetch(`${baseUrl}/missing-route`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.deepEqual(body, { success: false, message: 'Route not found.' });
});

test('admin dashboard summary requires an admin bearer token', async () => {
    const response = await fetch(`${baseUrl}/api/admin/summary`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.deepEqual(body, { success: false, message: 'A Bearer token is required.' });
});

test('admin notifications require an admin bearer token', async () => {
    const response = await fetch(`${baseUrl}/api/admin/notifications`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.deepEqual(body, { success: false, message: 'A Bearer token is required.' });
});

test('invalid registration input is rejected before database access', async () => {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ full_name: 'A', email: 'not-an-email', password: 'short' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Request validation failed.');
    assert.ok(body.errors.length >= 2);
});
