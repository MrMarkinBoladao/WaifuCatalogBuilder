// Build para colar: o texto curto da build, no mesmo jeito do export do Waifu Catalog Interactive
// (corrigido pelo WaifuCatalogBuildFix). Uma seção por categoria, uma linha por compra, com o custo
// e o saldo corrido entre colchetes. É o texto que vai para a conversa com a LLM.
// Os nomes de opção são os do documento (em inglês), como no Interactive.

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

const ENTRADA = { compra: 'buy', captura: 'capture', gratis: 'free', origem: 'origin', yeet: 'yeeted', drx: 'Danger Rating X contract partner' };
const PERK = { yeet: 'Yeet', 'slightly-used': 'Slightly Used', yoink: 'Yoink', 'yoink-gratis': 'Yoink (free)' };

const comSinalColar = (n) => (n > 0 ? '+' + n : String(n));

// Custo como no Interactive: "free", "-25", ou "-10 -2 IMG".
function custoColar(l) {
  const partes = [];
  if (l.custo > 0) partes.push('-' + l.custo);
  if ((l.custoImg || 0) > 0) partes.push('-' + l.custoImg + ' IMG');
  return partes.length ? partes.join(' ') : 'free';
}

function descontosColar(l) {
  const ds = (l.descontos || []).map((d) => d.motivo + ' -' + d.valor).concat((l.acrescimos || []).map((d) => d.motivo + ' +' + d.valor));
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
  return s.replace(/^Missão: /, 'Mission: ');
}

