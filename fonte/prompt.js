// Prompt pronto: um texto só, para colar numa conversa nova com a LLM que vai narrar a história.
// Leva as instruções de como começar, o Contrato com a Company (dados/documento/contrato.md), o que cada opção comprada faz
// (a explicação completa em português, ou o resumo curto), as companions, o estado inicial e o texto wcb/1 da build.
// Sai sempre em português, como a referência de onde vêm as explicações.
import { BLOCOS } from './motor.js';
import { renderizar } from './texto.js';

const INSTRUCOES = [
  'Você vai narrar um roleplay comigo. O meu personagem é um contractor do Waifu Catalog (Main Sourcebook), e a build dele está abaixo, montada e conferida no Waifu Catalog Builder.',
  '',
  '## Como começar',
  '',
  '1. Leia este prompt inteiro antes de escrever. Tudo o que é do Waifu Catalog está aqui: você não precisa, e não deve, completar nada de memória. O Catalog tem várias versões, e a que vale é a deste prompt.',
  '2. Antes da primeira cena, mostre a leitura da build: mundo, DR, Intensity e cláusulas, budget, empréstimo e saldo, origem, binding, poderes e companions com tier. Uma linha por opção dizendo o que ela faz, e uma por companion dizendo o que o tier dela permite.',
  '3. Mostre também cada linha de "Avisos" da build ([ERRO], [AVISO], [NÃO IMPLEMENTADA]) e pergunte o que fazer com ela. Não conserte nada em silêncio.',
  '4. Pergunte só o que a build não diz: nome, idade, aparência e jeito do meu personagem; a forma do Smart Device; em que ponto da vida de contractor a história abre; o tom; a cena inicial. Se eu mandar você decidir, decida e me mostre.',
  '5. Espere o meu ok antes de abrir a primeira cena.',
  '',
  '## Regras que valem a história inteira',
  '',
  '- Os números da build mandam: custo, saldo, tier e Intensity são os da build e os que eu informar depois. Não recalcule com preços de memória.',
  '- Cada poder comprado é exatamente o que está descrito em "Poderes comprados", com os limites de lá. Opção que não foi comprada não existe para o meu personagem.',
  '- Cada companion tem o tier da build, e o tier é o teto do que ela faz. A escala está em "O Contrato com a Company".',
  '- O mundo é seu: você conhece o cânone, pesquisa e decide jogando. Este prompt só traz o que a build ou eu mudamos no mundo. Não decida de antemão como o mundo reage ao meu personagem, quem vigia a chegada dele ou o que acontece "se alguém tentar"; isso aparece quando a cena pedir.',
  '- O meu personagem é meu: em Possess e Substitute, o corpo é o da obra, mas quem está nele é o personagem que eu montei.',
].join('\n');

function linhasDe(r, categoria) {
  const b = r.blocos.find((x) => x.categoria === categoria);
  return b ? b.linhas : [];
}

function cabecalhoDaLinha(l) {
  let s = l.nome;
  if (l.escolha && l.escolha.length) s += ' [' + l.escolha.join(', ') + ']';
  if (l.quantidade > 1) s += ' x' + l.quantidade;
  if (l.gratisDe) s += ' (grátis, veio com ' + l.gratisDe + ')';
  return s;
}

function descricao(op, dados, completo) {
  const tx = dados.documento && dados.documento.pt && dados.documento.pt.textos ? dados.documento.pt.textos[op.id] : '';
  if (completo && tx) return tx.trim();
  return op.resumo ? '- ' + op.resumo : '';
}

function valorIntensityNoPrompt(op) {
  return (op.efeitos || []).filter((e) => e.tipo === 'intensity').reduce((a, e) => a + e.valor, 0);
}

const sinalDoPrompt = (n) => (n >= 0 ? '+' + n : String(n));

