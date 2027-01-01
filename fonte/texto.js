// Exportação e importação do texto da build (formato wcb/1, docs/formato-da-build.md).
// Puro: sem DOM. Depende de motor.js e, para o texto em inglês, das traduções de idiomas.js.
import { BLOCOS, VERSAO_BUILDER, calcular, indexarDados, normalizarNome, estadoVazio, normalizarTier, PREFIXO_MISSAO, PREFIXO_PVP, chaveDeCompanionGanha } from './motor.js';
import { TAGS_PERSONAGEM, siglaDaTag } from './personagens.js';
import { tmEn, nomeDeLutaEn, definirTraducaoDeDados, semTraducaoDeDados } from './idiomas.js';
import { linhasDaCasaNoTexto, lerBlocoDaCasa, traduzirLinhaDaCasa, normalizarRegrasDaCasa } from './casa.js';

export const FORMATO = 'wcb/1';

const TITULOS_BLOCO = [
  'Resumo', 'Regras da casa', 'Intensity', 'Origin', 'Heritage', 'Bindings', 'Lures', 'Other Controls',
  'Sanctuaries & Strongholds', 'Talents', 'Defenses', 'Other Perks', 'Company Services',
  'Partner Origin', 'Team', 'Companions', 'Waifu Perks', 'Mission Rewards', 'PvP Rewards', 'Loans', 'Specific credit modifiers', 'Intensity Buybacks', 'Mundos visitados', 'Pessoas e tags', 'PvP', 'Conferência', 'Avisos',
];

function sinalTxt(n) {
  return n >= 0 ? '+' + n : String(n);
}

function limparEscolha(s) {
  return String(s).replace(/\|/g, '/').replace(/\]/g, ')').replace(/[\r\n]+/g, ' ').trim();
}

function limparTexto(s) {
  return String(s == null ? '' : s).replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Exportação

export function linhaDeOpcao(l) {
  let s = '- ' + l.nome;
  if (l.escolha && l.escolha.length) s += ' [' + l.escolha.map(limparEscolha).join(', ') + ']';
  if (l.quantidade > 1) s += ' x' + l.quantidade;
  const campos = [];
  // Template Stacking e cópias por pessoa (Paper Trail): para quem é ('contractor', 'parceiro' ou o nome da companion).
  if (l.pessoa) campos.push('pessoa ' + limparTexto(l.pessoa));
  if (l.parceiro) campos.push('parceiro ' + limparTexto(l.parceiro));
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && l.obra) campos.push('obra ' + limparTexto(l.obra));
  if (l.swap) campos.push('swap ' + l.swap.de + '>' + l.swap.para + ' ' + l.swap.situacao);
  // Escolhas livres (Primal Element, Domain, Material...): "escolha Primal Element: Fire", uma por campo.
  for (const cp of l.campos || []) campos.push('escolha ' + limparTexto(cp.texto) + ': ' + limparTexto(cp.valor));
  const soImg = (l.custoImg || 0) > 0 && !l.custo && !l.gratisDe && !(l.lista > 0);
  if (!soImg) campos.push('custo ' + l.custo);
  if ((l.custoImg || 0) !== 0) campos.push('custo-img ' + l.custoImg);
  if (l.desconto > 0 || l.lista !== l.custo) {
    if (l.lista !== l.custo) campos.push('lista ' + l.lista);
    for (const d of l.descontos || []) campos.push('desconto ' + d.valor + ' (' + limparTexto(d.motivo) + ')');
  }
  if (l.gratisDe) campos.push('gratis-de ' + l.gratisDe);
  if (l.semRebate && l.semRebate.length) campos.push('sem-rebate ' + l.semRebate.map((x) => limparTexto(x).replace(/;/g, ',')).join('; '));
  if (!soImg) campos.push('saldo ' + l.saldo);
  if (l.tierFinal != null) campos.push('tier-final ' + l.tierFinal);
  // Origem do parceiro da Couple's Account com tier atual (Pessoas e tags): só aparece.
  if (l.tierAtual != null) campos.push('tier-atual ' + l.tierAtual);
  return [s].concat(campos).join(' | ');
}

export function linhaDeCompanion(l) {
  const campos = [
    '- ' + l.nome,
    'obra ' + (l.obra || '-'),
    'tier ' + (l.tier == null ? '?' : l.tier),
    'entrada ' + l.entrada,
    'papel ' + l.papel,
  ];
  if (l.de) campos.push('de ' + l.de);
  if (l.perk) campos.push('perk ' + l.perk);
  campos.push('estado ' + l.estado);
  const tem = (n) => n > 0;
  if (l.entrada === 'compra') {
    if (tem(l.custo) || !tem(l.custoImg)) campos.push('custo ' + l.custo);
    if (tem(l.custoImg)) campos.push('custo-img ' + l.custoImg);
    if (l.lista !== l.custo && l.lista > 0) campos.push('lista ' + l.lista);
    for (const d of l.descontos || []) campos.push('desconto ' + d.valor + ' (' + limparTexto(d.motivo) + ')');
    for (const d of l.acrescimos || []) campos.push('acrescimo ' + d.valor + ' (' + limparTexto(d.motivo) + ')');
  } else if (l.entrada === 'captura') {
    campos.push('ganho ' + l.ganho);
    if (tem(l.ganhoImg)) campos.push('ganho-img ' + l.ganhoImg);
  } else if (l.entrada === 'andamento') {
    // Captura em andamento: o que a captura vai render, fora do saldo até ela terminar.
    campos.push('previsto ' + (l.ganhoPrevisto || 0));
    if (tem(l.ganhoImgPrevisto)) campos.push('previsto-img ' + l.ganhoImgPrevisto);
  } else {
    campos.push('custo 0');
  }
  if (l.estado === 'vendida') {
    campos.push('venda ' + l.venda);
    if (tem(l.vendaImg)) campos.push('venda-img ' + l.vendaImg);
  }
  if (l.gratisDe) campos.push('gratis-de ' + l.gratisDe);
  if (l.tierFinal != null) campos.push('tier-final ' + l.tierFinal);
  // Tier atual de Pessoas e tags: só aparece; os valores da linha seguem o tier acima.
  if (l.tierAtual != null) campos.push('tier-atual ' + l.tierAtual);
  // Contractor Salary: o mês fechado em que a captura entrou no bônus e o valor dela em créditos (congelado ali).
  if (l.bonusMes) campos.push('mes-do-bonus ' + l.bonusMes, 'bonus ' + (l.bonusValor || 0));
  campos.push('saldo ' + l.saldo);
  return campos.join(' | ');
}

// Specific Waifu Perk: "- Darkness | companion Konjiki no Yami | tier 6 > 10 | custo 950 | saldo N". Comprado para a
// pessoa da origem, o campo é "contractor Nome" (ou "parceiro Nome", na origem do parceiro).
// Custo negativo sai como "devolucao N"; quem não foi comprado com créditos não recebe a devolução ("sem-devolucao").
export function linhaDeWaifuPerk(l) {
  const campos = ['- ' + limparTexto(l.nome), (l.dono === 'contractor' ? 'contractor ' : l.dono === 'parceiro' ? 'parceiro ' : 'companion ') + limparTexto(l.companion), 'tier ' + (l.de == null ? '?' : l.de) + ' > ' + (l.para == null ? '?' : l.para)];
  if (l.rotulo) campos.push('preco-de ' + limparTexto(l.rotulo));
  if (l.custo < 0) campos.push('devolucao ' + -l.custo);
  else if (l.custo > 0 || !(l.custoImg > 0)) campos.push('custo ' + l.custo);
  if (l.custoImg > 0) campos.push('custo-img ' + l.custoImg);
  if (l.semDevolucao) campos.push('sem-devolucao ' + l.devolucao);
  campos.push('saldo ' + l.saldo);
  return campos.join(' | ');
}

export function linhaDeMissao(l) {
  const campos = ['- ' + limparTexto(l.nome)];
  if (l.local) campos.push('local ' + limparTexto(l.local));
  if (l.escopo) campos.push('escopo ' + l.escopo);
  if (l.categoria) campos.push('categoria ' + limparTexto(l.categoria));
  if (l.situacao !== 'concluida') campos.push('situacao ' + l.situacao, 'recompensa ' + l.recompensa + (l.recompensaImg ? ' + ' + l.recompensaImg + ' IMG' : ''));
  for (const it of l.itens || []) campos.push(campoDeItemDeMissao(it));
  if (l.obrigatoria) campos.push('obrigatoria sim');
  // Objetivos e condições (gerador de missões). Extra: "extra +N [feito] texto"; o bônus dos feitos está no ganho.
  for (const o of l.objetivos || []) campos.push(o.extra != null ? 'extra +' + o.extra + (o.feito ? ' feito' : '') + ' ' + limparTexto(o.texto) : 'objetivo ' + limparTexto(o.texto));
  for (const c of l.condicoes || []) campos.push('condicao ' + limparTexto(c));
  campos.push('ganho ' + l.ganho);
  if (l.ganhoImg > 0) campos.push('ganho-img ' + l.ganhoImg);
  if (l.outras) campos.push('outras ' + limparTexto(l.outras));
  campos.push('saldo ' + l.saldo);
  return campos.join(' | ');
}

