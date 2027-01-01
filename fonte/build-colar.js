// Build para colar: o texto curto da build, no mesmo jeito do export do Waifu Catalog Interactive
// (corrigido pelo WaifuCatalogBuildFix). Uma seção por categoria, uma linha por compra, com o custo
// e o saldo corrido entre colchetes. É o texto que vai para a conversa com a LLM.
// Os nomes de opção são os do documento (em inglês), como no Interactive.

import { rotuloTierGanho, rotuloDeTiers } from './motor.js';
import { linhasDaCasaColar } from './casa.js';

const SECAO = {
  origens: 'Origin',
  heritages: 'Heritage',
  bindings: 'Bindings',
  lures: 'Lures',
  'outros-controles': 'Other Controls',
  'sanctuaries-e-strongholds': 'Sanctuaries & Strongholds',
  talents: 'Talents',
  defenses: 'Defenses',
  'outros-perks': 'Other Perks',
  'servicos-e-missoes': 'Company Services',
  companions: 'Companions',
  'waifu-perks': 'Waifu Perks',
  missoes: 'Mission Rewards',
  'batalhas-pvp': 'PvP Rewards',
  emprestimos: 'Loans',
  ajustes: 'Specific credit modifiers',
  recompras: 'Intensity Buybacks',
};

const ENTRADA = { compra: 'buy', captura: 'capture', andamento: 'capture in progress', gratis: 'free', origem: 'origin', yeet: 'yeeted', drx: 'Danger Rating X Walk-In partner' };
const PERK = { yeet: 'Yeet', 'slightly-used': 'Slightly Used', yoink: 'Yoink', 'yoink-gratis': 'Yoink (free)' };

// Com o site em inglês, o que vem do motor em português (motivos dos descontos, avisos, valores de escolha dos
// dados) passa pelas traduções da interface, que gerarBuildColar recebe em `opcoes`. Em português fica como está.
const SEM_TRADUCAO = { en: false, tm: (x) => x, exato: (x) => x };
let TR = SEM_TRADUCAO;
const ETIQUETA_EN = { ERRO: 'ERROR', AVISO: 'WARNING', 'NÃO CONFIRMADO': 'UNCONFIRMED', 'NÃO IMPLEMENTADA': 'NOT IMPLEMENTED' };
const PAPEL_EN = { figurante: 'extra' };
const papelColar = (p) => (TR.en && PAPEL_EN[p]) || p;
const escolhaColar = (x) => String(x).split(', ').map((v) => TR.exato(v)).join(', ');
// Escolhas livres (Primal Element, Domain, Material...): "(Primal Element: Fire; Dragon form: serpente prateada)" na
// linha da opção, e uma linha recuada para cada uma embaixo da origem ("  Faction or species: Elf").
const camposColar = (l) => (l.campos && l.campos.length ? ' (' + l.campos.map((c) => c.texto + ': ' + c.valor).join('; ') + ')' : '');
const camposRecuadosColar = (cs) => (cs || []).map((c) => '\n  ' + c.texto + ': ' + c.valor).join('');

const comSinalColar = (n) => (n > 0 ? '+' + n : String(n));

// Custo como no Interactive: "free", "-25", ou "-10 -2 IMG".
function custoColar(l) {
  const partes = [];
  if (l.custo > 0) partes.push('-' + l.custo);
  if ((l.custoImg || 0) > 0) partes.push('-' + l.custoImg + ' IMG');
  return partes.length ? partes.join(' ') : 'free';
}

function descontosColar(l) {
  const ds = (l.descontos || []).map((d) => TR.tm(d.motivo) + ' -' + d.valor).concat((l.acrescimos || []).map((d) => TR.tm(d.motivo) + ' +' + d.valor));
  if (!ds.length) return '';
  return ' (list ' + l.lista + '; ' + ds.join('; ') + ')';
}

