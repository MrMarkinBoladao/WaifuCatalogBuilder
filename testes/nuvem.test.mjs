// Sincronização das builds pela conta Google (fonte/nuvem.js): junção entre aparelhos e o cliente do Drive com um Drive falso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { juntarComNuvem, juntarPersonagens, revDoMeu, sincronizarComNuvem, assinaturaDosArquivos, lerRenovacaoDaConta, gravarRenovacaoNaConta, clienteDoServidor, clienteDoDrive, arquivoDaNuvem, lerArquivoDaNuvem, temPendenciaParaNuvem, revDoSave, juntarApagados, FORMATO_NUVEM, ESCOPO_DRIVE, ErroDeNuvem } from '../fonte/nuvem.js';
import { criarSalvamento, atualizarSalvamento, renomearSalvamento, apagarSalvamento } from '../fonte/saves.js';
import { registroMeu } from '../fonte/personagens.js';

const txt = (n) => 'WAIFU CATALOG BUILD\nFormato: wcb/1\n# ' + n + '\n';
const dia = (d, h = 0) => new Date(Date.UTC(2026, 11, d, h));
const save = (id, nome, texto, quando) => ({ id, nome, criadoEm: quando, editadoEm: quando, texto });

test('o escopo pedido é só a pasta escondida do app', () => {
  assert.equal(ESCOPO_DRIVE, 'https://www.googleapis.com/auth/drive.appdata');
});

test('primeiro login: as builds deste aparelho sobem para a conta vazia', () => {
  let l = criarSalvamento([], { nome: 'A', texto: txt(1) }, dia(1));
  l = criarSalvamento(l, { nome: 'B', texto: txt(2) }, dia(2));
  const r = juntarComNuvem({ local: l, nuvem: null, agora: dia(3) });
  assert.equal(r.lista.length, 2);
  assert.ok(r.mudouNuvem);
  assert.ok(!r.mudouLocal);
  assert.deepEqual(Object.keys(r.base).sort(), l.map((s) => s.id).sort());
});

test('primeiro login em outro aparelho: junta as builds dos dois, sem apagar nem duplicar as iguais', () => {
  const celular = [save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z'), save('s2', 'Velha', txt(2), '2026-11-01T00:00:00.000Z')];
  const nuvem = { salvamentos: celular, apagados: {} };
  // O tablet tem uma igual (mesmo id e texto, vinda de um backup) e uma só dele.
  const tablet = [save('s2', 'Velha', txt(2), '2026-11-01T00:00:00.000Z'), save('t1', 'Só do tablet', txt(3), '2026-12-05T00:00:00.000Z')];
  const r = juntarComNuvem({ local: tablet, nuvem, base: {}, agora: dia(10) });
  assert.deepEqual(r.lista.map((s) => s.id).sort(), ['s1', 's2', 't1']);
  assert.equal(r.copias.length, 0);
  assert.ok(r.mudouLocal && r.mudouNuvem);
  assert.deepEqual(r.recebidos, ['s1']);
});

test('mesmo id com textos diferentes no primeiro login: a mais nova fica, a outra vira cópia', () => {
  const nuvem = { salvamentos: [save('s1', 'Gura', txt('pc'), '2026-12-01T00:00:00.000Z')], apagados: {} };
  const local = [save('s1', 'Gura', txt('cel'), '2026-12-02T00:00:00.000Z')];
  const r = juntarComNuvem({ local, nuvem, base: {}, agora: dia(10), nomeDaCopia: (n) => n + ' (cópia)' });
  assert.equal(r.lista.length, 2);
  assert.equal(r.lista.find((s) => s.id === 's1').texto, txt('cel'));
  const c = r.lista.find((s) => s.id !== 's1');
  assert.equal(c.texto, txt('pc'));
  assert.equal(c.nome, 'Gura (cópia)');
});

test('mudou só em outro aparelho: este aparelho recebe a versão nova, sem cópia', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const v2 = { ...v1, texto: txt(2), editadoEm: '2026-12-03T00:00:00.000Z' };
  const r = juntarComNuvem({ local: [v1], nuvem: { salvamentos: [v2], apagados: {} }, base: { s1: revDoSave(v1) }, emUso: 's1', agora: dia(10) });
  assert.equal(r.lista.length, 1);
  assert.equal(r.lista[0].texto, txt(2));
  assert.ok(r.emUsoMudou);
  assert.ok(!r.mudouNuvem);
});