// Luta do diário de PvP. Os campos de anotação (aliados, lutaram, baixas, conheceu, notas) ficam no texto para o
// salvamento, mas não vão para a build de colar.
export function linhaDeBatalhaPvp(l) {
  const campos = ['- ' + limparTexto(l.nome), 'tipo ' + l.tipoBatalha, 'resultado ' + l.resultado];
  for (const k of ['local', 'quando', 'oponente']) if (l[k]) campos.push(k + ' ' + limparTexto(l[k]));
  if (l.estilo) campos.push('estilo ' + l.estilo);
  if (l.premio) campos.push('premio ' + l.premio);
  if (l.aposta) campos.push('aposta ' + l.aposta);
  for (const it of l.itens || []) campos.push(campoDeItemDeMissao(it));
  for (const n of l.perdas || []) campos.push('perda ' + limparTexto(n));
  // Quebra de linha das anotações vira " ¶ " (o texto é uma linha por luta) e volta na importação.
  for (const k of ['aliados', 'lutaram', 'baixas', 'conheceu', 'notas', 'outras']) if (l[k]) campos.push(k + ' ' + limparTexto(String(l[k]).replace(/\s*\r?\n\s*/g, ' ¶ ')));
  campos.push('ganho ' + l.ganho, 'saldo ' + l.saldo);
  return campos.join(' | ');
}

// Item de recompensa: "perk Nome [escolha]" ou "companion Nome; Obra; tier N; papel; estado", e "; recusado +N" (+ "IMG").
function campoDeItemDeMissao(it) {
  const p = (x) => limparTexto(x).replace(/;/g, ',');
  let txt = it.tipo === 'perk'
    ? 'perk ' + p(it.nome) + (it.escolha ? ' [' + p(it.escolha).replace(/\]/g, ')') + ']' : '')
    : 'companion ' + [p(it.nome), p(it.obra || '-'), 'tier ' + (it.tier == null ? '?' : it.tier), it.papel || 'companion', it.estado || 'no séquito'].concat(it.de ? ['de ' + p(it.de)] : []).concat(it.tierOriginal != null ? ['original T' + it.tierOriginal] : []).concat(it.tierAtual != null ? ['atual T' + it.tierAtual] : []).concat(it.bonusMes ? ['bonus mês ' + it.bonusMes + ': ' + (it.bonusValor || 0)] : []).join('; ');
  if (it.recusado) txt += '; recusado +' + (it.valor || 0) + (it.valorImg ? ' + ' + it.valorImg + ' IMG' : '');
  return txt;
}

// Lê um item de recompensa de missão escrito por campoDeItemDeMissao. Devolve o item e os créditos/IMG da recusa.
export function lerItemDeMissao(tipo, v, buscarPerk) {
  const partes = v.split(';').map((x) => x.trim());
  let recusa = null;
  if (partes.length && /^recusado\b/.test(partes[partes.length - 1])) recusa = partes.pop();
  const ri = recusa ? /\+(\d+)(?:\s*\+\s*(\d+)\s*IMG)?/.exec(recusa) : null;
  const valor = ri ? Number(ri[1]) : 0;
  const valorImg = ri && ri[2] ? Number(ri[2]) : 0;
  let item;
  if (tipo === 'perk') {
    const cab = lerCabecaDaLinha(partes[0] || '');
    const op = buscarPerk(cab.nome);
    if (!op) return { erro: cab.nome };
    item = { tipo: 'perk', id: op.id };
    if (cab.escolha.length) item.escolha = cab.escolha.join(', ');
  } else {
    const [nome, obra, tier, papel, estado, ...resto] = partes;
    item = { tipo: 'companion', nome: nome || '', obra: obra && obra !== '-' ? obra : '', tier: normalizarTier(String(tier || '').replace(/^tier\s*/i, '')), papel: papel || 'companion' };
    if (estado && estado !== 'no séquito') item.estado = estado;
    const mestre = resto.map((x) => /^de\s+(.+)$/.exec(x)).find(Boolean);
    if (mestre) item.de = mestre[1].trim();
    const orig = resto.map((x) => /^original\s+T?(\S+)$/i.exec(x)).find(Boolean);
    if (orig && normalizarTier(orig[1]) != null) item.tierOriginal = normalizarTier(orig[1]);
    const atual = resto.map((x) => /^(?:atual|current)\s+T?(\S+)$/i.exec(x)).find(Boolean);
    if (atual && normalizarTier(atual[1]) != null) item.tierAtual = normalizarTier(atual[1]);
    const bonus = resto.map((x) => /^bonus\s+(?:m[eê]s|month)\s+(\d+):\s*(\d+)$/i.exec(x)).find(Boolean);
    if (bonus && Number(bonus[1]) > 0) { item.bonusMes = Number(bonus[1]); item.bonusValor = Number(bonus[2]); }
  }
  if (recusa) item.recusado = true;
  return { item, valor, valorImg };
}

export function linhaDeEmprestimo(l) {
  if (l.mes) {
    // Mês do empréstimo (botão Passaram 30 dias): os juros, se o mês saiu sem juros e para onde foram.
    return ['- ' + limparTexto(l.nome), 'mes ' + l.mes].concat(l.contrato ? ['contrato ' + l.contrato] : [], ['juros ' + l.juros]).concat(l.isento ? ['isento sim'] : [], l.todoMes ? ['todo-mes sim'] : [],
      ['taxa ' + l.taxa, 'pago ' + l.pago, 'do-saldo ' + l.credito, 'no-emprestimo ' + l.noEmprestimo, 'divida ' + l.divida, 'devedor ' + l.devedor, 'saldo ' + l.saldo]).join(' | ');
  }
  return ['- ' + limparTexto(l.nome), 'valor ' + sinalTxt(l.valor)].concat(l.paga ? ['paga ' + limparTexto(l.paga)] : [], ['devedor ' + l.devedor, 'saldo ' + l.saldo]).join(' | ');
}

export function linhaDeRecompra(l) {
  return ['- ' + limparTexto(l.nome), 'pontos ' + l.pontos, 'custo ' + l.custo, 'saldo ' + l.saldo].join(' | ');
}

export function linhaDeAjuste(l) {
  const campos = ['- ' + limparTexto(l.nome), 'valor ' + sinalTxt(l.valor)];
  if (l.img) campos.push('img ' + sinalTxt(l.img));
  if (l.troca) campos.push('troca de IMG');
  campos.push('saldo ' + l.saldo);
  return campos.join(' | ');
}

// opcoes.idioma 'en': o texto com as palavras do formato em inglês (o site em inglês). Sem isso, em português.
export function exportarTexto(estado, dados, opcoes = {}) {
  const r = calcular(estado, dados);
  return renderizar(r, dados, opcoes);
}

export function renderizar(r, dados, opcoes = {}) {
  const pt = renderizarEmPortugues(r, dados);
  return opcoes.idioma === 'en' ? textoParaIngles(pt, dados) : pt;
}

// Valores de escolha dos dados com tradução ("15 créditos" -> "15 credits"), nos dois sentidos.
function escolhasTraduzidas(dados) {
  const mapa = (dados && dados.documento && dados.documento.traducaoEn) || {};
  const ida = {};
  for (const c of Object.values((dados && dados.categorias) || {})) for (const op of c.opcoes || []) for (const o of (op.escolha && op.escolha.opcoes) || []) if (mapa[o.valor]) ida[o.valor] = mapa[o.valor];
  const volta = Object.fromEntries(Object.entries(ida).map(([a, b]) => [b, a]));
  return { ida, volta };
}

function textoParaIngles(pt, dados) {
  if (semTraducaoDeDados() && dados && dados.documento && dados.documento.traducaoEn) definirTraducaoDeDados(dados.documento.traducaoEn);
  const { ida } = escolhasTraduzidas(dados);
  return traduzirTextoDaBuild(pt, 'en', { texto: tmEn, escolha: (x) => ida[x] || x, nomeDeLuta: nomeDeLutaEn });
}

