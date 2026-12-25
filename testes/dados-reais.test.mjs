// Testes do motor e do texto sobre os dados reais de dados/ (não sobre o conjunto pequeno de testes/fixtures).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { validar } from '../ferramentas/validar-dados.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dados = carregarDados();
const todas = Object.values(dados.categorias).flatMap((c) => c.opcoes);

function base(extra) {
  const e = estadoVazio();
  e.dr = 3;
  e.intensity = ['intensity/hardcore', 'intensity/interesting-times']; // Intensity 5
  e.origem = { id: 'origens/drop-in', escolha: '' };
  return Object.assign(e, extra || {});
}
const achar = (r, nome) => {
  for (const b of r.blocos) for (const l of b.linhas) if (l.nome === nome) return l;
  return null;
};
const linhas = (r, nome) => r.blocos.flatMap((b) => b.linhas).filter((l) => l.nome === nome);
const avisosDe = (r, etiqueta) => r.avisos.filter((a) => a.etiqueta === etiqueta).map((a) => a.texto);
// Os testes daqui somam créditos com o empréstimo na criação só para ter saldo; o erro dele não é o que se testa.
const errosSemDivida = (r) => avisosDe(r, 'ERRO').filter((t) => !/Saldo final negativo|^Empréstimo na criação/.test(t));
const gastoDe = (r, cat) => r.blocos.find((b) => b.categoria === cat).subtotal.gastos;

test('os arquivos de dados/ passam no conferidor de dados', () => {
  const r = validar({ dados: join(raiz, 'dados'), docs: join(raiz, 'docs') });
  assert.deepEqual(r.erros, []);
  assert.equal(r.opcoes.length, todas.length);
});

test('os dados têm as 330 opções esperadas, sem id repetido', () => {
  assert.equal(todas.length, 330);
  assert.equal(new Set(todas.map((o) => o.id)).size, todas.length);
});

test('nenhum resumo ou campo da página traz texto longo demais ou o campo "referencia"', () => {
  for (const o of todas) {
    assert.ok(o.resumo.length <= 420, o.id + ': resumo longo demais');
    assert.equal(o.referencia, undefined, o.id + ': referencia não vai para a página');
  }
});

// ---------------------------------------------------------------------------
// Ida e volta do texto para toda opção

function escolhaPadrao(op) {
  const e = op.escolha;
  if (!e) return undefined;
  if (e.tipo === 'texto') return 'Exemplo';
  if (e.tipo === 'lista' || e.tipo === 'opcao') {
    const v = (e.opcoes || [])[0];
    return v ? v.valor : undefined;
  }
  return undefined;
}

test('toda opção, comprada sozinha, calcula, exporta e importa de volta sem mudar o texto', () => {
  for (const op of todas) {
    if (op.categoria === 'intensity') {
      const e = base({ intensity: [op.id] });
      const t1 = exportarTexto(e, dados);
      const { estado } = importarTexto(t1, dados);
      assert.equal(exportarTexto(estado, dados), t1, op.id);
      continue;
    }
    const e = base();
    if (op.categoria === 'origens') e.origem = { id: op.id, escolha: op.id.endsWith('possess') || op.id.endsWith('substitute') ? 'Exemplo, tier 3' : escolhaPadrao(op) || '' };
    else {
      const c = { id: op.id };
      const esc = escolhaPadrao(op);
      if (esc !== undefined) c.escolha = [esc];
      e.compras = [c];
    }
    let r;
    assert.doesNotThrow(() => { r = calcular(e, dados); }, op.id);
    const t1 = exportarTexto(e, dados);
    const { estado } = importarTexto(t1, dados);
    assert.equal(exportarTexto(estado, dados), t1, op.id + ': ida e volta mudou o texto');
    assert.ok(Number.isFinite(r.conferencia.saldoFinal), op.id + ': saldo não é número');
  }
});

// ---------------------------------------------------------------------------
// Custos e brindes conferidos com o documento