test('mudou só aqui: vai para a conta', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const l = atualizarSalvamento([v1], 's1', { texto: txt(2) }, dia(4));
  const r = juntarComNuvem({ local: l, nuvem: { salvamentos: [v1], apagados: {} }, base: { s1: revDoSave(v1) }, agora: dia(10) });
  assert.equal(r.lista[0].texto, txt(2));
  assert.ok(r.mudouNuvem && !r.mudouLocal);
});

test('renomear também conta como mudança', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const l = renomearSalvamento([v1], 's1', 'Gura final', dia(4));
  const r = juntarComNuvem({ local: l, nuvem: { salvamentos: [v1], apagados: {} }, base: { s1: revDoSave(v1) }, agora: dia(10) });
  assert.equal(r.lista[0].nome, 'Gura final');
  assert.ok(r.mudouNuvem);
});

test('mudou nos dois aparelhos: a mais nova fica no lugar e a outra é guardada como cópia', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const aqui = { ...v1, texto: txt('aqui'), editadoEm: '2026-12-04T00:00:00.000Z' };
  const la = { ...v1, texto: txt('la'), editadoEm: '2026-12-05T00:00:00.000Z' };
  const r = juntarComNuvem({ local: [aqui], nuvem: { salvamentos: [la], apagados: {} }, base: { s1: revDoSave(v1) }, emUso: 's1', agora: dia(10) });
  assert.equal(r.lista.length, 2);
  assert.equal(r.lista.find((s) => s.id === 's1').texto, txt('la'));
  const copia = r.lista.find((s) => s.id !== 's1');
  assert.equal(copia.texto, txt('aqui'));
  assert.equal(r.emUso, copia.id, 'quem estava editando aqui continua na sua versão');
  assert.ok(!r.emUsoMudou);
});

test('a versão velha que outro aparelho regravou não apaga a edição mais nova', () => {
  const v2 = save('s1', 'Gura', txt(2), '2026-12-05T00:00:00.000Z');
  const velha = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const r = juntarComNuvem({ local: [v2], nuvem: { salvamentos: [velha], apagados: {} }, base: { s1: revDoSave(v2) }, agora: dia(10) });
  assert.equal(r.lista.length, 1);
  assert.equal(r.lista[0].texto, txt(2));
  assert.ok(r.mudouNuvem);
});

test('apagada num aparelho some dos outros; editada depois de apagada, volta', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const base = { s1: revDoSave(v1) };
  // Este aparelho apagou: a conta perde a build.
  let r = juntarComNuvem({ local: [], nuvem: { salvamentos: [v1], apagados: {} }, base, apagadosLocal: { s1: '2026-12-02T00:00:00.000Z' }, agora: dia(10) });
  assert.equal(r.lista.length, 0);
  assert.ok(r.apagados.s1);
  assert.ok(r.mudouNuvem);
  // Outro aparelho, que não mexeu nela, também apaga.
  r = juntarComNuvem({ local: [v1], nuvem: { salvamentos: [], apagados: r.apagados }, base, emUso: 's1', agora: dia(10) });
  assert.equal(r.lista.length, 0);
  assert.deepEqual(r.removidos, ['s1']);
  assert.equal(r.emUso, null);
  // Mas se esse outro aparelho editou depois, ela fica.
  const editada = { ...v1, texto: txt(9), editadoEm: '2026-12-03T00:00:00.000Z' };
  r = juntarComNuvem({ local: [editada], nuvem: { salvamentos: [], apagados: { s1: '2026-12-02T00:00:00.000Z' } }, base, agora: dia(10) });
  assert.equal(r.lista.length, 1);
  assert.ok(!r.apagados.s1);
});

test('build que a conta perdeu sem marca de apagada é enviada de novo', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  const r = juntarComNuvem({ local: [v1], nuvem: { salvamentos: [], apagados: {} }, base: { s1: revDoSave(v1) }, agora: dia(10) });
  assert.equal(r.lista.length, 1);
  assert.ok(r.mudouNuvem);
});

