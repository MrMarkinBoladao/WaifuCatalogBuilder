# Regras especiais

Algumas opções do Main Sourcebook têm uma regra que o esquema de dados (`docs/esquema-de-dados.md`) não consegue escrever como número, requisito ou desconto fixo. Nesses casos a opção leva o campo `regraEspecial` com um dos ids abaixo, e o motor (`fonte/motor.js`, `REGRAS_ESPECIAIS`) decide o que fazer.

Hoje `desconto-por-arquetipo` e `defense-rebates` estão implementadas. O que o app faz com uma regra não implementada:

1. a opção continua podendo ser escolhida, com o preço de lista, ou com o custo que a pessoa digitar quando o preço depende da regra;
2. a conta do saldo **não** inclui o efeito da regra (por exemplo, o desconto);
3. a tela e o texto exportado trazem a linha `[NÃO IMPLEMENTADA]` em `Avisos`, com o nome da regra e a lista das opções afetadas, para que a LLM que lê a build e a pessoa saibam que aquele ajuste fica por conta de quem lê.

A tabela diz, para cada regra, quem a usa e o que faltaria para implementar. O conferidor de dados (`npm run validar`) exige que todo id de `REGRAS_ESPECIAIS` apareça aqui e que toda `regraEspecial` dos dados esteja no motor e neste arquivo.

| Id | Estado | Opções que usam | O que a regra faz |
|---|---|---|---|
| `defense-rebates` | **implementada** | as 15 opções de `defenses/` | Em cada Defense comprada, a pessoa marca quem do séquito tem o traço (o contractor e cada companion). Cada pessoa dá o preço de lista do tier dela no passo 1a, com teto de 40% do preço de uma compra da Defense; a soma do que uma pessoa dá em todas as Defenses não passa do preço do tier dela, menos Yeet e Slightly Used na compra dela. Não contam Walk-In, figurantes e companions vendidas. Defense Rebates Disabled desliga tudo. No texto, cada desconto vai como `desconto N (rebate: Nome)`. A cópia grátis que passa do que a Defense já tem de graça ainda não vira desconto no perk que a deu. |
| `desconto-por-arquetipo` | **implementada** | 44 opções de `heritages/` (as raízes e todo perk pago em créditos) | A pessoa marca na aba Origin os arquétipos com que a origem combina e, se a origem não traz tier (Extra, ou Drop-In e Walk-In com Power Swap), o tier do contractor no passo 1a. O preço desse tier abate as heritages do arquétipo na ordem do documento, com teto de 80% por perk (contando os outros descontos da linha), e a sobra passa ao perk seguinte até acabar. Drop-In e Walk-In sem Power Swap não têm o desconto. Tier imaginário só conta com Power Swap, pelo câmbio em créditos do IMG. Os capstones de 1 IMG não recebem o desconto. Sem arquétipo ou tier informado, o texto traz um `[AVISO]`. No texto exportado, as linhas `Arquétipos da origem` e `Tier do contractor` ficam no `Resumo`. |
| `custo-textual` | não implementada | `bindings/grand-tapestry`, `outros-perks/yoink` | O custo não cabe nos tipos do esquema. Grand Tapestry: o brinde é "Talent Sharing por Talent que a pessoa tem, mais Psychic Talent", quantidade variável que `gratis` não escreve. Yoink: o preço é 20% acima do de lista do subject, com mínimo de 1, e o esquema só descreve desconto, não acréscimo. O app pede o custo à mão. |
| `diferenca-de-tier` | **implementada** | `outros-perks/power-swap` | A pessoa informa no cartão o tier dela no passo 1a, o tier do dono original do poder e em quem o perk vai (na compra, comprada antes e já no séquito, ou não comprada). O preço é o do tier novo menos o do antigo; no séquito soma 20% do preço do tier antigo; negativo devolve crédito, menos em quem não foi comprado (fica 0). Confere com a tabela de exemplos do documento. Tier imaginário fica no custo à mão. No texto: campo `swap DE>PARA situação`. |
| `divisao-captura-venda` | **implementada** | as cinco opções de Payment (`intensity/100-0` a `intensity/0-100`) | O total de captura mais venda é 16% × Intensity do preço do tier (a mesma conta da planilha oficial e dos exemplos do documento). A captura recebe a parte da opção e a venda o resto, cada uma arredondada para baixo. Figurante: a captura fica limitada a 5% do preço do tier e não há venda. 25%/75% e a build sem opção de Payment usam as tabelas do documento. Tier imaginário continua nas tabelas de IMG, com `[AVISO]`. |
| `requisito-textual` | reservada, sem uso | nenhuma | Seria o marcador de um requisito que o Builder não verifica. Os dados usam `{ "declarado": "…" }` dentro de `requisitos`, que o app mostra como pergunta à pessoa e como `[AVISO]` no texto exportado, então esta regra não foi preciso usar. Fica no motor para o caso de um requisito que nem como `declarado` caiba. |

## Opções que o app trata como "digite o custo" sem regra especial

Duas opções têm um tipo de custo que o motor ainda não calcula, e por isso o app pede o custo à mão e avisa com `custo-textual`:

- `outros-perks/yeet` (40% do preço do tier do subject) e `outros-perks/slightly-used` (30% do preço do tier, base no passo 3) usam o tipo `percentualDoTier`, e o preço do tier de cada pessoa depende da tabela de preços por tier, que ainda é `verificado: false` (ver `docs/pendencias-de-dados.md`).

## Efeitos que não são regra especial, mas o Builder não calcula

Várias opções de Intensity mudam como o jogo funciona sem mudar a conta (como juros, prazos de entrega e limites de exploração). O número da cláusula entra na conta de Intensity, e o efeito aparece só no `resumo`. A lista completa está em `docs/pendencias-de-dados.md`.

## Como acrescentar uma regra

1. Acrescente o id a `REGRAS_ESPECIAIS` em `fonte/motor.js`, com `implementada: false`, um título e o texto do aviso.
2. Escreva uma linha na tabela acima.
3. Use `regraEspecial` na opção, rode `npm run validar` e `npm test`.
4. Ao implementar, troque `implementada` para `true`, escreva os testes da regra em `testes/` e atualize a linha da tabela.
