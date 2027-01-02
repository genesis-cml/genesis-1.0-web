import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createDatabase,ensureMigrations} from '../dist/services/dbService.js';
import {registration} from '../dist/services/registrationService.js';
import worker from '../dist/worker.js';
import middleware from '../../frontend/middleware.js';

const origin = 'https://campus.example.test';
const randomKey = () => randomBytes(32).toString('hex');

// Model one busy minute without waiting for wall-clock resets or using cloud resources.
function simulatedWindow(limit) {
  const counts = new Map();
  return {
    counts,
    async limit({key}) {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return {success: count <= limit};
    }
  };
}

test('400 campus users share one network while dashboard budgets stay independent', async t => {
  const config = JSON.parse(await readFile(new URL('../wrangler.test.jsonc', import.meta.url)));
  const {db,client} = createDatabase('file::memory:');
  t.after(() => client.close());
  await ensureMigrations(client, fileURLToPath(new URL('../drizzle/', import.meta.url)));
  const env = {
    DB:db, PRIVATE_FILES:{}, GENESIS_ORIGIN:origin, GENESIS_OWNER:'owner@example.test',
    GENESIS_APPLICATION_KEY:randomKey(), GENESIS_PROXY_SECRET:randomKey(),
    AUTH_SECRET:randomKey(), AUTH_GOOGLE_ID:'local', AUTH_GOOGLE_SECRET:'local',
    TURNSTILE_SITE_KEY:'public-test', TURNSTILE_SECRET_KEY:'local-test'
  };
  for (const binding of config.ratelimits) {
    assert.equal(binding.simple.period, 60);
    env[binding.name] = simulatedWindow(binding.simple.limit);
  }
  const previous = process.env.GENESIS_PROXY_SECRET;
  process.env.GENESIS_PROXY_SECRET = env.GENESIS_PROXY_SECRET;
  t.after(() => {
    if (previous === undefined) delete process.env.GENESIS_PROXY_SECRET;
    else process.env.GENESIS_PROXY_SECRET = previous;
  });
  t.mock.method(globalThis, 'fetch', async (url,options) => {
    if (url === 'https://oauth2.googleapis.com/token')
      return Response.json({access_token:options.body.get('code')});
    assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');
    const email = options.headers.Authorization.slice(7);
    return Response.json({sub:email,email,email_verified:true});
  });
  async function call(path, cookie = '', body) {
    const request = new Request(origin + path, {
      headers:{origin, cookie, 'x-vercel-forwarded-for':'192.0.2.1',
        'content-type':'application/json','x-genesis':'desk'},
      method:body ? 'POST' : 'GET', body:JSON.stringify(body)
    });
    const signed = await middleware(request);
    for (const name of ['x-genesis-client','x-genesis-time','x-genesis-proxy'])
      request.headers.set(name,signed.headers.get('x-middleware-request-' + name));
    return worker.fetch(request,env);
  }
  const email = i => 'campus' + i + '@example.test';
  await db.prepare('UPDATE v1_registration_control SET is_open=1').run();
  for (let i=0; i<80; i++) {
    const people = Array.from({length:4}, (_,j) => ({
      name:'Student '+j, college:'Test College', email:email(i*4+j), phone:String(9000000000+i*4+j)
    }));
    await registration(env,{userId:"google:"+email(i*4),email:email(i*4)},{
      op:'apply',name:'Campus team '+i,domain:'AI & ML',consent:'yes',people:JSON.stringify(people)
    });
    await db.prepare("INSERT INTO v1_staff(email,role,changed) VALUES(?,'registration',?)")
      .bind(email(320+i),Date.now()).run();
  }
  await db.prepare("UPDATE applications SET stage='confirmed'").run();
  const users = Array.from({length:400}, (_,i)=>i);
  const cookies = await Promise.all(users.map(async i => {
    assert.equal((await call('/api/updates')).status,200);
    const start = await call('/auth/google?callbackUrl=/register');
    assert.equal(start.status,302);
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    const callback = await call('/auth/callback?' + new URLSearchParams({code:email(i),state}),
      start.headers.get('set-cookie').split(';')[0]);
    assert.equal(callback.status,302);
    return callback.headers.getSetCookie().find(value=>value.startsWith('genesis_session=')).split(';')[0];
  }));
  await Promise.all(users.map(async i => {
    const response = i<320
      ? await call('/api/desk', cookies[i], {op:'registration'})
      : await call('/api/organisers', cookies[i], {op:'overview'});
    assert.equal(response.status,200);
    const body = await response.json();
    if (i<320) {
      assert.equal(body.authenticated,true);
      if (i%4===0) assert.equal(body.stage,'confirmed');
    }
    else assert.equal(body.summary.registrations.participants,320);
  }));
  assert.deepEqual([...env.NETWORK_LIMIT.counts.values()],[1600]);
  assert.equal(env.ACCOUNT_LIMIT.counts.size,400);
  assert.equal((await call('/api/organisers',cookies[320],{op:'session'})).status,200);
  const [network] = env.NETWORK_LIMIT.counts.keys();
  env.NETWORK_LIMIT.counts.set(network,4800);
  assert.equal((await call('/api/updates')).status,429);
});
