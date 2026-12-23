// Aviso de versão nova do site. Cada montagem (ferramentas/montar.mjs) ganha uma marca tirada do próprio conteúdo,
// que vai no <body data-montagem="..."> e no arquivo versao.json publicado ao lado da página. A página aberta lê o
// versao.json de tempos em tempos; se a marca de lá for outra, saiu uma versão nova e a página oferece recarregar.
// Funções puras: a interface cuida do navegador (fetch, a faixa no alto, o recarregar).

export const ARQUIVO_VERSAO_SITE = 'versao.json';
export const CONFERIR_VERSAO_A_CADA = 5 * 60000; // com a página aberta e à vista, confere a cada 5 minutos
export const INTERVALO_MINIMO_VERSAO = 60000; // voltar para a aba ou para a janela confere de novo, no máximo 1 vez por minuto

// Marca de montagem: hexadecimal, 8 a 64 letras. Qualquer outra coisa (o marcador do modelo sem trocar, vazio) não vale.
export function montagemValida(m) {
  return typeof m === 'string' && /^[0-9a-f]{8,64}$/.test(m);
}

// Lê o versao.json. Devolve a marca ou null (arquivo estragado, página de erro do servidor, marca inválida).
export function lerVersaoPublicada(texto) {
  try {
    const j = JSON.parse(String(texto || ''));
    return j && typeof j === 'object' && montagemValida(j.montagem) ? j.montagem : null;
  } catch (e) {
    return null;
  }
}

// Há versão nova quando as duas marcas valem e são diferentes. Sem marca na página (montagem de teste, arquivo
// aberto do disco) ou sem resposta do servidor, nunca avisa.
export function haVersaoNova(atual, publicada) {
  return montagemValida(atual) && montagemValida(publicada) && atual !== publicada;
}

// Marca de montagem de uma página HTML (a que o servidor entrega antes de recarregar).
export function montagemDoHtml(html) {
  const m = String(html || '').match(/<body[^>]*\sdata-montagem="([0-9a-f]{8,64})"/);
  return m ? m[1] : null;
}

// Endereço do versao.json, ao lado da página, com um número no fim para nenhum cache devolver o antigo.
export function enderecoDaVersao(enderecoDaPagina, agora) {
  const base = String(enderecoDaPagina || '').split('#')[0].split('?')[0];
  const pasta = base.slice(0, base.lastIndexOf('/') + 1);
  return pasta + ARQUIVO_VERSAO_SITE + '?t=' + Number(agora || 0);
}