test('Mystic Tattoo, Slave to Art e três Elemental Inkarnation somam 205; o brinde de Mystic Tattoo é de graça', () => {
  const r = calcular(base({
    compras: [
      { id: 'bindings/seal-of-approval' },
      { id: 'bindings/mystic-tattoo' },
      { id: 'bindings/slave-to-art' },
      { id: 'bindings/elemental-inkarnation', quantidade: 3, escolha: ['Luminal', 'Umbral', 'Volcanic'] },
    ],
  }), dados);
  assert.equal(gastoDe(r, 'bindings'), 205);
  assert.equal(achar(r, 'Aesthetic Talent').custo, 0);
  assert.equal(achar(r, 'Aesthetic Talent').gratisDe, 'Mystic Tattoo');
  assert.deepEqual(errosSemDivida(r), []);
});

test('Luxury Goods tem no máximo 5 compras de 5; a sexta é erro', () => {
  const ok = calcular(base({ compras: [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }, { id: 'bindings/luxury-goods', quantidade: 5, escolha: ['Ouro', 'Prata', 'Platina', 'Diamante', 'Rubi'] }] }), dados);
  assert.equal(achar(ok, 'Luxury Goods').lista, 25);
  const seis = calcular(base({ compras: [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }, { id: 'bindings/luxury-goods', quantidade: 6, escolha: ['Ouro', 'Prata', 'Platina', 'Diamante', 'Rubi', 'Jade'] }] }), dados);
  assert.ok(avisosDe(seis, 'ERRO').some((t) => /Luxury Goods comprado 6 vezes; o máximo é 5/.test(t)));
});

test('Pocket Star II: Voyages, 13 compras somam 400 em créditos', () => {
  const r = calcular(base({ compras: [{ id: 'sanctuaries-e-strongholds/pocket-star-ii-voyages', quantidade: 13 }] }), dados);
  assert.equal(achar(r, 'Pocket Star II: Voyages').lista, 400);
});

test('Extra: o poder do local de partida escolhido define o custo; sem escolha custa 0', () => {
  const com = calcular(base({ origem: { id: 'origens/extra', escolha: 'Silver-star (tier 7)' } }), dados);
  assert.equal(achar(com, 'Extra').custo, 100);
  const sem = calcular(base({ origem: { id: 'origens/extra', escolha: '' } }), dados);
  assert.equal(achar(sem, 'Extra').custo, 0);
});

test('Possess custa o preço do tier da companion, sem aviso de preço não confirmado', () => {
  const r = calcular(base({ origem: { id: 'origens/possess', escolha: 'Mika Exemplo, tier 6' } }), dados);
  assert.equal(achar(r, 'Possess').custo, 50);
  assert.deepEqual(avisosDe(r, 'NÃO CONFIRMADO'), []);
});

test('Dragon Break dá duas cópias grátis de Paradox Defense, sem desconto de brinde duplicado', () => {
  const r = calcular(base({
    emprestimo: 400,
    compras: [{ id: 'heritages/scaleborn-majesty' }, { id: 'heritages/dragon-break' }, { id: 'outros-perks/bifurcation' }],
  }), dados);
  const copias = linhas(r, 'Paradox Defense');
  assert.equal(copias.length, 2);
  assert.ok(copias.every((l) => l.gratisDe === 'Dragon Break' && l.custo === 0));
  assert.equal(achar(r, 'Dragon Break').desconto, 0);
});

test('brinde de um perk que já foi comprado vira desconto na compra que o deu', () => {
  const r = calcular(base({ emprestimo: 400, compras: [{ id: 'talents/aesthetic-talent' }, { id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }] }), dados);
  const mt = achar(r, 'Mystic Tattoo');
  assert.equal(mt.lista, 25);
  assert.equal(mt.custo, 15);
  assert.equal(linhas(r, 'Aesthetic Talent').length, 1);
});

// ---------------------------------------------------------------------------
// Requisitos, exclusões e bloqueios

