// Couple's Account, Danger Rating X e With A Little Help From My Friends: o par e os amigos são contractors, de igual
// para igual com o seu. A ordem (Contractor 1, 2, 3...) é escolhida no site e vale para a build de copiar e o texto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio, ordemDosContractors, moverContractor, ordemSemMembro, ID_COUPLES_ACCOUNT, ID_MY_FRIENDS } from '../fonte/motor.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { exportarTexto, importarTexto, traduzirTextoDaBuild } from '../fonte/texto.js';
import { importarDoInteractive } from '../fonte/interactive.js';

const D = carregarDados();

function drx(extra) {
  const e = estadoVazio();
  e.contractor = 'Teste';
  e.mundo = 'Mundo';
  e.drx = true;
  e.dr = 4;
  e.intensity = [ID_COUPLES_ACCOUNT];
  e.origem = { id: 'origens/possess', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru' };
  e.companions = [{ nome: 'Scarlet Asger de Archon', obra: 'Wolf of the Blood Moon', tier: 'Y', entrada: 'drx', papel: 'companion', estado: 'no séquito' }];
  return Object.assign(e, extra || {});
}
function casal(extra) {
  const e = estadoVazio();
  e.mundo = 'Touhou';
  e.dr = 7;
  e.intensity = [ID_COUPLES_ACCOUNT, 'intensity/hardcore'];
  e.origem = { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Madoka Magica' };
  e.origemParceiro = { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' };
  return Object.assign(e, extra || {});
}

test('ordem dos contractors: natural, trocada, só com quem existe, e sem o membro que saiu', () => {
  assert.deepEqual(ordemDosContractors(estadoVazio()), ['contractor']);
  assert.deepEqual(ordemDosContractors(drx()), ['contractor', 'parceiro']);
  assert.deepEqual(ordemDosContractors(drx({ ordemContractors: ['parceiro', 'contractor'] })), ['parceiro', 'contractor']);
  // Lixo e chave de quem não está na build saem; quem falta entra no fim.
  assert.deepEqual(ordemDosContractors(drx({ ordemContractors: ['eq:0', 'parceiro', 'xyz'] })), ['parceiro', 'contractor']);
  const eq = casal({ intensity: [ID_COUPLES_ACCOUNT, ID_MY_FRIENDS], equipe: [{ nome: 'Bruno', id: 'origens/drop-in' }, { nome: 'Carla', id: 'origens/drop-in' }] });
  assert.deepEqual(ordemDosContractors(eq), ['contractor', 'parceiro', 'eq:0', 'eq:1']);
  assert.deepEqual(moverContractor(eq, 'eq:1', -1), ['contractor', 'parceiro', 'eq:1', 'eq:0']);
  assert.deepEqual(moverContractor(eq, 'contractor', -1), ['contractor', 'parceiro', 'eq:0', 'eq:1']);
  assert.deepEqual(ordemSemMembro(['eq:1', 'contractor', 'eq:0', 'eq:2'], 0), ['eq:0', 'contractor', 'eq:1']);
  // No DR X não há equipe (With A Little Help é proibida), mesmo que o save tenha membros.
  assert.deepEqual(ordemDosContractors(drx({ equipe: [{ nome: 'Bruno' }] })), ['contractor', 'parceiro']);
});

test('DR X: o par é contractor, não companion, e entra na seção Origin ao lado do contractor', () => {
  const R = calcular(drx(), D);
  assert.deepEqual(R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto), []);
  const par = R.blocos.flatMap((b) => b.linhas).find((l) => l.entrada === 'drx');
  assert.equal(par.papel, 'contractor');
  const txt = gerarBuildColar(R);
  assert.match(txt, /\nOrigin\nTeste as Konjiki no Yami \(Possess\) of T6 from To Love-Ru -50 \[2985\]\nScarlet Asger de Archon \(Walk-In\) of TY from Wolf of the Blood Moon\n\n/);
  assert.doesNotMatch(txt, /\nCompanions\n/);
  assert.doesNotMatch(txt, /companion|\(SO\)/i);
  assert.match(txt, /\nCouple’s Account \(Cooperative\) — contractors\nContractor 1: Teste as Konjiki no Yami \(To Love-Ru\) — Possess of T6\nContractor 2: Scarlet Asger de Archon \(Wolf of the Blood Moon\) — Walk-In of TY\n\n/);
  assert.match(txt, /Everlasting Tune-Up and Scarlet Asger de Archon as Contractor 2 \(Walk-In of TY\)\./);
});

test('DR X: sem a origem do contractor ainda, o par sai numa seção Origin só dele', () => {
  const txt = gerarBuildColar(calcular(drx({ origem: null }), D));
  assert.match(txt, /\nOrigin\nScarlet Asger de Archon \(Walk-In\) of TY from Wolf of the Blood Moon\n\nLures\n/);
  assert.equal(txt.match(/\(Walk-In\) of TY/g).length, 1);
});

test('DR X: com o par como Contractor 1, a Origin e o resumo seguem a ordem, e a importação a refaz', () => {
  const R = calcular(drx({ ordemContractors: ['parceiro', 'contractor'] }), D);
  const txt = gerarBuildColar(R);
  assert.match(txt, /\nOrigin\nScarlet Asger de Archon \(Walk-In\) of TY from Wolf of the Blood Moon\nTeste as Konjiki no Yami \(Possess\) of T6 from To Love-Ru -50 \[2985\]\n\n/);
  assert.match(txt, /\nContractor 1: Scarlet Asger de Archon \(Wolf of the Blood Moon\) — Walk-In of TY\nContractor 2: Teste as Konjiki no Yami \(To Love-Ru\) — Possess of T6\n/);
  assert.match(txt, /Scarlet Asger de Archon as Contractor 1 \(Walk-In of TY\)/);
  const { estado } = importarDoInteractive(txt, D);
  assert.equal(estado.drx, true);
  assert.deepEqual(estado.origem, { id: 'origens/possess', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru' });
  assert.deepEqual(estado.companions, [{ nome: 'Scarlet Asger de Archon', obra: 'Wolf of the Blood Moon', tier: 'Y', entrada: 'drx', papel: 'contractor', estado: 'no séquito' }]);
  assert.deepEqual(estado.ordemContractors, ['parceiro', 'contractor']);
  // Na ordem natural, a importação não guarda ordem nenhuma.
  assert.equal(importarDoInteractive(gerarBuildColar(calcular(drx(), D)), D).estado.ordemContractors.length, 0);
});

test('Couple’s Account: com o parceiro como Contractor 1, as origens trocam de lugar e os saldos seguem a ordem impressa', () => {
  const normal = calcular(casal(), D);
  const trocado = calcular(casal({ ordemContractors: ['parceiro', 'contractor'] }), D);
  assert.equal(trocado.conferencia.saldoFinal, normal.conferencia.saldoFinal);
  const s = gerarBuildColar(trocado);
  const m = s.match(/\nOrigin\nAna as Akemi Homura \(Substitute\) of T7 from Madoka Magica -100 \[(-?\d+)\]\nYou as Kaname Madoka \(Possess\) of T6 from Madoka Magica -50 \[(-?\d+)\]\nCouple’s Account: only the more expensive origin is paid \(Ana 100, You 50\) \+50 \[(-?\d+)\]\n/);
  assert.ok(m, s);
  assert.equal(Number(m[1]) - 50, Number(m[2]));
  assert.equal(Number(m[2]) + 50, Number(m[3]));
  assert.equal(Number(m[3]), trocado.conferencia.saldoFinal);
  assert.match(s, /\nContractor 1: Ana as Akemi Homura \(Madoka Magica\) — Substitute of T7\nContractor 2: Kaname Madoka \(Madoka Magica\) — Possess of T6\n/);
  // A importação reconhece quem é quem pelo "You" e guarda a ordem.
  const { estado } = importarDoInteractive(s, D);
  assert.equal(estado.origem.escolha, 'Kaname Madoka, tier 6');
  assert.equal(estado.origemParceiro.nome, 'Ana');
  assert.deepEqual(estado.ordemContractors, ['parceiro', 'contractor']);
});

test('With A Little Help: o amigo é Contractor N na ordem escolhida', () => {
  const e = casal({ intensity: [ID_COUPLES_ACCOUNT, ID_MY_FRIENDS, 'intensity/hardcore'], equipe: [{ nome: '', id: 'origens/drop-in', escolha: '' }], ordemContractors: ['eq:0', 'contractor', 'parceiro'] });
  const s = gerarBuildColar(calcular(e, D));
  assert.match(s, /\nTeam \(With A Little Help From My Friends\)\nContractor 1 \(Drop-In\)\n/);
  assert.match(s, /\nContractor 2: Kaname Madoka \(Madoka Magica\) — Possess of T6\nContractor 3: Ana as Akemi Homura/);
});

test('texto do Builder: a ordem dos contractors vai e volta (também em inglês), e a natural não sai', () => {
  const e = casal({ intensity: [ID_COUPLES_ACCOUNT, ID_MY_FRIENDS], equipe: [{ nome: 'Bruno', id: 'origens/drop-in', escolha: '' }], ordemContractors: ['eq:0', 'parceiro', 'contractor'] });
  const txt = exportarTexto(e, D);
  assert.match(txt, /^Ordem dos contractors: team 1, partner, contractor$/m);
  assert.deepEqual(importarTexto(txt, D).estado.ordemContractors, ['eq:0', 'parceiro', 'contractor']);
  const en = traduzirTextoDaBuild(txt, 'en');
  assert.match(en, /^Contractor order: team 1, partner, contractor$/m);
  assert.deepEqual(importarTexto(en, D).estado.ordemContractors, ['eq:0', 'parceiro', 'contractor']);
  assert.doesNotMatch(exportarTexto(casal(), D), /Ordem dos contractors/);
});

test('site: o papel do par do DR X fica travado como Contractor, saves antigos migram e há botão de troca', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.match(fonte, /if \(c && c\.entrada === 'drx'\) \{ c\.papel = 'contractor'; delete c\.de; \}/);
  assert.match(fonte, /function camposDePapel\(v, sel\)/);
  assert.match(fonte, /'<select id="cp-papel"' \+ \(par \? ' disabled' : ''\)/);
  assert.match(fonte, /case 'ord-mover':/);
  assert.match(fonte, /case 'ord-trocar-par':/);
  assert.match(fonte, /painelContractors\(\) \+/);
  const idiomas = readFileSync(new URL('../fonte/idiomas.js', import.meta.url), 'utf8');
  for (const k of ['cp.papel.contractorN', 'contratos.titulo', 'contratos.trocar', 'contratos.parDrxTitulo']) assert.equal((idiomas.match(new RegExp("'" + k.replace(/\./g, '\\.') + "'", 'g')) || []).length, 2, k);
});

// Todas as origens no mesmo molde, a sua e a do par: "Quem as Personagem (Origem)", "Personagem (Walk-In)",
// "Quem (Drop-In)" e "Quem (Extra, nível) of Tn". O Extra do par diz que é dele.
test('Couple’s Account: as origens do contractor e do par saem no mesmo molde e voltam pela importação', () => {
  const e = casal({ contractor: 'Amanda Abelae', origem: { id: 'origens/substitute', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru' }, origemParceiro: { nome: 'Ana', id: 'origens/extra', escolha: 'Copper-star (tier 4)' } });
  const s = gerarBuildColar(calcular(e, D));
  assert.match(s, /\nAmanda Abelae as Konjiki no Yami \(Substitute\) of T6 from To Love-Ru -\d+ \[\d+\]\nAna \(Extra, Copper-star\) of T4 -10 \[\d+\]\n/);
  assert.match(s, /\nContractor 2: Ana — Extra of T4\n/);
  const imp = importarDoInteractive(s, D).estado;
  assert.deepEqual(imp.origem, e.origem);
  assert.deepEqual(imp.origemParceiro, e.origemParceiro);
  // O par com Walk-In vem primeiro: a linha só tem o personagem, e o nome dele volta pelo resumo.
  const w = casal({ contractor: 'Amanda Abelae', origemParceiro: { nome: 'Ana', id: 'origens/walk-in', escolha: 'Shiro, tier 3', obra: 'No Game No Life' }, ordemContractors: ['parceiro', 'contractor'] });
  const sw = gerarBuildColar(calcular(w, D));
  assert.match(sw, /\nShiro \(Walk-In\) of T3 from No Game No Life -0 \[\d+\]\nAmanda Abelae as Kaname Madoka \(Possess\) of T6 from Madoka Magica -\d+ \[\d+\]\n/);
  const iw = importarDoInteractive(sw, D).estado;
  assert.deepEqual(iw.origem, w.origem);
  assert.deepEqual(iw.origemParceiro, w.origemParceiro);
  assert.deepEqual(iw.ordemContractors, ['parceiro', 'contractor']);
});
