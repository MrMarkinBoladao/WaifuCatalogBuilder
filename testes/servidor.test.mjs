// Servidor de renovação (servidor/worker.js): troca do código, renovação e proteção por origem, com um Google falso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tratar, cifrar, decifrar } from '../servidor/worker.js';

const ORIGEM = 'https://mrmarkinboladao.github.io';
const env = { GOOGLE_CLIENT_SECRET: 'segredo-de-teste' };

function googleFalso() {
  const pedidos = [];
  async function buscar(url, op) {
    const p = Object.fromEntries(new URLSearchParams(op.body));
    pedidos.push(p);
    const j = (status, corpo) => ({ ok: status < 300, status, json: async () => corpo });
    if (p.client_secret !== 'segredo-de-teste') return j(401, { error: 'invalid_client' });
    if (p.grant_type === 'authorization_code') {
      if (p.code !== 'bom') return j(400, { error: 'invalid_grant' });
      if (p.redirect_uri !== ORIGEM) return j(400, { error: 'redirect_uri_mismatch' });
      return j(200, { access_token: 'acesso-1', expires_in: 3599, refresh_token: 'renova-secreto', scope: 'https://www.googleapis.com/auth/drive.appdata' });
    }
    if (p.grant_type === 'refresh_token') {
      if (p.refresh_token !== 'renova-secreto') return j(400, { error: 'invalid_grant' });
      return j(200, { access_token: 'acesso-2', expires_in: 3599 });
    }
    return j(400, { error: 'unsupported_grant_type' });
  }
  return { buscar, pedidos };
}

const pedido = (rota, corpo, cab = {}) => new Request('https://srv.exemplo' + rota, { method: 'POST', headers: { Origin: ORIGEM, 'Content-Type': 'application/json', ...cab }, body: JSON.stringify(corpo) });

test('cifra e decifra a chave; chave alterada ou de outro segredo não abre', async () => {
  const c = await cifrar('renova-secreto', env);
  assert.match(c, /^r1\./);
  assert.ok(!c.includes('renova-secreto'));
  assert.equal(await decifrar(c, env), 'renova-secreto');
  assert.equal(await decifrar(c, { GOOGLE_CLIENT_SECRET: 'outro' }), null);
  assert.equal(await decifrar(c.slice(0, -2) + 'AA', env), null);
  assert.equal(await decifrar('lixo', env), null);
});

test('trocar: devolve o acesso e a chave cifrada; sem o cabeçalho do Google, recusa', async () => {
  const g = googleFalso();
  const sem = await tratar(pedido('/trocar', { code: 'bom' }), env, g.buscar);
  assert.equal(sem.status, 400);
  const r = await tratar(pedido('/trocar', { code: 'bom' }, { 'X-Requested-With': 'XmlHttpRequest' }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGEM);
  const j = await r.json();
  assert.equal(j.access_token, 'acesso-1');
  assert.equal(await decifrar(j.renovacao, env), 'renova-secreto');
  assert.ok(!JSON.stringify(j).includes('renova-secreto'), 'a chave nunca sai aberta');
  assert.equal(g.pedidos[0].client_id, '1025359069579-sqphuatqsndvnrqfkr46siasur93b40d.apps.googleusercontent.com');
});

test('renovar: chave boa dá acesso novo; chave recusada pelo Google vira 401 login', async () => {
  const g = googleFalso();
  const boa = await cifrar('renova-secreto', env);
  const r = await tratar(pedido('/renovar', { renovacao: boa }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).access_token, 'acesso-2');
  const ruim = await cifrar('revogada', env);
  const r2 = await tratar(pedido('/renovar', { renovacao: ruim }), env, g.buscar);
  assert.equal(r2.status, 401);
  assert.equal((await r2.json()).erro, 'login');
  const r3 = await tratar(pedido('/renovar', { renovacao: 'r1.falsa' }), env, g.buscar);
  assert.equal(r3.status, 401);
});

test('só atende o site; outra origem é recusada e o preflight responde', async () => {
  const g = googleFalso();
  const outro = new Request('https://srv.exemplo/renovar', { method: 'POST', headers: { Origin: 'https://malicioso.exemplo', 'Content-Type': 'application/json' }, body: '{}' });
  const r = await tratar(outro, env, g.buscar);
  assert.equal(r.status, 403);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  const pre = await tratar(new Request('https://srv.exemplo/trocar', { method: 'OPTIONS', headers: { Origin: ORIGEM } }), env, g.buscar);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /X-Requested-With/);
  assert.equal(g.pedidos.length, 0);
});

test('sem a chave secreta configurada, avisa em vez de falhar calado', async () => {
  const r = await tratar(pedido('/renovar', { renovacao: 'x' }), {}, async () => { throw new Error('não deveria chamar'); });
  assert.equal(r.status, 500);
  assert.equal((await r.json()).erro, 'configuracao');
});

test('trocar: se o Google recusar a origem, tenta "postmessage" (modo popup antigo)', async () => {
  const pedidos = [];
  const buscar = async (url, op) => {
    const p = Object.fromEntries(new URLSearchParams(op.body));
    pedidos.push(p.redirect_uri);
    const j = (status, corpo) => ({ ok: status < 300, status, json: async () => corpo });
    return p.redirect_uri === 'postmessage' ? j(200, { access_token: 'a', expires_in: 3599, refresh_token: 'rt' }) : j(400, { error: 'invalid_grant' });
  };
  const r = await tratar(pedido('/trocar', { code: 'x' }, { 'X-Requested-With': 'XmlHttpRequest' }), env, buscar);
  assert.equal(r.status, 200);
  assert.deepEqual(pedidos, [ORIGEM, 'postmessage']);
});

test('diagnóstico diz se a chave secreta está configurada e se o Google a aceita, sem mostrar a chave', async () => {
  const buscar = async (url, op) => ({ ok: false, status: 401, json: async () => ({ error: 'invalid_client' }) });
  const r = await tratar(new Request('https://srv.exemplo/diagnostico'), { GOOGLE_CLIENT_SECRET: ' "GOCSPX-abc" ' }, buscar);
  const j = await r.json();
  assert.equal(j.google, 'invalid_client');
  assert.equal(j.espacosOuAspas, true);
  assert.ok(!JSON.stringify(j).includes('GOCSPX-abc'));
});