function renderizarEmPortugues(r, dados) {
  const out = [];
  out.push('WAIFU CATALOG BUILD');
  out.push('Formato: ' + FORMATO);
  out.push('Documento: ' + (dados.versaoDocumento || ''));
  out.push('Builder: ' + VERSAO_BUILDER);
  out.push('');
  out.push('## Resumo');
  const rs = r.resumo;
  if (rs.contractor) out.push('Contractor: ' + limparTexto(rs.contractor));
  if (rs.mundo) out.push('Mundo inicial: ' + limparTexto(rs.mundo) + (rs.condicao ? ' [' + limparTexto(rs.condicao) + ']' : ''));
  if (rs.drx) {
    out.push('DR: X');
    out.push('DR do mundo: ' + rs.dr);
  } else out.push('DR: ' + rs.dr);
  out.push('Intensity: ' + rs.intensity);
  out.push('Budget inicial: ' + (rs.budgetInicial == null ? 0 : rs.budgetInicial));
  out.push('Empréstimo na criação: ' + rs.emprestimo);
  if (rs.emprestimoNome) out.push('Nome do empréstimo na criação: ' + limparTexto(rs.emprestimoNome));
  out.push('Limite de empréstimo: ' + (rs.limiteEmprestimo == null ? 0 : rs.limiteEmprestimo));
  if (rs.drx) {
    const v = rs.drx.verbas;
    const nomes = { origem: 'origem', bindingsELures: 'bindings e lures', heritages: 'heritages', sanctuaries: 'sanctuaries e strongholds', livre: 'livre' };
    out.push('Verbas do DR X: ' + Object.keys(nomes).filter((k) => v[k]).map((k) => nomes[k] + ' ' + v[k].verba + ' (gasto ' + v[k].gasto + ')').join(', '));
    if (rs.drx.perdidas.length) out.push('Verbas perdidas: ' + rs.drx.perdidas.map((p) => nomes[p.chave] + ' (' + p.por + ')').join(', '));
  }
  if (rs.arquetipos && rs.arquetipos.length) out.push('Arquétipos da origem: ' + rs.arquetipos.join(', '));
  if (rs.tierContractor) out.push('Tier do contractor: ' + rs.tierContractor);
  // Tier atual do contractor (Pessoas e tags, passo 3): só aparece, não muda valor nenhum.
  if (rs.tiersDosContractors && rs.tiersDosContractors.contractor && rs.tiersDosContractors.contractor.atual != null) out.push('Tier atual do contractor: ' + rs.tiersDosContractors.contractor.atual);
  if (rs.chargenEncerrado) out.push('Chargen: encerrado');
  if (rs.drx && rs.drx.seteDias) out.push('DR X, 7 dias: acabaram');
  // Ordem dos contractors (botão de troca): só sai quando foge da natural (você, o parceiro e a equipe).
  {
    const ordem = rs.ordemContractors || [];
    const natural = ['contractor'].concat(ordem.filter((k) => k === 'parceiro'), ordem.filter((k) => /^eq:/.test(k)).sort((a, b) => Number(a.slice(3)) - Number(b.slice(3))));
    if (ordem.length > 1 && ordem.join('|') !== natural.join('|')) out.push('Ordem dos contractors: ' + ordem.map((k) => (k === 'parceiro' ? 'partner' : k === 'contractor' ? 'contractor' : 'team ' + (Number(k.slice(3)) + 1))).join(', '));
  }
  // Só a marca feita à mão: a do Tempo de contrato volta pela linha Meses de contrato.
  if (rs.passaram180Marcado) out.push('180 dias como contractor: passaram');
  if (rs.mesesDeContrato) out.push('Meses de contrato: ' + rs.mesesDeContrato);
  // Contractor Salary: só para quem lê (a importação recalcula pelo que está nas capturas e nos meses acima).
  if (rs.salario && rs.salario.mesesFechados > 0) {
    out.push('Salário pago (USD): ' + rs.salario.salarioUsd);
    out.push('Bônus de captura (USD): ' + rs.salario.bonusUsd);
  }
  // Tempest Jewelry: quem usa joia. Só sai o que foge do padrão: contractor e parceiro marcados, e as pessoas do
  // séquito marcadas ou desmarcadas à mão ("Tempest, quem usa: contractor | com joia: Ana; Bruno | sem joia: Carla").
  if (rs.tempest) {
    const u = rs.tempest.usando;
    const base = [u.contractor ? 'contractor' : '', u.parceiro ? 'parceiro' : ''].filter(Boolean).join(', ');
    const com = u.pessoas.filter((p) => p.manual && p.usa).map((p) => p.nome);
    const sem = u.pessoas.filter((p) => p.manual && !p.usa).map((p) => p.nome);
    const partes = [base].concat(com.length ? ['com joia: ' + com.join('; ')] : [], sem.length ? ['sem joia: ' + sem.join('; ')] : [], u.legado ? ['séquito ' + u.sequito] : []);
    const cheias = partes.filter(Boolean);
    if (cheias.length) out.push('Tempest, quem usa: ' + cheias.join(' | '));
  }
  out.push('');
  // Regras da casa (fora do livro, fonte/casa.js): só quando a build tem regra da casa ligada.
  out.push(...linhasDaCasaNoTexto(r.casa));
  out.push('## Intensity');
  for (const l of r.intensity.linhas) out.push('- ' + l.nome + ' | valor ' + sinalTxt(l.valor));
  out.push('Soma das cláusulas: ' + sinalTxt(r.intensity.soma));
  const conta = r.intensity.conta;
  out.push(
    'Conta: ' + r.intensity.base + (r.intensity.soma >= 0 ? ' + ' : ' - ') + Math.abs(r.intensity.soma) + ' = ' + conta +
      (conta > 10 ? ' (vale 10 para budget e pagamentos)' : '')
  );
  out.push('');
  for (const b of r.blocos) {
    out.push('## ' + b.titulo);
    for (const l of b.linhas) out.push(l.tipo === 'companion' ? linhaDeCompanion(l) : l.tipo === 'waifuPerk' ? linhaDeWaifuPerk(l) : l.tipo === 'missao' ? linhaDeMissao(l) : l.tipo === 'batalhaPvp' ? linhaDeBatalhaPvp(l) : l.tipo === 'ajuste' ? linhaDeAjuste(l) : l.tipo === 'emprestimo' ? linhaDeEmprestimo(l) : l.tipo === 'recompra' ? linhaDeRecompra(l) : linhaDeOpcao(l));
    if (b.categoria === 'emprestimos') {
      out.push('Saldo devedor: ' + r.resumo.saldoDevedor);
    } else if (b.categoria === 'missoes') {
      out.push('Subtotal: ganhos ' + b.subtotal.ganhos);
    } else if (b.categoria === 'batalhas-pvp') {
      out.push('Subtotal: gastos ' + b.subtotal.gastos + ', ganhos ' + b.subtotal.ganhos);
    } else if (b.categoria !== 'origens' && b.categoria !== 'origens-parceiro') {
      if ((b.categoria === 'companions' || b.categoria === 'ajustes' || b.categoria === 'waifu-perks') && b.subtotal.ganhos > 0) {
        out.push('Subtotal: gastos ' + b.subtotal.gastos + ', ganhos ' + b.subtotal.ganhos);
      } else {
        out.push('Subtotal: ' + b.subtotal.gastos);
      }
    }
    out.push('');
  }
  if (rs.equipe && rs.equipe.length) {
    out.push('## Team');
    for (const m of rs.equipe) {
      const campos = ['- ' + (limparTexto(m.nome) || '-')];
      if (m.origem) campos.push('origem ' + limparTexto(m.origem) + (m.escolha ? ' [' + limparEscolha(m.escolha) + ']' : ''));
      for (const cp of m.campos || []) campos.push('escolha ' + limparTexto(cp.texto) + ': ' + limparTexto(cp.valor));
      if (m.obra) campos.push('obra ' + limparTexto(m.obra));
      if (m.tierAtual != null) campos.push('tier-atual ' + m.tierAtual);
      out.push(campos.join(' | '));
    }
    out.push('');
  }
  if (rs.mundosVisitados && rs.mundosVisitados.length) {
    out.push('## Mundos visitados');
    for (const m of rs.mundosVisitados) out.push('- ' + limparTexto(m.mundo) + (m.condicao ? ' [' + limparTexto(m.condicao) + ']' : '') + (m.dr ? ' | DR ' + m.dr : ''));
    // Onde o contractor está, marcado com "Estou aqui" no Caderno: a posição na lista acima (0 é o mundo inicial).
    // Sem a linha (saves de antes do botão), o último mundo da lista é o atual.
    if (rs.mundoAtual && rs.mundoAtual.escolhido) out.push('Mundo atual: ' + rs.mundoAtual.indice);
    if (rs.limiteEmprestimoAtual != null) out.push('Limite de empréstimo atual: ' + rs.limiteEmprestimoAtual);
    out.push('');
  }
  const tp = Object.values(rs.tagsPessoas || {});
  if (tp.length) {
    out.push('## Pessoas e tags');
    const nomesTag = (l) => l.map((x) => TAGS_PERSONAGEM[x] || x).join(', ');
    for (const p of tp) out.push('- ' + limparTexto(p.nome) + (p.mais.length ? ' | mais: ' + nomesTag(p.mais) : '') + (p.menos.length ? ' | menos: ' + nomesTag(p.menos) : ''));
    out.push('');
  }
  const pv = rs.pvp;
  if (pv) {
    const nomeDaChave = new Map([['contractor', 'contractor']]);
    for (const b of r.blocos) for (const l of b.linhas) if (l.tipo === 'companion') nomeDaChave.set('m:' + normalizarNome(l.nome), l.nome);
    const fora = Object.keys(pv.fora || {}).filter((k) => pv.fora[k] && nomeDaChave.has(k)).map((k) => limparTexto(nomeDaChave.get(k)));
    const tiers = Object.entries(pv.tiers || {}).filter(([k, v]) => nomeDaChave.has(k) && normalizarTier(v) != null).map(([k, v]) => limparTexto(nomeDaChave.get(k)) + ' = ' + normalizarTier(v));
    const linhasPvp = [];
    if (pv.contractor === false) linhasPvp.push('Contractor no séquito: não');
    if (fora.length) linhasPvp.push('Fora da luta: ' + fora.join('; '));
    if (tiers.length) linhasPvp.push('Tier efetivo: ' + tiers.join('; '));
    if (pv.rides > 0) linhasPvp.push('Scanned Rides: ' + Math.trunc(pv.rides));
    if (linhasPvp.length) out.push('## PvP', ...linhasPvp, '');
  }
  const c = r.conferencia;
  out.push('## Conferência');
  out.push('Budget inicial: ' + c.budgetInicial);
  if (c.regrasDaCasa != null) out.push('Regras da casa: ' + c.regrasDaCasa);
  out.push('Empréstimo: ' + c.emprestimo);
  out.push('Ganhos: ' + c.ganhos);
  out.push('Gastos: ' + c.gastos);
  out.push('Saldo final: ' + c.saldoFinal);
  out.push('Dívida: ' + (c.divida ? 'sim' : 'não'));
  if (c.img.gastos > 0 || c.img.ganhos > 0) {
    out.push('IMG gastos: ' + c.img.gastos);
    out.push('IMG ganhos: ' + c.img.ganhos);
    out.push('IMG saldo: ' + c.img.saldo);
  }
  if (c.emAndamento && c.emAndamento.n > 0) {
    out.push('Capturas em andamento: ' + c.emAndamento.n);
    out.push('Previsto das capturas: ' + c.emAndamento.creditos);
    if (c.emAndamento.img > 0) out.push('IMG previsto das capturas: ' + c.emAndamento.img);
  }
  out.push('');
  out.push('## Avisos');
  if (r.avisos.length === 0) out.push('- nenhum');
  for (const a of r.avisos) out.push('- [' + a.etiqueta + '] ' + limparTexto(a.texto));
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Importação

export class ErroDeImportacao extends Error {}

function partirCampos(resto) {
  // "campo valor | campo valor"
  return resto.split(' | ').map((p) => p.trim()).filter((p) => p !== '');
}

// O erro (antes, aviso) dos 180 dias do Intensity Buybacks no bloco Avisos, em português ou inglês, novo ou antigo.
const AVISO_DOS_180_DIAS = /Intensity Buybacks\b.*\b180\b.*\b(dias|days)\b/i;

function numero(s) {
  const n = Number(String(s).replace('+', ''));
  return Number.isFinite(n) ? n : null;
}

// Nome, escolha e quantidade a partir da primeira parte da linha.
export function lerCabecaDaLinha(txt) {
  let nome = txt.replace(/^-\s*/, '').trim();
  let q = 1;
  const mq = /\s+x(\d+)$/.exec(nome);
  if (mq) {
    q = parseInt(mq[1], 10);
    nome = nome.slice(0, mq.index).trim();
  }
  let escolha = [];
  const me = /\s*\[([^\]]*)\]$/.exec(nome);
  if (me) {
    escolha = me[1].split(/,\s+/).map((x) => x.trim()).filter((x) => x !== '');
    nome = nome.slice(0, me.index).trim();
  }
  return { nome, escolha, q };
}