test('passa do limite antigo de 60 sem cortar nada', () => {
  const a = []; const b = [];
  for (let i = 0; i < 70; i++) a.push(save('a' + i, 'a' + i, txt('a' + i), new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()));
  for (let i = 0; i < 70; i++) b.push(save('b' + i, 'b' + i, txt('b' + i), new Date(Date.UTC(2026, 0, 2, 0, i)).toISOString()));
  const r = juntarComNuvem({ local: a, nuvem: { salvamentos: b, apagados: {} }, agora: dia(10) });
  assert.equal(r.lista.length, 140);
});

test('arquivo da conta: ida e volta, e arquivo estragado vira conta vazia', () => {
  const l = [save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z')];
  const arq = arquivoDaNuvem({ salvamentos: l, apagados: { x: '2026-12-01T00:00:00.000Z' } }, '1.1.0', dia(2));
  assert.equal(JSON.parse(arq).formato, FORMATO_NUVEM);
  const lido = lerArquivoDaNuvem(arq);
  assert.equal(lido.salvamentos[0].texto, txt(1));
  assert.ok(lido.apagados.x);
  assert.equal(lerArquivoDaNuvem('{quebrado'), null);
  assert.equal(lerArquivoDaNuvem('{"formato":"outro"}'), null);
});

test('pendência: build nova ou mudada, ou apagada já sincronizada', () => {
  const v1 = save('s1', 'Gura', txt(1), '2026-12-01T00:00:00.000Z');
  assert.ok(!temPendenciaParaNuvem([v1], { s1: revDoSave(v1) }, {}));
  assert.ok(temPendenciaParaNuvem([v1], {}, {}));
  assert.ok(temPendenciaParaNuvem([], { s1: revDoSave(v1) }, { s1: '2026-12-02T00:00:00.000Z' }));
});

test('apagados antigos demais são esquecidos', () => {
  const j = juntarApagados({ a: '2026-01-01T00:00:00.000Z', b: '2026-12-01T00:00:00.000Z' }, { b: '2026-12-02T00:00:00.000Z' }, dia(20));
  assert.deepEqual(j, { b: '2026-12-02T00:00:00.000Z' });
});

// Drive falso com a mesma API REST usada pelo cliente.
function driveFalso() {
  const arquivos = new Map();
  let seq = 0;
  const chamadas = [];
  const resposta = (status, corpo) => ({ status, ok: status >= 200 && status < 300, json: async () => (typeof corpo === 'string' ? JSON.parse(corpo) : corpo), text: async () => (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) });
  async function buscar(url, op = {}) {
    chamadas.push({ url, metodo: op.method || 'GET', auth: (op.headers || {}).Authorization });
    if ((op.headers || {}).Authorization !== 'Bearer tok') return resposta(401, { error: {} });
    const u = new URL(url);
    if (u.pathname === '/drive/v3/files' && !op.method) {
      assert.equal(u.searchParams.get('spaces'), 'appDataFolder');
      const nome = /name = '([^']+)'/.exec(u.searchParams.get('q') || '');
      return resposta(200, { files: [...arquivos.entries()].filter(([, a]) => !nome || a.nome === nome[1]).map(([id, a]) => ({ id, version: String(a.versao) })) });
    }
    if (u.pathname === '/upload/drive/v3/files' && op.method === 'POST') {
      const meta = JSON.parse(op.body.split('\r\n\r\n')[1].split('\r\n')[0]);
      assert.deepEqual(meta.parents, ['appDataFolder']);
      const conteudo = op.body.split('\r\n\r\n')[2].split('\r\n--')[0];
      const id = 'f' + ++seq;
      arquivos.set(id, { conteudo, versao: 1, nome: meta.name });
      return resposta(200, { id, version: '1' });
    }
    const m = /^\/(upload\/)?drive\/v3\/files\/([^/]+)$/.exec(u.pathname);
    if (m) {
      const a = arquivos.get(m[2]);
      if (!a) return resposta(404, {});
      if (op.method === 'PATCH') { a.conteudo = op.body; a.versao++; return resposta(200, { id: m[2], version: String(a.versao) }); }
      if (op.method === 'DELETE') { arquivos.delete(m[2]); return resposta(204, ''); }
      if (u.searchParams.get('alt') === 'media') return resposta(200, a.conteudo);
      return resposta(200, { id: m[2], version: String(a.versao) });
    }
    return resposta(404, {});
  }
  return { buscar, arquivos, chamadas };
}