// opcoes: { completo: true } traz a explicação completa de cada opção; false, o resumo curto.
export function gerarPrompt(r, dados, opcoes = {}) {
  const completo = opcoes.completo !== false;
  const rs = r.resumo;
  const c = r.conferencia;
  const out = [];
  out.push('# Roleplay com o Waifu Catalog' + (rs.contractor ? ': ' + rs.contractor : '') + (rs.mundo ? ' em ' + rs.mundo : ''));
  out.push('');
  out.push(INSTRUCOES);
  out.push('');

  const contrato = dados.documento && dados.documento.contrato;
  if (contrato) {
    out.push(contrato.trim());
    out.push('');
  }

  // Cláusulas de Intensity
  out.push('## Cláusulas de Intensity');
  out.push('');
  out.push('Regras permanentes do contrato do meu personagem, escolhidas na criação. Intensity ' + rs.intensity + ' (1 mais a soma das cláusulas: ' + sinalDoPrompt(r.intensity.soma) + ').');
  out.push('');
  if (!r.intensity.linhas.length) out.push('- Nenhuma cláusula marcada: valem as opções padrão.');
  for (const l of r.intensity.linhas) {
    out.push('### ' + l.nome + ' (Intensity ' + sinalDoPrompt(valorIntensityNoPrompt(l.op)) + ')');
    out.push('');
    out.push(descricao(l.op, dados, completo));
    out.push('');
  }

  // Origem
  const origem = linhasDe(r, 'origens')[0];
  out.push('## Origem');
  out.push('');
  if (origem) {
    out.push('### ' + cabecalhoDaLinha(origem));
    out.push('');
    out.push(descricao(origem.op, dados, completo));
  } else {
    out.push('- Nenhuma origem escolhida na build.');
  }
  out.push('');

  // Poderes comprados
  out.push('## Poderes comprados');
  out.push('');
  out.push('Tudo o que o meu personagem tem do catálogo, com o que faz e o limite. O que veio de graça com outra compra está marcado.');
  out.push('');
  let algum = false;
  for (const b of BLOCOS) {
    if (b.categoria === 'intensity' || b.categoria === 'origens') continue;
    const ls = linhasDe(r, b.categoria);
    if (!ls.length) continue;
    algum = true;
    out.push('### ' + b.titulo);
    out.push('');
    for (const l of ls) {
      out.push('#### ' + cabecalhoDaLinha(l));
      out.push('');
      out.push(descricao(l.op, dados, completo));
      out.push('');
    }
  }
  if (!algum) {
    out.push('- Nenhum poder comprado além da origem.');
    out.push('');
  }

  // Companions
  out.push('## Companions');
  out.push('');
  const cps = linhasDe(r, 'companions');
  if (!cps.length) out.push('- Nenhuma companion na build.');
  const entrada = { compra: 'comprada (clone fabricado sob encomenda)', captura: 'capturada', gratis: 'veio de graça', origem: 'veio com a origem', yeet: 'solta por Yeet, ainda não capturada' };
  const perks = { yeet: 'Yeet', 'slightly-used': 'Slightly Used', yoink: 'Yoink', 'yoink-gratis': 'Yoink' };
  for (const l of cps) {
    const partes = [l.nome + (l.obra && l.obra !== '-' ? ' (' + l.obra + ')' : ''), 'tier ' + l.tier, entrada[l.entrada] || l.entrada, l.papel + (l.de ? ' de ' + l.de : '')];
    if (l.perk) partes.push('com ' + (perks[l.perk] || l.perk));
    partes.push(l.estado === 'vendida' ? 'já vendida à Company' : 'no séquito');
    out.push('- ' + partes.join(', ') + '.');
  }
  out.push('');

  // Estado inicial
  out.push('## Estado inicial do Contrato');
  out.push('');
  out.push('[Contrato]');
  out.push('Mundo de partida: ' + (rs.mundo || 'a definir') + (rs.condicao ? ' [' + rs.condicao + ']' : '') + ', DR ' + rs.dr + '. Intensity ' + rs.intensity + '.');
  out.push('Budget inicial: ' + c.budgetInicial + '. Gasto: ' + (c.gastos - c.ganhos) + '. Saldo: ' + c.saldoFinal + ' créditos.');
  if (c.img && (c.img.gastos > 0 || c.img.ganhos > 0)) out.push('IMG: saldo ' + c.img.saldo + '.');
  out.push('Empréstimo: ' + c.emprestimo + ' (limite ' + (rs.limiteEmprestimo == null ? 0 : rs.limiteEmprestimo) + ').' + (c.saldoFinal < 0 ? ' Dívida: sim.' : ' Dívida: não.'));
  if (origem) out.push('Origem: ' + cabecalhoDaLinha(origem) + '.');
  out.push('');

  // Build exportada
  out.push('## Build exportada pelo Builder (formato wcb/1)');
  out.push('');
  out.push('É a fonte dos números acima. Os avisos no fim dela são para você mostrar na leitura da build.');
  out.push('');
  out.push('```text');
  out.push(renderizar(r, dados).trimEnd());
  out.push('```');
  return out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}
