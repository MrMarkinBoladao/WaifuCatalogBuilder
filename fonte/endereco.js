// Endereço da aba no link (a parte depois do #), para o F5 e o link copiado voltarem à mesma aba e
// para os botões voltar e avançar do navegador andarem entre as abas. Funciona no GitHub Pages sem servidor.
// Formato: #defenses, #caderno, #pvp/calculadora. Sem # (links antigos) a página abre no Contrato, como antes.

// Monta o endereço de uma aba (e da vista da aba PvP, quando não é a primeira).
export function enderecoDaAba(aba, vistaPvp) {
  const base = '#' + encodeURIComponent(String(aba || ''));
  return aba === 'pvp' && vistaPvp === 'calculadora' ? base + '/calculadora' : base;
}

// Lê o endereço. Devolve { aba, vistaPvp } se a aba existe, ou null (endereço vazio, #conteudo do "pular para o
// conteúdo", #op-... dos links de requisito, aba que não existe mais).
export function lerEndereco(hash, abasValidas) {
  let s = String(hash || '').replace(/^#/, '');
  try {
    s = decodeURIComponent(s);
  } catch (e) {
    return null;
  }
  const [aba, vista] = s.split('/');
  if (!aba || !(abasValidas || []).includes(aba)) return null;
  return { aba, vistaPvp: aba === 'pvp' && vista === 'calculadora' ? 'calculadora' : 'diario' };
}

// Rolagem guardada por endereço (sessionStorage: some ao fechar a aba do navegador). Lê sem quebrar com lixo.
export function lerRolagens(bruto) {
  try {
    const o = JSON.parse(bruto || '{}');
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    const r = {};
    for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && Number.isFinite(v) && v >= 0) r[k] = Math.round(v);
    return r;
  } catch (e) {
    return {};
  }
}