test('três aparelhos com builds diferentes acabam com todas as builds', async () => {
  const falso = driveFalso();
  const drive = clienteDoDrive('tok', falso.buscar);
  const celular = criarSalvamento([], { nome: 'Do celular', texto: txt('cel') }, dia(1));
  const tablet = criarSalvamento([], { nome: 'Do tablet', texto: txt('tab') }, dia(2));
  const pc = criarSalvamento([], { nome: 'Do PC', texto: txt('pc') }, dia(3));
  const a = await sincronizarComNuvem({ drive, local: celular, base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  const b = await sincronizarComNuvem({ drive, local: tablet, base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  const c = await sincronizarComNuvem({ drive, local: pc, base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(c.lista.length, 3);
  assert.equal(falso.arquivos.size, 1);
  // O celular, na próxima vez, recebe as outras duas.
  const a2 = await sincronizarComNuvem({ drive, local: a.lista, base: a.base, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(a2.lista.length, 3);
  assert.ok(!a2.enviou, 'nada novo para enviar');
  assert.equal(b.lista.length, 2);
  // Apagar no celular apaga no tablet na sincronização seguinte.
  const idPc = pc[0].id;
  const a3 = await sincronizarComNuvem({ drive, local: apagarSalvamento(a2.lista, idPc), base: a2.base, apagadosLocal: { [idPc]: dia(5).toISOString() }, versaoBuilder: 't' });
  assert.equal(a3.lista.length, 2);
  const b2 = await sincronizarComNuvem({ drive, local: b.lista, base: b.base, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(b2.lista.length, 2);
  assert.ok(!b2.lista.some((s) => s.id === idPc));
});

test('dois arquivos criados ao mesmo tempo viram um só', async () => {
  const falso = driveFalso();
  const drive = clienteDoDrive('tok', falso.buscar);
  await drive.criar(arquivoDaNuvem({ salvamentos: [save('a', 'A', txt('a'), '2026-12-01T00:00:00.000Z')], apagados: {} }, 't'));
  await drive.criar(arquivoDaNuvem({ salvamentos: [save('b', 'B', txt('b'), '2026-12-01T00:00:00.000Z')], apagados: {} }, 't'));
  const r = await sincronizarComNuvem({ drive, local: [], base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  assert.deepEqual(r.lista.map((s) => s.id).sort(), ['a', 'b']);
  assert.equal(falso.arquivos.size, 1);
});

test('token vencido vira erro de login; rede fora vira erro de rede', async () => {
  const falso = driveFalso();
  await assert.rejects(sincronizarComNuvem({ drive: clienteDoDrive('vencido', falso.buscar), local: [], base: {}, apagadosLocal: {} }), (e) => e instanceof ErroDeNuvem && e.codigo === 'login');
  const semRede = clienteDoDrive('tok', async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(semRede.listar(), (e) => e instanceof ErroDeNuvem && e.codigo === 'rede');
});

test('cada mudança guarda o nome do aparelho onde foi feita', () => {
  let l = criarSalvamento([], { nome: 'A', texto: txt(1), aparelho: 'Celular' }, dia(1));
  assert.equal(l[0].editadoPor, 'Celular');
  const id = l[0].id;
  l = atualizarSalvamento(l, id, { texto: txt(2), aparelho: 'Tablet' }, dia(2));
  assert.equal(l[0].editadoPor, 'Tablet');
  l = renomearSalvamento(l, id, 'B', dia(3), 'Computador');
  assert.equal(l[0].editadoPor, 'Computador');
  assert.equal(l[0].editadoEm, dia(3).toISOString());
  // Save antigo, sem o campo, continua valendo.
  const velho = juntarComNuvem({ local: [save('v', 'V', txt(9), '2026-01-01T00:00:00.000Z')], nuvem: null, agora: dia(4) });
  assert.equal(velho.lista[0].editadoPor, undefined);
});

test('a sincronização devolve a assinatura do arquivo para a conferência leve', async () => {
  const falso = driveFalso();
  const drive = clienteDoDrive('tok', falso.buscar);
  const a = await sincronizarComNuvem({ drive, local: criarSalvamento([], { nome: 'A', texto: txt(1) }, dia(1)), base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(a.versao, assinaturaDosArquivos(await drive.listar()));
  const b = await sincronizarComNuvem({ drive, local: a.lista, base: a.base, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(b.versao, a.versao, 'nada mudou, mesma assinatura');
});

test('chave de renovação: grava na pasta do app e outro aparelho lê; não mistura com as builds', async () => {
  const falso = driveFalso();
  const drive = clienteDoDrive('tok', falso.buscar);
  assert.equal(await lerRenovacaoDaConta(drive), '');
  await gravarRenovacaoNaConta(drive, 'r1.abc');
  await gravarRenovacaoNaConta(drive, 'r1.def');
  assert.equal(await lerRenovacaoDaConta(drive), 'r1.def');
  const r = await sincronizarComNuvem({ drive, local: criarSalvamento([], { nome: 'A', texto: txt(1) }, dia(1)), base: {}, apagadosLocal: {}, versaoBuilder: 't' });
  assert.equal(r.lista.length, 1);
  assert.equal(falso.arquivos.size, 2, 'um arquivo de builds e um da chave');
});

test('cliente do servidor: trocar manda o cabeçalho do Google; 401 vira erro de login', async () => {
  const pedidos = [];
  const srv = clienteDoServidor('https://srv.exemplo/', async (url, op) => {
    pedidos.push({ url, op });
    if (url.endsWith('/renovar')) return { status: 401, ok: false, json: async () => ({ erro: 'login' }) };
    return { status: 200, ok: true, json: async () => ({ access_token: 'a', expires_in: 3599, renovacao: 'r1.x' }) };
  });
  const r = await srv.trocar('codigo');
  assert.equal(r.renovacao, 'r1.x');
  assert.equal(pedidos[0].url, 'https://srv.exemplo/trocar');
  assert.equal(pedidos[0].op.headers['X-Requested-With'], 'XmlHttpRequest');
  await assert.rejects(srv.renovar('r1.x'), (e) => e instanceof ErroDeNuvem && e.codigo === 'login');
});

// ---------------------------------------------------------------------------
// Meus personagens na conta

const meu = (id, nome, obra, extra = {}) => registroMeu({ id, nome, obra, tier: 5, tags: ['cl'], ...extra });

test('Meus personagens: primeiro login sobe os personagens deste aparelho para a conta', () => {
  const r = juntarPersonagens({ local: [meu('m:a', 'Amelia Watson', 'Hololive')], nuvem: null, agora: dia(3) });
  assert.equal(r.lista.length, 1);
  assert.ok(r.mudouNuvem);
  assert.ok(!r.mudouLocal);
  assert.deepEqual(r.base, { 'm:a': '' });
});

test('Meus personagens: o mesmo personagem nos dois aparelhos com ids diferentes vira um só, com o id da conta', () => {
  const nuvem = { personagens: [meu('m:pc', 'Amelia Watson', 'Hololive'), meu('m:gura', 'Gawr Gura', 'Hololive')], personagensApagados: {} };
  const celular = [meu('m:cel', 'Amelia Watson', 'Hololive'), meu('m:ina', 'Ninomae Ina\'nis', 'Hololive')];
  const r = juntarPersonagens({ local: celular, nuvem, base: {}, agora: dia(10) });
  assert.deepEqual(r.lista.map((p) => p.id), ['m:pc', 'm:ina', 'm:gura']);
  assert.deepEqual(r.trocados, [{ de: 'm:cel', para: 'm:pc' }]);
  assert.equal(r.copias.length, 0);
  assert.ok(r.mudouLocal && r.mudouNuvem);
  assert.deepEqual(r.recebidos, ['m:gura']);
});

test('Meus personagens: mesmo personagem com dados diferentes no primeiro encontro fica o mais novo e o outro vira cópia', () => {
  const nuvem = { personagens: [meu('m:pc', 'Amelia Watson', 'Hololive', { tier: 6, editadoEm: '2026-12-01T00:00:00.000Z' })], personagensApagados: {} };
  const celular = [meu('m:cel', 'Amelia Watson', 'Hololive', { tier: 8, editadoEm: '2026-12-05T00:00:00.000Z' })];
  const r = juntarPersonagens({ local: celular, nuvem, base: {}, agora: dia(10), nomeDaCopia: (n) => n + ' (cópia)' });
  assert.equal(r.lista.length, 2);
  const principal = r.lista.find((p) => p.id === 'm:pc');
  assert.equal(principal.nome, 'Amelia Watson');
  assert.equal(principal.tier, 8);
  const copia = r.lista.find((p) => p.id !== 'm:pc');
  assert.equal(copia.nome, 'Amelia Watson (cópia)');
  assert.equal(copia.tier, 6);
});

test('Meus personagens: dois personagens iguais de propósito no mesmo aparelho continuam dois', () => {
  const pc = [meu('m:a1', 'Amelia Watson', 'Hololive'), meu('m:a2', 'Amelia Watson', 'Hololive', { tier: 9 })];
  const r1 = juntarPersonagens({ local: pc, nuvem: null, agora: dia(3) });
  const r2 = juntarPersonagens({ local: r1.lista, nuvem: { personagens: r1.lista, personagensApagados: {} }, base: r1.base, agora: dia(4) });
  assert.equal(r2.lista.length, 2);
  assert.ok(!r2.mudouLocal && !r2.mudouNuvem);
});

test('Meus personagens: editar num aparelho chega no outro, mesmo com o relógio do outro adiantado', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive', { editadoEm: '2026-12-10T00:00:00.000Z' });
  const base = { 'm:a': revDoMeu(v1) };
  // O PC editou (relógio atrasado: a data nova é menor que a antiga).
  const v2 = { ...v1, tags: ['cl', 'dg'], editadoEm: '2026-12-09T00:00:00.000Z' };
  const r = juntarPersonagens({ local: [v1], nuvem: { personagens: [v2], personagensApagados: {} }, base, agora: dia(11) });
  assert.deepEqual(r.lista[0].tags, ['cl', 'dg']);
  assert.ok(r.mudouLocal);
  assert.ok(!r.mudouNuvem);
  assert.equal(r.copias.length, 0);
});

test('Meus personagens: editado nos dois aparelhos, a versão mais nova fica e a outra vira cópia', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive', { editadoEm: '2026-12-01T00:00:00.000Z' });
  const aqui = { ...v1, tier: 7, editadoEm: '2026-12-03T00:00:00.000Z' };
  const la = { ...v1, tier: 9, editadoEm: '2026-12-02T00:00:00.000Z' };
  const r = juntarPersonagens({ local: [aqui], nuvem: { personagens: [la], personagensApagados: {} }, base: { 'm:a': revDoMeu(v1) }, agora: dia(10) });
  assert.equal(r.lista.length, 2);
  assert.equal(r.lista.find((p) => p.id === 'm:a').tier, 7);
  assert.equal(r.copias.length, 1);
  assert.ok(!r.copias[0].deAqui);
});

test('Meus personagens: apagado num aparelho some do outro; editado depois de apagado, volta', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive', { editadoEm: '2026-12-01T00:00:00.000Z' });
  const base = { 'm:a': revDoMeu(v1) };
  // O PC apagou: a conta fica sem ele e com a marca de apagado.
  const pc = juntarPersonagens({ local: [], nuvem: { personagens: [v1], personagensApagados: {} }, base, apagadosLocal: { 'm:a': dia(2).toISOString() }, agora: dia(2) });
  assert.equal(pc.lista.length, 0);
  assert.ok(pc.apagados['m:a']);
  // O celular, que não mexeu, perde também.
  const cel = juntarPersonagens({ local: [v1], nuvem: { personagens: pc.lista, personagensApagados: pc.apagados }, base, agora: dia(3) });
  assert.equal(cel.lista.length, 0);
  assert.deepEqual(cel.removidos, ['m:a']);
  // Se o celular tivesse editado depois, o personagem volta para a conta.
  const editado = { ...v1, tier: 10, editadoEm: '2026-12-03T00:00:00.000Z' };
  const cel2 = juntarPersonagens({ local: [editado], nuvem: { personagens: pc.lista, personagensApagados: pc.apagados }, base, agora: dia(4) });
  assert.equal(cel2.lista.length, 1);
  assert.ok(!cel2.apagados['m:a']);
  assert.ok(cel2.mudouNuvem);
});

test('Meus personagens: arquivo antigo da conta, sem o campo, não apaga ninguém', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive');
  const antigo = lerArquivoDaNuvem(JSON.stringify({ formato: FORMATO_NUVEM, salvamentos: [], apagados: {} }));
  assert.deepEqual(antigo.personagens, []);
  const r = juntarPersonagens({ local: [v1], nuvem: antigo, base: { 'm:a': '' }, agora: dia(2) });
  assert.equal(r.lista.length, 1);
  assert.ok(r.mudouNuvem, 'sobe de novo');
});

test('Meus personagens: ida e volta pelo arquivo da conta guarda a data de edição', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive', { editadoEm: '2026-12-01T00:00:00.000Z', uid: '123', nota: 'HoloMyth' });
  const lido = lerArquivoDaNuvem(arquivoDaNuvem({ salvamentos: [], apagados: {}, personagens: [v1], personagensApagados: { 'm:b': '2026-12-02T00:00:00.000Z' } }, 't', dia(3)));
  assert.deepEqual(lido.personagens, [v1]);
  assert.deepEqual(lido.personagensApagados, { 'm:b': '2026-12-02T00:00:00.000Z' });
});

test('Meus personagens: pendência quando há personagem novo, mudado ou apagado já sincronizado', () => {
  const v1 = meu('m:a', 'Amelia Watson', 'Hololive', { editadoEm: '2026-12-01T00:00:00.000Z' });
  assert.ok(temPendenciaParaNuvem([v1], {}, {}, revDoMeu));
  assert.ok(!temPendenciaParaNuvem([v1], { 'm:a': revDoMeu(v1) }, {}, revDoMeu));
  assert.ok(temPendenciaParaNuvem([], { 'm:a': revDoMeu(v1) }, { 'm:a': dia(2).toISOString() }, revDoMeu));
});

test('Meus personagens vão junto com as builds: dois aparelhos acabam com os mesmos, sem repetir', async () => {
  const falso = driveFalso();
  const drive = clienteDoDrive('tok', falso.buscar);
  const buildsPc = criarSalvamento([], { nome: 'Do PC', texto: txt('pc') }, dia(1));
  const meusPc = [meu('m:pc1', 'Amelia Watson', 'Hololive'), meu('m:pc2', 'Gawr Gura', 'Hololive')];
  const meusCel = [meu('m:cel1', 'Amelia Watson', 'Hololive'), meu('m:cel2', 'Mori Calliope', 'Hololive')];
  const pc = await sincronizarComNuvem({ drive, local: buildsPc, base: {}, apagadosLocal: {}, meus: meusPc, baseMeus: {}, apagadosMeus: {}, versaoBuilder: 't' });
  assert.ok(pc.enviou);
  const cel = await sincronizarComNuvem({ drive, local: [], base: {}, apagadosLocal: {}, meus: meusCel, baseMeus: {}, apagadosMeus: {}, versaoBuilder: 't' });
  assert.equal(cel.lista.length, 1, 'a build do PC chegou');
  assert.deepEqual(cel.meus.lista.map((p) => p.nome).sort(), ['Amelia Watson', 'Gawr Gura', 'Mori Calliope']);
  const pc2 = await sincronizarComNuvem({ drive, local: pc.lista, base: pc.base, apagadosLocal: {}, meus: pc.meus.lista, baseMeus: pc.meus.base, apagadosMeus: {}, versaoBuilder: 't' });
  assert.deepEqual(pc2.meus.lista.map((p) => p.id).sort(), cel.meus.lista.map((p) => p.id).sort());
  assert.ok(!pc2.enviou, 'nada novo para enviar');
  // Uma sincronização que não manda os personagens (site antigo) deixa os da conta como estão.
  await sincronizarComNuvem({ drive, local: [...pc2.lista, ...criarSalvamento([], { nome: 'Nova', texto: txt('nova') }, dia(5))], base: pc2.base, apagadosLocal: {}, versaoBuilder: 't' });
  const conta = lerArquivoDaNuvem([...falso.arquivos.values()][0].conteudo);
  assert.equal(conta.personagens.length, 3);
  assert.equal(conta.salvamentos.length, 2);
});
