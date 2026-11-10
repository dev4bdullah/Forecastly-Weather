const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const http = require('node:http');

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function requestWithOrigin(port, origin) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port,
        path: '/api/health',
        method: 'GET',
        headers: {
          Origin: origin,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString(),
          });
        });
      }
    );

    req.on('error', reject);
    req.end();
  });
}

test('server allows localhost:3000 with credentials enabled', async () => {
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: __dirname + '/..',
    env: { ...process.env, PORT: '5011' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await wait(1000);
    const response = await requestWithOrigin(5011, 'http://localhost:3000');

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:3000');
    assert.equal(response.headers['access-control-allow-credentials'], 'true');
  } finally {
    child.kill('SIGTERM');
    await wait(300);
  }
});
