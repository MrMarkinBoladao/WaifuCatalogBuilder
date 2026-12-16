// Template Stacking I e II: um template por compra, com pessoa e nome; o preço dobra por pessoa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, migrarTemplateStacking } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const I = 'outros-perks/template-stacking-i';
const II = 'outros-perks/template-stacking-ii';
const PT = /\b(não|com|sem|para|uma|que|do|da|na|está|falta|pessoa|esse|já|outra|compra)\b/i;
const linhasTS = (R, id) => R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === id);
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);
const avisos = (R) => R.avisos.map((a) => a.texto);

function base(intensity = []) {
  const e = estadoVazio();
  e.dr = 5;
  e.intensity = intensity;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.companions = [{ nome: 'Ana', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' }];
  return e;
}

test('o preço dobra a cada template da mesma pessoa e cada pessoa começa de novo em 20', () => {
  const e = base();
  e.compras = [
    { id: I, pessoa: 'contractor', escolha: 'Saiyan' },
    { id: I, pessoa: 'Ana', escolha: 'Rias' },
    { id: I, pessoa: 'contractor', escolha: 'Elfo' },
    { id: I, pessoa: 'contractor', escolha: 'Vampiro' },
    { id: I, pessoa: 'Ana', escolha: 'Akeno' },
  ];
  const R = calcular(e, D);
  const ls = linhasTS(R, I);
  assert.deepEqual(ls.map((l) => [l.pessoa, l.ordemNaPessoa, l.custo]), [
    ['contractor', 1, 20], ['Ana', 1, 20], ['contractor', 2, 40], ['contractor', 3, 80], ['Ana', 2, 40],
  ]);
  assert.deepEqual(erros(R), []);
});

test('Template Stacking II custa 20 por template e precisa do Template Stacking I do mesmo template na mesma pessoa', () => {
  const e = base();
  e.compras = [
    { id: I, pessoa: 'contractor', escolha: 'Saiyan' },
    { id: II, pessoa: 'contractor', escolha: 'saiyan' },
  ];
  let R = calcular(e, D);
  assert.equal(linhasTS(R, II)[0].custo, 20);
  assert.deepEqual(erros(R), []);
  e.compras.push({ id: II, pessoa: 'Ana', escolha: 'Saiyan' });
  R = calcular(e, D);
  assert.ok(erros(R).some((x) => /Template Stacking II \(Saiyan, Ana\): falta o Template Stacking I desse template nessa pessoa/.test(x)), erros(R).join('\n'));
  e.compras[2] = { id: II, pessoa: 'contractor', escolha: 'Saiyan' };
  R = calcular(e, D);
  assert.ok(avisos(R).some((x) => /já sobe para tier 5 em outra compra/.test(x)));
});

test('avisa quando falta o nome do template ou a pessoa não está na build', () => {
  const e = base();
  e.compras = [{ id: I, pessoa: 'contractor' }, { id: I, pessoa: 'Bia', escolha: 'Elfo' }];
  const R = calcular(e, D);
  assert.ok(avisos(R).some((x) => /falta dizer qual é o template \(pessoa: contractor\)/.test(x)));
  assert.ok(avisos(R).some((x) => /a pessoa Bia não está na build \(Elfo\)/.test(x)));
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    for (const a of R.avisos.filter((x) => /Template Stacking/.test(x.texto))) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
    const e2 = base();
    e2.compras = [{ id: II, pessoa: 'Ana', escolha: 'X' }, { id: I, pessoa: 'Ana', escolha: 'Y' }, { id: II, pessoa: 'Ana', escolha: 'Y' }, { id: II, pessoa: 'Ana', escolha: 'Y' }];
    for (const a of calcular(e2, D).avisos.filter((x) => /Template Stacking/.test(x.texto))) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
  } finally {
    definirIdioma('pt');
  }
});

test('o parceiro conta como pessoa da build quando há origem de parceiro', () => {
  const e = base();
  e.origemParceiro = { id: 'origens/drop-in', escolha: '' };
  e.compras = [{ id: I, pessoa: 'parceiro', escolha: 'Elfo' }];
  assert.ok(!avisos(calcular(e, D)).some((x) => /não está na build/.test(x)));
});

test('o texto da build guarda a pessoa de cada template e volta igual', () => {
  const e = base();
  e.compras = [
    { id: I, pessoa: 'contractor', escolha: 'Goku, Super Saiyan' },
    { id: I, pessoa: 'Ana', escolha: 'Rias' },
    { id: II, pessoa: 'Ana', escolha: 'Rias' },
  ];
  const txt = exportarTexto(e, D);
  assert.match(txt, /- Template Stacking I \[Goku, Super Saiyan\] \| pessoa contractor \| custo 20/);
  assert.match(txt, /- Template Stacking II \[Rias\] \| pessoa Ana \| custo 20/);
  const imp = importarTexto(txt, D);
  const ts = imp.estado.compras.filter((c) => c.id === I || c.id === II).map((c) => [c.id, c.pessoa, c.escolha]);
  assert.deepEqual(ts, [[I, 'contractor', 'Goku, Super Saiyan'], [I, 'Ana', 'Rias'], [II, 'Ana', 'Rias']]);
  assert.equal(exportarTexto(imp.estado, D), txt);
});

test('a build para colar diz de quem é cada template', () => {
  const e = base();
  e.compras = [{ id: I, pessoa: 'contractor', escolha: 'Saiyan' }, { id: I, pessoa: 'Ana', escolha: 'Rias' }];
  const txt = gerarBuildColar(calcular(e, D));
  assert.match(txt, /Template Stacking I: Saiyan \(for you\) -20/);
  assert.match(txt, /Template Stacking I: Rias \(for Ana\) -20/);
});

test('saves antigos (cópias marcadas e declaração do Template Stacking II) viram um template por compra', () => {
  const antigo = [
    { id: I, escolha: ['1ª cópia na pessoa', '2ª cópia na pessoa', '3ª cópia na pessoa'] },
    { id: II, escolha: 'Saiyan', quantidade: 1, declaracoes: ['A cópia de Template Stacking I é do mesmo template'] },
  ];
  const novo = migrarTemplateStacking(antigo);
  assert.deepEqual(novo.filter((c) => c.id === I).map((c) => [c.pessoa, c.escolha]), [['contractor', 'Saiyan'], ['contractor', undefined], ['contractor', undefined]]);
  assert.deepEqual(novo.filter((c) => c.id === II).map((c) => [c.pessoa, c.escolha, c.declaracoes]), [['contractor', 'Saiyan', undefined]]);
  const e = base();
  e.compras = antigo;
  const R = calcular(e, D);
  assert.deepEqual(linhasTS(R, I).map((l) => l.custo), [20, 40, 80]);
  assert.deepEqual(erros(R), []);
  const sem = [{ id: 'outros-perks/warranty-plan', quantidade: 1 }];
  assert.equal(migrarTemplateStacking(sem), sem);
});

test('texto antigo com as cópias marcadas também importa como templates separados', () => {
  const e2 = base();
  e2.compras = [{ id: I, pessoa: 'contractor', escolha: 'X' }];
  const ref = exportarTexto(e2, D);
  const legado = ref.replace(/- Template Stacking I \[X\] \| pessoa contractor \| custo 20/, '- Template Stacking I [1ª cópia na pessoa, 2ª cópia na pessoa] | custo 60');
  assert.notEqual(legado, ref);
  const imp = importarTexto(legado, D);
  const R = calcular(imp.estado, D);
  assert.deepEqual(linhasTS(R, I).map((l) => [l.pessoa, l.custo]), [['contractor', 20], ['contractor', 40]]);
});

// Mesma regra do "You" do texto da build (formato do BuildFix): no Walk-In o contractor é o próprio personagem.
test('build para colar: no Walk-In o template do contractor sai com o nome do personagem', () => {
  const e = base();
  e.origem = { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' };
  e.compras = [{ id: I, pessoa: 'contractor', escolha: 'Saiyan' }];
  assert.match(gerarBuildColar(calcular(e, D)), /Template Stacking I: Saiyan \(for Gawr Gura\) -20/);
  e.origem = { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6' };
  assert.match(gerarBuildColar(calcular(e, D)), /Template Stacking I: Saiyan \(for you\) -20/);
  e.contractor = 'Marcos';
  assert.match(gerarBuildColar(calcular(e, D)), /Template Stacking I: Saiyan \(for Marcos\) -20/);
});
