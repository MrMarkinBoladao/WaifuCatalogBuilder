# Esquema de dados

Como o Builder descreve as opções do Main Sourcebook em `dados/`, e o que fica de fora dos dados e vai para código. Este documento é o contrato entre o conferidor de dados (`ferramentas/validar-dados.mjs`), o motor de cálculo e a interface. O formato do texto exportado está em [`formato-da-build.md`](formato-da-build.md).

**Direitos.** Os dados trazem só nomes de opção, números, resumos curtos e explicações completas em português escritos pelo autor do projeto. Nenhum trecho do documento é copiado para este repositório.

---

## Arquivos

```text
dados/
├── economia.json                      → budget, preço por tier, captura, venda, empréstimo, tetos
├── intensity.json                     → opções de Negotiations
├── origens.json
├── heritages.json                     → arquétipos, raízes e perks de Dragon, Lunarian, Machina e Theos
├── bindings.json                      → Seal of Approval e as seis árvores
├── lures.json                         → Sensory Lures, Other Lures, expansões e Space Truckin’
├── outros-controles.json
├── sanctuaries-e-strongholds.json
├── talents.json
├── defenses.json
├── outros-perks.json
└── servicos-e-missoes.json
```

Os textos que a interface mostra em cada cartão ficam em `dados/documento/`:

- `grupos.json`: o título de cada `grupo`, como no cabeçalho da seção do documento (Team Play, Mystic Tattoo…). Todo grupo usado nos dados precisa de título (os testes conferem).
- `textos-pt.json`: a explicação completa de cada opção e a abertura de cada grupo, em português, tiradas da referência do autor (`waifu-catalog-oficial/referencia/`) por `node ferramentas/extrair-referencia.mjs "<pasta referencia>"` (`--sem-gravar` só mostra o que mudaria). O que o script não achar na referência fica com o texto que já tinha, e, se faltar a entrada de mais de 10% das opções, ele para sem gravar nada. Toda opção precisa de texto. Refaça o arquivo sempre que a referência mudar.
- `textos.json`: o texto original em inglês, tirado do export em texto do documento por `node ferramentas/extrair-textos.mjs "<Sourcebook .txt>"`. A interface em inglês mostra esse texto, e o resumo curto em inglês é o começo dele.
- `traducao-en.json`: as frases em português dos dados que aparecem na interface (rótulos e valores de escolha, condições de desconto, requisitos declarados), com a versão em inglês. Os avisos do motor são traduzidos por padrão em `fonte/idiomas.js` (`tm`). O texto exportado (`wcb/1`) continua em português.

Um arquivo por categoria, espelhando os arquivos da referência em português usada na conferência. As companions **não** têm arquivo de opções: a busca da aba Companions usa o banco de personagens de `dados/banco/`, e o Builder também aceita companion digitada (nome, obra e tier).

### Banco de personagens (`dados/banco/`)

- `oficial.json`: a planilha oficial de personagens (*Waifu Catalog - Main Listing*), gerada por `python3 ferramentas/importar-planilha-oficial.py <planilha.xlsx>` (precisa de `openpyxl`). Baixe a planilha em File > Download > .xlsx. Abas de cálculo e Rides ficam de fora; Waifu Perks entram com o nome do perk na subcategoria.
- `personagens.json`: o banco do Waifu Catalog Interactive, gerado por `node ferramentas/importar-personagens.mjs` a partir do WaifuCatalogBuildFix. Um workflow semanal (`personagens.yml`) atualiza esse arquivo.

- `waifu-perks.json`: os Specific Waifu Perks. Gerado por `node ferramentas/importar-waifu-perks.mjs`, que lê o export em texto do *Waifu Catalog Setting-Specific Supplement* oficial (lista `oficial`) e o código do Waifu Catalog Interactive (lista `interactive`, só para comparar e importar builds). Um workflow semanal (`waifu-perks.yml`) atualiza o arquivo; se uma fonte falhar, a lista anterior fica. Cada perk oficial tem `titulo`, `secao`, `waifu` (nomes), `obra`, `custo` (créditos; negativo quando é devolução), `img`, `de` e `para` (tiers; `de` pode ser uma lista), e quando houver `opcoes` (preço por pessoa), `requer` (perk anterior na mesma pessoa), `requerNaBuild` (perk em alguém do séquito) e `especial` (a linha *Special* resumida). Nenhum texto de descrição é copiado. Só a lista oficial vai para a página.

A companion guarda os perks comprados em `waifuPerks: [títulos]`.

Os dois bancos de personagens têm o formato `{fonte, geradoEm, obras: [...], personagens: [[nome, obraIdx, subcategoria, tier, tags]]}`, com tier de 1 a 10 ou `X`, `Y`, `Z`. Na montagem, `ferramentas/juntar-bancos.mjs` junta os dois com **prioridade para a planilha oficial**: quem está nela fica com o tier oficial e herda as tags do Interactive (Defense e Dragon, para sugerir Defense Rebates e o desconto de arquétipo). Quem só existe no Interactive entra depois, marcado como tal. Quando o tier do Interactive diverge, a busca mostra os dois.