// "Missão: X" (gratis-de das recompensas de missão) vira "Mission: X" no texto em inglês; "PvP: X" de uma luta com
// nome automático vira o tipo da luta em inglês ("PvP: Arranged match vs Kai").
let LUTAS_COLAR = new Map(); // nome da luta -> linha do diário de PvP, preenchido por gerarBuildColar
function deColar(de) {
  const s = String(de);
  if (s.startsWith('PvP: ')) {
    const l = LUTAS_COLAR.get(s.slice(5));
    if (l) return 'PvP: ' + rotuloDaLutaColar(l);
  }
  return s.replace(/(^|\()Missão: /g, '$1Mission: ');
}

// Itens da recompensa de uma missão, em inglês.
function itensDeMissaoColar(l) {
  return (l.itens || []).map((it) => {
    const nome = it.tipo === 'companion' ? it.nome + '(' + tierGanhoColar(it) + ')' + (it.obra ? ' from ' + it.obra : '') : it.nome + (it.escolha ? ': ' + escolhaColar(it.escolha) : '');
    return it.recusado ? nome + ' refused for +' + it.valor + (it.valorImg ? ' +' + it.valorImg + ' IMG' : '') : nome;
  });
}

// Luta do diário de PvP, em inglês. As anotações do autor ficam de fora (só no texto de salvar).
const TIPO_PVP = { invadido: 'Invasion of your world', invasao: 'Invasion', 'contra-invasao': 'Counter-invasion', aliado: 'Call to arms', arranjada: 'Arranged match', duelo: 'Duel', outro: 'Encounter' };
const RESULTADO_PVP = { vitoria: 'won', derrota: 'lost', andamento: 'ongoing' };
// Nomes que o Builder dá sozinho a uma luta sem nome (os rótulos dos tipos, em português ou inglês, de agora e de antes).
const NOMES_AUTOMATICOS_PVP = new Set([
  'invasão sofrida', 'invasão (você foi invadido)', 'invasão (você invadiu)', 'contra-invasão', 'contra-invasão (você invadiu de volta)',
  'chamado de ajuda (white eye orb)', 'chamado de ajuda (você ajudou quem foi invadido)', 'arranged pvp (partida)', 'arranged pvp (partida pelo app)',
  'duelo (blue eye orb)', 'duelo (desafio com o blue eye orb)', 'encontro ou outro', 'encontro ou outro (clube, troca, encontro por acaso)',
  'defesa', 'invasão', 'chamado de ajuda', 'ajuda', 'arranged pvp', 'duelo', 'encontro',
  'invaded', 'invasion (you invaded)', 'invasion (you were invaded)', 'counter-invasion', 'counter-invasion (you invaded back)', 'call to arms (white eye orb)',
  'call to arms (you helped someone invaded)', 'arranged pvp (match)', 'arranged pvp (match through the app)', 'duel (blue eye orb)',
  'duel (challenge with the blue eye orb)', 'encounter or other', 'encounter or other (club, trade, chance meeting)', 'defence', 'invasion', 'call to arms', 'help', 'duel', 'encounter',
]);
export function nomeAutomaticoDeLuta(nome) {
  const base = String(nome || '').trim().toLowerCase().replace(/\s+\d+$/, '').replace(/\s+(?:—|-|contra|vs|against|ajudando|helping|a|com|with|by|to)\s+.*$/, '').trim();
  return NOMES_AUTOMATICOS_PVP.has(base);
}
// Como a luta aparece em inglês: o nome que o autor deu, ou o tipo da luta (e o adversário) se o nome é automático.
function tipoDaLutaColar(l) {
  return (TIPO_PVP[l.tipoBatalha] || l.tipoBatalha) + (l.oponente ? (l.tipoBatalha === 'aliado' ? ' helping ' : l.tipoBatalha === 'invadido' ? ' by ' : ' vs ') + l.oponente : '');
}
function rotuloDaLutaColar(l) {
  return nomeAutomaticoDeLuta(l.nome) ? tipoDaLutaColar(l) : l.nome;
}
// Cada luta é um bloco curto: a linha de cima com o número, a luta, o resultado e o saldo, e embaixo, recuadas, uma
// linha para cada coisa (onde, créditos, clone ou captura, quem foi levado, outros prêmios). Uma linha em branco
// separa uma luta da outra, para não virar um bloco só com muitas lutas.
// "T9", ou "T9 → T10" quando a história mudou o tier com que a companion veio da missão ou da luta; o tier atual de
// Pessoas e tags entra no fim ("T1 → T5").
function tierGanhoColar(it) {
  return rotuloTierGanho(it);
}

function linhasBatalhaPvpColar(l, n) {
  const arranjada = l.tipoBatalha === 'arranjada' || l.tipoBatalha === 'duelo';
  const quem = tipoDaLutaColar(l);
  const titulo = nomeAutomaticoDeLuta(l.nome) ? quem : l.nome + ' (' + quem + ')';
  const out = ['#' + n + ' ' + titulo + ': ' + RESULTADO_PVP[l.resultado] + ' [' + l.saldo + ']'];
  const onde = [l.local, l.estilo ? l.estilo.replace(/-/g, ' ') : ''].filter(Boolean);
  if (onde.length) out.push('  ' + (l.local ? 'World: ' : 'Mode: ') + (l.local && l.estilo ? l.local + ' (' + onde[1] + ')' : onde[0]));
  const dinheiro = [l.ganho ? '+' + l.ganho + ' prize' : '', l.aposta ? '-' + l.aposta + ' wager' : ''].filter(Boolean);
  if (dinheiro.length) out.push('  Credits: ' + dinheiro.join(', '));
  if (l.resultado === 'vitoria') {
    for (const it of l.itens || []) {
      if (it.tipo === 'perk') out.push('  Heritage: ' + it.nome);
      else out.push('  ' + (arranjada ? 'Clone' : l.tipoBatalha === 'outro' ? 'Joined' : 'Captured') + ': ' + it.nome + '(' + tierGanhoColar(it) + ')' + (it.obra ? ' from ' + it.obra : ''));
    }
  }
  if (l.resultado === 'derrota' && (l.perdas || []).length) out.push('  Taken from you: ' + l.perdas.join(', '));
  if (l.outras) out.push('  Other: ' + l.outras);
  return out;
}

// Origens, todas no mesmo molde (o do par do DR X), com quem é a origem na frente:
//   You as Gray Fullbuster (Possess) of T6 from Fairy Tail
//   Ana as Reimu Hakurei (Substitute) of T5 from Touhou Project
//   Gawr Gura (Walk-In) of T6 from Hololive        (no Walk-In a pessoa é o próprio personagem: sem "as")
//   You (Drop-In)
//   Ana (Extra, Copper-star) of T4
// quem é o nome do contractor, do parceiro ou do membro (sem nome: "You" e "Your SO"). Possess e Substitute sem nome ou
// sem tier não fecham o formato e devolvem null. A importação lê também o formato antigo ("Walked-In as ...",
// "Dropped-In", "Ana: Dropped-In").
const TIPO_DE_ORIGEM = { 'origens/possess': 'Possess', 'origens/substitute': 'Substitute', 'origens/walk-in': 'Walk-In', 'origens/drop-in': 'Drop-In', 'origens/extra': 'Extra' };

function origemNoFormatoInteractive(id, quem, escolha, obra) {
  const tipo = TIPO_DE_ORIGEM[id];
  if (!tipo) return null;
  const de = obra ? ' from ' + obra : '';
  if (tipo === 'Drop-In') return quem + ' (Drop-In)';
  if (tipo === 'Extra') {
    // O nível do personagem comum e o tier dele: "Copper-star (tier 4)" vira "(Extra, Copper-star) of T4".
    const v = String(TR.exato(String(escolha || '').trim()) || '').trim();
    const mx = /^(.*?)\s*\(tier\s+([0-9]+)\)\s*$/i.exec(v);
    if (mx && mx[1].trim()) return quem + ' (Extra, ' + mx[1].trim() + ') of T' + mx[2];
    return quem + ' (Extra' + (v ? ', ' + v : '') + ')';
  }
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  if (tipo === 'Walk-In') {
    if (m && m[1].trim()) return m[1].trim() + ' (Walk-In) of T' + m[2].toUpperCase() + de;
    const personagem = String(escolha || '').trim();
    return personagem ? personagem + ' (Walk-In)' + de : quem + ' (Walk-In)';
  }
  if (!m || !m[1].trim()) return null;
  return quem + ' as ' + m[1].trim() + ' (' + tipo + ') of T' + m[2].toUpperCase() + de;
}

function linhaOrigemColar(l, rs) {
  const parceiro = l.categoria === 'origens-parceiro';
  const nome = parceiro ? l.parceiro : rs.contractor;
  const s = origemNoFormatoInteractive(l.op && l.op.id, nome || (parceiro ? 'Your SO' : 'You'), (l.escolha || []).join(', '), l.obra);
  if (!s) return null;
  if (l.custo < 0) return s + ' +' + -l.custo + ' refund [' + l.saldo + ']' + camposRecuadosColar(l.campos);
  const custo = l.op && l.op.id === 'origens/walk-in' && !(l.custo > 0) && !(l.custoImg > 0) ? '-0' : custoColar(l);
  return s + ' ' + custo + descontosColar(l) + ' [' + l.saldo + ']' + camposRecuadosColar(l.campos);
}

// Compra e cópias grátis da mesma opção numa linha só: "Body Defense x2 -15 (1 free from IT’S ALIVE) [213]". As
// cópias grátis saem do livro como linhas à parte; aqui elas entram na linha da compra, que já tem o saldo certo
// (cópia grátis não mexe no saldo).
function linhaCompraComGratisColar(l, gratis, rs) {
  const q = (l.quantidade || 1) + gratis.reduce((n, g) => n + (g.quantidade || 1), 0);
  const porDe = new Map();
  for (const g of gratis) { const de = deColar(g.gratisDe); porDe.set(de, (porDe.get(de) || 0) + (g.quantidade || 1)); }
  const livres = [...porDe].map(([de, n]) => n + ' free from ' + de).join(', ');
  const base = linhaOpcaoColar({ ...l, quantidade: q, descontos: [], acrescimos: [] }, rs).replace(/ \[[^\]]*\]$/, '');
  const desc = descontosColar(l);
  return base + ' (' + livres + (desc ? '; ' + desc.slice(2, -1) : '') + ') [' + l.saldo + ']';
}