// Escolhas livres de uma linha ("escolha Primal Element: Fire") para `campos: { chave: valor }`, pelo nome do
// campo nos dados (`campos[].texto`, ou a chave). Devolve também as que não são campo da opção.
export function lerCamposLivres(op, partes) {
  const campos = {};
  const estranhas = [];
  for (const p of partes || []) {
    const m = /^([^:]+):\s*(.*)$/.exec(p);
    const alvo = m && ((op && op.campos) || []).find((c) => normalizarNome(c.texto) === normalizarNome(m[1]) || c.chave === m[1].trim());
    if (!alvo) { estranhas.push(p); continue; }
    if (m[2].trim()) campos[alvo.chave] = m[2].trim();
  }
  return { campos, estranhas };
}

export function importarTexto(texto, dados) {
  if (textoEmIngles(texto)) {
    const { volta } = escolhasTraduzidas(dados);
    texto = traduzirTextoDaBuild(String(texto).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), 'pt', { escolha: (x) => volta[x] || x });
  }
  const ix = indexarDados(dados);
  const avisos = []; // { etiqueta, texto }
  const linhas = String(texto).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  while (i < linhas.length && linhas[i].trim() === '') i++;
  if (linhas[i] !== 'WAIFU CATALOG BUILD') {
    throw new ErroDeImportacao('O texto não começa com "WAIFU CATALOG BUILD": não é uma build do Builder.');
  }
  const fmt = /^Formato:\s*(.+)$/.exec(linhas[i + 1] || '');
  if (!fmt || fmt[1].trim() !== FORMATO) {
    throw new ErroDeImportacao('Formato não reconhecido (' + (fmt ? fmt[1].trim() : 'ausente') + '). Este Builder abre só ' + FORMATO + '.');
  }
  // blocos
  const blocos = new Map();
  let atual = null;
  for (let k = i + 2; k < linhas.length; k++) {
    const m = /^##\s+(.+?)\s*$/.exec(linhas[k]);
    if (m) {
      const t = m[1];
      if (blocos.has(t)) throw new ErroDeImportacao('Bloco repetido: ' + t + '.');
      if (!TITULOS_BLOCO.includes(t)) avisos.push({ etiqueta: 'AVISO', texto: 'Bloco desconhecido ignorado: ' + t + '.' });
      atual = [];
      blocos.set(t, atual);
    } else if (atual) {
      if (linhas[k].trim() !== '') atual.push(linhas[k]);
    }
  }
  const estado = estadoVazio();
  estado.desconhecidas = [];
  // Regras da casa (fora do livro): só a entrada volta; o resto é recalculado.
  if (blocos.has('Regras da casa')) {
    const cr = normalizarRegrasDaCasa(lerBlocoDaCasa(blocos.get('Regras da casa')), dados.casa && dados.casa.catalogo);
    if (cr) estado.regrasDaCasa = cr;
  }

  // Resumo
  for (const l of blocos.get('Resumo') || []) {
    const m = /^([^:]+):\s*(.*)$/.exec(l);
    if (!m) continue;
    const v = m[2].trim();
    if (m[1] === 'Contractor') estado.contractor = v;
    else if (m[1] === 'Mundo inicial') {
      const mm = /^(.*?)\s*\[([^\]]*)\]$/.exec(v);
      if (mm) {
        estado.mundo = mm[1];
        estado.condicao = mm[2];
      } else estado.mundo = v;
    } else if (m[1] === 'DR') {
      if (/^x$/i.test(v)) estado.drx = true;
      else estado.dr = numero(v) == null ? 1 : numero(v);
    } else if (m[1] === 'DR do mundo') estado.dr = numero(v) == null ? 1 : numero(v);
    else if (m[1] === 'Empréstimo na criação') estado.emprestimo = numero(v) || 0;
    else if (m[1] === 'Nome do empréstimo na criação') estado.emprestimoNome = v;
    else if (m[1] === 'Arquétipos da origem') estado.arquetipos = v.split(',').map((x) => x.trim()).filter(Boolean);
    else if (m[1] === 'Tier do contractor') estado.tierContractor = v;
    else if (m[1] === 'Tier atual do contractor') { if (normalizarTier(v) != null) estado.tierAtualContractor = normalizarTier(v); }
    else if (m[1] === 'Chargen') estado.chargenEncerrado = /encerrado/i.test(v);
    else if (m[1] === 'DR X, 7 dias') estado.drxSeteDias = /acabaram/i.test(v);
    else if (m[1] === 'Ordem dos contractors') {
      estado.ordemContractors = v.split(',').map((x) => x.trim().toLowerCase()).map((x) => {
        const mt = /^team\s+(\d+)$/.exec(x);
        return x === 'partner' ? 'parceiro' : x === 'contractor' ? 'contractor' : mt ? 'eq:' + (Number(mt[1]) - 1) : '';
      }).filter(Boolean);
    }
    else if (m[1] === '180 dias como contractor') estado.passaram180Dias = /passaram/i.test(v);
    else if (m[1] === 'Meses de contrato') estado.mesesDeContrato = Math.max(0, Math.trunc(numero(v) || 0));
    else if (m[1] === 'Tempest, quem usa') {
      // "contractor, parceiro | com joia: Ana; Bruno | sem joia: Carla"; saves antigos traziam "séquito N".
      const partes = v.split('|').map((x) => x.trim());
      const quem = {};
      let sequito = null;
      for (const p of partes) {
        const lista = /^(com|sem) joia:\s*(.*)$/i.exec(p);
        if (lista) for (const n of lista[2].split(';').map((x) => x.trim()).filter(Boolean)) quem[normalizarNome(n)] = lista[1].toLowerCase() === 'com';
        const sq = /s[ée]quito\s+(\d+)/i.exec(p);
        if (sq) sequito = Number(sq[1]);
      }
      const cab = partes.filter((p) => !/^(com|sem) joia:/i.test(p)).join(', ');
      estado.tempest = { contractor: /\bcontractor\b/i.test(cab), parceiro: /\bparceiro\b/i.test(cab), sequito, quem };
    }
  }

  const buscar = (cat, nome) => {
    const mp = ix.porNome.get(cat);
    return mp ? mp.get(normalizarNome(nome)) : null;
  };

  // Intensity
  for (const l of blocos.get('Intensity') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const op = buscar('intensity', partes[0]);
    if (!op) estado.desconhecidas.push({ bloco: 'Intensity', texto: partes[0] });
    else estado.intensity.push(op.id);
  }

  // Origem do parceiro (Couple's Account) e equipe (With A Little Help From My Friends)
  const camposDaLinha = (partes) => {
    const campos = {};
    for (const p of partes) {
      const mc = /^(\S+)\s*(.*)$/.exec(p);
      if (mc && mc[1] !== 'desconto' && mc[1] !== 'escolha') campos[mc[1]] = mc[2];
    }
    return campos;
  };
  const livresDaLinha = (partes) => partes.map((p) => /^escolha\s+(.*)$/.exec(p)).filter(Boolean).map((m) => m[1]);
  for (const l of blocos.get('Partner Origin') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const cab = lerCabecaDaLinha(partes[0]);
    const campos = camposDaLinha(partes.slice(1));
    if (/^\S+\s*>\s*\S+$/.test(campos.tier || '')) continue; // Waifu Perk da origem do parceiro: lido no fim
    const op = buscar('origens', cab.nome);
    if (!op) {
      estado.desconhecidas.push({ bloco: 'Partner Origin', texto: cab.nome });
      continue;
    }
    estado.origemParceiro = { nome: (campos.parceiro || '').trim(), id: op.id, escolha: cab.escolha.join(', ') };
    const lidosP = lerCamposLivres(op, livresDaLinha(partes.slice(1)));
    for (const x of lidosP.estranhas) estado.desconhecidas.push({ bloco: 'Partner Origin', opcao: op.nome, texto: x, escolha: true });
    if (Object.keys(lidosP.campos).length) estado.origemParceiro.campos = lidosP.campos;
    if (campos.obra && campos.obra.trim() && ((op.custo && op.custo.tipo === 'precoDoTier') || op.personagem === 'semPreco')) estado.origemParceiro.obra = campos.obra.trim();
    if (campos.custo !== undefined && op.custo && op.custo.tipo === 'formula') estado.origemParceiro.custoManual = numero(campos.custo) || 0;
    if (normalizarTier(campos['tier-atual']) != null) estado.origemParceiro.tierAtual = normalizarTier(campos['tier-atual']);
  }
  for (const l of blocos.get('Team') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const campos = camposDaLinha(partes.slice(1));
    const membro = { nome: partes[0] === '-' ? '' : partes[0], id: '', escolha: '' };
    if (campos.origem) {
      const cab = lerCabecaDaLinha(campos.origem);
      const op = buscar('origens', cab.nome);
      if (!op) estado.desconhecidas.push({ bloco: 'Team', texto: cab.nome });
      else {
        membro.id = op.id;
        membro.escolha = cab.escolha.join(', ');
        const lidosM = lerCamposLivres(op, livresDaLinha(partes.slice(1)));
        for (const x of lidosM.estranhas) estado.desconhecidas.push({ bloco: 'Team', opcao: op.nome, texto: x, escolha: true });
        if (Object.keys(lidosM.campos).length) membro.campos = lidosM.campos;
      }
    }
    if (campos.obra && campos.obra.trim()) membro.obra = campos.obra.trim();
    if (normalizarTier(campos['tier-atual']) != null) membro.tierAtual = normalizarTier(campos['tier-atual']);
    estado.equipe.push(membro);
  }

  // Blocos de opção
  const mapaBlocos = BLOCOS.filter((b) => b.categoria !== 'intensity');
  const comprasPorChave = new Map();
  for (const b of mapaBlocos) {
    const ls = blocos.get(b.titulo) || [];
    for (const l of ls) {
      if (!l.startsWith('- ')) continue;
      const partes = partirCampos(l.slice(2));
      const cab = lerCabecaDaLinha(partes[0]);
      const campos = {};
      const descontos = [];
      const livres = [];
      for (const p of partes.slice(1)) {
        const mc = /^(\S+)\s*(.*)$/.exec(p);
        if (!mc) continue;
        if (mc[1] === 'desconto') descontos.push(mc[2]);
        else if (mc[1] === 'escolha') livres.push(mc[2]);
        else campos[mc[1]] = mc[2];
      }
      if (campos['gratis-de'] !== undefined) continue; // brinde: recalculado
      if (b.categoria === 'origens' && campos.contractor !== undefined) continue; // Waifu Perk da origem: lido no fim
      const op = buscar(b.categoria, cab.nome);
      if (!op) {
        estado.desconhecidas.push({ bloco: b.titulo, texto: cab.nome });
        continue;
      }
      const lidos = lerCamposLivres(op, livres);
      for (const x of lidos.estranhas) estado.desconhecidas.push({ bloco: b.titulo, opcao: op.nome, texto: x, escolha: true });
      const temCampos = Object.keys(lidos.campos).length > 0;
      if (b.categoria === 'origens') {
        estado.origem = { id: op.id, escolha: cab.escolha.join(', ') };
        if (temCampos) estado.origem.campos = lidos.campos;
        if (campos.obra && campos.obra.trim() && ((op.custo && op.custo.tipo === 'precoDoTier') || op.personagem === 'semPreco')) estado.origem.obra = campos.obra.trim();
        if (campos.custo !== undefined && op.custo && op.custo.tipo === 'formula') estado.origem.custoManual = numero(campos.custo) || 0;
        continue;
      }
      const compra = { id: op.id, escolha: cab.escolha.length ? cab.escolha : undefined, quantidade: cab.q };
      if (!compra.escolha) delete compra.escolha;
      if (temCampos) compra.campos = lidos.campos;
      if (compra.quantidade === 1) delete compra.quantidade;
      const custoFormula = op.custo && ['formula', 'diferencaDeTier', 'percentualDoTier'].includes(op.custo.tipo);
      const ms = campos.swap !== undefined ? /^(\S+)\s*>\s*(\S+)(?:\s+(\S+))?/.exec(campos.swap) : null;
      if (ms) compra.swap = { de: /^\d+$/.test(ms[1]) ? Number(ms[1]) : ms[1], para: /^\d+$/.test(ms[2]) ? Number(ms[2]) : ms[2], situacao: ms[3] || 'nova' };
      else if (custoFormula && campos.custo !== undefined) compra.custoManual = (numero(campos.custo) || 0) + sumDescontosManuais(descontos, false);
      for (const d of descontos) {
        const md = /^(\d+)\s*\((.*)\)$/.exec(d);
        if (!md) continue;
        const motivo = md[2];
        if (/^informado/.test(motivo)) compra.descontoManual = (compra.descontoManual || 0) + parseInt(md[1], 10);
        else if (/^rebate:\s*(.+)$/.test(motivo)) compra.rebates = (compra.rebates || []).concat(/^rebate:\s*(.+)$/.exec(motivo)[1].trim());
        else if (/^condição declarada:\s*(.+)$/.test(motivo)) {
          compra.declaracoes = (compra.declaracoes || []).concat(/^condição declarada:\s*(.+)$/.exec(motivo)[1].trim());
        }
      }
      if (campos['sem-rebate']) compra.rebatesTirados = campos['sem-rebate'].split(';').map((x) => x.trim()).filter(Boolean);
      if (op.compraPorPessoa) {
        // Cada linha de Template Stacking é um template de uma pessoa: não junta com outra linha igual.
        const ehTemplate = /^outros-perks\/template-stacking-/.test(op.id);
        if (campos.pessoa && campos.pessoa.trim()) compra.pessoa = campos.pessoa.trim();
        else if (ehTemplate) compra.pessoa = 'contractor';
        // O template pode ter vírgula ("Goku, Super Saiyan"); o texto antigo, com as cópias marcadas, fica em lista
        // para o motor converter (migrarTemplateStacking).
        if (Array.isArray(compra.escolha) && !(campos.pessoa === undefined && compra.escolha.every((x) => /^\d+\s*ª\s*cópia\s+na\s+pessoa$/i.test(x)))) compra.escolha = compra.escolha.join(', ');
        if (campos.pessoa === undefined && Array.isArray(compra.escolha)) delete compra.pessoa;
        estado.compras.push(compra);
        continue;
      }
      // (também a linha com pessoa de opção que só vira cópia por pessoa com uma Intensity, como o Warranty Plan no À la carte)
      if (campos.pessoa && campos.pessoa.trim()) {
        // Cópia por pessoa (Paper Trail): cada linha com "pessoa" é uma cópia dessa pessoa; não junta com outra.
        for (let i = 0; i < (compra.quantidade || 1); i++) estado.compras.push({ id: op.id, pessoa: campos.pessoa.trim() });
        continue;
      }
      const chave = JSON.stringify([compra.id, compra.escolha || null, compra.custoManual || 0, compra.swap || null, compra.campos || null]);
      if (comprasPorChave.has(chave)) {
        const ex = comprasPorChave.get(chave);
        ex.quantidade = (ex.quantidade || 1) + (compra.quantidade || 1);
      } else {
        comprasPorChave.set(chave, compra);
        estado.compras.push(compra);
      }
    }
  }

  // Companions. As ganhas em missão ou PvP voltam pela linha da missão ou da luta; aqui só marcam o lugar delas no
  // séquito (ordemCompanions), para a ordem do texto voltar igual.
  const ordemCp = [];
  const vistasCp = {};
  for (const l of blocos.get('Companions') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const c = { nome: partes[0].replace(/^-\s*/, '').trim() };
    for (const p of partes.slice(1)) {
      const mc = /^(\S+)\s*(.*)$/.exec(p);
      if (!mc) continue;
      const v = mc[2];
      switch (mc[1]) {
        case 'obra': c.obra = v === '-' ? '' : v; break;
        case 'tier': c.tier = v.toUpperCase() === 'X' || v.toUpperCase() === 'Y' || v.toUpperCase() === 'Z' ? v.toUpperCase() : numero(v); break;
        case 'entrada': c.entrada = v; break;
        case 'papel': c.papel = v; break;
        case 'de': c.de = v; break;
        case 'perk': c.perk = v; break;
        case 'estado': c.estado = v; break;
        case 'gratis-de': c.gratisDe = v; break;
        case 'tier-atual': if (normalizarTier(v) != null) c.tierAtual = normalizarTier(v); break;
        case 'mes-do-bonus': if (Math.trunc(numero(v) || 0) > 0) c.bonusMes = Math.trunc(numero(v)); break;
        case 'bonus': c.bonusValor = Math.max(0, Math.trunc(numero(v) || 0)); break;
        default: break;
      }
    }
    if (c.gratisDe && (c.gratisDe.startsWith(PREFIXO_MISSAO) || c.gratisDe.startsWith(PREFIXO_PVP))) { // vem da linha da missão ou da luta de PvP
      const k = chaveDeCompanionGanha(c.gratisDe, c.nome);
      vistasCp[k] = (vistasCp[k] || 0) + 1;
      ordemCp.push(vistasCp[k] > 1 ? k + '#' + vistasCp[k] : k);
      continue;
    }
    estado.companions.push(c);
    ordemCp.push('c');
  }
  // Só guarda a ordem quando alguma ganha vem antes de uma companion própria (senão é a ordem de sempre).
  if (ordemCp.some((x, k) => x !== 'c' && ordemCp.indexOf('c', k) > k)) estado.ordemCompanions = ordemCp;
  // Waifu Perks: cada linha volta para a pessoa do campo "companion", na ordem do texto.
  const perksDeGanhas = []; // de companions ganhas em missão ou PvP: voltam para o item depois que missões e lutas forem lidas
  for (const l of [].concat(blocos.get('Origin') || [], blocos.get('Partner Origin') || [], blocos.get('Waifu Perks') || [])) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const titulo = partes[0].trim();
    const campos = partes.slice(1).map((p) => /^(\S+)\s*(.*)$/.exec(p)).filter(Boolean);
    if (!campos.some((m) => m[1] === 'tier' && /^\S+\s*>\s*\S+$/.test(m[2])) && !campos.some((m) => m[1] === 'companion' || m[1] === 'contractor')) continue; // não é linha de Waifu Perk
    const campo = campos.find((m) => ['companion', 'contractor', 'parceiro'].includes(m[1]));
    const dona = !campo ? null
      : campo[1] === 'contractor' ? estado.origem || null
        : campo[1] === 'parceiro' ? estado.origemParceiro || null
          : estado.companions.find((c) => normalizarNome(c.nome) === normalizarNome(campo[2]));
    if (titulo && !dona && campo && campo[1] === 'companion') { perksDeGanhas.push([campo[2], titulo]); continue; }
    if (!titulo || !dona) continue;
    dona.waifuPerks = (dona.waifuPerks || []).concat([titulo]);
  }
  // Missões e ajustes
  const camposDe = (l) => {
    const partes = partirCampos(l.slice(2));
    const c = { nome: partes[0].trim() };
    for (const p of partes.slice(1)) {
      const mc = /^(\S+)\s*(.*)$/.exec(p);
      if (mc) c[mc[1]] = mc[2];
    }
    return c;
  };
  const buscarPerk = (nome) => {
    const n = normalizarNome(nome);
    for (const cat of Object.values(dados.categorias)) for (const op of cat.opcoes) if (normalizarNome(op.nome) === n) return op;
    return null;
  };
  for (const l of blocos.get('Mission Rewards') || []) {
    if (!l.startsWith('- ')) continue;
    const c = camposDe(l);
    const itens = [];
    let recusaCred = 0;
    let recusaImg = 0;
    const objetivos = [];
    const condicoes = [];
    let bonusFeito = 0;
    for (const p of partirCampos(l.slice(2)).slice(1)) {
      const mo = /^objetivo\s+(.+)$/.exec(p);
      if (mo) { objetivos.push({ texto: mo[1].trim() }); continue; }
      const mx = /^extra\s+\+(\d+)(\s+feito)?\s+(.+)$/.exec(p);
      if (mx) {
        const o = { texto: mx[3].trim(), extra: Number(mx[1]) };
        if (mx[2]) { o.feito = true; bonusFeito += o.extra; }
        objetivos.push(o);
        continue;
      }
      const mc = /^condicao\s+(.+)$/.exec(p);
      if (mc) { condicoes.push(mc[1].trim()); continue; }
      const mi = /^(perk|companion)\s+(.*)$/.exec(p);
      if (!mi) continue;
      const r = lerItemDeMissao(mi[1], mi[2], buscarPerk);
      if (r.erro) { estado.desconhecidas.push({ bloco: 'Mission Rewards', texto: r.erro }); continue; }
      itens.push(r.item);
      recusaCred += r.valor;
      recusaImg += r.valorImg;
    }
    const m = { nome: c.nome, creditos: Math.max(0, (numero(c.ganho) || 0) - recusaCred - bonusFeito) };
    if (itens.length) m.itens = itens;
    if (objetivos.length) m.objetivos = objetivos;
    if (condicoes.length) m.condicoes = condicoes;
    if (c.obrigatoria != null) m.obrigatoria = true;
    if (c.local) m.local = c.local;
    if (c.escopo) m.escopo = c.escopo;
    if (c.categoria) m.categoria = c.categoria;
    if (c.situacao && c.situacao !== 'concluida') {
      m.situacao = c.situacao;
      const mr = /^(\d+)(?:\s*\+\s*(\d+)\s*IMG)?/.exec(c.recompensa || '');
      m.creditos = mr ? Number(mr[1]) : 0;
      if (mr && mr[2]) m.img = Number(mr[2]);
    }
    if (c['ganho-img']) m.img = Math.max(0, (numero(c['ganho-img']) || 0) - recusaImg);
    if (c.outras) m.outras = c.outras;
    estado.missoes.push(m);
  }
  for (const l of blocos.get('PvP Rewards') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const b = { nome: partes[0].trim(), tipo: 'outro', resultado: 'andamento' };
    const itens = [];
    const perdas = [];
    for (const p of partes.slice(1)) {
      const mc = /^(\S+)\s*(.*)$/.exec(p.trim());
      if (!mc) continue;
      const [, k, v] = mc;
      if (k === 'perk' || k === 'companion') {
        const r = lerItemDeMissao(k, v, buscarPerk);
        if (r.erro) estado.desconhecidas.push({ bloco: 'PvP Rewards', texto: r.erro });
        else itens.push(r.item);
      } else if (k === 'perda') { if (v.trim()) perdas.push(v.trim()); }
      else if (k === 'premio') b.creditos = numero(v) || 0;
      else if (k === 'aposta') b.aposta = numero(v) || 0;
      else if (['tipo', 'resultado', 'local', 'quando', 'oponente', 'estilo'].includes(k)) b[k] = v.trim();
      else if (['aliados', 'lutaram', 'baixas', 'conheceu', 'notas', 'outras'].includes(k)) b[k] = v.trim().replace(/ ¶ /g, '\n');
    }
    if (itens.length) b.itens = itens;
    if (perdas.length) b.perdas = perdas;
    estado.batalhasPvp.push(b);
  }
  for (const [nome, titulo] of perksDeGanhas) {
    const it = [].concat(...[].concat(estado.missoes, estado.batalhasPvp).map((x) => x.itens || []))
      .find((x) => x && x.tipo === 'companion' && normalizarNome(x.nome) === normalizarNome(nome));
    if (it) it.waifuPerks = (it.waifuPerks || []).concat([titulo]);
  }
  for (const l of blocos.get('Loans') || []) {
    if (!l.startsWith('- ')) continue;
    const c = camposDe(l);
    if (c.mes != null) {
      const n = (x) => Math.max(0, Math.trunc(numero(x) || 0));
      estado.emprestimos.push({ descricao: /^(Loan|Contract) month \d+$/.test(c.nome) ? '' : c.nome, mes: true, ...(numero(c.contrato) > 0 ? { contrato: Math.trunc(numero(c.contrato)) } : {}), juros: n(c.juros), isento: c.isento === 'sim', todoMes: c['todo-mes'] === 'sim', taxa: numero(c.taxa) || 0, pago: n(c.pago),
        credito: n(c['do-saldo']), emprestimo: n(c['no-emprestimo']), divida: n(c.divida) });
      continue;
    }
    // "Loan payment" é o nome que o motor dá a um pagamento sem descrição (os botões Pagar e Pagar tudo).
    const em = { descricao: c.nome === 'Loan payment' && (numero(c.valor) || 0) < 0 ? '' : c.nome, valor: numero(c.valor) || 0 };
    if (c.paga) em.paga = c.paga;
    estado.emprestimos.push(em);
  }
  for (const l of blocos.get('Mundos visitados') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const mm = /^(.*?)\s*(?:\[([^\]]*)\])?$/.exec(partes[0].trim());
    const dr = partes.slice(1).map((p) => /^DR\s+(\d+)$/.exec(p)).find(Boolean);
    estado.mundosVisitados.push({ mundo: mm[1].trim(), condicao: mm[2] || '', dr: dr ? Number(dr[1]) : null });
  }
  for (const l of blocos.get('Mundos visitados') || []) {
    const ma = /^Mundo atual:\s*(\d+)$/.exec(l.trim());
    if (ma && Number(ma[1]) <= estado.mundosVisitados.length) estado.mundoAtual = Number(ma[1]);
  }
  for (const l of blocos.get('Pessoas e tags') || []) {
    if (!l.startsWith('- ')) continue;
    const partes = partirCampos(l.slice(2));
    const nome = partes[0].trim();
    if (!nome) continue;
    const reg = { nome, mais: [], menos: [] };
    for (const p of partes.slice(1)) {
      const m = /^(mais|menos):\s*(.*)$/.exec(p.trim());
      if (m) reg[m[1]] = m[2].split(/\s*,\s*/).map(siglaDaTag).filter(Boolean);
    }
    estado.tagsPessoas[normalizarNome(nome)] = reg;
  }
  if (blocos.has('PvP')) {
    const pv = { contractor: true, fora: {}, tiers: {}, rides: 0 };
    let diario = false;
    const chave = (n) => (normalizarNome(n) === 'contractor' ? 'contractor' : 'm:' + normalizarNome(n));
    for (const l of blocos.get('PvP')) {
      const m = /^([^:]+):\s*(.*)$/.exec(l);
      if (!m) continue;
      const v = m[2].trim();
      if (m[1] === 'Contractor no séquito') pv.contractor = !/^n[ãa]o$/i.test(v);
      else if (m[1] === 'Fora da luta') for (const n of v.split(';')) { if (n.trim()) pv.fora[chave(n.trim())] = true; }
      else if (m[1] === 'Tier efetivo') for (const par of v.split(';')) {
        const mm = /^(.*?)\s*=\s*(\S+)$/.exec(par.trim());
        if (mm && normalizarTier(mm[2]) != null) pv.tiers[chave(mm[1])] = normalizarTier(mm[2]);
      }
      else if (m[1] === 'Scanned Rides') pv.rides = Math.max(0, parseInt(v, 10) || 0);
      else if (m[1] === 'Diário de PvP') diario = true; // linha antiga (o diário agora fica sempre na aba PvP)
    }
    if (!diario || blocos.get('PvP').length > 1) estado.pvp = pv;
  }
  for (const l of blocos.get('Intensity Buybacks') || []) {
    if (!l.startsWith('- ')) continue;
    const c = camposDe(l);
    const op = buscar('intensity', c.nome);
    if (!op) {
      estado.desconhecidas.push({ bloco: 'Intensity Buybacks', texto: c.nome });
      continue;
    }
    estado.recompras.push({ id: op.id, pontos: numero(c.pontos) || 0 });
  }
  // Caixinha dos 180 dias do Intensity Buybacks: o texto novo traz "180 dias como contractor: passaram" no Resumo.
  // Texto da versão anterior (sem essa linha): com o chargen encerrado e pontos pagos, o erro dos 180 dias só sumia do
  // bloco Avisos com ela marcada; então, se o bloco Avisos veio e não tem esse erro, ela volta marcada.
  const avisosDoTexto = blocos.get('Avisos');
  if (estado.chargenEncerrado && !(Math.trunc(Number(estado.mesesDeContrato) || 0) >= 6) && avisosDoTexto && estado.recompras.some((r) => Math.trunc(Number(r.pontos) || 0) > 0) && !avisosDoTexto.some((l) => AVISO_DOS_180_DIAS.test(l))) {
    estado.passaram180Dias = true;
  }
  for (const l of blocos.get('Specific credit modifiers') || []) {
    if (!l.startsWith('- ')) continue;
    const c = camposDe(l);
    const aj = { descricao: c.nome, valor: numero(c.valor) || 0 };
    if (numero(c.img)) aj.img = numero(c.img);
    if (c.troca != null) aj.troca = true;
    estado.ajustes.push(aj);
  }
  if (estado.desconhecidas.length === 0) delete estado.desconhecidas;
  return { estado, avisos };
}