test('Calming Up sem Interesting Times é erro; com ele, não', () => {
  const sem = calcular(base({ intensity: ['intensity/hardcore', 'intensity/calming-up'] }), dados);
  assert.ok(avisosDe(sem, 'ERRO').some((t) => /Calming Up exige/.test(t)));
  const com = calcular(base({ intensity: ['intensity/hardcore', 'intensity/interesting-times', 'intensity/calming-up'] }), dados);
  assert.ok(!avisosDe(com, 'ERRO').some((t) => /Calming Up/.test(t)));
});

test('No Bindings recusa qualquer binding, menos o Empty Hand', () => {
  const nb = ['intensity/hardcore', 'intensity/no-bindings'];
  const r = calcular(base({ intensity: nb, compras: [{ id: 'bindings/seal-of-approval' }] }), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /No Bindings bloqueia bindings/.test(t)));
  const eh = calcular(base({ intensity: nb, compras: [{ id: 'bindings/empty-hand' }] }), dados);
  assert.ok(!avisosDe(eh, 'ERRO').some((t) => /bloqueia/.test(t)));
});

test('Heritages Banned recusa heritages', () => {
  const r = calcular(base({ intensity: ['intensity/hardcore', 'intensity/heritages-banned'], compras: [{ id: 'heritages/dragon-heart' }] }), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /Heritages Banned bloqueia heritages/.test(t)));
});

test('uma opção de Intensity que exclui uma compra (Twilight Zone e Extra, Power Swap Banned e Power Swap) vira erro', () => {
  const tz = calcular(base({ intensity: ['intensity/hardcore', 'intensity/twilight-zone'], origem: { id: 'origens/extra', escolha: 'Padrão (tier 2)' } }), dados);
  assert.ok(avisosDe(tz, 'ERRO').some((t) => /não podem estar na mesma build/.test(t)));
  const ps = calcular(base({ intensity: ['intensity/hardcore', 'intensity/power-swap-banned'], compras: [{ id: 'outros-perks/power-swap', custoManual: 5 }] }), dados);
  assert.ok(avisosDe(ps, 'ERRO').some((t) => /Power Swap Banned e Power Swap/.test(t)));
});