function linhaOpcaoColar(l, rs) {
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && rs) {
    const s = linhaOrigemColar(l, rs);
    if (s) return s;
  }
  let s = l.nome;
  if (l.escolha && l.escolha.length) s += ': ' + l.escolha.map((x) => TR.exato(x)).join(', ');
  s += camposColar(l);
  // Template Stacking: para quem é o template ("Template Stacking I: Saiyan (for Ana)").
  if (l.pessoa) s += ' (for ' + (l.pessoa === 'contractor' ? (rs && (rs.contractorQuem || rs.contractor)) || 'you' : l.pessoa === 'parceiro' ? 'your SO' : l.pessoa) + ')';
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && l.obra) s += ' from ' + l.obra;
  if (l.swap) s += ' (T' + l.swap.de + ' → T' + l.swap.para + (l.swapDaParceiraDrx ? ', DRX start partner, free' : l.swap.situacao === 'comprada' ? ', already in retinue' : l.swap.situacao === 'outra' ? ', not bought' : '') + ')';
  if (l.quantidade > 1) s += ' x' + l.quantidade;
  // Devolução (Power Swap que baixa o tier): pode vir junto com um custo em IMG (poder de tier X, Y ou Z).
  if (l.custo < 0) return s + ((l.custoImg || 0) > 0 ? ' -' + l.custoImg + ' IMG,' : '') + ' +' + -l.custo + ' refund [' + l.saldo + ']';
  if ((l.custoImg || 0) < 0) return s + (l.custo > 0 ? ' -' + l.custo + ',' : '') + ' +' + -l.custoImg + ' IMG refund [' + l.saldo + ']';
  if (l.gratisDe) return s + ' free (from ' + deColar(l.gratisDe) + ') [' + l.saldo + ']';
  // Talent Sharing de um Talent que outra compra já compartilha de graça: reembolso total.
  if (l.reembolsoTotal) return s + ' refunded in full (already shared for free by ' + deColar(l.reembolsoTotal) + ') [' + l.saldo + ']';
  return s + ' ' + custoColar(l) + descontosColar(l) + ' [' + l.saldo + ']';
}

// "4 years 6 months", "1 year", "6 months": 12 meses de contrato de 30 dias = 1 ano.
const numeroEn = (n) => Number(n).toLocaleString('en-US');
function tempoColar(meses) {
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  return [anos ? numeroEn(anos) + ' year' + (anos === 1 ? '' : 's') : '', resto ? resto + ' month' + (resto === 1 ? '' : 's') : ''].filter(Boolean).join(' ');
}

function salarioColar(sal) {
  return [
    'Contractor Salary: ' + tempoColar(sal.mesesFechados) + ' of contract',
    numeroEn(sal.usdPorMes) + ' USD per month, ' + numeroEn(sal.mesesFechados) + ' month' + (sal.mesesFechados === 1 ? '' : 's') + ' paid = ' + numeroEn(sal.salarioUsd) + ' USD',
    'Capture bonus so far: ' + numeroEn(sal.bonusUsd) + ' USD',
  ];
}

// Marca da companion que veio de graça: de onde ela veio, para não repetir o "free" do valor.
const MARCA_PVP = { clone: 'clone', captura: 'captured', pvp: 'PvP' };
function linhaCompanionColar(l) {
  const marcas = [];
  if (l.entrada !== 'gratis') marcas.push(ENTRADA[l.entrada] || l.entrada);
  else if (l.origemPvp) marcas.push(MARCA_PVP[l.origemPvp] || 'PvP');
  else if (/^Missão: /.test(l.gratisDe || '')) marcas.push('mission reward');
  if (l.papel && l.papel !== 'companion') marcas.push(papelColar(l.papel) + (l.de ? ' of ' + l.de : ''));
  if (l.perk) marcas.push(PERK[l.perk] || l.perk);
  const SITUACAO = { morta: 'Dead', exilada: 'Exile', trocada: 'Traded Away', levada: 'Taken in PvP' };
  if (l.estado === 'vendida') marcas.push('sold');
  else if (SITUACAO[l.estado]) marcas.push(SITUACAO[l.estado]);
  // Tier da build e, quando Pessoas e tags tem outro, o tier atual: "Ana(T1 → T5)". Os valores seguem o primeiro.
  let s = l.nome + '(' + rotuloTierGanho(l) + ')' + (marcas.length ? '[' + marcas.join(', ') + ']' : '');
  if (l.obra && l.obra !== '-') s += ' from ' + l.obra;
  // Com Waifu Perk, como no Interactive e no WaifuCatalogBuildFix: "with Specific Waifu Perk Darkness [T10]".
  if (l.waifuPerks && l.waifuPerks.length) s += ' with Specific Waifu Perk ' + l.waifuPerks.join(', ') + ' [T' + (l.tierFinal != null ? l.tierFinal : l.tier) + ']';
  const valores = [];
  if (l.entrada === 'compra') valores.push(custoColar(l) + descontosColar(l));
  else if (l.gratisDe) valores.push('free (from ' + deColar(l.gratisDe) + ')');
  else if (l.entrada === 'captura') valores.push('+' + l.ganho + (l.ganhoImg > 0 ? ' +' + l.ganhoImg + ' IMG' : ''));
  // Captura em andamento: o valor previsto aparece, mas o saldo entre colchetes não muda até a captura terminar.
  else if (l.entrada === 'andamento') valores.push('(+' + (l.ganhoPrevisto || 0) + (l.ganhoImgPrevisto > 0 ? ' +' + l.ganhoImgPrevisto + ' IMG' : '') + ' when captured)');
  else valores.push('free');
  if (l.estado === 'vendida') valores.push('sold +' + l.venda + (l.vendaImg > 0 ? ' +' + l.vendaImg + ' IMG' : ''));
  return s + ' ' + valores.join(', ') + ' [' + l.saldo + ']';
}

