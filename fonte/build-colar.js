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
  missoes: 'Mission Rewards',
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

// "Missão: X" (gratis-de das recompensas de missão) vira "Mission: X" no texto em inglês.
function deColar(de) {
  return String(de).replace(/^Missão: /, 'Mission: ');
}

// Itens da recompensa de uma missão, em inglês.
function itensDeMissaoColar(l) {
  return (l.itens || []).map((it) => {
    const nome = it.tipo === 'companion' ? it.nome + '(T' + (it.tier == null ? '?' : it.tier) + ')' + (it.obra ? ' from ' + it.obra : '') : it.nome + (it.escolha ? ': ' + it.escolha : '');
    return it.recusado ? nome + ' refused for +' + it.valor + (it.valorImg ? ' +' + it.valorImg + ' IMG' : '') : nome;
  });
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
  if ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && l.obra) s += ' from ' + l.obra;
  if (l.swap) s += ' (T' + l.swap.de + ' → T' + l.swap.para + (l.swap.situacao === 'comprada' ? ', already in retinue' : l.swap.situacao === 'outra' ? ', not bought' : '') + ')';
  if (l.quantidade > 1) s += ' x' + l.quantidade;
  if (l.custo < 0) return s + ' +' + -l.custo + ' refund [' + l.saldo + ']';
  if (l.gratisDe) return s + ' free (from ' + deColar(l.gratisDe) + ') [' + l.saldo + ']';
  return s + ' ' + custoColar(l) + descontosColar(l) + ' [' + l.saldo + ']';
}

function linhaCompanionColar(l) {
  const marcas = [ENTRADA[l.entrada] || l.entrada];
  if (l.papel && l.papel !== 'companion') marcas.push(l.papel + (l.de ? ' of ' + l.de : ''));
  if (l.perk) marcas.push(PERK[l.perk] || l.perk);
  const SITUACAO = { morta: 'Dead', exilada: 'Exile', trocada: 'Traded Away' };
  if (l.estado === 'vendida') marcas.push('sold');
  else if (SITUACAO[l.estado]) marcas.push(SITUACAO[l.estado]);
  let s = l.nome + '(T' + (l.tier == null ? '?' : l.tier) + ')[' + marcas.join(', ') + ']';
  if (l.obra && l.obra !== '-') s += ' from ' + l.obra;
  const valores = [];
  if (l.entrada === 'compra') valores.push(custoColar(l) + descontosColar(l));
  else if (l.gratisDe) valores.push('free (from ' + deColar(l.gratisDe) + ')');
  else if (l.entrada === 'captura') valores.push('+' + l.ganho + (l.ganhoImg > 0 ? ' +' + l.ganhoImg + ' IMG' : ''));
  else valores.push('free');
  if (l.estado === 'vendida') valores.push('sold +' + l.venda + (l.vendaImg > 0 ? ' +' + l.vendaImg + ' IMG' : ''));
  return s + ' ' + valores.join(', ') + ' [' + l.saldo + ']';
}

export function gerarBuildColar(r) {
  const rs = r.resumo;
  const c = r.conferencia;
  const out = [];
  if (rs.contractor) out.push('Contractor: ' + rs.contractor);
  out.push('Starting World: ' + (rs.mundo || '?') + (rs.condicao ? ' (' + rs.condicao + ')' : '') + ' [DR ' + (rs.drx ? 'X' : rs.dr) + ']');
  out.push('Starting budget ' + c.budgetInicial);
  if (rs.drx) {
    const v = rs.drx.verbas;
    const nomes = { origem: 'Origin', bindingsELures: 'Binding expansions and Lures', heritages: 'Heritages', sanctuaries: 'Sanctuaries & Strongholds', livre: 'Discretionary' };
    out.push('Danger Rating X budgets: ' + Object.keys(nomes).filter((k) => v[k] && v[k].verba > 0).map((k) => nomes[k] + ' ' + v[k].verba).join(', '));
    if (rs.drx.perdidas.length) out.push('Forfeited: ' + rs.drx.perdidas.map((p) => nomes[p.chave] + ' (' + p.por + ')').join(', '));
  }
  if (rs.chargenEncerrado) out.push('Chargen finished');
  const atual = rs.mundosVisitados && rs.mundosVisitados[rs.mundosVisitados.length - 1];
  if (atual) out.push('Current World: ' + atual.mundo + (atual.condicao ? ' (' + atual.condicao + ')' : '') + (atual.dr ? ' [DR ' + atual.dr + ']' : '') + ' — worlds visited: ' + (rs.mundosVisitados.length + 1));
  if (c.emprestimo > 0) out.push('Loan +' + c.emprestimo + ' [' + (c.budgetInicial + c.emprestimo) + ']');
  out.push('');
  out.push('Intensity [' + rs.intensity + ']');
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
  for (const b of r.blocos) {
    if (!b.linhas.length) continue;
    if (b.categoria !== 'origens' && b.categoria !== 'origens-parceiro') empurraEquipe();
    out.push(SECAO[b.categoria] || b.titulo);
    if (b.categoria === 'origens') {
      if (rs.tierContractor) out.push('Contractor tier: T' + rs.tierContractor);
      if (rs.arquetipos && rs.arquetipos.length) out.push('Archetypes: ' + rs.arquetipos.join(', '));
    }
    if (b.categoria === 'origens-parceiro') {
      const nome = b.linhas[0] && b.linhas[0].parceiro;
      if (nome) out.push('Partner: ' + nome);
      out.push('Only the more expensive of the two Origins is paid (Couple’s Account).');
    }
    for (const l of b.linhas) {
      if (l.tipo === 'missao') {
        const extra = [l.ganhoImg > 0 ? '+' + l.ganhoImg + ' IMG' : ''].concat(itensDeMissaoColar(l), [l.outras]).filter(Boolean).join('; ');
        const sit = l.situacao === 'andamento' ? ' (in progress, reward ' + l.recompensa + ')' : l.situacao === 'falhou' ? ' (failed)' : '';
        out.push(l.nome + (l.local ? ' in ' + l.local : '') + (sit || ' +' + l.ganho) + (extra && !sit ? ' (' + extra + ')' : '') + ' [' + l.saldo + ']');
      } else if (l.tipo === 'emprestimo') {
        out.push(l.nome + ' ' + comSinalColar(l.valor) + ' [' + l.saldo + '] (owed ' + l.devedor + ')');
      } else if (l.tipo === 'recompra') {
        out.push(l.nome + ' (' + l.pontos + ' point' + (l.pontos === 1 ? '' : 's') + ') -' + l.custo + ' [' + l.saldo + ']');
      } else if (l.tipo === 'ajuste') {
        out.push(l.nome + ' ' + comSinalColar(l.valor) + (l.img ? ' ' + (l.img > 0 ? '+' : '') + l.img + ' IMG' : '') + ' [' + l.saldo + ']');
      } else out.push(l.tipo === 'companion' ? linhaCompanionColar(l) : linhaOpcaoColar(l, rs));
    }
    out.push('');
  }
  empurraEquipe();
  out.push('Final balance ' + c.saldoFinal + (c.img && (c.img.gastos > 0 || c.img.ganhos > 0) ? ' | IMG ' + c.img.saldo : '') + (c.divida ? ' (in debt)' : ''));
  const avisos = r.avisos.filter((a) => a.etiqueta !== 'INFO');
  if (avisos.length) {
    out.push('');
    out.push('Warnings');
    for (const a of avisos) out.push('[' + a.etiqueta + '] ' + a.texto);
  }
  return out.join('\n') + '\n';
}