function sumDescontosManuais() {
  return 0;
}

// Importa, recalcula e compara com o texto de entrada. `diferencas` lista as linhas que mudaram.
export function importarEConferir(texto, dados) {
  const { estado, avisos } = importarTexto(texto, dados);
  const recalculado = exportarTexto(estado, dados, { idioma: textoEmIngles(texto) ? 'en' : 'pt' });
  const diferencas = [];
  const norm = (t) =>
    String(t)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .filter((l) => !l.startsWith('Builder:') && l.trim() !== '');
  const a = secaoSemAvisos(norm(texto));
  const b = secaoSemAvisos(norm(recalculado));
  const max = Math.max(a.length, b.length);
  for (let k = 0; k < max; k++) {
    if (a[k] !== b[k]) diferencas.push({ texto: a[k] || '', recalculado: b[k] || '' });
  }
  for (const d of diferencas) {
    avisos.push({
      etiqueta: 'AVISO',
      texto: 'Linha diferente do recalculado: "' + d.texto + '" passou a "' + d.recalculado + '". O Builder usa o recalculado.',
    });
  }
  return { estado, avisos, diferencas, texto: recalculado };
}

function secaoSemAvisos(linhas) {
  let k = linhas.indexOf('## Avisos');
  if (k < 0) k = linhas.indexOf('## Warnings');
  return k < 0 ? linhas : linhas.slice(0, k);
}