// Waifu Perk no formato do WaifuCatalogBuildFix: "Darkness(T10) [Konjiki no Yami] -950 [saldo]".
function linhaWaifuPerkColar(l) {
  let valor;
  if (l.custo < 0) valor = '+' + -l.custo + ' refund' + (l.custoImg > 0 ? ' -' + l.custoImg + ' IMG' : '');
  else valor = custoColar(l) + (l.semDevolucao ? ' (no refund: not bought with credits)' : '');
  return l.nome + '(T' + (l.para == null ? '?' : l.para) + ') [' + l.companion + '] ' + valor + ' [' + l.saldo + ']';
}

// Waifu Perk da origem, como o Interactive e o WaifuCatalogBuildFix escrevem, logo depois da origem:
// "Waifu Perk Darkness(T10) -950 [saldo]"; a do parceiro leva o nome: "Waifu Perk Darkness(T10) [Konjiki no Yami] -950".
function linhaWaifuPerkDaOrigemColar(l, saldo) {
  let valor;
  if (l.custo < 0) valor = '+' + -l.custo + ' refund' + (l.custoImg > 0 ? ' -' + l.custoImg + ' IMG' : '');
  else valor = custoColar(l) + (l.semDevolucao ? ' (no refund: not bought with credits)' : '');
  return 'Waifu Perk ' + l.nome + '(T' + (l.para == null ? '?' : l.para) + ')' + (l.dono === 'parceiro' ? ' [' + l.companion + ']' : '') + ' ' + valor + ' [' + (saldo == null ? l.saldo : saldo) + ']';
}

// Couple’s Account no formato do WaifuCatalogBuildFix: as duas origens com o preço cheio, uma depois da outra,
// e uma linha que devolve a mais barata ("Couple’s Account: only the more expensive origin is paid (...) +100").
// O motor desconta a mais barata na própria linha; aqui o desconto vira essa linha, e o saldo no fim é o mesmo.
const E_DESCONTO_DO_CASAL = (d) => /^Couple.s Account$/i.test(String(d.motivo || ''));

// Na ordem dos contractors (o botão de troca): com o parceiro como Contractor 1, as linhas dele vêm primeiro, e os
// saldos entre colchetes seguem a ordem impressa.
function origensDoCasalColar(linhasC, linhasP, rs, parceiroPrimeiro) {
  const out = [];
  const todas = linhasC.concat(linhasP);
  if (!todas.length) return out;
  let saldo = todas[0].saldo + (todas[0].custo || 0);
  let devolvido = 0;
  const precos = [];
  const linhaCheia = (l, nomePessoa) => {
    const d = (l.descontos || []).filter(E_DESCONTO_DO_CASAL).reduce((a, x) => a + x.valor, 0);
    devolvido += d;
    saldo -= (l.custo || 0) + d;
    const cheia = { ...l, custo: (l.custo || 0) + d, descontos: (l.descontos || []).filter((x) => !E_DESCONTO_DO_CASAL(x)), saldo };
    precos.push(nomePessoa + ' ' + cheia.custo);
    return linhaOpcaoColar(cheia, rs);
  };
  const imprimir = (ls, nomeDe) => {
    for (const l of ls) {
      if (l.tipo === 'waifuPerk') { saldo -= l.custo || 0; out.push(linhaWaifuPerkDaOrigemColar(l, saldo)); } else out.push(linhaCheia(l, nomeDe(l)));
    }
  };
  const doC = () => imprimir(linhasC, () => rs.contractorQuem || rs.contractor || 'You');
  const doP = () => imprimir(linhasP, (l) => l.parceiro || 'Your SO');
  if (parceiroPrimeiro) { doP(); doC(); } else { doC(); doP(); }
  if (devolvido > 0) out.push('Couple’s Account: only the more expensive origin is paid (' + precos.join(', ') + ') +' + devolvido + ' [' + (saldo + devolvido) + ']');
  return out;
}

// Ordem dos contractors (Contractor 1, 2, 3...) que o motor manda no resumo; sem ela, a natural.
function ordemColar(rs) {
  return Array.isArray(rs.ordemContractors) && rs.ordemContractors.length ? rs.ordemContractors : ['contractor', 'parceiro'];
}
function numeroContractorColar(rs, chave) {
  const i = ordemColar(rs).indexOf(chave);
  return i < 0 ? null : i + 1;
}
function parceiroPrimeiroColar(rs) {
  const o = ordemColar(rs);
  return o.includes('parceiro') && o.indexOf('parceiro') < o.indexOf('contractor');
}

// O par do DR X na seção Origin, de igual para igual com o contractor: entra como Walk-in e não custa nada, então a
// linha vai sem preço e sem saldo ("Scarlet (Walk-In) of TY from Wolf of the Blood Moon").
function linhaParceiraDrxNaOrigem(l) {
  return l.nome + ' (Walk-In) of T' + tierDaParceiraDrx(l) + (l.obra && l.obra !== '-' ? ' from ' + l.obra : '');
}

