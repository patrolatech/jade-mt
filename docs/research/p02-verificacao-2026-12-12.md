# P02 · Memória de verificação de 12/12/2026

[Voltar ao parecer](p02-revisao-metodologica-2026-12-12.md) · [Tabela de decisão](../methodology/JADE-ENV-0.1-P02-r1.md#3-tabela-de-decisão-e-teste-de-cada-regra)

## Estado e alcance

Conferi a [revisão 0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025](https://github.com/patrolatech/jade-mt/commit/0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025) no GitHub, em `master`, e o mesmo HEAD na branch local `codex/testnet-evidence-demo`. A árvore continha mudanças locais antes da revisão e recebeu outras durante a leitura. O Git fornecido pelo macOS exigiu a licença do Xcode. A conferência usou outro Git já instalado, sem alterar a licença. Não se pressupõe que o estado de 12/12 permaneça válido.

| Natureza                    | Material e limite                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inspecionado no repositório | [DRAFT no commit](https://github.com/patrolatech/jade-mt/blob/0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025/docs/methodology/JADE-ENV-0.1.md), [minuta local com emenda](../methodology/JADE-ENV-0.1.md), [perfis](environmental-sources-v01.md), [política GIS](geometry-crs-policy.md), [questões](open-questions.md), [fluxo](../architecture/environmental-flow.md), [exemplo de manifesto](../examples/evidence-handoff/evidence-manifest.json), código e testes abaixo. |
| Inspecionado em BE-01       | [Parecer técnico de 12/12 e matriz 01–10](inpe-jade-env-2026-12-12.md), ZIP, originais locais, XSD, capabilities, metadados CSW, PDF do INPE, resultados, consulta e tabela de auditoria. BE-01 identifica a frente indicada pelo solicitante. A busca pelo rótulo no GitHub não localizou uma issue correspondente. A atribuição de responsabilidade vem do planejamento, sem atestar autoria individual de arquivos.                                                   |
| Planejamento consultado     | Na pasta compartilhada `JADE - ORGANIZAR`, `01-planejamento/decisoes-e-riscos.md` (D01–D05 e D10), `02-equipe/pesquisador.md` (P02 e P03), `02-equipe/estagiario-2.md` (Davi, G01/G02) e `03-pesquisa/protocolo-experimental.md` (Q2, C01–C08, referência e ameaças à validade). São propostas de trabalho.                                                                                                                                                              |
| Executado nesta revisão     | Conferência de bytes e recibos, cruzamento por ID, leitura agregada da captura, dois replays offline, nove arquivos de testes, recortes e comparação de sobreposições em PostGIS descartável, repetição do SQL espacial. Nenhuma coleta WFS nova.                                                                                                                                                                                                                        |
| Somente relatado            | O [relatório de outubro e novembro](geospatial-poc-week-01.md) descreve 97 feições, 85 medições, 135.531 bytes, replays, indisponibilidade DETER, reinício e testes históricos. O pacote histórico não estava na pasta de pesquisa inspecionada. O relato de BE-01 abrange ainda a captura ao vivo de dezembro, o banco original descartável, a execução geral de testes e verificações de engenharia. Não repeti esses passos integrais.                                |
| Proposto                    | [P02 r1](../methodology/JADE-ENV-0.1-P02-r1.md), critérios de revisão e [plano](p02-plano-condicionado.md). Nenhuma aprovação, alteração da decisão em execução ou inferência sobre produção.                                                                                                                                                                                                                                                                            |

No commit remoto o adaptador é `terrabrasilis-wfs/0.3`. A análise de dezembro usa **0.4 local**, com [atributos da fonte](../../packages/environmental-oracle/src/sources/terrabrasilis.source.ts), [tipos](../../packages/schemas/src/index.ts), [persistência em attributes](../../packages/database/src/postgis-validation-repository.ts), proteção contra [área SQL nula](../../packages/database/src/postgis-geometry-repository.ts) e casos adicionais. No código base a conversão `Number(row.area_m2)` poderia transformar nulo em zero. A correção local é relevante para N. Os documentos, testes e alterações de BE-01 não podem ser atribuídos em bloco à revisão remota.

## Captura e custódia

Todos os caminhos desta seção são relativos a `.data/research/`, fora do Git. As conferências SHA-256 leram bytes brutos antes de interpretar cada corpo. O hash do ZIP e os dos arquivos locais servem à conferência de integridade, sem prova independente de autoria, data de ocorrência ou completude.

| Material                                  | Verificação nesta revisão                                                                                                                                                                                                                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jade-env-20261212-evidencias.zip`        | SHA-256 `f450c3b8e8df9c11836aa8fd232396f3370dc0e42918ad28841756c775347510`. Integridade interna, 16 entradas listadas em `SHA256SUMS` e igualdade byte a byte com as contrapartes locais.                                                                                                           |
| `terrabrasilis-2026-12-12T21-54-21.677Z/` | Em separado, 16 respostas HTTP 200 de perfil com hashes coincidentes com `manifest.json`. Conferidos GET em índices 0 e 1 distintos, POST com mesmo primeiro ID e contagens por corte. O ZIP inclui o manifesto, sem os 16 corpos, XML CSW e PDF.                                                   |
| `jade-env-20261212-sinop/`                | `request.json` corresponde ao [exemplo](../examples/validation-input-sinop.json). Os dois recibos conferem com os próprios nomes por hash, com as entradas de `result.json` e com os respectivos bytes. IDs de feições distintos nesta amostra.                                                     |
| `jade-env-20261212-auditoria/`            | Verificados o SQL e o CSV vinculados pelo ID à captura. O CSV agrupa por fonte, versão, categoria e base temporal. As 97 linhas de origem constam como observação e categoria JADE desconhecida. A coluna `classes` conta rótulos não nulos, não classes distintas. Não consultei o banco original. |
| `geometry-2026-12-12T21-58-17.570Z.json`  | Repeti os três ensaios da [planilha SQL](../../packages/database/sql/intersection-research.sql) local em PostGIS isolado. Os resultados conferem com os valores discutidos abaixo.                                                                                                                  |

Os hashes dos corpos completos são `30e92277e5dc8bd5a48a1136c9b71728e3c52eddf309d96a8952280fde1cb8f6` (PRODES, 70.537 bytes) e `44b135e052ce0736aefe4e9d49817a53d54408e438882fe218ce171f842d57fd` (DETER, 65.709 bytes). O total de 136.246 bytes difere do histórico. A coincidência de totais de feições não identifica uma mesma captura.

### Reconciliação por feição

Associei `feature.id` a `eventAnalyses[].eventId` e às ocorrências de `issues[].eventId`. Para cada imagem, comparei o dia declarado com 31/12/2020. “Até” inclui a data do corte. A coluna de incerteza conta avisos do programa para recortes positivos. Nenhuma data de imagem foi convertida em ocorrência.

| Fonte  | Feições | Imagens até / depois / nulas | Positivas até / depois | Zero | Sem medição | Avisos de data incerta |
| ------ | ------: | ---------------------------: | ---------------------: | ---: | ----------: | ---------------------: |
| PRODES |      42 |                  30 / 12 / 0 |                 23 / 9 |    0 |          10 |                      9 |
| DETER  |      55 |                  16 / 39 / 0 |                16 / 35 |    2 |           2 |                     35 |
| Total  |      97 |                  46 / 51 / 0 |                39 / 44 |    2 |          12 |                     44 |

- As 85 medições se dividem em 83 positivas e dois zeros. Cada uma das 12 ausências corresponde a `INVALID_EVENT_GEOMETRY`. As 51 imagens posteriores incluem cinco inválidas e dois contatos sem área. Restam 44 avisos por data. Além deles, houve uma ocorrência de `METHODOLOGY_PENDING_APPROVAL` e uma de `INSUFFICIENT_COVERAGE`. A ausência de um aviso nas outras 39 positivas reflete a hipótese de `temporalRelation`.
- PRODES inclui 30 rótulos `desmatamento` e 12 `DESMATAMENTO`, 35 valores de `def_cloud` iguais a zero, sete nulos e 42 `update_at` nulos. Quinze datas de cena ultrapassam 31/07 de `year`. O segundo registro da página completa tem `d2019` com imagem de 09/08/2019. A diferença merece investigação e não demonstra erro do produtor.
- DETER inclui 36 `DESMATAMENTO_CR`, seis `DESMATAMENTO_VEG`, seis `DEGRADACAO`, cinco `CICATRIZ_DE_QUEIMADA` e dois `CS_GEOMETRICO`. Não observar os outros códigos nessa amostra não autoriza excluí-los.

### Classe e data da imagem no recorte de Sinop

Na reconferência de 12/12, calculei a distribuição abaixo a partir das duas páginas originais verificadas e de `result.json`. Agrupei por `sub_class` no PRODES e por `classname` no DETER. Cada feição aparece uma vez. Primeiro separei as inválidas sem medição e os zeros. Nos recortes com área positiva, separei as datas de imagem até 31/12/2020 das posteriores. A coluna “Depois” coincide com os 44 IDs que receberam `UNCERTAIN_EVENT_DATE`.

| Produto e rótulo                       | Até o corte, área positiva | Depois, área positiva | Zero medido | Sem medição | Total |
| -------------------------------------- | -------------------------: | --------------------: | ----------: | ----------: | ----: |
| PRODES · subclasse no padrão `dYYYY`   |                         23 |                     4 |           0 |           7 |    34 |
| PRODES · `corte raso com solo exposto` |                          0 |                     5 |           0 |           3 |     8 |
| DETER · `DESMATAMENTO_CR`              |                         10 |                    22 |           2 |           2 |    36 |
| DETER · `DESMATAMENTO_VEG`             |                          0 |                     6 |           0 |           0 |     6 |
| DETER · `DEGRADACAO`                   |                          4 |                     2 |           0 |           0 |     6 |
| DETER · `CICATRIZ_DE_QUEIMADA`         |                          1 |                     4 |           0 |           0 |     5 |
| DETER · `CS_GEOMETRICO`                |                          1 |                     1 |           0 |           0 |     2 |
| Total                                  |                         39 |                    44 |           2 |          12 |    97 |

**A composição muda a interpretação.** Entre os 35 alertas DETER com imagem posterior e recorte positivo, sete são sinais de fogo, degradação ou corte seletivo. Os outros 28 têm rótulo de desmatamento, ainda sem prova de início posterior. No PRODES, as 34 subclasses anuais coincidem nesta amostra com `year` até 2021 e `source` nulo. Nas oito feições restantes, `year` é 2022 ou posterior e `source` vale `Amazonia`. A mudança de detalhamento do rótulo acompanha a época e o preenchimento dos atributos. Seria indevido inferir uma mudança na incidência do fenômeno só pela frequência da subclasse. O campo `source` nulo não apaga a identificação da camada pelo recibo.

### Conferência espacial em transação somente leitura

O serviço local inicial deixou de responder depois do primeiro replay. Usei a imagem local `postgis/postgis:17-3.5` em contêiner descartável sem rede para o cálculo, sem consultar tabelas de validações. Li as páginas verificadas, converti as geometrias em 4326, comparei `ST_IsValid` com a presença de medição e recortei as válidas pela entrada. Houve zero divergências de validade nesse conjunto.

Os índices DETER 26 e 27, contados a partir de zero, geraram respectivamente `ST_Point` e `ST_LineString`, ambos não vazios. Para cada par de fontes diferentes com caixas dos recortes em contato, contei uma vez o par PRODES × DETER se `ST_Area(ST_Intersection(recorte_p, recorte_d)::geography) > 0`. Foram **33 pares**, com **17 feições PRODES e 27 DETER distintas**. O SQL de BE-01 usa relação de interiores de dimensão 2 e conta feições com pelo menos uma contraparte. Os totais por fonte coincidem. Não há cálculo de área agregada nem tratamento de identidade temporal nessa conferência.

A diferença relativa de área dos quatro retângulos frente à medida elipsoidal variou de +0,03297% a +0,51471% em EPSG:5880 e de −0,07999% a +0,63774% em EPSG:31981. A mudança de −0,0000001° na borda do evento resultou em 241,02783156 m², ou 0 m² após ajuste experimental à grade de 0,000001°. Deslocamentos zero e positivo de mesma magnitude deram zero. O reparo de uma autointerseção gerou MultiPolygon. Comparações no mesmo motor caracterizam sensibilidade. A simetria em G fornece expectativa analítica de proporção para um exemplo construído. Nenhum ensaio mede acurácia ambiental ou erro posicional real.

<details>
<summary>Consulta para conferir os contatos e pares em PostGIS</summary>

Consulta de leitura usada na revisão, com nomes expandidos. O parâmetro `$1` é a geometria GeoJSON de entrada. Para `$2`, após verificar os bytes das duas páginas, construir um vetor JSON com uma linha por feição. Usar `ds` para o nome da fonte, `i` para o índice na página, `g` para a geometria e `valid` para a presença de medição pelo ID no resultado. Cada fonte tem uma única página nesta captura. Em capturas paginadas, o índice sozinho não identifica uma feição.

```sql
WITH obj AS (
  SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS g
), ev AS MATERIALIZED (
  SELECT ds, i, valid, ST_SetSRID(ST_GeomFromGeoJSON(g), 4326) AS g
  FROM jsonb_to_recordset($2::jsonb) AS x(ds text, i int, g jsonb, valid boolean)
), clip AS MATERIALIZED (
  SELECT e.ds, e.i, ST_Intersection(e.g, o.g) AS g
  FROM ev e CROSS JOIN obj o
  WHERE e.valid AND ST_IsValid(e.g)
), overlap AS MATERIALIZED (
  SELECT a.i AS pa, b.i AS db
  FROM clip a JOIN clip b ON a.g && b.g
  WHERE a.ds = 'PRODES' AND b.ds = 'DETER'
    AND ST_Area(ST_Intersection(a.g, b.g)::geography) > 0
)
SELECT (SELECT count(*) FROM ev WHERE valid <> ST_IsValid(g)) AS divergencias,
       (SELECT array_agg(ds || '/' || i || '/' || ST_GeometryType(g) || '/' || ST_IsEmpty(g))
        FROM clip WHERE ST_Area(g::geography) = 0) AS contatos,
       count(*) AS pares, count(DISTINCT pa) AS prodes, count(DISTINCT db) AS deter
FROM overlap;
```

</details>

## Testes reexecutados

A seleção final passou em **123 testes unitários e 33 de integração** no estado local. O primeiro ensaio de integração continha 30 casos. A seleção seguinte incluiu C06, C07 e simetria acrescentados localmente. Os dois totais de integração não devem ser somados. Os números gerais de BE-01 e do relatório histórico têm escopos próprios.

| Código | Arquivo e número de testes na seleção final                                                                                            | O que foi exercitado                                                                                    |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| R      | [decision-rule.test.ts](../../packages/environmental-oracle/src/validation/decision-rule.test.ts) · 32                                 | Tabela UTC por base e precisão, associação por ID, veto por cobertura e padrão inconclusivo             |
| V      | [validate-environmental-origin.test.ts](../../packages/environmental-oracle/src/validation/validate-environmental-origin.test.ts) · 12 | Fluxo A–D, segunda fonte, propriedade inválida, medição parcial e falha antes da regra                  |
| W      | [terrabrasilis.source.test.ts](../../packages/environmental-oracle/src/sources/terrabrasilis.source.test.ts) · 46                      | Filtro, CRS, paginação, campos de origem, nulos, datas inválidas, erros e bytes                         |
| A      | [app.test.ts](../../apps/api/src/app.test.ts) · 26                                                                                     | Entrada, limites, códigos HTTP, identificação de problemas e DRAFT                                      |
| E      | [source-evidence.test.ts](../../apps/api/src/plugins/source-evidence.test.ts) · 4                                                      | Recibos, concorrência, corrupção, configuração e reprodução de bytes com BOM                            |
| N      | [postgis-geometry-repository.test.ts](../../packages/database/src/postgis-geometry-repository.test.ts) · 3                             | Ausência de medida SQL e rejeição antecipada de entradas                                                |
| I-API  | [decision-proposal.integration.test.ts](../../apps/api/src/decision-proposal.integration.test.ts) · 10                                 | PostGIS com fonte controlada e regra injetada, A–D3, dois mistos, C06 e C07                             |
| G      | [postgis-geometry-repository.integration.test.ts](../../packages/database/src/postgis-geometry-repository.integration.test.ts) · 14    | Simetria, furos, componentes, toque, faixa estreita, CRS, validade, sobreposição e comparação projetada |
| H      | [validation-persistence.integration.test.ts](../../apps/api/src/validation-persistence.integration.test.ts) · 9                        | Reinício, versões, reclassificação, vazio, falha de cada fonte, paginação, concorrência e reversão      |

**Limite dos controles.** I-API passa eventos sintéticos diretamente e arquiva uma página marcadora com `synthetic`, sem vetor `features`. Os localizadores não podem reconstituir os eventos nessa página. O teste comprova a mecânica HTTP, de geometria e de decisão com fonte injetada. W, H e os replays complementam a verificação de proveniência. Em R há um controle de borda com indicador booleano verdadeiro e área zero. A regra usa a área. I-API e G verificam o booleano falso produzido pelo recorte real de borda. Nenhum rótulo de classe ou ocorrência foi adjudicado por observador externo nesta revisão.

### Como repetir o recorte

Usar as dependências e bibliotecas compiladas correspondentes ao estado revisado, Node 24.5.0 e pnpm 10.34.5. O ambiente registrado na captura tem PostgreSQL 17.5, PostGIS 3.5.2, GEOS 3.9.0 e PROJ 7.2.1. Configurar `DATABASE_URL` apenas para PostGIS local descartável com permissão de criar bases de teste. As integrações I-API e H criam e encerram suas bases isoladas. O replay não persiste. Abaixo estão comandos equivalentes, sem dados de conexão.

```bash
pnpm exec vitest run packages/environmental-oracle/src \
  packages/database/src/postgis-geometry-repository.test.ts \
  apps/api/src/app.test.ts apps/api/src/plugins/source-evidence.test.ts packages/schemas/src

pnpm exec vitest run --config vitest.integration.config.ts \
  apps/api/src/decision-proposal.integration.test.ts \
  apps/api/src/validation-persistence.integration.test.ts \
  packages/database/src/postgis-geometry-repository.integration.test.ts

destino=$(mktemp -d .data/research/revisao-p02-XXXXXX)
cp -R .data/research/jade-env-20261212-sinop/. "$destino/"
node --import tsx scripts/replay-environmental-api.ts "$destino"
```

**Registros da revisão.** Os relatórios JSON de Vitest `unitarios-p02.json` e `integracao-p02.json` e os metadados do primeiro replay estão em `.data/research/revisao-p02-9GIUka/`. O segundo replay está na subpasta `replay-2/`. Ambos retornaram 200, `INCONCLUSIVE`, duas páginas verificadas e igualdade exata de contagem, vetor de medições e problemas. O [script](../../scripts/replay-environmental-api.ts) usa os hashes esperados em `result.json`. Conferi os recibos separadamente. Não há comparação completa de todas as propriedades da resposta ou da tabela de atributos normalizados.

| Execução de 12/12                                                           | Identificador de processamento                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Captura de BE-01 e primeiro replay desta revisão, concluído às 22:00:34 UTC | `sha256:6a7c7def76356fb2dd6aef4853d4fddbf9865079f6b702f776036729d8c51715` |
| Segundo replay desta revisão, concluído às 22:03:51 UTC                     | `sha256:6461662e83aaa95a32d45da7690df702a88fecccb943534e4abe4128ff9eae55` |

O [cálculo de versão](../../apps/api/src/plugins/processing-version.ts) inclui arquivos da API, bibliotecas resolvidas e lockfile. O lockfile mudou durante a revisão. A igualdade das saídas testadas não garante identidade do software. O Git isolado não recompõe a árvore local. São duas reproduções do **mesmo caso**, sem ganho de amostra independente.

## Contrastes sintéticos adicionais

Na reconferência de 12/12, comparei dez cenários com e sem injeção explícita de `evaluateDecisionProposal`. Usei a rota existente em memória, com fonte sintética e medição positiva fixa reaproveitada do [exemplo controlado](../examples/evidence-handoff/validation-result.json). Não houve consulta a WFS, recálculo de geometria nem persistência. São ensaios de decisão avulsos, fora dos totais do Vitest. Mantive o corte de 31/12/2020, o mesmo polígono e cobertura sintética declarada suficiente, salvo S8. Cada variação foi construída em memória. As capturas reais ficaram intactas.

Nas vinte respostas, HTTP 200 e `methodologyStatus: draft`. **Sem a regra injetada, todos os dez cenários retornaram `INCONCLUSIVE` com `METHODOLOGY_PENDING_APPROVAL`.** A última coluna informa o motivo adicional observado nos dois modos. “Nenhum” significa apenas que o sistema não emitiu outro aviso.

| Ensaio | Única feição ou composição sintética               | Regra injetada | Motivo adicional        |
| ------ | -------------------------------------------------- | -------------- | ----------------------- |
| S1     | Observação no corte                                | `PASS`         | Nenhum                  |
| S2     | Observação em 01/01/2021                           | `INCONCLUSIVE` | `UNCERTAIN_EVENT_DATE`  |
| S3     | Mesma data de S2, base declarada de ocorrência     | `FAIL`         | Nenhum                  |
| S4     | S3 com classe nula                                 | `FAIL`         | Nenhum                  |
| S5     | S3 com código de classe desconhecido               | `FAIL`         | Nenhum                  |
| S6     | S3 e S2 com IDs distintos                          | `INCONCLUSIVE` | `UNCERTAIN_EVENT_DATE`  |
| S7     | S6 em ordem inversa                                | `INCONCLUSIVE` | `UNCERTAIN_EVENT_DATE`  |
| S8     | S3 com cobertura desconhecida                      | `INCONCLUSIVE` | `INSUFFICIENT_COVERAGE` |
| S9     | Ano de reporte PRODES sintético 2019               | `INCONCLUSIVE` | `UNCERTAIN_EVENT_DATE`  |
| S10    | Mesmo rótulo 2019 como ano de ocorrência sintética | `PASS`         | Nenhum                  |

S1 expõe a hipótese de limite superior também na igualdade. S2–S3 e S9–S10 isolam o efeito da base temporal. S3–S5 mostram que a regra não verifica a elegibilidade da classe. S6–S8 sustentam o veto da incerteza nesses arranjos. Não há teste de acurácia nem evidência de que o adaptador real emita ocorrências. Para repetir o ensaio é preciso ter a compilação local descrita acima.

<details>
<summary>Reproduzir os dez contrastes na raiz do monorepo</summary>

```bash
node --import tsx --input-type=module <<'NODE'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { buildApp } from './apps/api/src/app.ts'
import { evaluateDecisionProposal } from './packages/environmental-oracle/dist/index.js'

const fixture = name => JSON.parse(readFileSync('docs/examples/evidence-handoff/' + name + '.json'))
const payload = fixture('validation-input')
const reference = fixture('validation-result')
const { analysis } = reference.eventAnalyses[0]
const post = '2021-01-01'
const event = (id, temporalBasis, observedAt, className = 'synthetic', precision = 'day') => ({
  id, provider: 'synthetic', dataset: 'fixture', geometry: payload.geometry,
  temporalBasis, observedAt, temporalPrecision: precision,
  sourceAttributes: { className, satellite: null, sensor: null, pathRow: null }
})
const day = event('day', 'occurrence', post)
const image = event('image', 'observation', post)
const cases = [
  ['S1', [event('cut', 'observation', payload.cutoffDate)]],
  ['S2', [image]],
  ['S3', [day]],
  ['S4', [event('day', 'occurrence', post, null)]],
  ['S5', [event('day', 'occurrence', post, ' FUTURE_class ')]],
  ['S6', [day, image]],
  ['S7', [image, day]],
  ['S8', [day], 'unknown'],
  ['S9', [event('year', 'prodes-year', '2019', 'synthetic', 'year')]],
  ['S10', [event('year', 'occurrence', '2019', 'synthetic', 'year')]]
]
for (const [id, events, status = 'sufficient'] of cases) {
  const sources = [{ ...reference.sources[0], pages: [], matchedEvents: events.length,
    coverage: { status, reason: 'Synthetic control only' } }]
  const deps = {
    source: { fetchEvents: async () => ({ events, sources }) },
    geometryRepository: { validateProperty: async () => {}, analyzeIntersection: async () => analysis }
  }
  const row = [id]
  for (const inject of [false, true]) {
    const app = await buildApp({
      config: { logLevel: 'silent', host: '127.0.0.1', port: 3000, databaseUrl: '' },
      validationDependencies: inject ? { ...deps, decisionRule: evaluateDecisionProposal } : deps
    })
    try {
      const res = await app.inject({ method: 'POST', url: '/validations', payload })
      assert.equal(res.statusCode, 200)
      const body = res.json()
      assert.equal(body.methodologyStatus, 'draft')
      const codes = (body.issues ?? []).map(i => i.code)
      if (!inject) {
        assert.equal(body.status, 'INCONCLUSIVE')
        assert.ok(codes.includes('METHODOLOGY_PENDING_APPROVAL'))
      }
      row.push([body.status, codes])
    } finally { await app.close() }
  }
  console.log(JSON.stringify(row))
}
NODE
```

</details>

## Referências de interpretação

- **P e D.** INPE/TerraBrasilis, registros CSW 2.0.2 de [PRODES](https://terrabrasilis.dpi.inpe.br/geonetwork/srv/por/csw?service=CSW&version=2.0.2&request=GetRecordById&elementSetName=full&outputSchema=csw:IsoRecord&id=a5220c18-f7fa-4e3e-b39b-feeb3ccc4830) e [DETER](https://terrabrasilis.dpi.inpe.br/geonetwork/srv/por/csw?service=CSW&version=2.0.2&request=GetRecordById&elementSetName=full&outputSchema=csw:IsoRecord&id=f2153c4a-915b-48a6-8658-963bdce7366c), ambos com `dateStamp` de 24/11/2026. Li as cópias locais `prodes-metadata.xml` e `deter-metadata.xml` e os XSD e capabilities associados. A data do registro não versiona os dados. A grafia `areatotalkm` do filtro anônimo diverge de `areatotkm` no dicionário. Nenhuma consta do XSD público inspecionado. Não usar as frações municipais e de unidades de conservação como área do imóvel.
- **M.** Almeida, C. A. et al. [Metodologia utilizada nos sistemas PRODES e DETER](http://urlib.net/8JMKD3MGP3W34T/47GAF6S). 2ª edição atualizada. São José dos Campos, INPE, 2022. Identificador `sid.inpe.br/mtc-m21d/2022/08.25.11.46-NTC`. Conferi a cópia local `metodologia-inpe.pdf`, páginas do arquivo 14–16 e 22–24 para domínio, ciclo, nuvens e classes, 26 e 29–32 para observação, máscaras e reclassificação. Os hashes do PDF e XML conferem com a [lista de BE-01](inpe-jade-env-2026-12-12.md#rastreabilidade). As tentativas de acesso web direto a cópias do PDF e aos XML via API do catálogo não permitiram revalidá-los online.
- **Complementos consultados em 12/12/2026.** BiomasBR, seções de classes e produtos [PRODES](https://data.inpe.br/biomasbr/prodes-monitoramento-anual-da-supressao-de-vegetacao-nativa/) e [DETER](https://data.inpe.br/biomasbr/deter-monitoramento-diario-da-supressao-e-degradacao-de-vegetacao-nativa/). Notas sobre domínios e Marco UE vinculadas no [parecer](p02-revisao-metodologica-2026-12-12.md). PostGIS, funções [ST_Intersection](https://postgis.net/docs/ST_Intersection.html) e [ST_Area](https://postgis.net/docs/ST_Area.html) para a distinção entre recorte e unidade de medição.
