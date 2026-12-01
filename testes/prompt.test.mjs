import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { renderizar } from '../fonte/texto.js';
import { gerarPrompt } from '../fonte/prompt.js';

const dados = carregarDados();

function build() {
  const e = estadoVazio();
  e.contractor = 'Kael';
  e.mundo = 'Mundo Exemplo';
  e.dr = 3;
  e.emprestimo = 50;
  e.intensity = ['intensity/snail-mail'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [{ id: 'bindings/mystic-tattoo' }, { id: 'talents/athletic-talent' }];
  e.companions = [{ nome: 'Hoshi', obra: 'Obra Exemplo', tier: 4, entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'yeet' }];
  return calcular(e, dados);
}

test('o prompt leva instruções, Contrato, cláusulas, poderes com a explicação completa, companions, estado e o texto wcb/1', () => {
  const r = build();
  const p = gerarPrompt(r, dados);
  assert.match(p, /^# Roleplay com o Waifu Catalog: Kael em Mundo Exemplo/);
  assert.match(p, /## Como começar/);
  assert.match(p, /## O Contrato com a Company/);
  assert.match(p, /### Snail Mail \(Intensity \+3\)/);
  assert.ok(p.includes(dados.documento.pt.textos['intensity/snail-mail'].trim()));
  assert.match(p, /#### Mystic Tattoo\n/);
  assert.match(p, /#### Aesthetic Talent \(grátis, veio com Mystic Tattoo\)/);
  assert.ok(p.includes(dados.documento.pt.textos['bindings/mystic-tattoo'].trim()));
  assert.match(p, /- Hoshi \(Obra Exemplo\), tier 4, comprada \(clone fabricado sob encomenda\), companion, com Yeet, no séquito\./);
  assert.match(p, /Saldo: -?\d+ créditos/);
  assert.ok(p.includes(renderizar(r, dados).trimEnd()));
  assert.ok(!/Consulta ao repositório|Kiro/.test(p), 'o prompt público não cita o repositório privado');
});

test('com completo: false, o prompt usa os resumos curtos e fica menor', () => {
  const r = build();
  const curto = gerarPrompt(r, dados, { completo: false });
  assert.ok(curto.includes('- ' + dados.categorias.bindings.opcoes.find((o) => o.id === 'bindings/mystic-tattoo').resumo));
  assert.ok(curto.length < gerarPrompt(r, dados).length);
});