// "Possess of T7", "Walk-In of T6", "Extra of T4", "Drop-In": a origem de cada contractor no resumo do fim.
function descricaoDaOrigem(id, nomeOrigem, escolha) {
  const m = id === 'origens/extra' ? /\(tier\s+([0-9]+)\)\s*$/i.exec(String(escolha || '')) : /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  return (nomeOrigem || 'origin not set') + (m ? ' of T' + m[m.length - 1].toUpperCase() : '');
}

// Quem é o contractor no resumo do fim: "Nome as Personagem (Obra)", ou só o personagem quando não há nome. No
// Drop-In e no Extra, só o nome: eles não são um personagem. No Walk-In o nome fica aqui (a linha da origem só tem o
// personagem), e a importação o lê de volta.
function pessoaColar(nome, escolha, obra, id) {
  if (id === 'origens/drop-in' || id === 'origens/extra') return nome || 'You';
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  const personagem = (m ? m[1] : String(escolha || '')).trim();
  const quem = personagem ? (nome ? nome + ' as ' + personagem : personagem) : nome || 'You';
  return quem + (obra && personagem ? ' (' + obra + ')' : '');
}

// Tier da companion do contrato do DR X: o de depois do Power Swap ou dos Waifu Perks, quando ela chega a X ou Y assim.
function tierDaParceiraDrx(l) {
  if (l.tierDrx != null) return l.tierDrx;
  if (l.tierFinal != null) return l.tierFinal;
  return l.tier == null ? '?' : l.tier;
}

// O resumo da Couple’s Account no fim, como o BuildFix escreve.
function resumoDoCasalColar(r, rs) {
  const linhasDe = (cat) => (r.blocos.find((b) => b.categoria === cat) || { linhas: [] }).linhas;
  const lc = linhasDe('origens')[0];
  const lp = linhasDe('origens-parceiro')[0];
  const companionDrx = r.blocos.flatMap((b) => b.linhas).find((l) => l.tipo === 'companion' && l.entrada === 'drx');
  const out = ['Couple’s Account (Cooperative) — contractors'];
  const nC = numeroContractorColar(rs, 'contractor') || 1;
  const nP = numeroContractorColar(rs, 'parceiro') || 2;
  const c1 = lc ? pessoaColar(rs.contractor || '', (lc.escolha || []).join(', '), lc.obra, lc.op && lc.op.id) + ' — ' + descricaoDaOrigem(lc.op && lc.op.id, lc.nome, (lc.escolha || []).join(', ')) : (rs.contractor || 'You') + ' — origin not set';
  const linhaC = 'Contractor ' + nC + ': ' + c1;
  let linhaP;
  if (lp) linhaP = 'Contractor ' + nP + ': ' + pessoaColar(lp.parceiro || 'Your SO', (lp.escolha || []).join(', '), lp.obra, lp.op && lp.op.id) + ' — ' + descricaoDaOrigem(lp.op && lp.op.id, lp.nome, (lp.escolha || []).join(', '));
  else if (companionDrx) linhaP = 'Contractor ' + nP + ': ' + companionDrx.nome + (companionDrx.obra && companionDrx.obra !== '-' ? ' (' + companionDrx.obra + ')' : '') + ' — Walk-In of T' + tierDaParceiraDrx(companionDrx);
  else linhaP = 'Contractor ' + nP + ': not set';
  if (nP < nC) out.push(linhaP, linhaC); else out.push(linhaC, linhaP);
  return out;
}

// O resumo das verbas do Danger Rating X no fim, no padrão do BuildFix, com as verbas do documento oficial. Só sai
// com o chargen aberto: depois, a sobra vai para o saldo final (travada até os 7 dias).
const NOMES_VERBAS_DRX = { origem: 'Origin', bindingsELures: 'Binding expansions and Lures', heritages: 'Heritages', sanctuaries: 'Sanctuaries & Strongholds', livre: 'Discretionary' };

function resumoDrxColar(r, rs) {
  const v = rs.drx.verbas;
  const out = ['DRX start (Danger Rating X) — chargen budgets'];
  let sobra = 0;
  for (const k of Object.keys(NOMES_VERBAS_DRX)) {
    const perdida = rs.drx.perdidas.find((p) => p.chave === k);
    if (perdida) { out.push(NOMES_VERBAS_DRX[k] + ': forfeited (' + perdida.por + ')'); continue; }
    const x = v[k];
    if (!x || !(x.verba > 0)) continue;
    if (k === 'livre') {
      const resta = Math.max(0, rs.drx.livreRestante);
      const gasto = x.verba - resta;
      sobra += resta;
      out.push('Discretionary: ' + gasto + ' of ' + x.verba + ' spent' + (x.recebe > 0 ? ' (' + x.recebe + ' of it over the other budgets)' : '') + ', ' + resta + ' left');
      continue;
    }
    sobra += x.sobra;
    out.push(NOMES_VERBAS_DRX[k] + ': ' + x.gasto + ' of ' + x.verba + ' spent, ' + (x.daLivre > 0 ? x.daLivre + ' over, paid from the discretionary budget' : x.sobra + ' left'));
  }
  const companion = r.blocos.flatMap((b) => b.linhas).find((l) => l.tipo === 'companion' && l.entrada === 'drx');
  const gratis = ['a single Binding-type control', 'all official Sensory Lures', 'all official Talents', 'both purchases of all official Defenses', 'Body Tune-Up', 'Everlasting Tune-Up'];
  if (companion) {
    const swap = companion.tierDrx != null ? ', Power Swapped from T' + (companion.tier == null ? '?' : companion.tier) : '';
    gratis.push(companion.nome + ' as Contractor ' + (numeroContractorColar(rs, 'parceiro') || 2) + ' (Walk-In of T' + tierDaParceiraDrx(companion) + swap + ')');
    if (rs.drx.yoinkGratis) gratis.push('Yoink for ' + companion.nome + ', since the build starts in their homeworld');
  }
  out.push('Free with DRX start: ' + gratis.slice(0, -1).join(', ') + ' and ' + gratis[gratis.length - 1] + '.');
  const h = rs.drx.esperaHoras || 168;
  out.push('Left in the DRX budgets: ' + sobra + '. When chargen ends, it goes to the regular account and can only be used after 7 days (' + h + ' hours).');
  return out;
}