// ---------------------------------------------------------------------------
// Texto em inglês
//
// Com o site em inglês, o texto sai com as palavras do formato em inglês: títulos de bloco, chaves, nomes de campo,
// valores fixos (entrada, situação, tipo de luta...), motivos dos descontos e avisos. Os nomes e as anotações que o
// usuário escreveu ficam como estão. O texto em português continua sendo o de salvar; a importação aceita os dois
// (ver docs/formato-da-build.md). A tradução é linha a linha, pela estrutura do formato, e tem volta para tudo o que
// a importação lê.

const TXEN_BLOCOS = { Resumo: 'Summary', 'Regras da casa': 'House rules', 'Mundos visitados': 'Visited worlds', 'Pessoas e tags': 'People and tags', 'Conferência': 'Check', Avisos: 'Warnings' };
const TXEN_CHAVES = {
  Formato: 'Format', Documento: 'Document', 'Mundo inicial': 'Starting world', 'DR do mundo': 'World DR', 'Budget inicial': 'Starting budget',
  'Empréstimo na criação': 'Chargen loan', 'Nome do empréstimo na criação': 'Chargen loan name', 'Limite de empréstimo': 'Loan limit', 'Verbas do DR X': 'DR X budgets', 'Verbas perdidas': 'Forfeited budgets',
  'Arquétipos da origem': 'Origin archetypes', 'Tier do contractor': 'Contractor tier', 'Tier atual do contractor': 'Contractor current tier', 'DR X, 7 dias': 'DR X, 7 days', 'Ordem dos contractors': 'Contractor order', '180 dias como contractor': '180 days as contractor', 'Meses de contrato': 'Contract months', 'Salário pago (USD)': 'Salary paid (USD)', 'Bônus de captura (USD)': 'Capture bonus (USD)', 'Tempest, quem usa': 'Tempest, wearing',
  'Soma das cláusulas': 'Sum of clauses', Conta: 'Total', 'Saldo devedor': 'Amount owed', 'Limite de empréstimo atual': 'Current loan limit', 'Mundo atual': 'Current world',
  'Contractor no séquito': 'Contractor in retinue', 'Fora da luta': 'Out of the fight', 'Tier efetivo': 'Effective tier', 'Diário de PvP': 'PvP log',
  'Empréstimo': 'Loan', 'Regras da casa': 'House rules', Ganhos: 'Gained', Gastos: 'Spent', 'Saldo final': 'Final balance', 'Dívida': 'Debt', 'IMG gastos': 'IMG spent', 'IMG ganhos': 'IMG gained', 'IMG saldo': 'IMG balance',
  'Capturas em andamento': 'Captures in progress', 'Previsto das capturas': 'Expected from captures', 'IMG previsto das capturas': 'IMG expected from captures',
};
// Valor de uma chave que também muda de língua.
const TXEN_VALOR_DA_CHAVE = {
  Chargen: { encerrado: 'finished' },
  'DR X, 7 dias': { acabaram: 'over' },
  '180 dias como contractor': { passaram: 'passed' },
  'Dívida': { sim: 'yes', 'não': 'no' },
  'Contractor no séquito': { 'não': 'no' },
};
const TXEN_VERBAS = { origem: 'origin', 'bindings e lures': 'bindings and lures', 'sanctuaries e strongholds': 'sanctuaries and strongholds', livre: 'discretionary' };
const TXEN_CAMPOS = {
  pessoa: 'person', parceiro: 'partner', obra: 'from', escolha: 'choice', custo: 'cost', 'custo-img': 'cost-img', lista: 'list', desconto: 'discount', 'gratis-de': 'free-from',
  'sem-rebate': 'no-rebate', saldo: 'balance', 'tier-final': 'final-tier', 'tier-atual': 'current-tier', entrada: 'entry', papel: 'role', de: 'of', estado: 'status', acrescimo: 'surcharge',
  ganho: 'gain', 'ganho-img': 'gain-img', previsto: 'expected', 'previsto-img': 'expected-img', venda: 'sale', 'venda-img': 'sale-img', 'preco-de': 'price-of', devolucao: 'refund', 'sem-devolucao': 'no-refund',
  local: 'location', escopo: 'scope', categoria: 'category', situacao: 'state', recompensa: 'reward', obrigatoria: 'mandatory', objetivo: 'objective',
  condicao: 'condition', outras: 'other', tipo: 'type', resultado: 'result', quando: 'when', oponente: 'opponent', estilo: 'style', premio: 'prize',
  aposta: 'wager', perda: 'loss', aliados: 'allies', lutaram: 'fought', baixas: 'casualties', conheceu: 'met', notas: 'notes', valor: 'value',
  devedor: 'owed', pontos: 'points', origem: 'origin', paga: 'pays', 'mes-do-bonus': 'bonus-month', bonus: 'bonus',
  mes: 'month', contrato: 'contract', juros: 'interest', isento: 'waived', 'todo-mes': 'every-month', taxa: 'rate', pago: 'paid', 'do-saldo': 'from-balance', 'no-emprestimo': 'onto-loan', divida: 'debt',
};
const TXEN_VALORES = {
  entrada: { compra: 'buy', captura: 'capture', andamento: 'capture-in-progress', gratis: 'free', origem: 'origin' },
  papel: { figurante: 'extra' },
  estado: { 'no séquito': 'in retinue', vendida: 'sold', morta: 'dead', exilada: 'exiled', trocada: 'traded', levada: 'taken' },
  situacao: { concluida: 'done', andamento: 'ongoing', falhou: 'failed' },
  tipo: { invadido: 'invaded', invasao: 'invasion', 'contra-invasao': 'counter-invasion', aliado: 'ally', arranjada: 'arranged', duelo: 'duel', outro: 'other' },
  resultado: { vitoria: 'won', derrota: 'lost', andamento: 'ongoing' },
  obrigatoria: { sim: 'yes' },
  isento: { sim: 'yes' },
  'todo-mes': { sim: 'yes' },
  pessoa: { parceiro: 'partner' },
};
const TXEN_SWAP = { nova: 'new', comprada: 'bought', outra: 'other' };
const TXEN_ETIQUETAS = { ERRO: 'ERROR', AVISO: 'WARNING', 'NÃO CONFIRMADO': 'UNCONFIRMED', 'NÃO IMPLEMENTADA': 'NOT IMPLEMENTED' };
// Motivos de desconto que a importação lê (o resto é recalculado).
const TXEN_MOTIVOS = [['informado pelo usuário', 'entered by the user'], ['condição declarada: ', 'declared condition: ']];
// Blocos cujas linhas "- " não são compras de opção (a escolha entre colchetes, se houver, não é valor dos dados).
const TXEN_SEM_ESCOLHA = new Set(['Companions', 'Waifu Perks', 'Mission Rewards', 'PvP Rewards', 'Loans', 'Specific credit modifiers', 'Intensity Buybacks', 'Mundos visitados', 'Pessoas e tags', 'Avisos', 'PvP']);