test('duas raízes de binding juntas dão erro de exclusão', () => {
  const r = calcular(base({ compras: [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/empty-hand' }] }), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /se excluem/.test(t)));
});

test('Elder Dragon sem as três heritages exigidas é erro', () => {
  const r = calcular(base({ emprestimo: 400, compras: [{ id: 'heritages/elder-dragon' }] }), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /Requisito não atendido: Elder Dragon/.test(t)));
});

test('Memoria só vale com a origem Possess', () => {
  const sem = calcular(base({ compras: [{ id: 'outros-perks/memoria' }] }), dados);
  assert.ok(avisosDe(sem, 'ERRO').some((t) => /Memoria exige/.test(t)));
  const com = calcular(base({ origem: { id: 'origens/possess', escolha: 'Mika Exemplo, tier 6' }, compras: [{ id: 'outros-perks/memoria' }] }), dados);
  assert.ok(!avisosDe(com, 'ERRO').some((t) => /Memoria/.test(t)));
});

// ---------------------------------------------------------------------------
// Avisos honestos

test('Space Truckin’ não traz [NÃO CONFIRMADO] e traz os requisitos declarados', () => {
  const r = calcular(base({ compras: [{ id: 'lures/space-truckin', declaracoes: [] }] }), dados);
  assert.deepEqual(avisosDe(r, 'NÃO CONFIRMADO'), []);
  const av = avisosDe(r, 'AVISO').filter((t) => /Space Truckin/.test(t));
  assert.equal(av.length, 3);
  assert.ok(av.some((t) => /Scanned land Ride/.test(t)));
});

test('desconto por arquétipo: o preço do tier abate a raiz até o teto de 80% e a sobra passa ao perk seguinte', () => {
  const possess = { id: 'origens/possess', escolha: 'Exemplo, tier 6' }; // tier 6 = 50 créditos
  const compras = [{ id: 'heritages/dragon-heart' }, { id: 'heritages/power-overwhelming' }];
  const r = calcular(base({ emprestimo: 400, origem: possess, arquetipos: ['Dragon'], compras }), dados);
  assert.equal(achar(r, 'Dragon Heart').custo, 12); // 60 - 48 (teto de 80%)
  assert.equal(achar(r, 'Power Overwhelming').custo, 48); // 50 - a sobra de 2
  assert.deepEqual(r.resumo.descontoArquetipo, { total: 50, sobra: 0 });
  assert.ok(!avisosDe(r, 'NÃO IMPLEMENTADA').some((t) => /arquétipo/i.test(t)));
  const t1 = exportarTexto(base({ emprestimo: 400, origem: possess, arquetipos: ['Dragon'], compras }), dados);
  assert.match(t1, /Arquétipos da origem: Dragon/);
  assert.match(t1, /desconto 48 \(arquétipo Dragon\)/);
  const { estado } = importarTexto(t1, dados);
  assert.equal(exportarTexto(estado, dados), t1);
});

test('desconto por arquétipo: tier informado vale acima do da origem, outro arquétipo não ganha, e sem arquétipo há aviso', () => {
  const extra = { id: 'origens/extra', escolha: '' };
  const compras = [{ id: 'heritages/dragon-heart' }];
  const comTier = calcular(base({ emprestimo: 400, origem: extra, arquetipos: ['Dragon'], tierContractor: '3', compras }), dados);
  assert.equal(achar(comTier, 'Dragon Heart').custo, 55); // tier 3 = 5
  const outro = calcular(base({ emprestimo: 400, origem: extra, arquetipos: ['Theos'], tierContractor: '3', compras }), dados);
  assert.equal(achar(outro, 'Dragon Heart').custo, 60);
  const semNada = calcular(base({ emprestimo: 400, origem: extra, compras }), dados);
  assert.ok(avisosDe(semNada, 'AVISO').some((t) => /Desconto por arquétipo não aplicado/.test(t) && /Dragon Heart/.test(t)));
  const dropIn = calcular(base({ emprestimo: 400, arquetipos: ['Dragon'], tierContractor: '5', compras }), dados);
  assert.equal(achar(dropIn, 'Dragon Heart').custo, 60); // Drop-In sem Power Swap
  assert.ok(!avisosDe(dropIn, 'AVISO').some((t) => /arquétipo/.test(t)));
});

test('Power Swap e Yoink pedem o custo à mão, e o custo informado vale', () => {
  const r = calcular(base({ compras: [{ id: 'outros-perks/power-swap', custoManual: 12 }, { id: 'outros-perks/yoink', custoManual: 6 }] }), dados);
  assert.equal(achar(r, 'Power Swap').custo, 12);
  assert.equal(achar(r, 'Yoink').custo, 6);
  assert.ok(avisosDe(r, 'NÃO IMPLEMENTADA').length >= 1);
});

// ---------------------------------------------------------------------------
// Achados da auditoria independente

test('duas raízes de Heritage dão erro, e Ancestral Diversity libera', () => {
  const duas = [{ id: 'heritages/dragon-heart' }, { id: 'heritages/its-alive' }];
  const sem = calcular(base({ emprestimo: 400, compras: duas }), dados);
  assert.ok(avisosDe(sem, 'ERRO').some((t) => /se excluem \(grupo heritages-raiz\)/.test(t)));
  const com = calcular(base({ emprestimo: 400, intensity: ['intensity/hardcore', 'intensity/ancestral-diversity'], compras: duas }), dados);
  assert.ok(!avisosDe(com, 'ERRO').some((t) => /heritages-raiz/.test(t)));
});

test('Mother, Mighty dá Talent Sharing de todos os 11 Talents da Lunarian', () => {
  const r = calcular(base({ emprestimo: 400, compras: [{ id: 'heritages/mother-mighty' }] }), dados);
  assert.equal(linhas(r, 'Talent Sharing').filter((l) => l.gratisDe === 'Mother, Mighty').length, 11);
  assert.ok(linhas(r, 'Talent Sharing').every((l) => l.custo === 0));
});

test('Nomad: Pocket Apartment e Stronghold ficam fora, mas All Roads Lead to Home, Sweet Home e Sanctuary continuam à venda', () => {
  const nomad = ['intensity/hardcore', 'intensity/nomad'];
  const ok = calcular(base({
    emprestimo: 400,
    intensity: nomad,
    compras: [
      { id: 'sanctuaries-e-strongholds/all-roads-lead-to-home' },
      { id: 'sanctuaries-e-strongholds/sweet-home', quantidade: 1 },
      { id: 'sanctuaries-e-strongholds/sanctuary', escolha: ['15 créditos'] },
    ],
  }), dados);
  assert.deepEqual(avisosDe(ok, 'ERRO').filter((t) => /Requisito não atendido/.test(t)), []);
  const pa = calcular(base({ intensity: nomad, compras: [{ id: 'sanctuaries-e-strongholds/pocket-apartment' }] }), dados);
  assert.ok(avisosDe(pa, 'ERRO').some((t) => /não podem estar na mesma build/.test(t)));
  const st = calcular(base({ emprestimo: 400, intensity: nomad, compras: [{ id: 'sanctuaries-e-strongholds/sweet-home' }, { id: 'sanctuaries-e-strongholds/stronghold', escolha: ['15 créditos'] }] }), dados);
  assert.ok(avisosDe(st, 'ERRO').some((t) => /Nomad e Stronghold não podem estar na mesma build/.test(t)));
  const lw = calcular(base({ emprestimo: 400, intensity: ['intensity/hardcore', 'intensity/lawless'], compras: [{ id: 'sanctuaries-e-strongholds/sweet-home' }, { id: 'sanctuaries-e-strongholds/sanctuary', escolha: ['15 créditos'] }] }), dados);
  assert.ok(avisosDe(lw, 'ERRO').some((t) => /Lawless e Sanctuary não podem estar na mesma build/.test(t)));
});

test('cláusula 50%/50%: captura e venda divididas ao meio, sem aviso de regra não implementada', () => {
  const comCaptura = base({
    intensity: ['intensity/hardcore', 'intensity/50-50'],
    companions: [{ nome: 'Taro Exemplo', obra: 'Obra Exemplo', tier: 8, entrada: 'captura', papel: 'companion', estado: 'vendida' }],
  });
  const r = calcular(comCaptura, dados);
  assert.ok(!avisosDe(r, 'NÃO IMPLEMENTADA').some((t) => /Divisão entre captura e venda/.test(t)));
  const l = r.blocos.find((b) => b.categoria === 'companions').linhas[0];
  const total = Math.floor(200 * 0.16 * r.resumo.intensity);
  assert.equal(l.ganho, Math.floor(total / 2));
  assert.equal(l.venda, Math.floor(total / 2));
});

// ---------------------------------------------------------------------------
// Perks de compra marcados na companion (Yeet, Slightly Used, Yoink)

test('Yeet, Slightly Used e Yoink na companion mudam o custo pelo preço do tier e voltam iguais na importação', () => {
  const cp = (nome, tier, perk) => ({ nome, obra: 'Obra Exemplo', tier, entrada: 'compra', papel: 'companion', estado: 'no séquito', ...(perk ? { perk } : {}) });
  const e = base({
    companions: [cp('A', 5, 'yeet'), cp('B', 5, 'slightly-used'), cp('C', 5, 'yoink'), cp('D', 2, 'yoink'), cp('E', 5, 'yoink-gratis'), cp('F', 5)],
  });
  const r = calcular(e, dados);
  const custo = (n) => achar(r, n).custo;
  assert.equal(custo('F'), 20); // tier 5 = 20
  assert.equal(custo('A'), 12); // 40% de 20 = 8
  assert.equal(custo('B'), 14); // 30% de 20 = 6
  assert.equal(custo('C'), 24); // 20% de 20 = 4
  assert.equal(custo('D'), 3); // 20% de 2 = 0,4: mínimo 1
  assert.equal(custo('E'), 20); // Yoink grátis
  const t1 = exportarTexto(e, dados);
  assert.match(t1, /- A \| obra Obra Exemplo \| tier 5 \| entrada compra \| papel companion \| perk yeet \| estado no séquito \| custo 12 \| lista 20 \| desconto 8 \(Yeet, 40%\)/);
  assert.match(t1, /perk yoink \| estado no séquito \| custo 24 \| lista 20 \| acrescimo 4/);
  const { estado } = importarTexto(t1, dados);
  assert.equal(exportarTexto(estado, dados), t1);
});

test('perk de compra em tier imaginário não é aplicado e gera aviso; perk desconhecido é erro', () => {
  const r = calcular(base({ companions: [
    { nome: 'X1', obra: 'O', tier: 'X', entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'yeet' },
    { nome: 'Z1', obra: 'O', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'inventado' },
  ] }), dados);
  assert.ok(avisosDe(r, 'AVISO').some((t) => /X1: Yeet não foi aplicado/.test(t)));
  assert.ok(avisosDe(r, 'ERRO').some((t) => /Z1: perk de compra desconhecido/.test(t)));
});

// ---------------------------------------------------------------------------
// Defense Rebates

test('Defense Rebates: cada pessoa dá até 40% de uma compra, soma no máximo o preço do tier dela, e volta igual na importação', () => {
  const cp = (nome, tier, extra) => ({ nome, obra: 'Obra', tier, entrada: 'compra', papel: 'companion', estado: 'no séquito', ...(extra || {}) });
  // Body Defense: 15 + 15 (x2 = 30), exige Body Tune-Up (10)
  const e = base({
    emprestimo: 400,
    origem: { id: 'origens/possess', escolha: 'Exemplo, tier 3' }, // contractor tier 3 = 5
    companions: [cp('Ana', 5), cp('Bia', 4, { perk: 'yeet' })], // Ana 20; Bia 10 - 4 (Yeet) = 6
    compras: [
      { id: 'outros-perks/body-tune-up' },
      { id: 'defenses/body-defense', quantidade: 2, rebates: ['Ana', 'Bia', 'contractor'] },
    ],
  });
  const r = calcular(e, dados);
  const l = achar(r, 'Body Defense');
  // teto por pessoa: 40% de 15 = 6. Ana 6, Bia 6, contractor 5 = 17
  assert.equal(l.lista, 30);
  assert.equal(l.custo, 13);
  const t1 = exportarTexto(e, dados);
  assert.match(t1, /desconto 6 \(rebate: Ana\) \| desconto 6 \(rebate: Bia\) \| desconto 5 \(rebate: contractor\)/);
  const { estado } = importarTexto(t1, dados);
  assert.equal(exportarTexto(estado, dados), t1);
});

test('Defense Rebates: o que a pessoa já deu numa Defense sai do que ela dá na próxima, e Defense Rebates Disabled desliga', () => {
  const ana = { nome: 'Ana', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' }; // 5
  const compras = [
    { id: 'outros-perks/body-tune-up' },
    { id: 'defenses/body-defense', rebates: ['Ana'] },
    { id: 'defenses/environmental-defense', rebates: ['Ana'] },
  ];
  const r = calcular(base({ emprestimo: 400, companions: [ana], compras }), dados);
  const d1 = achar(r, 'Body Defense').lista - achar(r, 'Body Defense').custo;
  const d2 = achar(r, 'Environmental Defense').lista - achar(r, 'Environmental Defense').custo;
  assert.equal(d1 + d2, 5);
  const off = calcular(base({ emprestimo: 400, companions: [ana], compras, intensity: ['intensity/hardcore', 'intensity/defense-rebates-disabled'] }), dados);
  assert.equal(achar(off, 'Body Defense').custo, achar(off, 'Body Defense').lista);
  assert.ok(!avisosDe(off, 'AVISO').some((t) => /Defense Rebates Disabled/.test(t)), 'sem aviso: os marcados só ficam guardados');
});

test('Power Swap: preço do tier novo menos o antigo, +20% no séquito, devolução só para quem foi comprado', async () => {
  const { custoPowerSwap } = await import('../fonte/motor.js');
  const eco = dados.economia;
  const v = (de, para, situacao) => custoPowerSwap(eco, { de, para, situacao }).creditos;
  // Tabela do documento
  assert.equal(v(4, 10, 'nova'), 990);
  assert.equal(v(5, 5, 'nova'), 0);
  assert.equal(v(6, 2, 'nova'), -48);
  assert.equal(v(4, 10, 'comprada'), 992);
  assert.equal(v(5, 5, 'comprada'), 4);
  assert.equal(v(6, 2, 'comprada'), -38);
  assert.equal(v(4, 10, 'outra'), 992);
  assert.equal(v(5, 5, 'outra'), 4);
  assert.equal(v(6, 2, 'outra'), 0);
  // Tier imaginário: a mesma conta, com IMG (X = 2 IMG, Y = 5 IMG) separado dos créditos.
  const x = custoPowerSwap(eco, { de: 4, para: 'X', situacao: 'nova' });
  assert.deepEqual([x.ok, x.creditos, x.img], [true, -10, 2]);
  const x2 = custoPowerSwap(eco, { de: 'X', para: 'Y', situacao: 'comprada' });
  assert.deepEqual([x2.creditos, x2.img], [400, 3]); // 20% de 2 IMG = 0,4 IMG = 400 créditos
  const x3 = custoPowerSwap(eco, { de: 10, para: 'X', situacao: 'outra' });
  assert.deepEqual([x3.creditos, x3.img], [0, 2]);
});

test('Power Swap na build: custo calculado, devolução no saldo, campo swap no texto e volta na importação', async () => {
  const { calcular, estadoVazio } = await import('../fonte/motor.js');
  const { renderizar, importarEConferir } = await import('../fonte/texto.js');
  const d = dados;
  const e = estadoVazio();
  e.mundo = 'Mundo';
  e.dr = 3;
  e.compras = [{ id: 'outros-perks/power-swap', escolha: 'Poder de Fulana (T2)', swap: { de: 6, para: 2, situacao: 'nova' } }];
  const r = calcular(e, d);
  const l = r.blocos.find((b) => b.categoria === 'outros-perks').linhas[0];
  assert.equal(l.custo, -48);
  assert.ok(!r.avisos.some((a) => /Power Swap/.test(a.texto) && a.etiqueta === 'NÃO IMPLEMENTADA'));
  const txt = renderizar(r, d);
  assert.match(txt, /- Power Swap \[Poder de Fulana \(T2\)\] \| pessoa contractor \| swap 6>2 nova \| custo -48/);
  const volta = importarEConferir(txt, d);
  assert.deepEqual(volta.estado.compras[0].swap, { de: 6, para: 2, situacao: 'nova' });
  const sem = calcular(Object.assign(estadoVazio(), { compras: [{ id: 'outros-perks/power-swap' }] }), d);
  assert.ok(sem.avisos.some((a) => a.etiqueta === 'AVISO' && /Power Swap: informe o tier antigo e o tier novo/.test(a.texto)));
});

test('divisão de Payment: os exemplos do documento (tier 8, Intensity 5) e figurante limitado a 5%', async () => {
  const { pagamento } = await import('../fonte/motor.js');
  const eco = dados.economia;
  const par = (p) => [pagamento(eco, 'captura', 8, 5, false, p).creditos, pagamento(eco, 'venda', 8, 5, false, p).creditos];
  assert.deepEqual(par(1), [160, 0]);
  assert.deepEqual(par(0.75), [120, 40]);
  assert.deepEqual(par(0.5), [80, 80]);
  assert.deepEqual(par(0.25), [40, 120]);
  assert.deepEqual(par(0), [0, 160]);
  assert.deepEqual(par(null), [40, 120]);
  assert.equal(pagamento(eco, 'captura', 8, 5, true, 1).creditos, 10);
  assert.equal(pagamento(eco, 'venda', 8, 5, true, 0).creditos, 0);
});

test('com 0%/100% marcada, a companion capturada recebe tudo na venda e a build não pede valor à mão', async () => {
  const { calcular, estadoVazio } = await import('../fonte/motor.js');
  const e = estadoVazio();
  e.mundo = 'M'; e.dr = 3;
  e.intensity = ['intensity/0-100'];
  e.companions = [{ nome: 'C', obra: 'O', tier: 8, entrada: 'captura', papel: 'companion', estado: 'vendida' }];
  const r = calcular(e, dados);
  const l = r.blocos.find((b) => b.categoria === 'companions').linhas[0];
  assert.equal(r.resumo.intensity, 2);
  assert.equal(l.ganho, 0);
  assert.equal(l.venda, Math.floor(200 * 0.16 * 2));
  assert.ok(!r.avisos.some((a) => /Divisão entre captura e venda/.test(a.texto)));
});

test('divisão de Payment também nos tiers imaginários: o total de captura e venda é o da tabela, e o +1 IMG da venda fica fora', async () => {
  const { pagamento } = await import('../fonte/motor.js');
  const eco = dados.economia;
  const cred = (v) => v.creditos + v.img * 1000;
  for (const tier of ['X', 'Y', 'Z']) {
    for (let it = 0; it <= 10; it++) {
      const tabela = cred(pagamento(eco, 'captura', tier, it, false, null)) + cred(pagamento(eco, 'venda', tier, it, false, null));
      for (const p of [1, 0.75, 0.5, 0]) {
        const cap = pagamento(eco, 'captura', tier, it, false, p);
        const ven = pagamento(eco, 'venda', tier, it, false, p);
        assert.equal(cred(cap) + cred(ven), tabela, tier + ' intensity ' + it + ' divisão ' + p);
        assert.ok(cap.creditos < 1000 && ven.creditos < 1000, 'cada 1000 créditos vira 1 IMG');
      }
    }
  }
  // Tier Z, Intensity 3, 0%/100% (a build do Marcos com The Serpent): nada na captura, tudo na venda.
  assert.deepEqual(pagamento(eco, 'captura', 'Z', 3, false, 0), { creditos: 0, img: 0 });
  assert.deepEqual(pagamento(eco, 'venda', 'Z', 3, false, 0), { creditos: 800, img: 5 });
  // Pela tabela (25%/75%): 200 + 1 IMG na captura e 600 + 4 IMG na venda; o total é o mesmo.
  assert.deepEqual(pagamento(eco, 'captura', 'Z', 3, false, null), { creditos: 200, img: 1 });
  assert.deepEqual(pagamento(eco, 'venda', 'Z', 3, false, null), { creditos: 600, img: 4 });
  // 100%/0%: a venda só leva o +1 IMG, que a divisão não toca.
  assert.deepEqual(pagamento(eco, 'venda', 'Y', 3, false, 1), { creditos: 0, img: 1 });
  // Figurante: captura limitada a 5% do preço (Y: 250), sem venda.
  assert.deepEqual(pagamento(eco, 'captura', 'Y', 10, true, 1), { creditos: 250, img: 0 });
  assert.deepEqual(pagamento(eco, 'venda', 'Y', 10, true, 0), { creditos: 0, img: 0 });
});

test('tier imaginário com outra divisão de Payment não gera mais aviso', async () => {
  const { calcular, estadoVazio } = await import('../fonte/motor.js');
  const e = estadoVazio();
  e.mundo = 'M'; e.dr = 3;
  e.intensity = ['intensity/0-100'];
  e.companions = [{ nome: 'The Serpent', obra: 'O', tier: 'Z', entrada: 'captura', papel: 'companion', estado: 'vendida' }];
  const r = calcular(e, dados);
  const l = r.blocos.find((b) => b.categoria === 'companions').linhas[0];
  assert.equal(l.ganho, 0);
  assert.equal(l.ganhoImg, 0);
  assert.ok(!r.avisos.some((a) => /divisão de Payment/.test(a.texto)));
});