// Itens da recompensa de uma missão, em inglês.
function itensDeMissaoColar(l) {
  return (l.itens || []).map((it) => {
    const nome = it.tipo === 'companion' ? it.nome + '(' + tierGanhoColar(it) + ')' + (it.obra ? ' from ' + it.obra : '') : it.nome + (it.escolha ? ': ' + it.escolha : '');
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
// "T9", ou "T9 → T10" quando a história mudou o tier com que a companion veio da missão ou da luta.
function tierGanhoColar(it) {
  const atual = 'T' + (it.tier == null ? '?' : it.tier);
  return it.tierOriginal != null && String(it.tierOriginal) !== String(it.tier) ? 'T' + it.tierOriginal + ' → ' + atual : atual;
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

// Origens no formato do Interactive e do WaifuCatalogBuildFix:
//   You as Gray Fullbuster (Possess) of T6 from Fairy Tail
//   You as Reimu Hakurei (Substitute) of T5 from Touhou Project
//   Walked-In as Gawr Gura of T6 from Hololive
//   Dropped-In
// quem é quem fica no lugar de "You" (o nome do contractor, do parceiro ou do membro); rotulo vai na frente de
// Walked-In e Dropped-In ("Ana: Dropped-In"). Sem nome ou sem tier o formato não fecha e devolve null.
const TIPO_DE_ORIGEM = { 'origens/possess': 'Possess', 'origens/substitute': 'Substitute', 'origens/walk-in': 'Walk-In', 'origens/drop-in': 'Drop-In' };

function origemNoFormatoInteractive(id, quem, rotulo, escolha, obra) {
  const tipo = TIPO_DE_ORIGEM[id];
  if (!tipo) return null;
  const antes = rotulo ? rotulo + ': ' : '';
  if (tipo === 'Drop-In') return antes + 'Dropped-In';
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  if (!m || !m[1].trim()) return null;
  const de = obra ? ' from ' + obra : '';
  if (tipo === 'Walk-In') return antes + 'Walked-In as ' + m[1].trim() + ' of T' + m[2].toUpperCase() + de;
  return quem + ' as ' + m[1].trim() + ' (' + tipo + ') of T' + m[2].toUpperCase() + de;
}

function linhaOrigemColar(l, rs) {
  const parceiro = l.categoria === 'origens-parceiro';
  const nome = parceiro ? l.parceiro : rs.contractor;
  const s = origemNoFormatoInteractive(l.op && l.op.id, nome || (parceiro ? 'Your SO' : 'You'), nome || (parceiro ? 'Your SO' : ''), (l.escolha || []).join(', '), l.obra);
  if (!s) return null;
  if (l.custo < 0) return s + ' +' + -l.custo + ' refund [' + l.saldo + ']';
  const custo = l.op && l.op.id === 'origens/walk-in' && !(l.custo > 0) && !(l.custoImg > 0) ? '-0' : custoColar(l);
  return s + ' ' + custo + descontosColar(l) + ' [' + l.saldo + ']';
}

function linhaOpcaoColar(l, rs) {
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && rs) {
    const s = linhaOrigemColar(l, rs);
    if (s) return s;
  }
  let s = l.nome;
  if (l.escolha && l.escolha.length) s += ': ' + l.escolha.join(', ');
  // Template Stacking: para quem é o template ("Template Stacking I: Saiyan (for Ana)").
  if (l.pessoa) s += ' (for ' + (l.pessoa === 'contractor' ? (rs && (rs.contractorQuem || rs.contractor)) || 'you' : l.pessoa === 'parceiro' ? 'your SO' : l.pessoa) + ')';
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && l.obra) s += ' from ' + l.obra;
  if (l.swap) s += ' (T' + l.swap.de + ' → T' + l.swap.para + (l.swapDaParceiraDrx ? ', the DRX start companion, free' : l.swap.situacao === 'comprada' ? ', already in retinue' : l.swap.situacao === 'outra' ? ', not bought' : '') + ')';
  if (l.quantidade > 1) s += ' x' + l.quantidade;
  if (l.custo < 0) return s + ' +' + -l.custo + ' refund [' + l.saldo + ']';
  if (l.gratisDe) return s + ' free (from ' + deColar(l.gratisDe) + ') [' + l.saldo + ']';
  // Talent Sharing de um Talent que outra compra já compartilha de graça: reembolso total.
  if (l.reembolsoTotal) return s + ' refunded in full (already shared for free by ' + deColar(l.reembolsoTotal) + ') [' + l.saldo + ']';
  return s + ' ' + custoColar(l) + descontosColar(l) + ' [' + l.saldo + ']';
}

// Marca da companion que veio de graça: de onde ela veio, para não repetir o "free" do valor.
const MARCA_PVP = { clone: 'clone', captura: 'captured', pvp: 'PvP' };
function linhaCompanionColar(l) {
  const marcas = [];
  if (l.entrada !== 'gratis') marcas.push(ENTRADA[l.entrada] || l.entrada);
  else if (l.origemPvp) marcas.push(MARCA_PVP[l.origemPvp] || 'PvP');
  else if (/^Missão: /.test(l.gratisDe || '')) marcas.push('mission reward');
  if (l.papel && l.papel !== 'companion') marcas.push(l.papel + (l.de ? ' of ' + l.de : ''));
  if (l.perk) marcas.push(PERK[l.perk] || l.perk);
  const SITUACAO = { morta: 'Dead', exilada: 'Exile', trocada: 'Traded Away', levada: 'Taken in PvP' };
  if (l.estado === 'vendida') marcas.push('sold');
  else if (SITUACAO[l.estado]) marcas.push(SITUACAO[l.estado]);
  let s = l.nome + '(T' + (l.tier == null ? '?' : l.tier) + ')' + (marcas.length ? '[' + marcas.join(', ') + ']' : '');
  if (l.obra && l.obra !== '-') s += ' from ' + l.obra;
  // Com Waifu Perk, como no Interactive e no WaifuCatalogBuildFix: "with Specific Waifu Perk Darkness [T10]".
  if (l.waifuPerks && l.waifuPerks.length) s += ' with Specific Waifu Perk ' + l.waifuPerks.join(', ') + ' [T' + (l.tierFinal != null ? l.tierFinal : l.tier) + ']';
  const valores = [];
  if (l.entrada === 'compra') valores.push(custoColar(l) + descontosColar(l));
  else if (l.gratisDe) valores.push('free (from ' + deColar(l.gratisDe) + ')');
  else if (l.entrada === 'captura') valores.push('+' + l.ganho + (l.ganhoImg > 0 ? ' +' + l.ganhoImg + ' IMG' : ''));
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

function origensDoCasalColar(linhasC, linhasP, rs) {
  const out = [];
  let devolvido = 0;
  const precos = [];
  const linhaCheia = (l, nomePessoa) => {
    const d = (l.descontos || []).filter(E_DESCONTO_DO_CASAL).reduce((a, x) => a + x.valor, 0);
    devolvido += d;
    const cheia = { ...l, custo: (l.custo || 0) + d, descontos: (l.descontos || []).filter((x) => !E_DESCONTO_DO_CASAL(x)), saldo: l.saldo - devolvido };
    precos.push(nomePessoa + ' ' + cheia.custo);
    return linhaOpcaoColar(cheia, rs);
  };
  for (const l of linhasC) out.push(l.tipo === 'waifuPerk' ? linhaWaifuPerkDaOrigemColar(l, l.saldo - devolvido) : linhaCheia(l, rs.contractorQuem || rs.contractor || 'You'));
  for (const l of linhasP) out.push(l.tipo === 'waifuPerk' ? linhaWaifuPerkDaOrigemColar(l, l.saldo - devolvido) : linhaCheia(l, l.parceiro || 'Your SO'));
  const ultima = linhasP.length ? linhasP[linhasP.length - 1] : linhasC[linhasC.length - 1];
  if (devolvido > 0 && ultima) out.push('Couple’s Account: only the more expensive origin is paid (' + precos.join(', ') + ') +' + devolvido + ' [' + ultima.saldo + ']');
  return out;
}

// "Possess of T7", "Walk-In of T6", "Drop-In": a origem de cada contractor no resumo do fim.
function descricaoDaOrigem(id, nomeOrigem, escolha) {
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  return (nomeOrigem || 'origin not set') + (m ? ' of T' + m[2].toUpperCase() : '');
}

function pessoaColar(nome, escolha, obra) {
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(escolha || ''));
  const personagem = (m ? m[1] : String(escolha || '')).trim();
  const quem = personagem ? (nome ? nome + ' as ' + personagem : personagem) : nome || 'You';
  return quem + (obra ? ' (' + obra + ')' : '');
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
  const c1 = lc ? pessoaColar(rs.contractor || '', (lc.escolha || []).join(', '), lc.obra) + ' — ' + descricaoDaOrigem(lc.op && lc.op.id, lc.nome, (lc.escolha || []).join(', ')) : (rs.contractor || 'You') + ' — origin not set';
  out.push('Contractor 1: ' + c1);
  if (lp) out.push('Contractor 2 (SO): ' + pessoaColar(lp.parceiro || 'Your SO', (lp.escolha || []).join(', '), lp.obra) + ' — ' + descricaoDaOrigem(lp.op && lp.op.id, lp.nome, (lp.escolha || []).join(', ')));
  else if (companionDrx) out.push('Contractor 2 (SO): ' + companionDrx.nome + (companionDrx.obra && companionDrx.obra !== '-' ? ' (' + companionDrx.obra + ')' : '') + ' — Walk-In of T' + tierDaParceiraDrx(companionDrx) + ', the DRX start companion');
  else out.push('Contractor 2 (SO): not set');
  out.push('Per person: Heritage, Template Stacking and Waifu Perks. Everything else in this build was bought once and works for both.');
  return out;
}

// O resumo das verbas do Danger Rating X no fim, no padrão do BuildFix, com as verbas do documento oficial.
const NOMES_VERBAS_DRX = { origem: 'Origin', bindingsELures: 'Binding expansions and Lures', heritages: 'Heritages', sanctuaries: 'Sanctuaries & Strongholds', livre: 'Discretionary' };

function resumoDrxColar(r, rs) {
  const v = rs.drx.verbas;
  const out = ['DRX start (Danger Rating X) — chargen budgets' + (rs.chargenEncerrado ? ', chargen closed' : '')];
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
    gratis.push(companion.nome + ' (T' + tierDaParceiraDrx(companion) + swap + (companion.obra && companion.obra !== '-' ? ', ' + companion.obra : '') + '), the DRX start companion, who shares the Couple’s Account');
    if (rs.drx.yoinkGratis) gratis.push('Yoink for ' + companion.nome + ', since the build starts in their homeworld');
  }
  out.push('Free with DRX start: ' + gratis.slice(0, -1).join(', ') + ' and ' + gratis[gratis.length - 1] + '.');
  const h = rs.drx.esperaHoras || 168;
  if (!rs.chargenEncerrado) out.push('Left in the DRX budgets: ' + sobra + '. When chargen ends, it goes to the regular account and can only be used after 7 days (' + h + ' hours).');
  else if (rs.drx.seteDias) out.push('DRX budget leftover: ' + sobra + ', in the regular account; the 7 days (' + h + ' hours) have passed, so it can be used now.');
  else out.push('DRX budget leftover: ' + sobra + ', in the regular account, usable 7 days (' + h + ' hours) after chargen.');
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

const DIARIO_COLAR = new Set(['missoes', 'batalhas-pvp']);

// As linhas de texto de uma linha do livro (uma luta de PvP vira um bloco de várias).
function linhasDoLivroColar(l, k, rs) {
  if (l.tipo === 'missao') {
    const extra = [l.ganhoImg > 0 ? '+' + l.ganhoImg + ' IMG' : ''].concat(itensDeMissaoColar(l), [l.outras]).filter(Boolean).join('; ');
    const sit = l.situacao === 'andamento' ? ' (in progress, reward ' + l.recompensa + ')' : l.situacao === 'falhou' ? ' (failed)' : '';
    return [l.nome + (l.local ? ' in ' + l.local : '') + (sit || ' +' + l.ganho) + (extra && !sit ? ' (' + extra + ')' : '') + ' [' + l.saldo + ']'];
  }
  if (l.tipo === 'batalhaPvp') return linhasBatalhaPvpColar(l, k + 1);
  if (l.tipo === 'emprestimo') return [l.nome + ' ' + comSinalColar(l.valor) + ' [' + l.saldo + '] (owed ' + l.devedor + ')'];
  if (l.tipo === 'recompra') return [l.nome + ' (' + l.pontos + ' point' + (l.pontos === 1 ? '' : 's') + ') -' + l.custo + ' [' + l.saldo + ']'];
  if (l.tipo === 'ajuste') return [l.nome + ' ' + comSinalColar(l.valor) + (l.img ? ' ' + (l.img > 0 ? '+' : '') + l.img + ' IMG' : '') + ' [' + l.saldo + ']'];
  return [l.tipo === 'companion' ? linhaCompanionColar(l) : l.tipo === 'waifuPerk' ? (l.dono ? linhaWaifuPerkDaOrigemColar(l) : linhaWaifuPerkColar(l)) : linhaOpcaoColar(l, rs)];
}

// Quanto cada linha das compras mexeu no saldo (a diferença para o saldo corrido da linha anterior), por chave.
function efeitoDasLinhas(blocos, inicio) {
  const m = new Map();
  let antes = inicio;
  for (const b of blocos) for (const l of b.linhas) {
    if (typeof l.saldo !== 'number') continue;
    let chave = b.categoria + '|' + l.tipo + '|' + (l.id || l.nome);
    let n = 2;
    while (m.has(chave)) chave = chave.replace(/#\d+$/, '') + '#' + n++;
    m.set(chave, { l, cat: b.categoria, efeito: l.saldo - antes });
    antes = l.saldo;
  }
  return m;
}

// "After chargen": o que mudou nas compras desde a foto do fim do chargen, depois das missões e lutas. Cada linha nova
// sai como no livro; uma linha que mudou diz quanto mudou desde o chargen; o saldo corrido termina no saldo do livro.
function depoisDoChargenColar(blocosAgora, chargen, rs, corrido, alvo) {
  const ini = (x) => ((x.resumo && x.resumo.budgetInicial) || 0) + ((x.resumo && x.resumo.emprestimo) || 0);
  const agora = efeitoDasLinhas(blocosAgora, ini({ resumo: rs }));
  const antes = efeitoDasLinhas(chargen.blocos.filter((b) => !DIARIO_COLAR.has(b.categoria)), ini(chargen));
  const porCat = new Map();
  const poe = (cat, txt) => { if (!porCat.has(cat)) porCat.set(cat, []); porCat.get(cat).push(txt); };
  const comSaldo = (l, s) => linhasDoLivroColar({ ...l, saldo: s }, 0, rs)[0];
  for (const [chave, a] of agora) {
    const c = antes.get(chave);
    const d = a.efeito - (c ? c.efeito : 0);
    if (c && d === 0) continue;
    if (!c && d === 0 && a.l.tipo !== 'companion') continue;
    corrido += d;
    if (!c) poe(a.cat, comSaldo(a.l, corrido));
    else poe(a.cat, comSaldo(a.l, corrido).replace(/ \[-?\d+\]$/, ' (since chargen ' + comSinalColar(d) + ') [' + corrido + ']'));
  }
  for (const [chave, c] of antes) {
    if (agora.has(chave) || !c.efeito) continue;
    corrido -= c.efeito;
    poe(c.cat, (c.l.nome || chave) + ' removed after chargen ' + comSinalColar(-c.efeito) + ' [' + corrido + ']');
  }
  const out = [];
  if (!porCat.size && corrido === alvo) return out;
  out.push('After chargen (after the missions and fights above)');
  for (const [cat, linhas] of porCat) out.push(SECAO[cat] || cat, ...linhas.map((x) => '  ' + x));
  if (corrido !== alvo) out.push('Other changes since chargen ' + comSinalColar(alvo - corrido) + ' [' + alvo + ']');
  out.push('');
  return out;
}

export function gerarBuildColar(r) {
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
  if (rs.chargenEncerrado) out.push('Chargen finished');
  const atual = rs.mundosVisitados && rs.mundosVisitados[rs.mundosVisitados.length - 1];
  if (atual) out.push('Current World: ' + atual.mundo + (atual.condicao ? ' (' + atual.condicao + ')' : '') + (atual.dr ? ' [DR ' + atual.dr + ']' : '') + ' — worlds visited: ' + (rs.mundosVisitados.length + 1));
  if (c.emprestimo > 0) out.push('Loan +' + c.emprestimo + ' [' + (c.budgetInicial + c.emprestimo) + ']');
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
    equipe.forEach((m, k) => {
      const quem = m.nome || 'Member ' + (k + 2);
      const formato = origemNoFormatoInteractive(m.id, quem, quem, m.escolha, m.obra);
      if (formato) { out.push(formato); return; }
      const origem = m.origem ? m.origem + (m.escolha ? ': ' + m.escolha : '') + (m.obra ? ' from ' + m.obra : '') : 'origin not set';
      out.push(quem + ': ' + origem);
    });
    out.push('');
  };
  // Um bloco do livro: título e uma linha por compra. saldoDe troca o saldo corrido entre colchetes (ordem da história).
  const imprimirBlocos = (blocos, rsB, saldoDe) => {
    const blocoParceiro = blocos.find((b) => b.categoria === 'origens-parceiro' && b.linhas.length);
    for (const b0 of blocos) {
      if (!b0.linhas.length) continue;
      const b = saldoDe ? { ...b0, linhas: b0.linhas.map((l) => (typeof l.saldo === 'number' ? { ...l, saldo: saldoDe(l) } : l)) } : b0;
      if (b.categoria === 'origens-parceiro' && blocoParceiro) continue; // já saiu junto da origem do contractor
      if (b.categoria !== 'origens' && b.categoria !== 'origens-parceiro') empurraEquipe();
      out.push(SECAO[b.categoria] || b.titulo);
      if (b.categoria === 'origens') {
        if (rsB.tierContractor) out.push('Contractor tier: T' + rsB.tierContractor);
        if (rsB.arquetipos && rsB.arquetipos.length) out.push('Archetypes: ' + rsB.arquetipos.join(', '));
        if (blocoParceiro) {
          out.push(...origensDoCasalColar(b.linhas, blocoParceiro.linhas, rsB));
          out.push('');
          continue;
        }
      }
      b.linhas.forEach((l, k) => {
        if (l.tipo === 'batalhaPvp' && k > 0) out.push('');
        out.push(...linhasDoLivroColar(l, k, rsB));
      });
      if (b.categoria === 'bindings' && rsB.tempest) out.push(linhaTempestColar(rsB.tempest));
      out.push('');
    }
  };
  // Com a foto do fim do chargen e missões ou lutas no diário, o texto segue a ordem da história: o que foi comprado no
  // chargen, depois o diário, depois o que mudou depois do chargen. Assim nenhum saldo corrido fica negativo à toa.
  const h = r.historia;
  const ehDiario = (b) => DIARIO_COLAR.has(b.categoria) && b.linhas.length;
  const iDiario = r.blocos.findIndex(ehDiario);
  if (h && h.chargen && iDiario >= 0) {
    let fimDiario = iDiario;
    r.blocos.forEach((b, k) => { if (ehDiario(b)) fimDiario = k; });
    const antes = r.blocos.slice(0, iDiario).filter((b) => !DIARIO_COLAR.has(b.categoria));
    const depois = new Set(r.blocos.slice(fimDiario + 1).map((b) => b.categoria));
    imprimirBlocos(h.chargen.blocos.filter((b) => !DIARIO_COLAR.has(b.categoria) && !depois.has(b.categoria)), h.chargen.resumo || rs);
    const desvio = h.saldoFimDoChargen - h.saldoAntesDoDiario;
    const diario = r.blocos.slice(iDiario, fimDiario + 1).filter((b) => DIARIO_COLAR.has(b.categoria));
    imprimirBlocos(diario, rs, (l) => l.saldo + desvio);
    const ultimo = [].concat(...diario.map((b) => b.linhas)).filter((l) => typeof l.saldo === 'number').pop();
    let corrido = ultimo ? ultimo.saldo + desvio : h.saldoFimDoChargen;
    const alvo = ultimo ? ultimo.saldo : h.saldoAntesDoDiario;
    out.push(...depoisDoChargenColar(antes, h.chargen, rs, corrido, alvo));
    imprimirBlocos(r.blocos.slice(fimDiario + 1).filter((b) => !DIARIO_COLAR.has(b.categoria)), rs);
  } else imprimirBlocos(r.blocos, rs);
  empurraEquipe();
  if (rs.drx) out.push(...resumoDrxColar(r, rs), '');
  const casal = r.blocos.some((b) => b.categoria === 'origens-parceiro' && b.linhas.length) || rs.drx || r.intensity.linhas.some((l) => /^Couple.s Account \(Cooperative\)$/i.test(String(l.nome || '')));
  if (casal) out.push(...resumoDoCasalColar(r, rs), '');
  out.push('Final balance ' + c.saldoFinal + (c.img && (c.img.gastos > 0 || c.img.ganhos > 0) ? ' | IMG ' + c.img.saldo : '') + (c.divida ? ' (in debt)' : ''));
  const avisos = r.avisos.filter((a) => a.etiqueta !== 'INFO');
  if (avisos.length) {
    out.push('');
    out.push('Warnings');
    for (const a of avisos) out.push('[' + a.etiqueta + '] ' + a.texto);
  }
  return out.join('\n') + '\n';
}