function txenInverso(mapa) {
  return Object.fromEntries(Object.entries(mapa).map(([a, b]) => [b, a]));
}

// Dicionários para um sentido ('en': português para inglês; 'pt': de volta).
function txenDicionario(para, extra) {
  const inv = para === 'pt';
  const m = (x) => (inv ? txenInverso(x) : x);
  const valores = {};
  for (const [k, v] of Object.entries(TXEN_VALORES)) valores[inv ? TXEN_CAMPOS[k] : k] = m(v);
  const valorDaChave = {};
  for (const [k, v] of Object.entries(TXEN_VALOR_DA_CHAVE)) valorDaChave[inv ? TXEN_CHAVES[k] || k : k] = m(v);
  return {
    para,
    blocos: m(TXEN_BLOCOS),
    chaves: m(TXEN_CHAVES),
    valorDaChave,
    verbas: m(TXEN_VERBAS),
    campos: m(TXEN_CAMPOS),
    valores,
    swap: m(TXEN_SWAP),
    etiquetas: m(TXEN_ETIQUETAS),
    escolha: extra.escolha || ((x) => x),
    texto: extra.texto || ((x) => x),
    nomeDeLuta: extra.nomeDeLuta || ((x) => x),
  };
}

// "Chave: valor" fora das linhas "- ".
function txenChave(l, d, bloco) {
  const m = /^([^:]+):(\s*)(.*)$/.exec(l);
  if (!m) return l;
  const k = m[1];
  let v = m[3];
  const kPt = d.para === 'en' ? k : d.chaves[k] || k;
  if (kPt === 'Subtotal') {
    const tr = d.para === 'en' ? { gastos: 'spent', ganhos: 'gained' } : { spent: 'gastos', gained: 'ganhos' };
    v = v.replace(/\b(gastos|ganhos|spent|gained)\b/g, (w) => tr[w] || w);
  } else if (kPt === 'Conta') {
    v = d.para === 'en' ? v.replace(' (vale 10 para budget e pagamentos)', ' (counts as 10 for budget and payments)') : v.replace(' (counts as 10 for budget and payments)', ' (vale 10 para budget e pagamentos)');
  } else if (kPt === 'Verbas do DR X' || kPt === 'Verbas perdidas') {
    v = v.split(', ').map((p) => {
      const mm = /^(.*?) (\d+ \(|\()(.*)$/.exec(p);
      if (!mm) return p;
      const resto = mm[2] + mm[3];
      return (d.verbas[mm[1]] || mm[1]) + ' ' + (d.para === 'en' ? resto.replace(/^(\d+) \(gasto /, '$1 (spent ') : resto.replace(/^(\d+) \(spent /, '$1 (gasto '));
    }).join(', ');
  } else if (kPt === 'Tempest, quem usa') {
    v = v.split(' | ').map((p) => {
      if (d.para === 'en') return p.replace(/^com joia:/, 'wearing:').replace(/^sem joia:/, 'not wearing:').replace(/^séquito (\d+)$/, 'retinue $1').replace(/\bparceiro\b/, 'partner');
      return p.replace(/^wearing:/, 'com joia:').replace(/^not wearing:/, 'sem joia:').replace(/^retinue (\d+)$/, 'séquito $1').replace(/\bpartner\b/, 'parceiro');
    }).join(' | ');
  } else if (kPt === 'Documento') {
    v = d.para === 'en' ? v.replace(/, export de (\S+)$/, ', exported on $1') : v.replace(/, exported on (\S+)$/, ', export de $1');
  } else if (d.valorDaChave[k] && d.valorDaChave[k][v] !== undefined) v = d.valorDaChave[k][v];
  void bloco;
  return (d.chaves[k] || k) + ':' + m[2] + v;
}

// Escolha entre colchetes no fim da primeira parte ("Nome [a, b] x2").
function txenCabeca(p, d) {
  return p.replace(/\[([^\]]*)\](?=(?:\s+x\d+)?$)/, (m, e) => '[' + e.split(', ').map(d.escolha).join(', ') + ']');
}

// Item de recompensa de missão ou luta: "companion Nome; Obra; tier N; papel; estado; de X; recusado +N" ou
// "perk Nome [escolha]; recusado +N".
function txenItem(tipo, v, d) {
  const partes = v.split('; ');
  const recusado = d.para === 'en' ? ['recusado', 'refused'] : ['refused', 'recusado'];
  return partes.map((x, i) => {
    if (x.startsWith(recusado[0] + ' ')) return recusado[1] + x.slice(recusado[0].length);
    if (tipo === 'perk') return i === 0 ? txenCabeca(x, d) : x;
    if (i === 3) return (d.valores[d.para === 'en' ? 'papel' : 'role'] || {})[x] || x;
    if (i === 4) return (d.valores[d.para === 'en' ? 'estado' : 'status'] || {})[x] || x;
    if (i > 4) return d.para === 'en' ? x.replace(/^de /, 'of ').replace(/^atual T/, 'current T').replace(/^bonus mês /, 'bonus month ') : x.replace(/^of /, 'de ').replace(/^current T/, 'atual T').replace(/^bonus month /, 'bonus mês ');
    return x;
  }).join('; ');
}

// Uma parte "campo valor" de uma linha "- ".
function txenCampo(p, d, bloco) {
  if (bloco === 'Pessoas e tags') return d.para === 'en' ? p.replace(/^mais:/, 'plus:').replace(/^menos:/, 'minus:') : p.replace(/^plus:/, 'mais:').replace(/^minus:/, 'menos:');
  if (p === 'troca de IMG' || p === 'IMG trade') return d.para === 'en' ? 'IMG trade' : 'troca de IMG';
  const m = /^(\S+)(\s*)(.*)$/.exec(p);
  if (!m) return p;
  const [, k, esp, v0] = m;
  let v = v0;
  const kPt = d.para === 'en' ? k : d.campos[k] || k;
  const k2 = d.campos[k] || k;
  if ((kPt === 'companion' || kPt === 'perk') && (bloco === 'Mission Rewards' || bloco === 'PvP Rewards')) v = txenItem(kPt, v, d);
  else if (kPt === 'origem' && bloco === 'Team') v = txenCabeca(v, d);
  else if (kPt === 'swap') v = v.replace(/(\S+)$/, (s) => d.swap[s] || s);
  else if (kPt === 'extra') v = d.para === 'en' ? v.replace(/^(\+\d+) feito\b/, '$1 done') : v.replace(/^(\+\d+) done\b/, '$1 feito');
  else if (kPt === 'desconto' || kPt === 'acrescimo') {
    const md = /^(\d+) \((.*)\)$/.exec(v);
    if (md) {
      let mot = md[2];
      if (d.para === 'en') mot = d.texto(mot);
      else for (const [pt, en] of TXEN_MOTIVOS) if (mot.startsWith(en)) mot = pt + mot.slice(en.length);
      v = md[1] + ' (' + mot + ')';
    }
  } else if (kPt === 'gratis-de') v = d.para === 'en' ? d.texto(v) : v.replace(/^Mission: /, PREFIXO_MISSAO);
  else if (kPt === 'preco-de') v = d.escolha(v);
  else {
    const tab = d.valores[k];
    if (tab && tab[v] !== undefined) v = tab[v];
  }
  return k2 + esp + v;
}

function txenLinhaItem(l, d, bloco) {
  const partes = l.slice(2).split(' | ');
  let cab = partes[0];
  if (!TXEN_SEM_ESCOLHA.has(bloco) && bloco !== 'Team') cab = txenCabeca(cab, d);
  if (bloco === 'PvP Rewards' && d.para === 'en') cab = d.nomeDeLuta(cab);
  return '- ' + [cab].concat(partes.slice(1).map((p) => txenCampo(p, d, bloco))).join(' | ');
}

// Traduz o texto wcb/1 inteiro. `para`: 'en' ou 'pt'. `extra`: { texto, escolha, nomeDeLuta }, funções de tradução do
// que vem do motor e dos dados (só para 'en'; a volta usa `escolha`).
export function traduzirTextoDaBuild(texto, para, extra = {}) {
  const d = txenDicionario(para, extra);
  let bloco = null; // título em português
  const out = [];
  for (const l of String(texto).split('\n')) {
    const mb = /^##\s+(.+?)\s*$/.exec(l);
    if (mb) {
      const t = mb[1];
      bloco = para === 'en' ? t : d.blocos[t] || t;
      out.push('## ' + (d.blocos[t] || t));
      continue;
    }
    if (!bloco || l.trim() === '' || l === 'WAIFU CATALOG BUILD') { out.push(bloco ? l : (/^[^:]+:/.test(l) ? txenChave(l, d, bloco) : l)); continue; }
    if (bloco === 'Regras da casa') { out.push(traduzirLinhaDaCasa(l, para)); continue; }
    if (bloco === 'Avisos') {
      if (l === '- nenhum' || l === '- none') { out.push(para === 'en' ? '- none' : '- nenhum'); continue; }
      const ma = /^- \[([^\]]+)\] (.*)$/.exec(l);
      out.push(ma ? '- [' + (d.etiquetas[ma[1]] || ma[1]) + '] ' + (para === 'en' ? d.texto(ma[2]) : ma[2]) : l);
      continue;
    }
    if (l.startsWith('- ')) {
      if (bloco === 'Intensity') { out.push(l.replace(para === 'en' ? / \| valor (\S+)$/ : / \| value (\S+)$/, para === 'en' ? ' | value $1' : ' | valor $1')); continue; }
      out.push(txenLinhaItem(l, d, bloco));
      continue;
    }
    out.push(txenChave(l, d, bloco));
  }
  return out.join('\n');
}

// O texto está em inglês? (a segunda linha diz "Format:" em vez de "Formato:")
export function textoEmIngles(texto) {
  const ls = String(texto).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').filter((x) => x.trim() !== '');
  return /^Format:/.test(ls[1] || '');
}
