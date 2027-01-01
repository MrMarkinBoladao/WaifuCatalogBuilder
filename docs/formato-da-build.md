# Formato da build (`wcb/1`)

Este documento define o texto que o Waifu Catalog Builder **exporta** e **reimporta**. O mesmo texto serve a três leitores:

1. **O Builder**, que reabre a build a partir dele (importação) e recalcula tudo.
2. **Uma LLM**, que o recebe junto com um protocolo e o transforma em prompt de roleplay. Ela não tem o Builder: precisa conseguir conferir os totais só com o texto.
3. **Uma pessoa**, que lê, edita à mão e cola de volta.

O documento de referência é o Waifu Catalog, Main Sourcebook (Current/unstable ver.). O Interactive não é fonte, e este formato **não** imita o texto dele.

---

## Princípios

- **Um bloco por categoria**, na ordem fixa da seção [Blocos](#blocos). Bloco vazio não aparece.
- **Nome de opção em inglês, exatamente como no documento** (inclusive maiúsculas, hífens e apóstrofo curvo `’`). Os rótulos do formato (`custo`, `saldo`, `Resumo`…) estão em português neste documento, que é o texto guardado nos salvamentos. Com o site em inglês, o texto mostrado e baixado sai em inglês (ver **Texto em inglês**, abaixo).
- **Custo e saldo depois de cada compra.** Cada linha traz o que a compra custou de fato (já com brindes e descontos) e o saldo logo depois dela. O saldo segue a ordem dos blocos e das linhas do texto; ela não é a ordem em que o usuário clicou.
- **Nada que o Builder não consiga recalcular.** O texto não traz hash, data de exportação, identificador interno nem resultado de rolagem. Toda linha de totais é recalculada na importação e comparada com a do texto; se não bater, a importação avisa e usa o valor recalculado.
- **Totais explícitos**, para a LLM conferir sem refazer a conta: subtotal por bloco, e um bloco `Conferência` com a equação do saldo.
- **Avisos dentro do texto.** Dado não confirmado, regra não implementada e erro de regra aparecem no bloco `Avisos`, nunca só na tela.
- **Texto sem formatação.** Sem tabela, sem negrito, sem HTML. Codificação UTF-8, quebra de linha `\n`, uma linha por fato.
- **Regras da casa (fora do livro).** O bloco `Regras da casa` é opcional e só aparece quando o autor liga regras da casa. É o único lugar do formato com regra que não vem do Main Sourcebook, e é a única exceção ao princípio de não trazer resultado de rolagem: as linhas `Sorteio N` guardam os mundos que o Builder sorteou, como entrada da build, porque não há como recalculá-las. O resto do bloco (pesos das regras prontas, ganhos, saldos e subtotal) é recalculado na importação, como os totais do livro.

---

## Cabeçalho

As quatro primeiras linhas, nesta ordem:

```text
WAIFU CATALOG BUILD
Formato: wcb/1
Documento: Main Sourcebook (Current_unstable ver.), export de 2026-11-20
Builder: 1.2.2
```

- `Formato` diz a versão deste documento. Mudança que quebra a leitura sobe o número (`wcb/2`); acréscimo de campo opcional não sobe. O Builder abre `wcb/1` e recusa outra versão, dizendo qual.
- `Documento` é a versão do Main Sourcebook de que saíram os dados do Builder (nome e data do export). A LLM usa para saber que versão das regras a build assume.
- `Builder` é a versão do Builder que exportou. Não entra em nenhuma conta.

---

## Blocos

Cada bloco começa por uma linha `## Nome do bloco`. A ordem é esta:

| # | Bloco | O que traz |
|---|---|---|
| 1 | `Resumo` | Mundo, DR, Intensity, budget inicial e empréstimo, em linhas `Rótulo: valor`. |
| 1a | `Regras da casa` | Só com regras da casa ligadas: as regras fora do livro e os sorteios do mundo inicial (ver [Regras da casa](#regras-da-casa)). |
| 2 | `Intensity` | As opções de Negotiations escolhidas, cada uma com o valor. |
| 3 | `Origin` | A origem (Drop-In, Walk-In, Extra, Substitute, Possess) e seus ajustes. |
| 3a | `Partner Origin` | Com Couple’s Account: a origem do parceiro. Só a mais cara das duas origens é paga; a outra sai com `custo 0` e `desconto N (Couple’s Account)`. |
| 4 | `Heritage` | A raiz e os perks da heritage. |
| 5 | `Bindings` | A binding (uma só) e seus perks. |
| 6 | `Lures` | Sensory Lures, Other Lures e expansões, inclusive Space Truckin’. |
| 7 | `Other Controls` | Other Controls. |
| 8 | `Sanctuaries & Strongholds` | Demiplane, Planetary Perks, Shipwright, Laws, Sanctuary, Stronghold. |
| 9 | `Talents` | Talents. |
| 10 | `Defenses` | Defenses. |
| 11 | `Other Perks` | Carnal, Navigation, Setting, Travel, Miscellaneous e Global Perks. |
| 12 | `Company Services` | As Eye Orbs compradas. |
| 13 | `Companions` | Companions, followers e familiars: compra, captura, venda e situação no séquito. |
| 13a | `Waifu Perks` | Os Specific Waifu Perks comprados para as companions (os do contractor e do parceiro ficam nos blocos Origin e Partner Origin), cada um com a pessoa e o tier antes e depois. |
| 14 | `Mission Rewards` | Caderno: missões depois do chargen. Só as concluídas pagam. |
| 14a | `PvP Rewards` | Caderno: diário de PvP, uma linha por luta depois do chargen (prêmio, aposta, capturas, clones, perdas e anotações do autor). |
| 15 | `Loans` | Caderno: empréstimos tomados e pagos depois do chargen. |
| 16 | `Specific credit modifiers` | Caderno: créditos ganhos ou gastos fora do catálogo (juros, subornos, prêmios). |
| 17 | `Intensity Buybacks` | Caderno: pontos de Intensity pagos depois de 180 dias de contrato. |
| 17a | `Team` | Com With A Little Help From My Friends: os outros contractors da equipe e a origem de cada um. Não entra no saldo. |
| 18 | `Mundos visitados` | Caderno: mundos novos depois do inicial, na ordem em que foram abertos, e o mundo atual. |
| 19 | `Pessoas e tags` | Caderno: tags de pessoas marcadas ou tiradas à mão. |
| 20 | `PvP` | Caderno: quem fica fora da luta, tier efetivo no passo 4 e Scanned Rides. |
| 21 | `Conferência` | A equação do saldo. Sempre presente. |
| 22 | `Avisos` | Avisos, não confirmados, regras não implementadas e erros. Sempre presente (pode ter uma linha `- nenhum`). |

Os blocos 3 a 20 só aparecem se tiverem linhas. `Resumo`, `Intensity`, `Conferência` e `Avisos` sempre aparecem.

---

## Regras da casa

Opcional e fora do Main Sourcebook (catálogo em `casa/regras-prontas.json`). Vem logo depois do `Resumo`, só quando a build tem regras da casa ligadas. Exemplo:

```text
## Regras da casa
Fora do livro: regras da casa escolhidas pelo autor da build. Não são regras do Main Sourcebook.
Base do bônus: DR 7 na Intensity 1 (590)
Sorteio 1: Zenless Zone Zero [New Eridu] | DR 7 | filtro 3-8 | intensity 2
- Mundo sorteado | pronta casa/mundo-sorteado v1 | peso 50% | ganho 295
- Frog in a Well | pronta casa/frog-in-a-well v2 | peso 20% | ganho 118
- Só de dia | propria | vale campanha | peso 0% | texto O contractor só usa poderes de combate entre o nascer e o pôr do sol.
Subtotal: 413
```

- `Base do bônus`: de onde saem as porcentagens das regras: o budget do DR do mundo inicial na Intensity 1 (padrão) ou `budget da build`. É entrada: volta na importação.
- `Sorteios antes destes: N` (quando a lista guardada passou de 20) e `Sorteio N`: o mundo e a condição sorteados, o DR, o filtro de DR e a Intensity do momento. São entrada: voltam na importação e nunca são recalculados.
- Uma linha por regra. Regra pronta: nome, `pronta <id> v<versão>`, `peso` (porcentagem da base do bônus; textos de antes da 1.2.2 trazem a fração, como `1/4`, que vale 25%; `editado` quando o autor mudou o peso do catálogo), `ganho` e `suspenso sim` quando não rende. Regra do autor: `propria`, `vale criacao|campanha`, `peso` e `texto`. Só o id, a versão, o peso editado e as regras do autor voltam na importação; nome, ganho e subtotal são recalculados pelo catálogo, então mexer neles à mão não muda nada.
- Não há teto: as regras somam. O bônus entra no saldo antes da primeira compra, e a `Conferência` ganha a linha `Regras da casa`. Textos antigos com a linha `Teto da casa` continuam entrando; ela é ignorada.

## Resumo

Linhas `Rótulo: valor`, nesta ordem. O que a build não tem fica de fora (só `Contractor` e `Mundo inicial` podem faltar).

| Rótulo | Valor |
|---|---|
| `Contractor` | Nome do contractor (texto livre, opcional). |
| `Mundo inicial` | Nome do mundo e, entre colchetes, a condição, se houver (`Mundo Exemplo [Canon]`). |
| `DR` | Danger Rating do mundo, de 1 a 10. É dado de entrada: o Builder não adivinha o DR de um mundo. `X` quando a build começa em Danger Rating X (Basic Rules > Danger Rating X): aí o budget vem das verbas fixas e não da tabela. |
| `DR do mundo` | Só com `DR: X`. O DR do mundo onde a build começa, de 1 a 10, guardado como informação. |
| `Intensity` | O número final da Intensity (de 0 a 10; a conta pode passar de 10, mas vale 10 para budget e pagamentos). |
| `Budget inicial` | O valor da tabela de budget para essa Intensity e esse DR. |
| `Empréstimo na criação` | Quanto foi tomado de empréstimo na criação (0 se nenhum). |
| `Limite de empréstimo` | O limite da build inicial para essa Intensity. |
| `Arquétipos da origem` | Opcional. Os arquétipos de heritage com que a origem combina (`Dragon`, `Lunarian`, `Machina`, `Theos`), separados por vírgula, para o desconto por arquétipo. |
| `Tier do contractor` | Opcional. O tier do contractor no passo 1a, quando a origem não traz um (Extra, ou Drop-In e Walk-In com Power Swap). |
| `Tier atual do contractor` | Opcional. O tier atual do contractor (Pessoas e tags), o tier efetivo no passo 3. Só aparece: o desconto por arquétipo e os Defense Rebates seguem o passo 1a, e o PvP o Tier efetivo. Em inglês: `Contractor current tier`. |
| `Verbas do DR X` | Só com `DR: X`. Cada verba com o quanto foi gasto: `origem 50 (gasto 0), bindings e lures 275 (gasto 25), …`. Recalculada na importação. |
| `Verbas perdidas` | Só com `DR: X` e quando uma Intensity tira uma verba (Heritages Banned, No Bindings, Nomad, Lawless). |
| `Ordem dos contractors` | Opcional, só quando foge da ordem natural (você, o parceiro e a equipe). Quem é o Contractor 1, 2, 3..., separados por vírgula: `contractor` (você), `partner` (o parceiro da Couple’s Account, ou o par do DR X) e `team N` (o N-ésimo membro da equipe). Ex.: `Ordem dos contractors: partner, contractor`. Em inglês: `Contractor order`. |
| `Chargen` | Opcional. `encerrado` quando o usuário marcou o fim do chargen no Caderno; daí em diante, missões, empréstimos e mudanças no séquito são vida de contractor, não criação. |
| `Tempest, quem usa` | Opcional, só com Tempest Jewelry. Quem usa joia, para o limite de joias sem uso, em partes separadas por ` \| `: `contractor` e `parceiro` (a outra metade da Couple’s Account ou o par do DR X) quando marcados; `com joia: Ana; Bia` e `sem joia: Cris` para as pessoas do séquito marcadas ou desmarcadas à mão (o resto segue a regra padrão: comprada marcada, capturada marcada só quando o Tempest Jewelry é a única forma de binding, familiar sem marca). Saves antigos podem trazer `séquito N`, que marca as primeiras N pessoas da lista. Ex.: `Tempest, quem usa: contractor \| com joia: Bia \| sem joia: Ana`. |

Se um número do `Resumo` não bater com o recalculado a partir dos blocos, a importação avisa e usa o recalculado.

---

## Linhas de opção

Toda linha de compra dos blocos 3 a 13 tem a forma:

```text
- Nome [escolha] xN | campo valor | campo valor | …
```

- `Nome`: nome da opção em inglês, exato. É o único campo obrigatório e identifica a opção dentro do bloco.
- `[escolha]`: a decisão feita dentro da opção, quando ela tem uma (um elemento, um alvo, uma instalação). O texto não leva `|`, `]` nem quebra de linha; o exportador troca `|` por `/` e `]` por `)`.
- `xN`: quantidade, quando a opção se compra mais de uma vez (`x2` em uma Defense são as duas compras, resistência e imunidade). Omitido quando é 1.
- Os campos depois de ` | ` são pares `campo valor`, separados por um espaço. A ordem é a da tabela abaixo.

| Campo | Valor | Quando aparece |
|---|---|---|
| `custo` | Créditos que essa linha custou, depois de brindes e descontos. Inteiro. Pode ser 0 (grátis) ou negativo (Power Swap que devolve crédito). | Toda linha de compra, menos a de opção paga só em IMG. |
| `custo-img` | IMG que essa linha custou. Uma opção paga só em IMG traz `custo-img` no lugar de `custo`, e a linha não tem `saldo`, porque o saldo de créditos não muda. Se custa créditos e IMG, a linha traz `custo N`, depois `custo-img M`. | Opção ou companion paga em IMG. |
| `ganho` | Créditos recebidos por essa linha (captura, recompensa de missão). Inteiro positivo. | Em vez de `custo`, nas linhas que pagam. |
| `lista` | Preço de lista, antes de descontos, quando difere de `custo`. | Linha com desconto. |
| `desconto` | Valor do desconto e o motivo entre parênteses: `desconto 8 (condição declarada: familia)`. O campo se repete, um por motivo (`desconto 5 (informado pelo usuário) | desconto 5 (brinde duplicado de Aesthetic Talent)`). Motivos: `condição declarada: <id>`, `informado pelo usuário`, `brinde duplicado de <opção>`, `50% do mestre <nome>`, `reembolso total: <opção> já compartilha esse Talent` (Talent Sharing de um Talent que outra compra já compartilha de graça), `já é seu de graça: <opção>` (compra que repete o que já vinha de graça, do Danger Rating X ou de um brinde que veio antes). | Linha com desconto. |
| `gratis-de` | Nome da opção que deu esta de graça. | Linha de brinde. |
| `sem-rebate` | Pessoas desmarcadas de propósito no Defense Rebate, separadas por `; `. O Builder marca sozinho quem tem a tag da Defense; quem está aqui não é marcado de novo. | Defense com desconto por pessoa. |
| `escolha` | Uma escolha livre da opção, que o documento deixa em aberto: `escolha Primal Element: Fire`. O nome vem antes dos dois-pontos, como o documento chama (em inglês, também no texto em português), e o valor é o que a pessoa escreveu (`|` vira `/`, quebra de linha vira espaço). O campo se repete, um por escolha preenchida, na ordem dos dados: `- Dragon Heart | escolha Primal Element: Fire | escolha Dragon form: serpente prateada | custo 60 | saldo 180`. Vem depois de `pessoa`, `parceiro`, `obra` e `swap`. Escolha em branco não aparece; a que o documento pede e está em branco vira `[AVISO]` em `Avisos`. Na build de colar, as escolhas vão entre parênteses depois do nome (`Dragon Heart (Primal Element: Fire; Dragon form: serpente prateada) -60 [180]`), e as da origem numa linha recuada embaixo dela (`  Faction or species: Elfo`). Na importação, um nome que a opção não tem fica de fora, com `[AVISO]`. Em inglês: `choice`. | Opção com escolhas livres (as heritages que pedem Primal Element, Aspect, Material, Specialty, Domain, Sacred Beast e afins; a facção ou espécie do Extra, também na origem do parceiro e da equipe). |
| `swap` | Só no Power Swap: `swap DE>PARA situação`, com o tier da pessoa no passo 1a, o tier do dono original do poder e `nova` (na compra, ou o contractor na criação), `comprada` (já no séquito) ou `outra` (não comprada). Vem logo depois do nome, e o `custo` é o calculado a partir dele. Na build salva, o tier antigo e a situação podem faltar: o Builder tira o tier da pessoa (com Waifu Perks e o Power Swap anterior nela) e a situação da entrada dela (comprada ou não) e do chargen. O personagem escolhido na lista fica em `swap.alvo` (nome, obra, tier, fonte e tags), e as tags dele passam a valer para os Defense Rebates da pessoa. Tier X, Y ou Z: a linha leva `img` também (X = 2, Y = 5, Z = 10), e o tier antigo volta em créditos. | Linha de Power Swap com custo calculado. |
| `pessoa` | No Paper Trail: de quem é a cópia (`contractor`, `parceiro` ou o nome da companion), uma linha por cópia: `- Paper Trail | pessoa Ana | custo 1 | saldo 204`. A linha sem `pessoa` (`- Paper Trail x3 | custo 3 | …`) são cópias ainda sem dono, de saves de quando o perk era só um contador; com 10 cópias ele vale para todo o séquito. No Added Potential e no Power Swap: para quem é a compra, uma linha por compra; sem o campo, a compra ainda não tem dono. No Template Stacking I e II: de quem é o template (`contractor`, `parceiro` ou o nome da companion). Vem logo depois do nome. Cada template é uma linha própria, com o nome do template entre colchetes: `- Template Stacking I [Saiyan] | pessoa contractor | custo 20 | saldo 205`. O preço do Template Stacking I dobra a cada template da mesma pessoa (20, 40, 80…), e cada pessoa começa de novo em 20. Texto antigo, com as cópias marcadas (`[1ª cópia na pessoa, 2ª cópia na pessoa]`), é lido como templates do contractor. | Linha de Template Stacking. |
| `saldo` | Saldo de créditos logo depois desta linha. | Toda linha com `custo` ou `ganho`. |

Regras:

- A linha de um brinde tem `custo 0` e `gratis-de`. Quando o contractor já tinha comprado o perk que o brinde daria, o brinde vira desconto em outra compra (regra de Compras do documento): o exportador escreve `desconto N (brinde duplicado de X)` na linha da compra que o usuário escolheu. Esse caso é regra especial no esquema de dados.
- Linhas de `Intensity` não têm `custo`: têm `valor` com sinal (`valor +3`, `valor -1`, `valor +0`). Depois delas vêm `Soma das cláusulas: +N` e `Conta: 1 + N = T` (ou `Conta: 1 - N = T` quando a soma é negativa; se T passa de 10, a linha termina com `(vale 10 para budget e pagamentos)`).
- **Opção que o Builder não calcula** (custo que depende de regra não implementada, como Power Swap): o `custo` da linha é **entrada**, informado pelo usuário, e a linha vem com `[NÃO IMPLEMENTADA]` em `Avisos`. O mesmo vale para o desconto de um motivo `informado pelo usuário` (Defense Rebates, por exemplo).
- A escolha de uma origem que paga o preço de um tier (Possess, Substitute) tem a forma `[Nome, tier N]`; é dela que o Builder tira o tier.
- O bloco `Intensity` não tem `saldo`: Intensity não gasta créditos. Efeitos de uma opção de Intensity sobre créditos (captura, venda, empréstimo) entram nos cálculos do Builder e, quando o Builder não os calcula, em `Avisos`.
- Campo desconhecido, ou fora da ordem, é erro de importação com a linha e o campo.

### Subtotal

Depois das linhas de cada bloco de 3 a 11 e 12, a linha `Subtotal: N` traz a soma dos `custo` do bloco. No bloco `Companions`, a linha de subtotal é `Subtotal: gastos N, ganhos M` quando há captura ou venda, e `Subtotal: N` quando só há compra. O bloco `Waifu Perks` segue a mesma regra, com os créditos devolvidos como ganhos. Os blocos `Origin` e `Partner Origin` não têm subtotal (uma linha só cada).

---

### Origem do parceiro e equipe

Em `Origin` e `Partner Origin`, Possess e Substitute podem trazer `obra Obra` (a obra do personagem, só rótulo). A linha de `Partner Origin` pode trazer `parceiro Nome`. A linha de `Partner Origin` e as linhas do bloco `Team` podem trazer `tier-atual N`: o tier atual dessa pessoa (Pessoas e tags), só para mostrar.

```
## Partner Origin
- Substitute [Akemi Homura, tier 7] | parceiro Ana | obra Madoka Magica | custo 100 | saldo 320

## Team
- Bruno | origem Drop-In
- Carla | origem Possess [Reimu Hakurei, tier 5] | obra Touhou Project
```

Cada linha de `Team` é `- Nome` (ou `- -` sem nome), com `origem` no mesmo jeito da linha de `Origin`, as escolhas livres da origem (`escolha Faction or species: Fada`, logo depois de `origem`) e `obra` opcional. Sem a opção de Intensity correspondente, a origem do parceiro e a equipe são ignoradas, com `[AVISO]`.

---

## Companions

O documento guarda a lista de personagens numa planilha externa, que não está no texto do documento. Por isso o Builder aceita **companion digitada**: nome, obra de origem e tier. Não há outro tipo de linha.

```text
- Nome | obra Obra | tier N | entrada como | papel p | estado e | custo N | saldo N
- Nome | obra Obra | tier N | entrada compra | papel p | perk yeet | estado e | custo N | lista N | desconto N (Yeet, 40%) | saldo N
```

| Campo | Valores |
|---|---|
| `obra` | Obra de origem (texto livre). Para um companion que não é de obra, `obra -`. |
| `tier` | `1` a `10`, ou `X`, `Y`, `Z` (tiers imaginários, pagos em IMG, campo `custo-img`). É o tier efetivo no passo 1a, informado pelo usuário. |
| `entrada` | Como entrou no séquito: `compra`, `captura`, `gratis` (veio de graça de outra opção; vem com `gratis-de`), `origem` (veio com Possess ou Substitute), `yeet` (solto por Yeet, ainda não capturado) ou `drx` (a companion de tier X ou Y que fez o contrato do Danger Rating X; custo 0, uma só, e não pode ser vendida). |
| `papel` | `companion`, `follower`, `familiar` ou `figurante` (sujeito de Capturing Extras: captura pelo valor de figurante e sem valor de venda). |
| `de` | Só em `familiar` e `follower` de um mestre: `de Nome`, logo depois de `papel`. Comprado de um mestre que está na build, tem o desconto de 50% da regra de Followers e Familiars, lançado em `desconto`. |
| `perk` | Só em `entrada compra`, logo antes de `estado`: o perk de compra marcado na pessoa, um só. `yeet` (desconto de 40% do preço do tier), `slightly-used` (desconto de 30%), `yoink` (acréscimo de 20%, no mínimo 1) ou `yoink-gratis` (Yoink de quem começa no mundo natal da pessoa, sem acréscimo). O desconto vai em `desconto N (Yeet, 40%)` e o acréscimo em `acrescimo N (Yoink, +20%)`. Em tier imaginário o perk não é aplicado e o bloco `Avisos` diz isso. |
| `estado` | `no séquito`, `vendida`, `morta`, `exilada`, `trocada` ou `levada` (capturada por um invasor que venceu a invasão). Só quem está `no séquito` dá Defense Rebates. |
| `custo` / `custo-img` / `ganho` / `ganho-img` | `custo` (e `custo-img`, em tier imaginário) na compra; `ganho` (e `ganho-img`) na captura. |
| `venda` / `venda-img` | Quando `estado vendida`: o crédito (e os IMG) pagos pela venda, pelo `tier-atual` quando ele existe (senão pelo `tier`, ou pelo `tier-final` dos Waifu Perks). |
| `saldo` | Saldo depois de todas as linhas dessa pessoa (compra, ou captura e venda juntas). |
| `tier-final` | Só quando a pessoa (companion, ou a origem do contractor ou do parceiro) tem Waifu Perk que muda o tier: o tier depois dos perks, que vale no PvP. O `tier` continua sendo o de compra, que dá o preço e a venda. |
| `tier-atual` | Só quando o tier atual foi mudado em Pessoas e tags (alguém que subiu de tier na história). É o tier efetivo no passo 3 (treino e equipamento; Binding, Talents, Defenses e outros perks não contam) e dá o valor de `venda`, como manda a regra de Sales. O `tier` continua sendo o da compra ou da captura, que dá esses créditos e os Waifu Perks. A build de colar mostra `(T1 → T5)`. Em inglês: `current-tier`. |

Uma pessoa capturada e vendida é **uma linha só**, com `ganho` (captura) e `venda`. O `saldo` dela inclui os dois.

## Waifu Perks

Os Specific Waifu Perks do *Setting-Specific Supplement* oficial, comprados para uma companion que está na build. O perk vem depois da companion, porque precisa dela.

```text
- Darkness | companion Konjiki no Yami | tier 6 > 10 | custo 950 | saldo N
- Dea est Machina | companion Iwakura Lain | tier 4 > X | custo-img 2 | devolucao 10 | saldo N
- Dea est Machina | companion Iwakura Lain | tier 4 > X | custo-img 2 | sem-devolucao 10 | saldo N
```

| Campo | Valores |
|---|---|
| `companion` | O nome da companion como está no bloco `Companions`. Na importação, é por ele que o perk volta para a pessoa. Para os perks da origem, o campo é `contractor` ou `parceiro` (veja abaixo). |
| `tier` | `de > para`, os tiers antes e depois, como o suplemento diz. Sem mudança de tier, o campo não aparece. |
| `preco-de` | Quando o suplemento dá um preço para cada pessoa (Rin ou Sakura, por exemplo): de quem é o preço usado. |
| `custo` / `custo-img` | Os créditos e os IMG pagos. |
| `devolucao` | Os créditos devolvidos por um perk que leva a pessoa a um tier imaginário (o suplemento chama de *credit refund*). |
| `sem-devolucao` | A devolução que não foi paga porque a pessoa não foi comprada com créditos (captura, de graça, origem). O motor não paga o que não foi gasto. |
| `saldo` | Saldo depois da linha. |

### Waifu Perks do contractor e do parceiro

Quando a origem é um personagem (Possess, Substitute ou Walk-In), o contractor também compra o perk desse personagem para si, mesmo numa build inicial (regra da introdução do suplemento). Na Couple's Account, cada um compra os seus (o Main Sourcebook diz que Template Stacking e waifu perks são comprados individualmente). Esses perks ficam logo depois da linha da origem, no bloco `Origin` ou `Partner Origin`, como o Interactive e o WaifuCatalogBuildFix fazem; a linha da origem ganha o `tier-final`.

```text
## Origin
- Possess [Konjiki no Yami, tier 6] | obra To Love-Ru | custo 50 | saldo N | tier-final 10
- Darkness | contractor Konjiki no Yami | tier 6 > 10 | custo 950 | saldo N
```

O campo `contractor` (ou `parceiro`) toma o lugar de `companion`. Na build para colar, a linha sai como `Waifu Perk Darkness(T10) -950 [saldo]`, com o nome do personagem entre colchetes quando é o do parceiro. Um perk de preço negativo só devolve créditos se a origem foi paga com créditos: Walk-In, ou a origem mais barata da Couple's Account, sai com `sem-devolucao`. Drop-In e Extra não são personagens, e um perk neles gera `ERRO`. O tier depois do perk vale para o desconto de arquétipo, as Defenses e o passo 1a do PvP.

Os pré-requisitos vêm do suplemento: um perk que pede outro na mesma pessoa (Herrscher of Thunder depois de Striker Fulminata, por exemplo) ou em alguém do séquito (`Special: Must have …`). Faltando, o bloco `Avisos` traz um `ERRO`. Perk de outra pessoa ou tier de partida diferente geram `AVISO`.

---

## Caderno: missões, empréstimos, ajustes e mundos

Blocos do Caderno do Contractor, para administrar a build depois do chargen. Só aparecem se tiverem linhas.

```text
## Mission Rewards
- Salvar a Rias | local DxD | escopo standard | categoria Interventions | ganho 80 | outras Rias recusada | saldo 112
- Achar o Sacred Gear | local DxD | escopo quick | situacao andamento | recompensa 50 | ganho 0 | saldo 112
Subtotal: ganhos 80

## Loans
- Banco | valor +100 | devedor 200 | saldo 212
Saldo devedor: 200

## Specific credit modifiers
- Suborno | valor -10 | saldo 202
- Troca de 1 IMG por créditos | valor +1000 | img -1 | troca de IMG | saldo 1202
Subtotal: gastos 10, ganhos 1000

## Intensity Buybacks
- Snail Mail | pontos 2 | custo 1500 | saldo -298
Subtotal: 1500

## Mundos visitados
- RWBY [Canon] | DR 6
Mundo atual: 1
Limite de empréstimo atual: 300
```

- **Mission Rewards:** `local`, `escopo` (`quick`, `standard`, `grand`), `categoria`, `situacao` (só quando não é `concluida`: `andamento` ou `falhou`), `recompensa` e `recompensa-img` (o que a missão promete), `perk` e `companion` (itens da recompensa, um campo por item, antes de `ganho`), `ganho` e `ganho-img` (o que entrou no saldo: só missão concluída paga, já com as recusas) e `outras` (outra recompensa, em texto).
  - `perk Nome [escolha]`: perk do catálogo recebido de graça. Na missão concluída, ele aparece no bloco da categoria com `custo 0 | gratis-de Missão: <nome da missão>`. Recompensa de missão pula requisitos, menos perk de Heritage (regra de Mantling): esse dá `[ERRO]` se faltar o requisito; os outros dão `[AVISO]`.
  - `companion Nome; Obra; tier N; papel; estado`: companion recebida de graça. Aparece no bloco `Companions` com `entrada gratis | gratis-de Missão: <nome>`; na importação, só a linha da missão conta.
  - `obrigatoria sim`: missão obrigatória de devedor (gerador de missões).
  - `objetivo Texto`: objetivo principal (um campo por objetivo). `extra +N [feito] Texto`: objetivo extra; `N` é o bônus em créditos (0 quando é só pista) e `feito` marca o que foi cumprido. O bônus dos extras feitos já está no `ganho` da missão concluída.
  - `condicao Texto`: condição da missão (uma por campo).
  - `; recusado +N` (e `+ M IMG`) no fim do item: o item foi recusado e virou 80% do preço de lista em créditos (ou IMG), somados ao `ganho`.
- **PvP Rewards:** uma linha por luta do diário de PvP, na ordem do diário. Exemplo:
  `- Arena | tipo arranjada | resultado vitoria | estilo domination | premio 120 | aposta 20 | companion Akeno; DxD; tier 6; companion; no séquito | conheceu Mina | ganho 120 | saldo 116`.
  - `tipo`: `invadido` (você foi invadido), `invasao`, `contra-invasao`, `aliado` (chamado do White Eye Orb), `arranjada` (Arranged PvP), `duelo` (Blue Eye Orb) ou `outro`. `resultado`: `vitoria`, `derrota` ou `andamento`.
  - `local`, `quando`, `oponente` e `estilo` (modo da partida arranjada ou do duelo) são opcionais.
  - `premio`: créditos da luta; só entram no saldo (`ganho`) com `vitoria`. `aposta`: só em `arranjada` e `duelo`, sai do saldo sempre (a aposta é paga na entrada da partida).
  - `companion ...` e `perk Nome`: capturas (invasão vencida), clone (partida arranjada vencida) ou a raiz de uma Heritage de um oponente (Arranged PvP com Ancestral Diversity), no mesmo formato da missão. Com `vitoria`, aparecem nos blocos com `gratis-de PvP: <nome da luta>`; a raiz de Heritage ganha assim não conta no limite do Ancestral Diversity.
  - `perda Nome`: alguém do seu séquito que o invasor levou (vale quando você foi invadido e perdeu). A situação da pessoa no séquito passa a `levada`.
  - `aliados`, `lutaram`, `baixas`, `conheceu`, `notas` e `outras`: anotações do autor, em texto. Quebra de linha vira ` ¶ `. Não vão para a build de colar.
  - Ordem da história: o livro soma as compras antes das lutas, mas a regra de dívida do Arranged PvP começa do saldo no fim do chargen (a foto do Caderno, sem missões, lutas nem empréstimos) e põe as compras feitas depois do chargen depois do diário. A build de colar continua na ordem do livro.
  - `original T9` (opcional, numa companion ganha): o tier com que ela veio, guardado quando a história muda o tier. A build de colar mostra `(T9 → T10)`. `de Nome`: o mestre de um familiar.
  - `atual T5` (opcional, numa companion ganha): o tier atual de Pessoas e tags (passo 3), que dá o valor da venda. A build de colar mostra o tier com que ela veio, o da missão ou da luta e o atual, sem repetir: `(T2 → T4)`. Em inglês: `current T5`.
- **Intensity Buybacks:** depois do chargen, cada linha paga `pontos` de uma opção de Intensity que soma (até +0 nela). O `custo` é 500 por ponto, mais 500 por ponto já pago antes, contando as linhas de cima (500, 1000, 1500...). A Intensity da build não muda.
  - A caixinha "Já passaram os 180 dias como contractor" (topo do Caderno, embaixo de "Chargen encerrado") desbloqueia o Intensity Buybacks; sem ela, a seção fica bloqueada e pontos já pagos dão `[ERRO]`. Marcada (com o chargen encerrado), o Resumo traz `180 dias como contractor: passaram` (em inglês `180 days as contractor: passed`) e a build de colar troca `Chargen finished` por `Chargen finished, 180+ days have passed` só quando o bloco `Contractor Salary` ainda não mostra 6 meses ou mais de contrato; com ele, os meses já dizem isso e a importação refaz a caixinha por eles (a importação continua lendo a frase das builds antigas). Texto da versão anterior, sem essa linha: ela volta marcada quando o chargen está encerrado, há pontos pagos e o bloco `Avisos` veio sem o aviso dos 180 dias.
- **Loans:** `valor` positivo é empréstimo novo; negativo é pagamento. `devedor` é o saldo devedor depois da linha. A `Conferência` soma o devedor total em `Empréstimo`. Empréstimo só existe depois do chargen (Loans): `Empréstimo na criação` maior que 0 dá `[ERRO]` (saves antigos e builds do Interactive continuam abrindo), e o Cash Still Rules segue pelo signing bonus gasto. Empréstimo novo que passa do limite atual, ou tomado com o saldo acima do limite (overcap), dá `[ERRO]`.
  - Mês do empréstimo (botão Fechar o mês do Tempo de contrato): `- Contract month 3 | mes 1 | contrato 3 | juros 13 | [isento sim] | [todo-mes sim] | taxa 12.5 | pago 30 | do-saldo 13 | no-emprestimo 0 | divida 0 | devedor 100 | saldo 212`. `mes` conta os meses do empréstimo; `contrato` é o mês do contrato em que ele fechou. `juros` é a taxa sobre o saldo devedor daquele momento, arredondada para cima; `isento sim` quando os juros foram menos da metade do que foi `pago` do principal desde o mês anterior (sem Interest Enforced); `todo-mes sim` quando o Interest Enforced valia. `taxa` é 12.5, ou 20 com Cash Still Rules (Intensity paga no Intensity Buybacks perde o efeito). Os juros saem do saldo (`do-saldo`); sem créditos, entram no empréstimo até o limite (`no-emprestimo`), e o resto vira dívida (`divida`). O motor refaz a conta e avisa se o mês não bate mais com o que veio antes. Em inglês: `month`, `contract`, `interest`, `waived yes`, `every-month yes`, `rate`, `paid`, `from-balance`, `onto-loan`, `debt`.
- **Specific credit modifiers:** `valor` positivo é crédito ganho; negativo é gasto (juros cobrados entram aqui). `img` (opcional) é IMG ganho (positivo) ou gasto (negativo), e entra no saldo de IMG da `Conferência`. `troca de IMG` marca a troca de IMG por créditos (regras-basicas.md#tiers-imaginários): só depois do chargen, `valor` tem de ser `img` × 1000 (o câmbio de `economia.json`), e a troca não pode deixar o saldo de IMG negativo; senão, `[ERRO]`.
- **Mundos visitados:** cada mundo novo sobe o limite de empréstimo em 100, até 5.000. O mundo inicial e um mundo repetido não contam.
  - `Mundo atual: N` (em inglês `Current world: N`): onde o contractor está, marcado com o botão **Estou aqui** do Caderno. `N` é a posição na lista acima, contando de 1; `0` é o mundo inicial. Adicionar um mundo novo não muda o atual. Sem a linha (texto de antes do botão), o último mundo da lista é o atual.
  - Na build de colar, no bloco `Worlds`, o primeiro da campanha (ver a ordem da build de colar abaixo), só com algum mundo novo; o cabeçalho continua só com `Starting World`:
    ```
    Worlds
    Current World: Fairy Tail (Hundred Years' Quest) [DR 8]
    Available worlds:
    - My Hero Academia (Start of canon) [DR 5] — starting world
    - Fairy Tail (Hundred Years' Quest) [DR 8]
    ```
    A importação lê a lista e o mundo atual de volta (a condição entre parênteses é separada pela lista dos World Ratings), também da versão que punha as duas linhas no cabeçalho, sem o título. A linha mais antiga (`Current World: ... — worlds visited: 4`) só passa.
- **Meses de contrato** (Resumo, em inglês `Contract months`): meses de 30 dias fechados desde o chargen no Tempo de contrato do Caderno. Com 6 meses fechados ou mais, os 180 dias do Intensity Buybacks contam sozinhos (venha a contagem do botão, do campo de correção, de save antigo ou da importação), e a caixinha aparece marcada e travada. Essa marca não é guardada: se a contagem cair abaixo de 6, ela sai; a linha `180 dias como contractor: passaram` só aparece quando a caixinha foi marcada à mão. A build de colar mostra o tempo no bloco do salário, no fim da campanha (abaixo); a linha do chargen não muda. A importação da build de colar lê esse bloco e também a linha `Contract month 4 (3 months since chargen)` da versão anterior.
- **Contractor Salary** (regras-basicas.md#Contractor Salary): 10.000 USD por mês fechado e o bônus de captura, a soma dos preços de tabela das capturas de cada mês (tier X, Y e Z pela troca do IMG, 1 IMG = 1.000 créditos; só nesta conta, 1 crédito = 100 USD), com os Waifu Perks que a pessoa tinha quando o mês fechou (os perks *earned*). É dinheiro, fora do saldo de créditos. Contam as companions com `entrada captura` (qualquer `estado`) e as companions de uma invasão ou contra-invasão vencida no diário de PvP; compradas, recompensas de missão, clones de PvP e capturas em andamento não. O botão Fechar o mês põe cada captura que ainda não entrou num mês no mês que fecha, com o valor de agora (um Waifu Perk posto depois numa pessoa já contada não entra):
  - na linha da companion: `mes-do-bonus N | bonus V` (o mês fechado e o valor em créditos), antes de `saldo`. Em inglês: `bonus-month N | bonus V`.
  - no item de uma luta de PvP: `; bonus mês N: V` depois dos outros campos da companion. Em inglês: `; bonus month N: V`.
  - no Resumo, só para quem lê (a importação recalcula): `Salário pago (USD): 540000` e `Bônus de captura (USD): 4350000`. Em inglês: `Salary paid (USD)` e `Capture bonus (USD)`.
  - na build de colar, sem nomes nem uma linha por mês, depois de `PvP Rewards` e antes de `Loans`:
    ```text
    Contractor Salary: 4 years 6 months of contract
    10,000 USD per month, 54 months paid = 540,000 USD
    Capture bonus so far: 4,350,000 USD
    ```
- **Ordem da build de colar:** em três partes, para ler de cima para baixo. A build: cabeçalho (`Contractor`, `Starting World`, `Start mode`, `Starting budget`, `Chargen finished` e o empréstimo na criação de saves antigos, que entra no começo do saldo corrido), `Intensity`, as compras (`Origin` até `Companions` e `Waifu Perks`, com `Team` onde sempre saiu), o resumo da Couple’s Account e as verbas do DR X (só com o chargen aberto). A campanha: `Worlds`, `Mission Rewards`, `PvP Rewards` e o salário. O dinheiro: `Loans` (a linha `Loan balance` primeiro, depois os empréstimos, pagamentos e meses), `Specific credit modifiers`, `Intensity Buybacks`, `Final balance` com a parte travada e as capturas em andamento, e `Warnings`. Os blocos com saldo seguem a ordem do livro, então os colchetes continuam corridos. A importação lê essa ordem e as anteriores (com `Loan balance` no cabeçalho e as missões e lutas entre as compras).
- **Origens na build de colar:** todas no mesmo molde, a do contractor, a do par da Couple’s Account (o do DR X também) e as da equipe, com quem é a origem na frente e o preço e o saldo no fim, como nas outras linhas:
  ```text
  Amanda Abelae as Konjiki no Yami (Substitute) of T6 from To Love-Ru -50 [2985]
  Ana as Gray Fullbuster (Possess) of T6 from Fairy Tail -200 [2785]
  Shiro (Walk-In) of T3 from No Game No Life -0 [2535]
  Amanda Abelae (Drop-In) free [3035]
  Ana (Extra, Copper-star) of T4 -10 [3025]
  ```
  Quem é o nome do campo Contractor (ou do par); sem nome, `You` e `Your SO`. No Walk-In a pessoa é o próprio personagem, então a linha não tem `as` (sem personagem, `You (Walk-In)`), e o nome dela fica no resumo da Couple’s Account (`Contractor 2: Ana as Shiro (No Game No Life) — Walk-In of T3`), de onde a importação o lê de volta. O Extra leva o nível do personagem comum (`Padrão`, em inglês `Standard`, `Copper-star` ou `Silver-star`) e o tier (2, 4 ou 7), e o resumo mostra `Ana — Extra of T4`. A importação da build de colar lê esse molde e o anterior (`Walked-In as Shiro of T3 from ...`, `Dropped-In`, `Ana: Dropped-In`, `Extra: Copper-star (tier 4)`).
- **Contractors da conta** (Couple’s Account, DR X e With A Little Help From My Friends): o parceiro e os amigos são contractors, de igual para igual com o seu, na ordem escolhida na aba Origem. No DR X, o par de tier X ou Y é a outra metade da Couple’s Account e entra como Walk-in: no texto `wcb/1` ele continua em Companions com `entrada drx` e `papel contractor` (saves antigos com `papel companion` são lidos igual). Na build de colar ele sai de Companions e vai para a seção Origin, ao lado do contractor e na ordem escolhida, sem preço e sem saldo, e o resumo da Couple’s Account numera os dois sem `(SO)`:
  ```text
  Origin
  You as Konjiki no Yami (Possess) of T6 from To Love-Ru -50 [2985]
  Scarlet Asger de Archon (Walk-In) of TY from Wolf of the Blood Moon

  Couple’s Account (Cooperative) — contractors
  Contractor 1: Konjiki no Yami (To Love-Ru) — Possess of T6
  Contractor 2: Scarlet Asger de Archon (Wolf of the Blood Moon) — Walk-In of TY
  ```
  Com o parceiro como Contractor 1, as linhas dele vêm primeiro (fora do DR X, os saldos entre colchetes seguem a ordem impressa) e a importação da build de colar refaz a ordem.
- **DR X, 7 dias** (Resumo `DR X, 7 dias: acabaram`, a caixinha "Acabaram os 7 dias" do Caderno): a sobra das verbas da criação só pode ser usada 7 dias (168 horas) depois do chargen. Na build de colar, o bloco `DRX start (Danger Rating X) — chargen budgets` (verbas, o que veio grátis e a sobra) só sai com o chargen aberto. Com o chargen encerrado e a caixinha desmarcada, o saldo final mostra o total (o mesmo do último colchete) e, entre parênteses, quanto dele é a sobra travada, e uma linha diz quando ela destrava (os IMG Tickets saem como sempre, pois só os créditos esperam):
  ```text
  Final balance 1736 (1185 locked) | IMG 3
  The remaining DRX budget (1185) unlocks when the 7 days (168 hours) pass.
  ```
  Depois dos 7 dias, nenhuma das duas linhas: `Final balance 1736`. A importação da build de colar marca a caixinha quando o chargen está encerrado e a sobra não aparece travada (e lê o formato anterior `Final balance 551 (+1185 locked)` e a última linha do bloco das verbas das builds antigas). O bloco `Couple’s Account (Cooperative) — contractors` traz só os dois contractors.

## Caderno: Pessoas e tags e PvP

Blocos opcionais, escritos só quando há algo mexido à mão.

```
## Pessoas e tags
- Sora Exemplo | mais: Body, Mind | menos: Stress

## PvP
Contractor no séquito: não
Fora da luta: Sora Exemplo
Tier efetivo: Sora Exemplo = 7; contractor = 8
Scanned Rides: 30
```

`Pessoas e tags` guarda as tags marcadas (`mais`) ou tiradas (`menos`) à mão sobre as do banco de personagens.
`PvP` guarda quem não vai para a luta, o tier efetivo no passo 4 quando difere do passo 1a e o preço de lista somado dos Scanned Rides.

## Conferência

Linhas `Rótulo: valor`, recalculadas na importação:

```text
Budget inicial: <valor da tabela>
Empréstimo: <tomado na criação>
Ganhos: <soma de todos os `ganho` e `venda`>
Gastos: <soma de todos os `custo`, positivos e negativos>
Saldo final: <Budget inicial + Empréstimo + Ganhos − Gastos>
Dívida: sim | não
```

- Se a build moveu IMG, três linhas a mais fecham a conta deles, separada da de créditos: `IMG gastos: N`, `IMG ganhos: N` e `IMG saldo: N`.
- `Saldo final` é igual ao `saldo` da última linha do texto.
- `Dívida: sim` quando o saldo final é negativo. Com dívida o contractor não pode fazer compras (regra de Company Services); o texto também traz um `[ERRO]` em `Avisos`.
- Para conferir sem o Builder, a LLM soma os `custo` e os `ganho` de todas as linhas, compara com `Gastos` e `Ganhos` e confere a equação. Se não fechar, mostra onde e **não conserta sozinha**.

---

## Avisos

Cada linha tem uma etiqueta entre colchetes:

| Etiqueta | Significado |
|---|---|
| `[NÃO CONFIRMADO]` | O valor veio de uma fonte que o documento não confirma em texto (hoje nenhum dado está assim: a tabela de preço por tier e a de limites de Space Truckin’ foram conferidas na versão em PDF; o aviso continua existindo para dado futuro). Diz o que é e quem depende dele. |
| `[NÃO IMPLEMENTADA]` | A opção tem uma regra que o Builder não calcula. A LLM e o usuário precisam resolver à mão. Diz a regra e a opção. |
| `[ERRO]` | A build quebra uma regra: requisito não atendido, saldo negativo, empréstimo acima do limite, opções que se excluem. Diz a opção e a regra. |
| `[AVISO]` | Algo que merece conferência mas não quebra regra (por exemplo, uma condição de desconto que o usuário declarou e o Builder não pode verificar). |

Sem avisos, o bloco traz uma linha só: `- nenhum`.

---

## Importação

O Builder lê o texto assim:

1. Confere `WAIFU CATALOG BUILD` e `Formato: wcb/1` nas primeiras linhas. Qualquer outro cabeçalho é recusado.
2. Lê cada bloco pelo título `## …`. Bloco desconhecido é ignorado com aviso; bloco repetido é erro.
3. Em cada linha de opção, procura o `Nome` nos dados do bloco. A comparação ignora maiúsculas e minúsculas, espaços repetidos e a diferença entre `'` e `’`. Nome que não existe vira **opção desconhecida**: a build reabre com ela marcada, sem custo, e o Builder avisa. O Builder não adivinha o nome mais parecido.
4. **Só os campos de entrada contam**: nome, `[escolha]`, `xN`, as escolhas livres (`escolha Nome: valor`), a seção `Resumo` (mundo, DR, empréstimo) e, em companions, `obra`, `tier`, `entrada`, `papel`, `estado`, `de` e a escolha. Custos, saldos, subtotais, `Conferência` e `Avisos` são **recalculados** e comparados com o texto.
5. Se um custo do texto difere do recalculado (por mudança de versão dos dados, por exemplo), a importação avisa quais linhas mudaram e usa o recalculado.
6. A ordem das linhas dentro de um bloco não importa para a leitura; o exportador sempre as emite na ordem do documento.

**Ida e volta.** Exportar, importar e exportar de novo produz texto igual, byte a byte, com a mesma versão do Builder e dos dados. Os testes do Builder cobrem isso para os dois exemplos abaixo.

## Texto em inglês

Com o site em inglês, a aba Texto e o arquivo baixado trazem o mesmo texto com as palavras do formato em inglês, e a
build para colar traz os avisos, as etiquetas e os motivos de desconto em inglês. O que o usuário escreveu (nomes,
obras, notas, objetivos) fica como está; uma luta de PvP com o nome automático do Builder ("Invasão contra Kai") sai
com o nome em inglês ("Invasion against Kai"). Os salvamentos continuam guardando o texto em português.

O texto em inglês começa com `Format: wcb/1`, e a importação aceita os dois. A troca é palavra por palavra, sem mudar
ordem nem layout:

- blocos: `Resumo` → `Summary`, `Mundos visitados` → `Visited worlds`, `Pessoas e tags` → `People and tags`,
  `Conferência` → `Check`, `Avisos` → `Warnings` (os outros já têm título em inglês);
- chaves: `Mundo inicial` → `Starting world`, `Budget inicial` → `Starting budget`, `Empréstimo na criação` →
  `Chargen loan`, `Chargen: encerrado` → `Chargen: finished`, `Saldo final` → `Final balance`, `Dívida: não` →
  `Debt: no` e assim por diante;
- campos: `custo` → `cost`, `saldo` → `balance`, `obra` → `from`, `entrada` → `entry`, `papel` → `role`, `estado` →
  `status`, `gratis-de` → `free-from`, `situacao` → `state`, `ganho` → `gain`, `de` → `of`, `parceiro` → `partner`…;
- valores fixos: `compra` → `buy`, `captura` → `capture`, `no séquito` → `in retinue`, `vendida` → `sold`, `concluida`
  → `done`, `vitoria` → `won`, `invasao` → `invasion`, `figurante` → `extra`, `recusado` → `refused`, `feito` →
  `done`…;
- valores de escolha dos dados com tradução (`15 créditos` → `15 credits`), motivos de desconto e avisos.

A lista completa está em `fonte/texto.js` (`TXEN_*`).

---

## Exemplos

Os dois exemplos são inventados (mundo, contractor e companions não existem) e usam opções e custos reais da referência. Os mesmos textos estão em [`exemplos/`](exemplos/), e os testes do Builder conferem que os arquivos e os blocos abaixo são iguais e que os dois passam na importação e na ida e volta.

### Exemplo pequeno

Intensity 2, mundo DR 3, Drop-In, dois Talents, um perk e duas companions compradas. Sem empréstimo, sem captura.

```text
WAIFU CATALOG BUILD
Formato: wcb/1
Documento: Main Sourcebook (Current_unstable ver.), export de 2026-11-20
Builder: 1.2.2

## Resumo
Contractor: Aiko Exemplo
Mundo inicial: Mundo Exemplo
DR: 3
Intensity: 2
Budget inicial: 60
Empréstimo na criação: 0
Limite de empréstimo: 400

## Intensity
- Open Exploration | valor -2
- Hardcore | valor +3
Soma das cláusulas: +1
Conta: 1 + 1 = 2

## Origin
- Drop-In | custo 0 | saldo 60

## Talents
- Athletic Talent | custo 5 | saldo 55
- Martial Talent | custo 10 | saldo 45
Subtotal: 15

## Other Perks
- Body Tune-Up | custo 5 | saldo 40
Subtotal: 5

## Companions
- Hoshi Mirei | obra Obra Exemplo | tier 3 | entrada compra | papel companion | estado no séquito | custo 5 | saldo 35
- Ren Tachibana | obra Obra Exemplo | tier 4 | entrada compra | papel companion | estado no séquito | custo 10 | saldo 25
Subtotal: 15

## Conferência
Budget inicial: 60
Empréstimo: 0
Ganhos: 0
Gastos: 35
Saldo final: 25
Dívida: não

## Avisos
- nenhum
```

### Exemplo médio

Intensity 4, mundo DR 7, Possess, binding Mystic Tattoo com uma expansão, brindes, uma Defense, uma companion comprada e outra capturada e vendida, com um aviso de regra não implementada.

```text
WAIFU CATALOG BUILD
Formato: wcb/1
Documento: Main Sourcebook (Current_unstable ver.), export de 2026-11-20
Builder: 1.2.2

## Resumo
Contractor: Kenji Exemplo
Mundo inicial: Mundo Exemplo [Canon]
DR: 7
Intensity: 4
Budget inicial: 270
Empréstimo na criação: 0
Limite de empréstimo: 200

## Intensity
- 50%/50% | valor -1
- Is There Anybody Out There? | valor -1
- Hardcore | valor +3
- Interesting Times | valor +1
- Intact Weaknesses | valor +1
Soma das cláusulas: +3
Conta: 1 + 3 = 4

## Origin
- Possess [Mika Exemplo, tier 6] | custo 50 | saldo 220

## Bindings
- Seal of Approval | custo 0 | saldo 220
- Mystic Tattoo | custo 25 | saldo 195
- Slave to Art | custo 50 | saldo 145
Subtotal: 75

## Lures
- Sticky Fingers | custo 5 | saldo 140
Subtotal: 5

## Talents
- Athletic Talent | custo 5 | saldo 135
- Aesthetic Talent | custo 0 | gratis-de Mystic Tattoo | saldo 135
Subtotal: 5

## Defenses
- Body Defense x2 | custo 30 | saldo 105
- Mind Defense | custo 0 | gratis-de Slave to Art | saldo 105
Subtotal: 30

## Other Perks
- Body Tune-Up | custo 5 | saldo 100
Subtotal: 5

## Companions
- Sora Exemplo | obra Obra Exemplo | tier 5 | entrada compra | papel companion | estado no séquito | custo 20 | saldo 80
- Taro Exemplo | obra Obra Exemplo | tier 4 | entrada captura | papel companion | estado vendida | ganho 3 | venda 3 | saldo 86
Subtotal: gastos 20, ganhos 6

## Conferência
Budget inicial: 270
Empréstimo: 0
Ganhos: 6
Gastos: 190
Saldo final: 86
Dívida: não

## Avisos
- nenhum
```

---

## O que este formato não faz

- Não guarda o texto do documento, nem resumos longos de opções: a LLM acha o que cada opção faz na referência do protocolo. A build traz só o que o usuário escolheu e o que isso custou.
- Do tempo da história, guarda só o que o Caderno marca: os meses de contrato, os meses do empréstimo com os juros e as missões em andamento.
- Não decide o DR de um mundo nem o tier de um personagem: são entradas do usuário.
