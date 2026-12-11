#!/usr/bin/env node
'use strict';

// Runs validation against a NEW local replica set. Never uses an existing database.
// MONGOD_BINARY=/absolute/path/to/mongod node scripts/phase1/with-local-mongo.cjs npm run test:ia360
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { MongoClient } = require('mongodb');

const root = path.resolve(__dirname, '../..');
const command = process.argv.slice(2);
const binary = process.env.MONGOD_BINARY;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function main() {
  if (!binary || !path.isAbsolute(binary) || !command.length) {
    throw new Error('Set MONGOD_BINARY to an absolute executable path and pass a validation command.');
  }
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'menuflow-phase1-'));
  const log = process.env.PHASE1_MONGO_LOG || path.join(directory, 'mongod.log');
  const port = await freePort();
  const server = spawn(binary, ['--dbpath', directory, '--port', String(port),
    '--bind_ip', '127.0.0.1', '--replSet', 'phase1rs', '--nounixsocket',
    '--setParameter', 'diagnosticDataCollectionEnabled=false',
    '--wiredTigerCacheSizeGB', '0.25', '--oplogSize', '128', '--logpath', log],
  { stdio: ['ignore', 'inherit', 'inherit'] });
  let serverError;
  server.once('error', error => { serverError = error; });
  const directUri = `mongodb://127.0.0.1:${port}/admin?directConnection=true`;
  let client;
  let child;
  const stop = () => { child?.kill('SIGTERM'); server.kill('SIGTERM'); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    const deadline = Date.now() + 30000;
    while (!client) {
      if (serverError) throw serverError;
      if (server.exitCode !== null || server.signalCode !== null) throw new Error('Local MongoDB exited before becoming ready.');
      const candidate = new MongoClient(directUri, { serverSelectionTimeoutMS: 500 });
      try { await candidate.connect(); client = candidate; }
      catch (error) {
        await candidate.close();
        if (Date.now() > deadline) throw error;
        await pause(100);
      }
    }
    await client.db('admin').command({ replSetInitiate: {
      _id: 'phase1rs', members: [{ _id: 0, host: `127.0.0.1:${port}` }],
    } });
    while (!(await client.db('admin').command({ hello: 1 })).isWritablePrimary) {
      if (Date.now() > deadline) throw new Error('Local replica set did not elect a primary.');
      await pause(100);
    }
    const version = (await client.db('admin').command({ buildInfo: 1 })).version;
    console.log(`PHASE1: isolated MongoDB ${version}, replica set phase1rs, Node ${process.version}.`);
    await client.close(); client = undefined;
    const uri = `mongodb://127.0.0.1:${port}/phase1?replicaSet=phase1rs`;
    const env = { ...process.env, MONGODB_URI: uri, NEXT_TELEMETRY_DISABLED: '1' };
    for (const key of ['ADMIN_ANALYTICS', 'DEVELOPMENT_FEE', 'CRM', 'MERCHANT_OPERATIONS',
      'MERCHANT_OVERVIEW', 'MERCHANT_TOOLS', 'SUPPORT', 'WHATSAPP', 'WHATSAPP_AUDIT']) {
      env[`${key}_TEST_MONGODB_URI`] = uri;
    }
    child = spawn(command[0], command.slice(1), { cwd: root, env, stdio: 'inherit' });
    const result = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => resolve({ code, signal }));
    });
    console.log(`PHASE1: validation exited with code ${result.code}, signal ${result.signal || 'none'}.`);
    process.exitCode = result.code ?? 1;
  } catch (error) {
    try { console.error((await fs.readFile(log, 'utf8')).split('\n').slice(-15).join('\n')); } catch {}
    throw error;
  } finally {
    await client?.close();
    child?.kill('SIGTERM');
    if (server.exitCode === null && server.signalCode === null && !serverError) {
      const stopped = once(server, 'exit');
      server.kill('SIGTERM');
      const timeout = setTimeout(() => server.kill('SIGKILL'), 10000);
      await stopped;
      clearTimeout(timeout);
    }
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    await fs.rm(directory, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
