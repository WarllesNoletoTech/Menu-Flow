const dir = process.env.EVIDENCE_DIR;
if (!dir || !require('node:path').isAbsolute(dir))
  throw Error('Defina EVIDENCE_DIR absoluto e privado fora do projeto.');
const assert = require('node:assert/strict');
const users = require(dir + '/mock.json');
const api = 'http://localhost:3001';
(async () => {
  const clients = await Promise.all(
    Object.entries(users)
      .filter(([label]) => /^D\d\d$/.test(label))
      .map(async ([label, user]) => {
        const response = await fetch(api + '/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user),
        });
        assert.equal(response.status, 201);
        const { accessToken, user: identity } = await response.json();
        return { label, accessToken, id: identity.id, shop: identity.restaurantId };
      }),
  );
  assert.equal(clients.length, 6);
  assert.equal(new Set(clients.map((c) => c.shop)).size, 3);
  const samples = { combined: [], active: [] };
  async function round(mode, warm) {
    await Promise.all(
      clients.map(async ({ label, accessToken, id }) => {
        const start = performance.now();
        const response = await fetch(api + '/couriers' + (mode === 'combined' ? '' : '?view=active'), {
          headers: { Authorization: 'Bearer ' + accessToken },
        });
        assert.equal(response.status, 200);
        const raw = await response.text();
        const duration = performance.now() - start;
        const body = JSON.parse(raw);
        assert.equal(body.store, 'Cantina ' + label[1]);
        const count = mode === 'combined' ? 50 : 0;
        assert.equal(body.entries.length, count);
        assert.equal(body.jobs.length, count);
        assert.equal(body.daily, 50);
        assert.equal(body.gains.day, 25000);
        if (mode === 'combined')
          assert.deepEqual(
            body.people.map((p) => p.id),
            [id],
          );
        else assert.deepEqual(body.people, []);
        if (!warm) samples[mode].push({ duration, bytes: Buffer.byteLength(raw) });
      }),
    );
  }
  for (let i = 0; i <= 6; i++) {
    for (const mode of i % 2 ? ['active', 'combined'] : ['combined', 'active'])
      await round(mode, i === 0);
  }
  for (const [mode, rows] of Object.entries(samples)) {
    const values = rows.map((r) => r.duration).sort((a, b) => a - b);
    const percentile = (p) => Number(values[Math.ceil(values.length * p) - 1].toFixed(2));
    console.log({
      mode,
      count: values.length,
      p50: percentile(0.5),
      p95: percentile(0.95),
      bytes: Math.round(rows.reduce((n, r) => n + r.bytes, 0) / rows.length),
    });
  }
})().catch((e) => {
  console.error(
    e.message,
    e.stack.split('\n').find((l) => l.includes('traffic.cjs')),
  );
  process.exitCode = 1;
});