// Tempest Jewelry: joias novas por dia e limite de joias sem uso, com a conta, numa linha no fim do bloco Bindings.
const NOMES_TEMPEST = { 'bindings/luxury-goods': 'Luxury Goods', 'bindings/additional-stock': 'Additional Stock', 'bindings/shackles': 'Shackles' };

export function linhaTempestColar(tp) {
  if (!tp) return '';
  const partes = ['1 base'].concat(tp.perks.filter((p) => p.n > 0).map((p) => p.n + ' ' + NOMES_TEMPEST[p.id]));
  const nPerks = tp.perks.reduce((a, p) => a + p.n, 0);
  const u = tp.usando;
  const quem = [u.contractor ? u.contractorNome || 'you' : '', u.parceiro ? (u.parceiroNome || 'your SO') : ''].concat(u.pessoas.filter((p) => p.usa).map((p) => p.nome)).filter(Boolean);
  const lim = ['5 base'].concat(nPerks ? [5 * nPerks + ' from perks'] : [], u.total ? [u.total + ' wearing: ' + quem.join(', ')] : []);
  return 'Tempest Jewelry stock: ' + tp.porDia + ' new piece' + (tp.porDia === 1 ? '' : 's') + ' per day (' + partes.join(' + ') + '); up to ' + tp.limite + ' unused pieces (' + lim.join(' + ') + ')';
}