Cada arquivo de categoria tem a forma:

```json
{
  "categoria": "talents",
  "titulo": "Talents",
  "versaoDocumento": "Main Sourcebook (Current_unstable ver.), export de 2026-11-20",
  "opcoes": [ { … }, { … } ]
}
```

---

## Campos de uma opção

| Campo | Tipo | Obrigatório | O que é |
|---|---|---|---|
| `id` | texto | sim | Identificador estável: `categoria/slug` (`talents/athletic-talent`). Minúsculas, sem acento, hífens. **Nunca muda**, mesmo que o nome mude: builds salvas apontam para ele. Nome repetido na mesma categoria ganha sufixo (`-2`). |
| `nome` | texto | sim | Nome em inglês, exatamente como no documento (apóstrofo curvo `’` incluído). É o que aparece no texto exportado. |
| `categoria` | texto | sim | O arquivo de dados a que pertence. |
| `grupo` | texto | não | Subgrupo dentro da categoria (`carnal-perks`, `laws`, `heritage-dragon`). Serve a requisitos do tipo "qualquer das outras Laws" e à interface. |
| `custo` | objeto | sim | Ver [Custo](#custo). |
| `repeticao` | objeto | não | Quantas vezes se compra. Ver [Repetição e limites](#repetição-e-limites). |
| `requisitos` | objeto | não | O que precisa estar na build. Ver [Requisitos](#requisitos). |
| `gratis` | lista | não | O que a opção dá de graça. Ver [Gratuidades](#gratuidades). |
| `exclusoes` | lista | não | Ids que não podem coexistir com esta. Ver [Exclusões](#exclusões). |
| `descontos` | lista | não | Descontos que valem para esta opção. Ver [Descontos](#descontos). |
| `compraPorPessoa` | booleano | não | `true` quando cada compra é de uma pessoa da build (Template Stacking I e II, Added Potential, Power Swap). No Template Stacking, a compra sem `pessoa` é do contractor (saves de antes); nas outras, ainda não tem dono. A compra guarda `pessoa` (`contractor`, `parceiro` ou o nome da companion) e o nome do template em `escolha`; cada template é uma compra própria. |
| `paraPessoa` | objeto | não | Cada cópia vale para uma pessoa da build (Paper Trail). A compra com `pessoa` (`contractor`, `parceiro` ou o nome da companion) é uma cópia dessa pessoa; a compra sem `pessoa` guarda em `quantidade` as cópias ainda sem dono (saves antigos). `todosCom`: com esse número de cópias, o perk vale para todo o séquito. |
| `compartilhaTalents` | booleano | não | `true` quando a opção dá de graça um Talent Sharing de cada Talent que o contractor tem (Grand Tapestry: "a free copy of Talent Sharing for all Talents you own"). O motor conta os Talents depois de todos os brindes. |
| `escolha` | objeto | não | Decisão feita dentro da opção. Ver [Escolha dentro da opção](#escolha-dentro-da-opção). |
| `campos` | lista | não | Escolhas livres que o documento pede na compra e não fecha numa lista (o Primal Element do Dragon Heart, o Domain da Ascension). Ver [Escolhas livres](#escolhas-livres). |
| `efeitos` | lista | não | Mudanças em Intensity, budget, empréstimo ou regras gerais. Ver [Efeitos](#efeitos). |
| `resumo` | texto | sim | Uma ou duas frases em português, escritas pelo autor, que dizem o que a opção faz. Sem copiar o documento. |
| `verificado` | booleano | sim | `true` se nome, custo e requisitos foram conferidos contra o texto do documento. `false` se vieram da referência sem conferência no documento. Todo `false` aparece em [`pendencias-de-dados.md`](pendencias-de-dados.md), no app e no texto exportado. |
| `regraEspecial` | texto | não | Id de uma regra que o esquema não cobre. Ver [Regra especial](#regra-especial). |
| `soNaCriacao` | booleano | não | `true` se só se compra na criação (chargen). Padrão `false`. |
| `tipo` | lista de textos | não | Etiquetas do documento (`Root`, `Self`, `Party`, `Lure`, `Capture`…), usadas pela interface. |
| `referencia` | texto | não | Caminho do arquivo da referência em português de onde a opção foi conferida (`bindings/mystic-tattoo.md`). Só o conferidor de dados usa. |
| `personagem` | texto | não | Só `"semPreco"`. A origem pede nome, obra e tier do personagem (busca de personagem), mas o tier não tem preço. Usado no Walk-In. |

Campo desconhecido é erro do conferidor.

---

## Custo

`custo` descreve **quanto cada compra custa**. Todo valor é inteiro em créditos, a menos que `moeda` diga outra coisa (`"IMG"`).

| `tipo` | Forma | Exemplo |
|---|---|---|
| `fixo` | `{ "tipo": "fixo", "valor": 5 }` | Athletic Talent: 5 em toda compra. |
| `gratis` | `{ "tipo": "gratis" }` | Seal of Approval. Equivale a `fixo` com 0. |
| `sequencia` | `{ "tipo": "sequencia", "valores": [60, 30], "depois": { "incremento": 10 } }` | Cada compra tem o seu preço: a 1ª custa 60, a 2ª 30, e as seguintes o anterior mais 10. Sem `depois`, não há compra além da lista (ver `repeticao`). |
| `porCompra` | `{ "tipo": "porCompra", "valores": [20, 20] }` | Defenses: 20 na 1ª compra (resistência) e 20 na 2ª (imunidade). Igual a `sequencia` sem `depois`; o nome existe para o texto ficar claro. |
| `percentualDoTier` | `{ "tipo": "percentualDoTier", "percentual": 40, "base": "passo3", "minimo": 0 }` | Desconto de uma porcentagem do preço normal do tier do subject. O custo é **negativo**: a opção devolve crédito ou desconta de outra compra. |
| `diferencaDeTier` | `{ "tipo": "diferencaDeTier" }` | Power Swap: preço do tier do dono original do poder menos o do tier da pessoa. Pode ser negativo. Precisa de `regraEspecial`. |
| `precoDoTier` | `{ "tipo": "precoDoTier" }` | Companion e a compra de um corpo: o preço do tier informado. Usado pela origem Possess e pelo bloco `Companions`. |
| `dobraPorPessoa` | `{ "tipo": "dobraPorPessoa", "valor": 20 }` | Template Stacking I: cada compra é de uma pessoa (`compraPorPessoa: true`); a 1ª da pessoa custa `valor`, e cada outra da mesma pessoa dobra (20, 40, 80…). Outra pessoa começa de novo em `valor`. |
| `porEscolha` | `{ "tipo": "porEscolha" }` | O custo vem de `escolha.opcoes[].custo` (ver abaixo). |
| `formula` | `{ "tipo": "formula", "descricao": "…" }` | O custo depende de algo que o esquema não descreve. Exige `regraEspecial`. |

**O que o motor calcula hoje:** `fixo`, `gratis`, `sequencia`, `porCompra`, `dobraPorPessoa`, `porEscolha` e `precoDoTier` (este só na origem Possess e Substitute e nas companions). `percentualDoTier`, `diferencaDeTier` e `formula` ainda não são calculados: o app pede o custo à mão e avisa `[NÃO IMPLEMENTADA]` (ver `docs/regras-especiais.md`).

Preço em IMG: `"moeda": "IMG"` dentro de `custo` (`{ "tipo": "fixo", "valor": 2, "moeda": "IMG" }`). IMG tem saldo separado do saldo de créditos e não entra na `Conferência` de créditos.

Moeda mista: em `porEscolha`, uma escolha pode ter `custoImg` (o IMG que ela custa, além de `custo` em créditos) e `exige` (o id de outra opção que precisa estar na build para essa escolha valer). Ex.: Sanctuary por 1 IMG para quem já tem o Stronghold. Em `sequencia`, `valoresImg` dá o IMG de cada compra ao lado de `valores` (a 13ª compra de Pocket Star II custa 1 IMG e devolve 900 créditos).

**Custo que varia com a quantidade.** Duas formas:

- *Preço igual em toda compra, com limite de compras:* `fixo` e `repeticao.max`. Ex.: "6 por compra (96 pelas dezesseis)" é `fixo 6` com `max 16`; o total (96) é só conferência no texto da referência.
- *Preço que muda de compra para compra:* `sequencia`. Ex.: "75 na primeira, 10 a mais a cada nova compra" é `valores [75]` com `depois.incremento 10`; "60 (recompras: 30, depois 10 a mais a cada uma)" é `valores [60, 30]` com `depois.incremento 10`.

**Preço cheio e brindes.** O `custo` é o **preço de lista** da opção. Brindes, descontos e teto de desconto (80%, exceto Talents e Defenses) são aplicados pelo motor, não escritos no custo.

---

## Repetição e limites

```json
"repeticao": { "min": 1, "max": 2 }
```

- `max` ausente: uma compra só. `max: null`: sem limite.
- `max` acima de 1 diz quantas compras; o preço de cada uma vem de `custo`. Defenses têm `max: 2`.
- `porMundo: true`: a opção só pode ser comprada uma vez por mundo (ou como o texto da opção disser). Só a interface mostra; o motor avisa quando o usuário informa mais.
- `exigeCompraPrevia`: `{ "id": "…", "quantidade": 25 }` para "comprado 25 vezes" (ver Requisitos, que cobre isso).

`soNaCriacao: true` (campo da opção, fora de `repeticao`) vale para perks que só se compram no chargen, como a Memoria.

---

## Requisitos

`requisitos` é uma expressão; a opção só é comprável se ela for verdadeira. Formas:

| Forma | Significa |
|---|---|
| `{ "id": "bindings/seal-of-approval" }` | Ter essa opção. |
| `{ "todos": [ … ] }` | Todas as sub-expressões. |
| `{ "qualquerDe": [ … ] }` | Pelo menos uma. |
| `{ "grupo": "laws", "minimo": 1, "exceto": "self" }` | Pelo menos `minimo` opções do grupo, sem contar a própria opção. |
| `{ "compras": { "id": "…", "minimo": 25 } }` | Ter comprado a opção pelo menos N vezes. |
| `{ "origem": "possess" }` | Ter essa origem (`drop-in`, `walk-in`, `extra`, `substitute`, `possess`). |
| `{ "intensity": { "min": 3 } }` | Intensity final dentro da faixa (`min` e/ou `max`). |
| `{ "nao": { … } }` | A sub-expressão é falsa. Serve a "não ter X". |
| `{ "declarado": "…" }` | Condição de história que o motor não verifica, como "alguém conhecido por trabalhar com venenos". O usuário marca; o texto exportado a lista em `Avisos` como `[AVISO]`. |

Requisito que aponta para um id inexistente é erro do conferidor. Um requisito que depende de uma opção de outra categoria usa o id completo (`bindings/seal-of-approval`).

---

## Gratuidades

```json
"gratis": [
  { "id": "talents/aesthetic-talent", "quantidade": 1 }
]
```

- Cada item é uma opção que a compra dá de graça, `quantidade` cópias (padrão 1). Brinde **ignora pré-requisito**.
- A linha do brinde no texto exportado é `custo 0 | gratis-de <opção>`.
- O brinde entra como cópia grátis enquanto couber no limite de `repeticao` (os dois níveis de uma Defense: a compra é um nível, o brinde é o outro). Se não cabe mais e o contractor já tinha **comprado** o perk antes do brinde, o brinde vira desconto na compra que o deu, pelo valor do perk ("you may take a discount on the new purchase equal to the free perk’s value"; com os dois níveis cheios, o valor do último). Essa regra é geral (vale para toda opção com `gratis`) e está no motor, não é regra especial. `quantidade` em `gratis` é o número de cópias.
- "Antes" e "depois": na criação tudo conta junto, e a compra conta como feita antes. Uma compra que passa do que a foto do chargen tinha é de depois do chargen: se ela repete um brinde de uma compra do chargen, é a compra que sobra, e ela sai de graça (desconto `já é seu de graça: <opção>`).
- No Danger Rating X, comprar o que o DR X já dá (Talents, Defenses, Sensory Lures, Body Tune-Up, Everlasting Tune-Up) não custa nada e não conta como "comprado antes".
- Recompensa de missão e prêmio de PvP entram de graça com os brindes deles. Recompensa que você já tem não vira cópia nova: o motor avisa para recusar e levar 80% do preço (Missions > Rewards). Brinde de recompensa que você já tem não dá desconto (a recompensa saiu de graça).
- Talent Sharing de graça leva o nome do Talent em `escolha` (`{ "id": "outros-perks/talent-sharing", "escolha": "Blessed Talent" }`), uma entrada por Talent. Ele não segue a regra do brinde duplicado: a mesma partilha vinda de duas fontes conta uma vez, e uma compra paga do mesmo Talent volta com reembolso total (o documento diz que o Talent Sharing comprado fica obsoleto e "may be refunded completely").
- Uma gratuidade condicional (ex.: "o elemento escolhido dá estes Talents") usa `escolha.opcoes[].gratis` com a lista própria de cada alternativa.

---

## Exclusões

```json
"exclusoes": [ "origens/extra", "origens/substitute", "outros-perks/paper-trail" ]
```

Ids que não podem coexistir com esta opção. A exclusão é simétrica: basta escrever de um lado, e o conferidor confirma que o outro lado não a contradiz. Twilight Zone, por exemplo, tira Extra, Substitute e Paper Trail (a lista acima). As opções de uma divisão de Intensity que se excluem entre si, as origens (uma só) e as bindings ativas (uma por vez) usam `grupoExclusivo`:

```json
"grupoExclusivo": "binding-ativa"
```

Todas as opções com o mesmo `grupoExclusivo` se excluem entre si.

---

## Descontos

```json
"descontos": [
  { "id": "…", "tipo": "condicao", "percentual": 40, "condicao": "…" }
]
```

| `tipo` | Forma | Quem calcula |
|---|---|---|
| `condicao` | Desconto fixo em porcentagem quando uma condição de história vale. O usuário **declara** que a condição vale; o Builder não a verifica. | Motor, a partir da declaração. |
| `porQuantidade` | Desconto por compra repetida, quando o custo da repetição não cabe em `sequencia`. | Motor. |
| `porArquetipo` | O desconto das heritages por arquétipo de quem compartilha o arquétipo. | Regra especial `desconto-por-arquetipo`. |
| `porMembro` | Desconto que cada membro do séquito dá (Defense Rebates). | Regra especial `defense-rebates`. |

O teto geral de descontos somados numa mesma opção (80% do preço de lista, sem teto em Talents e Defenses) está em `economia.json` e é aplicado pelo motor.

Desconto que depende dos traços ou do tier de **pessoas** da build (Defense Rebates, arquétipo, Yoink, Slightly Used) precisa de regra escrita em código: o esquema só diz que há desconto e qual regra o calcula. Enquanto a regra não estiver implementada, a opção aparece com `[NÃO IMPLEMENTADA]` e o usuário informa o desconto à mão.

---

## Escolha dentro da opção

Opção que pede uma decisão (um elemento, um tema, uma instalação, um alvo):

```json
"escolha": {
  "rotulo": "Instalação",
  "tipo": "lista",
  "opcoes": [
    { "valor": "Garage",   "custo": 20 },
    { "valor": "Hangar",   "custo": 30 },
    { "valor": "Drydock",  "custo": 40 },
    { "valor": "Spaceport","custo": 50 }
  ],
  "multipla": true
}
```

- `tipo` é `lista` (o usuário escolhe de uma lista fixa), `texto` (texto livre, como o nome de um alvo) ou `opcao` (escolhe outra opção da build: "uma cópia de Mind Defense").
- Em `lista`, cada alternativa pode trazer `custo` (com `custo: { "tipo": "porEscolha" }` na opção), `gratis` e `requisitos`.
- `resumo` numa alternativa é uma frase curta, tirada do documento, que diz o que ela é ou faz (o que cada elemento controla, para que serve cada instalação). O cartão mostra a frase junto de cada botão, embaixo da lista de escolha e no quadro "O que é cada opção", com os brindes da alternativa (`gratis`) ao lado. A versão em inglês fica em `documento/traducao-en.json`. Escolha só de preço ("15 créditos" ou "1 IMG") não precisa de resumo.
- `multipla: true` permite várias escolhas na mesma compra (cada uma é cobrada). No texto exportado: `[Garage, Hangar]`.
- `semRepetir: [ids]` (só em `lista` de uma escolha) diz que cada valor vale uma vez só entre as compras desta opção e das opções listadas (lista vazia: só entre as compras desta opção). A lista de cada compra esconde o que outra já escolheu, e um valor repetido num save antigo vira erro no livro-caixa.
- `comprarPelaLista: true` (precisa de `semRepetir`) mostra no cartão os valores ainda disponíveis como botões: cada clique compra um, já com o valor escolhido (Elemental Inkarnation: um elemento por compra).
- A escolha aparece entre colchetes na linha do texto exportado.

---

## Escolhas livres

Opção que pede uma ou mais escolhas que o documento deixa em aberto, só com exemplos (Dragon Heart: "Choose a Primal Element" e "a fully sized draconic body of your choosing"; IT’S ALIVE: um Material e uma Specialty). Cada escolha é uma caixa de texto no cartão, depois da compra:

```json
"campos": [
  {"chave": "primal-element", "texto": "Primal Element", "rotulo": "Primal Element (afinidade de dragão)", "dica": "Elemento que aparece em todo o multiverso: …", "sugestoes": ["Fire", "Water", "Earth"]},
  {"chave": "forma-de-dragao", "texto": "Dragon form", "rotulo": "Forma de dragão", "dica": "Corpo de dragão em tamanho real, …", "longo": true, "opcional": true}
]
```

| Campo | O que é |
|---|---|
| `chave` | Identificador estável da escolha dentro da opção (minúsculas e hífens). É o que a build salva guarda: `campos: { "primal-element": "Fire" }` na compra (ou na origem, no parceiro e no membro da equipe). **Nunca muda.** |
| `texto` | O nome da escolha no texto da build, em inglês, como o documento chama (`Primal Element`, `Sacred Beast`). Sem `|`, `:`, `;` nem colchetes. |
| `rotulo` | O rótulo da caixa no cartão, em português. A versão em inglês fica em `documento/traducao-en.json`. |
| `dica` | Opcional. Uma frase curta, tirada do documento, com a regra da escolha (de que tier pode ser a Sacred Beast, o que não vale como Primal Element). Aparece embaixo da caixa; inglês em `traducao-en.json`. |
| `sugestoes` | Opcional. Os exemplos que o documento dá, oferecidos como sugestão enquanto a pessoa digita. Ela pode escrever qualquer outro. |
| `longo` | `true` para uma descrição (caixa de várias linhas), como a aparência da forma de dragão. |
| `opcional` | `true` quando a escolha é descrição e não precisa de aviso em branco (a forma de dragão, a facção ou espécie do Extra). Sem ele, a compra sem a escolha leva um `[AVISO]` ("Dragon Heart: falta a escolha de Primal Element."). |

- As escolhas livres não mudam preço, brinde nem requisito: quando o documento dá uma lista fechada que muda alguma coisa, a opção usa `escolha` (acima).
- Não valem em opção comprada por pessoa (`compraPorPessoa`, `paraPessoa`).
- No texto da build, cada escolha preenchida é um campo `escolha Nome: valor` da linha (ver `formato-da-build.md`).

---

## Efeitos

Opção que muda budget, Intensity, empréstimo ou uma regra geral:

```json
"efeitos": [
  { "tipo": "intensity", "valor": 3 }
]
```

| `tipo` | Campos | O que faz |
|---|---|---|
| `intensity` | `valor` (com sinal) | Soma ao cálculo da Intensity. É o efeito das opções de Negotiations. |
| `budget` | `valor` | Soma créditos ao saldo inicial (empréstimo, recompensa). |
| `limiteEmprestimo` | `valor` | Soma ao limite de empréstimo. |
| `regra` | `id` | Liga uma regra geral do motor (por exemplo, "sem R.I.P.", "sem bindings"). Exige `regraEspecial` se a regra mexe em outras opções. |

As opções de Intensity que desligam uma categoria inteira (No Bindings e Heritages Banned) usam `efeitos: [{ "tipo": "regra", "id": "bloqueia-categoria", "categoria": "bindings" }]`: o motor passa a recusar compras dessa categoria. Um campo `"exceto": ["bindings/empty-hand"]` lista as opções que o bloqueio deixa passar (No Bindings prende a pessoa ao Empty Hand, então ele continua valendo). No Defenses e Resistance Only **não** bloqueiam: as Defenses ainda podem ser compradas, só não funcionam.

Outras regras de efeito mexem em requisitos e exclusões, e o motor as lê nas opções de Intensity escolhidas:

| `id` da regra | Campos | O que faz |
|---|---|---|
| `libera-grupo-exclusivo` | `grupo` | O `grupoExclusivo` citado deixa de excluir. Ancestral Diversity libera `heritages-raiz` (as quatro raízes de Heritage, exclusivas entre si). |
| `dispensa-requisito` | `requisito`, `em` | Para cada opção listada em `em`, o requisito pelo id `requisito` vale como atendido. Nomad e Lawless dispensam Pocket Apartment em All Roads Lead to Home e Sweet Home (Pocket Apartment, nesses modos, não pode ser comprado). |
| `so-uma-do-grupo` | `grupo` | Depois que uma opção do `grupoExclusivo` citado foi comprada, as outras saem da loja. Only One Heritage usa `heritages-raiz`: com uma raiz de Heritage na build, as outras ficam desativadas. |

Na interface, o que a Intensity marcada proíbe fica desativado (sem botão de adicionar), com a nota "Indisponível com a Intensity ...": as `exclusoes` de cada Intensity que apontam para fora da Intensity, as categorias de `bloqueia-categoria` (menos `exceto`) e o `so-uma-do-grupo`. Quem já tinha a opção num save antigo continua com o botão de remover. A lista sai de `bloqueiosDeIntensity` no motor.

---

## Regra especial

`regraEspecial` é o id de uma regra que o esquema não descreve só com dados. Cada id está listado em [`regras-especiais.md`](regras-especiais.md), com o que a regra faz, em que opções aparece e o estado: `implementada` ou `não implementada`. O motor tem uma tabela `id → função`; id sem função faz o app mostrar **"regra não implementada"** na opção e escrever uma linha `[NÃO IMPLEMENTADA]` em `Avisos` do texto exportado.

Só se implementa uma regra especial quando ela é simples e testável. As demais ficam na lista, sem código.

---

## O que cabe só em dados e o que precisa de código

| Em dados (esquema) | Em código (regra escrita) |
|---|---|
| Custo fixo, por compra, em sequência, por escolha, em IMG | Custo que depende do tier de pessoas da build (Power Swap, Possess, Substitute ajustado) |
| Requisito de id, de grupo, de origem, de Intensity, de compras anteriores | Condição de história que o motor não pode verificar (vira `declarado`) |
| Brindes (`gratis`) e exclusões | Brinde duplicado vira desconto (regra geral do motor) |
| Efeito em Intensity, budget e empréstimo | Opção que liga ou desliga uma regra global (R.I.P., PvP, tiers, captura) |
| Desconto fixo por condição declarada | Desconto por pessoa (Defense Rebates), por arquétipo, por duplicata de poder |
| Tabelas: budget inicial, captura, venda, preço por tier, limite de empréstimo | Teto de 80% nos descontos somados, arredondamento "para cima" nas compras, Intensity mínima 0 e teto 10 |
| Escolha de lista com custo por alternativa | Escolha que muda o resto da árvore (o elemento que muda os brindes de outras opções) quando a conta depende de várias opções |
| Resumo curto em português e `verificado` | Efeitos de história (o que a opção faz no mundo): ficam só no resumo |

Regras gerais do motor (não são do esquema, mas de toda build): arredondamento de preço para cima; teto de descontos somados; Intensity mínima 0 e teto 10 para budget e pagamentos; empréstimo limitado por Intensity; dívida bloqueia compras.

---

## `economia.json`

```json
{
  "versaoDocumento": "Main Sourcebook (Current_unstable ver.), export de 2026-11-20",
  "intensity": { "base": 1, "minimo": 0, "tetoParaBudget": 10 },
  "budgetInicial": {
    "verificado": true,
    "porIntensity": { "0": [55, 90, 145, 230, 375, 610, 985, 1590, 2575, 4165] }
  },
  "precoPorTier": {
    "verificado": true,
    "tier": { "1": 1, "2": 2, "3": 5, "4": 10, "5": 20, "6": 50, "7": 100, "8": 200, "9": 500, "10": 1000 }
  },
  "tiersImaginarios": { "verificado": true, "img": { "X": 2, "Y": 5, "Z": 10 } },
  "captura":  { "verificado": true, "regular": { "…": "…" }, "figurante": { "…": "…" } },
  "venda":    { "verificado": true, "porIntensity": { "…": "…" } },
  "emprestimo": { "verificado": true, "limiteBuildInicial": { "…": "…" }, "acrescimoPorMundo": 100, "maximo": 5000 },
  "reembolso": { "verificado": true, "percentual": 80 },
  "tetoDescontos": { "verificado": true, "percentual": 80, "semTeto": ["talents", "defenses"] },
  "dangerRatingX": { "verificado": true, "intensityBase": 6, "verbas": { "origem": 50, "…": "…" } }
}
```

- Cada bloco tem o seu `verificado`. O valor `false` sempre vem com `aviso` visível no app e no texto exportado.
- `budgetInicial.porIntensity[N]` é uma lista de 10 valores, DR 1 a DR 10. A mesma convenção vale para a venda (`venda.porIntensity[N]`, tier 1 a 10). A captura tem duas tabelas do mesmo formato: `captura.regular[N]` e `captura.figurante[N]` (o valor do figurante que não passa no teste de três de quatro). Intensity 0 existe nas três.
- `tiersImaginarios.captura.porIntensity[N]` e `tiersImaginarios.venda.porIntensity[N]` trazem, por tier `X`, `Y`, `Z`, `{ creditos, img }`; na captura, `figurante` traz o mesmo par do figurante. `creditosPorImg` é 1000.
- `emprestimo.limiteBuildInicial[N]` é o limite do empréstimo na build inicial, de Intensity 0 a 10; `acrescimoPorMundo`, `maximo` e `jurosPor30Dias` são do documento. O motor só usa o limite da build inicial.
- `dangerRatingX` traz as regras do início em Danger Rating X (Basic Rules > Danger Rating X): `intensityBase` (6, no lugar de `intensity.base`), `tiersParceira` (o par do contrato, a outra metade da Couple’s Account e um contractor como você, é `X` ou `Y`), `tierMaximoOrigem` (8), `obrigatorias` e `proibidas` (ids de Intensity), `verbas` (origem 50, bindingsELures 275, heritages 500, sanctuaries 650, livre 1560), `perdeVerba` (id de Intensity → verba que ela tira), `verbaDaOrigem` (ids que gastam da verba da origem, como o Power Swap), `brindes` (a binding de controle grátis pelo `grupoExclusivo`, e quantas cópias de graça por categoria, grupo ou id) e `esperaDaSobraHoras` (168). Os Specific Waifu Perks do contractor também gastam da verba da origem ("including Power Swap or Specific Waifu Perks"), e o teto de Tier 8 conta o tier dele com esses perks. Um Power Swap para `X` ou `Y` é o da companion do contrato ("Power Swapping a different companion to Tiers X or Y is allowed"): custa 0, não entra na verba da origem nem no teto, e o tier antigo dele tem de ser o da companion. Se o mundo inicial é o mundo natal da companion (a obra dela), o resumo anota o Yoink de graça. O que passa de uma verba sai da verba livre; a verba livre não compra companions na criação.
- `intensityNosPrecos.opcoes` liga um id de Intensity às opções cujo preço ou limite ela muda: `custo` (preço fixo novo), `fator` (multiplica o preço, também em cada escolha de `porEscolha`), `semLimite` (compra sem limite) e `porPessoa` (uma cópia por pessoa do séquito). Usado por À la carte, Expiring Warranty e No Skill Framework.
- `regrasDeIntensity` dá os ids das Intensity com regra de compra no motor: `soYeet` (Submissive and Yeetable), `yoinkDoMundoNatal` (origens que ainda usam Yoink), `yeetSemDominion` (Snail Mail), `umaHeritage` (Only One Heritage), `raizPorHeritageCompleta` (Ancestral Diversity) e `bonusViraEmprestimo` com `jurosBonusViraEmprestimo` (Cash Still Rules, 20%), `jurosTodoMes` (Interest Enforced: juros todo mês, sem a isenção de Loans) e `umaCopiaPorPessoa` (One Each: no máximo um Template Stacking I comprado por pessoa).
- `recompraIntensity` traz `diasDeContrato` (180) e `precoPorPonto` (500) de Intensity Buybacks.
- Todos os blocos de economia estão `verificado: true` (a tabela de preço por tier é uma imagem do documento, conferida na versão em PDF).

---

## Companions por tier

Companion não é opção de `dados/`: é entrada do usuário (nome, obra, tier, papel, como entrou). O motor calcula:

- **Compra:** o preço do tier em `economia.json` (`precoPorTier`); em IMG para tier X, Y, Z. Arredondado para cima.
- **Captura:** o valor de `captura[intensity][tier]`, regular ou de figurante, conforme a pessoa.
- **Venda:** `venda[intensity][tier]`.
- **Descontos de minion e de summon:** 50% do preço (regra de Followers e Familiars), lançados em `desconto`.
- **Possess e Substitute:** `custo = preço do tier` mais a regra da origem; a origem vive em `origens.json`, com `custo: { "tipo": "precoDoTier" }`.

---

## Exemplo

Três opções reais, em JSON. Os valores são os da referência na data deste documento; os arquivos de `dados/` são a fonte, e o conferidor falha se este trecho divergir deles.

```json
{
  "categoria": "exemplo",
  "opcoes": [
    {
      "id": "talents/athletic-talent",
      "nome": "Athletic Talent",
      "categoria": "talents",
      "custo": {
        "tipo": "fixo",
        "valor": 5
      },
      "resumo": "Ele aprende rápido qualquer habilidade atlética não sobrenatural que encontrar: acrobacia, esportes, parkour, natação e afins. O efeito alcança também faixas sobrenaturais e a capacidade física. Habilidade de combate é do Martial Talent.",
      "verificado": true,
      "referencia": "talents.md"
    },
    {
      "id": "bindings/mystic-tattoo",
      "nome": "Mystic Tattoo",
      "categoria": "bindings",
      "grupo": "bindings-mystic-tattoo",
      "custo": {
        "tipo": "fixo",
        "valor": 25
      },
      "requisitos": {
        "id": "bindings/seal-of-approval"
      },
      "gratis": [
        {
          "id": "talents/aesthetic-talent",
          "quantidade": 1
        }
      ],
      "resumo": "A tinta passa a gravar encantamentos na pele: cada Mystic Tattoo dá à pessoa um efeito simples de tier 4 ou menos. Cada pessoa aguenta um peso total de tatuagens de 12 mais o próprio tier.",
      "verificado": true,
      "referencia": "bindings/mystic-tattoo.md"
    },
    {
      "id": "bindings/elemental-inkarnation",
      "nome": "Elemental Inkarnation",
      "categoria": "bindings",
      "grupo": "bindings-mystic-tattoo",
      "custo": {
        "tipo": "sequencia",
        "valores": [
          60,
          30
        ],
        "depois": {
          "incremento": 10
        }
      },
      "repeticao": {
        "max": 12
      },
      "requisitos": {
        "id": "bindings/slave-to-art"
      },
      "escolha": {
        "rotulo": "Elemento",
        "tipo": "lista",
        "semRepetir": [],
        "comprarPelaLista": true,
        "opcoes": [
          {
            "valor": "Luminal",
            "resumo": "Luz e plasma: construtos de luz sólida que brilham, lasers e variações de brilho."
          },
          {
            "valor": "Umbral",
            "resumo": "Sombra e silêncio: vazios negros, nuvens de escuridão e luz ou som abafados."
          },
          {
            "valor": "Volcanic",
            "resumo": "Fogo e magma; com prática, também acende paixões e emoções."
          },
          {
            "valor": "Boreal",
            "resumo": "Gelo e neve; com prática, também esfria paixões e emoções."
          },
          {
            "valor": "Xeric",
            "resumo": "Terra, pedra e gemas, além de solo, lama e poeira."
          },
          {
            "valor": "Pelagic",
            "resumo": "Água e líquidos naturais: torrentes, coral, névoa e umidade."
          },
          {
            "valor": "Storm",
            "resumo": "Vento, raios e nuvens; no uso sutil, muda o clima e as correntes de ar."
          },
          {
            "valor": "Bestial",
            "resumo": "Biomassa animal: carne, músculos, espinhos, tentáculos e criaturas vivas."
          },
          {
            "valor": "Jungle",
            "resumo": "Plantas: raízes, casca, cipós, flores, folhas e árvores."
          },
          {
            "valor": "Burial",
            "resumo": "Morte: ectoplasma, almas e entropia."
          },
          {
            "valor": "Cyber",
            "resumo": "Tecnologia: nanitas, máquinas e o mundo digital, inclusive acessar aparelhos à distância."
          },
          {
            "valor": "Astral",
            "resumo": "Espaço e tempo: distorção do espaço, gravidade e aceleração do tempo."
          }
        ]
      },
      "resumo": "Cada compra liga um elemento do catálogo à tinta: encantamentos até tier 6, capacidade-base 18 e complexidade livre se ligados a um elemento comprado. A primeira compra custa 60; as recompras, 30, 40, 50 e assim por diante.",
      "verificado": true,
      "referencia": "bindings/mystic-tattoo.md"
    }
  ]
}
```

---

## O que o conferidor de dados verifica

`ferramentas/validar-dados.mjs` (Node, sem dependências) falha se:

- um campo obrigatório falta ou há campo desconhecido;
- um `id` se repete, ou não segue `categoria/slug`;
- um id citado em `requisitos`, `gratis` ou `exclusoes` não existe;
- um `custo` não é numérico (ou a `sequencia` não tem lista de inteiros);
- `verificado` não é booleano, ou há `verificado: false` sem ter linha em `pendencias-de-dados.md`;
- `regraEspecial` cita um id que não está em `regras-especiais.md`;
- o `nome` de uma opção não bate com um título da referência em português: um `##` ou `###` do arquivo em `referencia`, ou o título de um arquivo que esse menu lista na pasta de mesmo nome (`--referencia <pasta>`; roda quando a pasta está disponível, que é o caso local, e é pulado no CI do repositório público com a mensagem "referência não disponível"). Se mais de 10% das opções não forem achadas, um erro diz antes da lista que o formato da referência deve ter mudado.