// opcoes: { idioma: 'en', tm, tmExato } com o site em inglês (funções de idiomas.js).
export function gerarBuildColar(r, opcoes = {}) {
  TR = opcoes.idioma === 'en' ? { en: true, tm: opcoes.tm || ((x) => x), exato: opcoes.tmExato || ((x) => x) } : SEM_TRADUCAO;
  LUTAS_COLAR = new Map();
  for (const b of r.blocos) for (const l of b.linhas) if (l.tipo === 'batalhaPvp') LUTAS_COLAR.set(l.nome, l);
  const rs = r.resumo;
  const c = r.conferencia;
  const out = [];
  if (rs.contractor) out.push('Contractor: ' + rs.contractor);
  // No DR X, o DR do mundo continua sendo o do mundo; o modo de início vai numa linha à parte, para quem lê (pessoa
  // ou LLM) não achar que o mundo é DR X.
  const drMundo = Number.isInteger(rs.dr) ? ' [DR ' + rs.dr + ']' : '';
  out.push('Starting World: ' + (rs.mundo || '?') + (rs.condicao ? ' (' + rs.condicao + ')' : '') + (rs.drx ? drMundo : ' [DR ' + rs.dr + ']'));
  if (rs.drx) out.push('Start mode: Danger Rating X (DRX start)');
  out.push('Starting budget ' + c.budgetInicial);
  // Com os 180 dias do Intensity Buybacks marcados no Caderno, na mesma linha do chargen.
  // Os 180 dias só vão na linha do chargen quando o bloco Contractor Salary (perto do saldo) ainda não mostra 6 meses
  // ou mais de contrato: com ele, os meses já dizem isso (e a importação refaz a caixinha por eles).
  const mesesNoSalario = rs.salario && rs.salario.mesesFechados > 0 ? rs.salario.mesesFechados : 0;
  if (rs.chargenEncerrado) out.push('Chargen finished' + (rs.passaram180Dias && mesesNoSalario < 6 ? ', 180+ days have passed' : ''));
  if (rs.emprestimo > 0) out.push('Loan +' + rs.emprestimo + ' [' + (c.budgetInicial + rs.emprestimo) + ']');
  // Regras da casa (fora do livro, fonte/casa.js): seção à parte, sem linha em branco dentro; os colchetes seguem
  // o saldo com o bônus (as linhas de baixo já o incluem).
  if (r.casa && r.casa.mostrar) out.push(...linhasDaCasaColar(r.casa, TR.en, c.budgetInicial + rs.emprestimo));
  out.push('');
  out.push('Intensity [' + rs.intensity + ']');
  // O DR X troca a base da Intensity (1) por 6; sem esta linha as opções não somam o número do cabeçalho.
  if (rs.drx) out.push('Danger Rating X base value ' + comSinalColar(r.intensity.base));
  for (const l of r.intensity.linhas) out.push(l.nome + ' ' + comSinalColar(l.valor));
  out.push('');
  const equipe = rs.equipe || [];
  let equipeFeita = !equipe.length;
  const empurraEquipe = () => {
    if (equipeFeita) return;
    equipeFeita = true;
    out.push('Team (With A Little Help From My Friends)');
    const ordemEq = ordemColar(rs);
    equipe.forEach((m, k) => {
      const n = ordemEq.indexOf('eq:' + (m.indice != null ? m.indice : k));
      const quem = m.nome || 'Contractor ' + (n < 0 ? k + 2 : n + 1);
      const formato = origemNoFormatoInteractive(m.id, quem, m.escolha, m.obra);
      const atual = m.tierAtual != null ? '  Current tier: ' + rotuloDeTiers(...(m.companion && m.companion.tier != null ? [m.companion.tier] : []), m.tierAtual) : '';
      if (formato) { out.push(formato + camposRecuadosColar(m.campos)); if (atual) out.push(atual); return; }
      const origem = m.origem ? m.origem + (m.escolha ? ': ' + m.escolha : '') + (m.obra ? ' from ' + m.obra : '') : 'origin not set';
      out.push(quem + ': ' + origem + camposRecuadosColar(m.campos));
      if (atual) out.push(atual);
    });
    out.push('');
  };
  const blocoParceiro = r.blocos.find((b) => b.categoria === 'origens-parceiro' && b.linhas.length);
  // O par do DR X é contractor: sai na seção Origin, ao lado do contractor, e não em Companions.
  const parDrx = rs.drx ? r.blocos.flatMap((b) => b.linhas).find((l) => l.tipo === 'companion' && l.entrada === 'drx') : null;
  const parPrimeiro = parceiroPrimeiroColar(rs);
  // Sem a origem do contractor, a seção Origin não existe nos blocos: o par sai numa seção Origin só dele.
  let parNaOrigem = !parDrx || r.blocos.some((b) => b.categoria === 'origens' && b.linhas.length);
  const empurraParSemOrigem = () => {
    if (parNaOrigem) return;
    parNaOrigem = true;
    out.push(SECAO.origens || 'Origin', linhaParceiraDrxNaOrigem(parDrx), '');
  };
  // Um bloco de linhas do livro (compras, missões, lutas, empréstimos...). semTitulo: o título já saiu.
  const empurraBloco = (b, semTitulo) => {
    const linhasDoBloco = parDrx && b.categoria === 'companions' ? b.linhas.filter((l) => l !== parDrx) : b.linhas;
    if (!linhasDoBloco.length) return;
    if (b.categoria !== 'origens') empurraParSemOrigem();
    if (b.categoria === 'origens-parceiro' && blocoParceiro) return; // já saiu junto da origem do contractor
    if (b.categoria !== 'origens' && b.categoria !== 'origens-parceiro') empurraEquipe();
    if (!semTitulo) out.push(SECAO[b.categoria] || b.titulo);
    if (b.categoria === 'origens') {
      if (rs.tierContractor) out.push('Contractor tier: T' + rs.tierContractor);
      // Tier atual (Pessoas e tags, passo 3) do contractor e do parceiro: "Contractor current tier: T6 → T8".
      const tdc = rs.tiersDosContractors || {};
      if (tdc.contractor && tdc.contractor.atual != null) out.push('Contractor current tier: ' + rotuloDeTiers(...[tdc.contractor.base].filter((x) => x != null), tdc.contractor.atual));
      if (tdc.parceiro && tdc.parceiro.atual != null && blocoParceiro) out.push('SO current tier: ' + rotuloDeTiers(...[tdc.parceiro.base].filter((x) => x != null), tdc.parceiro.atual));
      if (rs.arquetipos && rs.arquetipos.length) out.push('Archetypes: ' + rs.arquetipos.join(', '));
      if (blocoParceiro) {
        out.push(...origensDoCasalColar(b.linhas, blocoParceiro.linhas, rs, parPrimeiro));
        out.push('');
        return;
      }
      if (parDrx && parPrimeiro) out.push(linhaParceiraDrxNaOrigem(parDrx));
    }
    // Cópias grátis de uma opção que também foi comprada (o segundo nível de uma Defense) vão na linha da compra.
    const juntas = new Map(); // linha da compra -> cópias grátis
    const dobradas = new Set();
    for (const l of linhasDoBloco) {
      if (l.tipo !== 'opcao' || l.gratisDe || !l.op || l.custo < 0 || l.reembolsoTotal || l.swap || l.pessoa) continue;
      const chave = (l.escolha || []).join('|');
      const gs = linhasDoBloco.filter((g) => g.tipo === 'opcao' && g.gratisDe && g.op && g.op.id === l.op.id && !dobradas.has(g) && (g.escolha || []).join('|') === chave);
      if (!gs.length) continue;
      gs.forEach((g) => dobradas.add(g));
      juntas.set(l, gs);
    }
    for (const l of linhasDoBloco) {
      if (dobradas.has(l)) continue;
      if (juntas.has(l)) { out.push(linhaCompraComGratisColar(l, juntas.get(l), rs)); continue; }
      if (l.tipo === 'missao') {
        const extra = [l.ganhoImg > 0 ? '+' + l.ganhoImg + ' IMG' : ''].concat(itensDeMissaoColar(l), [l.outras]).filter(Boolean).join('; ');
        const sit = l.situacao === 'andamento' ? ' (in progress, reward ' + l.recompensa + ')' : l.situacao === 'falhou' ? ' (failed)' : '';
        out.push(l.nome + (l.local ? ' in ' + l.local : '') + (sit || ' +' + l.ganho) + (extra && !sit ? ' (' + extra + ')' : '') + ' [' + l.saldo + ']');
      } else if (l.tipo === 'batalhaPvp') {
        const k = linhasDoBloco.indexOf(l);
        if (k > 0) out.push('');
        out.push(...linhasBatalhaPvpColar(l, k + 1));
      } else if (l.tipo === 'emprestimo' && l.mes) {
        const destino = [l.credito ? l.credito + ' from the balance' : '', l.noEmprestimo ? l.noEmprestimo + ' added to the loan' : '', l.divida ? l.divida + ' became debt' : ''].filter(Boolean).join(', ');
        out.push((l.contrato ? 'Contract month ' + l.contrato : 'Loan month ' + l.mes) + ': ' + (l.isento ? 'no interest (' + l.juros + ' waived, ' + l.pago + ' paid toward the principal)' : l.juros ? 'interest ' + l.juros + ' (' + l.taxa + '%' + (l.todoMes ? ', Interest Enforced' : '') + (destino ? '; ' + destino : '') + ')' : 'no interest (nothing owed)') + ' [' + l.saldo + '] (owed ' + l.devedor + ')');
      } else if (l.tipo === 'emprestimo') {
        out.push(l.nome + ' ' + comSinalColar(l.valor) + ' [' + l.saldo + '] (owed ' + l.devedor + ')');
      } else if (l.tipo === 'recompra') {
        out.push(l.nome + ' (' + l.pontos + ' point' + (l.pontos === 1 ? '' : 's') + ') -' + l.custo + ' [' + l.saldo + ']');
      } else if (l.tipo === 'ajuste') {
        out.push(l.nome + ' ' + comSinalColar(l.valor) + (l.img ? ' ' + (l.img > 0 ? '+' : '') + l.img + ' IMG' : '') + ' [' + l.saldo + ']');
      } else out.push(l.tipo === 'companion' ? linhaCompanionColar(l) : l.tipo === 'waifuPerk' ? (l.dono ? linhaWaifuPerkDaOrigemColar(l) : linhaWaifuPerkColar(l)) : linhaOpcaoColar(l, rs));
    }
    if (parDrx && b.categoria === 'origens' && !parPrimeiro) out.push(linhaParceiraDrxNaOrigem(parDrx));
    if (b.categoria === 'bindings' && rs.tempest) out.push(linhaTempestColar(rs.tempest));
    out.push('');
  };
  // Ordem do texto (pedido do Marcos): a build (cabeçalho, Intensity, compras, Couple's Account, verbas do DR X), a
  // campanha (Worlds, Mission Rewards, PvP Rewards, salário) e o dinheiro (empréstimo, modificadores, buybacks, saldo
  // final, avisos). Os blocos de dinheiro seguem a ordem do livro, então os saldos entre colchetes continuam corridos.
  const DA_CAMPANHA = new Set(['missoes', 'batalhas-pvp', 'emprestimos', 'ajustes', 'recompras']);
  const blocoDe = (cat) => r.blocos.find((b) => b.categoria === cat);
  for (const b of r.blocos) if (!DA_CAMPANHA.has(b.categoria)) empurraBloco(b);
  empurraParSemOrigem();
  empurraEquipe();
  const casal = blocoParceiro || rs.drx || r.intensity.linhas.some((l) => /^Couple.s Account \(Cooperative\)$/i.test(String(l.nome || '')));
  if (casal) out.push(...resumoDoCasalColar(r, rs), '');
  // As verbas do DR X só valem para montar a build: com o chargen encerrado o bloco sai, e até os 7 dias a sobra da
  // criação aparece travada no saldo final (a importação lê a trava; sem ela, os 7 dias passaram).
  if (rs.drx && !rs.chargenEncerrado) out.push(...resumoDrxColar(r, rs), '');
  // Bloco Worlds: onde o contractor está (botão "Estou aqui" do Caderno) e, embaixo, os mundos
  // disponíveis na ordem em que foram abertos, o inicial primeiro. Só aparece depois do primeiro mundo novo.
  if (rs.mundosVisitados && rs.mundosVisitados.length) {
    const nomeDoMundo = (m) => (m.mundo || '?') + (m.condicao ? ' (' + m.condicao + ')' : '') + (Number.isInteger(m.dr) ? ' [DR ' + m.dr + ']' : '');
    const atual = rs.mundoAtual || rs.mundosVisitados[rs.mundosVisitados.length - 1];
    out.push('Worlds', 'Current World: ' + nomeDoMundo(atual), 'Available worlds:');
    out.push('- ' + nomeDoMundo({ mundo: rs.mundo, condicao: rs.condicao, dr: rs.dr }) + ' — starting world');
    for (const m of rs.mundosVisitados) out.push('- ' + nomeDoMundo(m));
    out.push('');
  }
  // A campanha: missões e lutas de PvP, depois o salário e o tempo de contrato.
  for (const cat of ['missoes', 'batalhas-pvp']) if (blocoDe(cat)) empurraBloco(blocoDe(cat));
  // Contractor Salary e Tempo de contrato (Caderno), perto do saldo: o tempo em anos e meses, o salário dos meses
  // fechados e o bônus de captura somado, sem nomes nem uma linha por mês.
  if (rs.chargenEncerrado && rs.salario && rs.salario.mesesFechados > 0) out.push(...salarioColar(rs.salario), '');
  let linhaSaldoDevedor = null;
  // Saldo devedor, limite e a regra dos juros (Loans, Cash Still Rules, Interest Enforced), para a LLM seguir a conta.
  const temEmprestimo = (rs.saldoDevedor || 0) > 0 || r.blocos.some((b) => b.categoria === 'emprestimos');
  if (temEmprestimo) {
    const regra = rs.regraDeJuros || {};
    const partes = [String(rs.jurosPor30Dias).replace(/\.0$/, '') + '% interest every 30 days on the current amount owed'];
    if (rs.jurosTodoMes) partes.push('Interest Enforced: charged every month, even after payments');
    else partes.push('no interest for a month if it is less than half of what was paid toward the principal that month');
    if (regra.cashStillRulesRecomprada) partes.push('Cash Still Rules bought back');
    if (regra.interestEnforcedRecomprada) partes.push('Interest Enforced bought back');
    linhaSaldoDevedor = 'Loan balance: owed ' + rs.saldoDevedor + (rs.limiteEmprestimoAtual != null ? ' of a ' + rs.limiteEmprestimoAtual + ' limit' : '') + (rs.limiteEmprestimoAtual != null && rs.saldoDevedor > rs.limiteEmprestimoAtual ? ' (overcapped: no new loans)' : '') + '; ' + partes.join('; ') + (rs.mesesDoEmprestimo || rs.pagoNoMes ? '; paid toward the principal this month: ' + rs.pagoNoMes : '');
  }
  // O dinheiro: o saldo devedor e a regra dos juros, os empréstimos e pagamentos depois do chargen, os modificadores
  // de crédito e os Intensity Buybacks.
  const blocoEmprestimos = blocoDe('emprestimos');
  if (linhaSaldoDevedor) {
    out.push(SECAO.emprestimos, linhaSaldoDevedor);
    if (blocoEmprestimos && blocoEmprestimos.linhas.length) empurraBloco(blocoEmprestimos, true);
    else out.push('');
  } else if (blocoEmprestimos) empurraBloco(blocoEmprestimos);
  for (const cat of ['ajustes', 'recompras']) if (blocoDe(cat)) empurraBloco(blocoDe(cat));
  const travado = rs.drx && rs.chargenEncerrado && !rs.drx.seteDias ? rs.drx.reservado || 0 : 0;
  // Até os 7 dias: o saldo total (o mesmo do último colchete) e, entre parênteses, quanto dele é a sobra travada
  // ("Final balance 1736 (1185 locked)"). Pelo livro só os créditos esperam ("any leftover credits"); os IMG Tickets
  // saem como sempre, quando há.
  out.push('Final balance ' + c.saldoFinal + (travado > 0 ? ' (' + travado + ' locked)' : '') + (c.img && (c.img.gastos > 0 || c.img.ganhos > 0) ? ' | IMG ' + c.img.saldo : '') + (c.divida ? ' (in debt)' : ''));
  if (travado > 0) out.push('The remaining DRX budget (' + travado + ') unlocks when the 7 days (' + (rs.drx.esperaHoras || 168) + ' hours) pass.');
  const ea = c.emAndamento;
  if (ea && ea.n > 0) out.push('Captures in progress (' + ea.n + '): +' + ea.creditos + (ea.img > 0 ? ' +' + ea.img + ' IMG' : '') + ' when captured, not in the balance yet');
  const avisos = r.avisos.filter((a) => a.etiqueta !== 'INFO');
  if (avisos.length) {
    out.push('');
    out.push('Warnings');
    for (const a of avisos) out.push('[' + ((TR.en && ETIQUETA_EN[a.etiqueta]) || a.etiqueta) + '] ' + TR.tm(a.texto));
  }
  return out.join('\n') + '\n';
}
