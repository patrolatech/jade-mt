# P02 r2. Reconferência de BE-01 e limites de interpretação

**12/12/2026.** Evidência técnica para a [minuta r2](../methodology/JADE-ENV-0.1-P02-r2.md). Esta revisão testa o comportamento observado. Não aprova uma regra ambiental.

## Base da revisão

| Natureza           | Alcance                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inspecionado       | [Master no GitHub](https://github.com/patrolatech/jade-mt/commit/0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025), `HEAD` da branch `codex/testnet-evidence-demo` e `origin/master` local em `0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025`. A primeira leitura encontrou 42 arquivos modificados e 37 novos não rastreados. Houve alterações concorrentes, inclusive nos scripts de pesquisa. A contagem descreve apenas aquela leitura. |
| Diferença material | A base remota usa `terrabrasilis-wfs/0.3`. A árvore local contém 0.4, atributos normalizados, persistência em `attributes` e guarda contra áreas SQL nulas. A versão remota converte a área com `Number`. Não atribuir esses avanços, BE-01 ou a r1 ao commit isolado.                                                                                                                                                         |
| Reutilizado        | [Parecer de BE-01](inpe-jade-env-2026-12-12.md), [perfis](environmental-sources-v01.md), [DRAFT](../methodology/JADE-ENV-0.1.md), [política espacial](geometry-crs-policy.md), [relatório histórico](geospatial-poc-week-01.md), [r1](../methodology/JADE-ENV-0.1-P02-r1.md), [memória r1](p02-verificacao-2026-12-12.md), código, testes, arquivos locais da captura e catálogos.                                             |
| Executado na r2    | Integridade do pacote e dos corpos de perfil, reconciliação por ID, compilação das dependências da API, nove arquivos de testes, um replay em cópia, consulta espacial em leitura, contraprova de interseções, SQL de sensibilidade e controles avulsos S1–S20 e T1–T7.                                                                                                                                                        |
| Apenas relatado    | Aquisição WFS ao vivo e consulta do banco original de BE-01, tempos e ensaios históricos, reinício da API na execução real anterior. O CSV de auditoria foi inspecionado. Não foi reconstituído o banco original. Não houve nova aquisição WFS ou coleta de campo.                                                                                                                                                             |
| Proposto           | Restrições, ficha de cobertura, estudos de sensibilidade e critérios para futura revisão no [plano](p02-plano-condicionado.md). Não foram modificados código de decisão, API, migrations ou originais de BE-01.                                                                                                                                                                                                                |

## Integridade, execução e instrumentos

- Sob `.data/research/`, o ZIP `jade-env-20261212-evidencias.zip` tem SHA-256 `f450c3b8e8df9c11836aa8fd232396f3370dc0e42918ad28841756c775347510`. Os 16 arquivos de `SHA256SUMS` coincidiram com os hashes e com as cópias locais. As 16 respostas de perfil na pasta `terrabrasilis-2026-12-12T21-54-21.677Z` coincidiram com o manifesto. Verificados separadamente os dois GetCapabilities, dois XSD, dois registros de catálogo e o PDF metodológico contra os [hashes de BE-01](inpe-jade-env-2026-12-12.md#rastreabilidade). Nem todo esse material está dentro do ZIP.
- A entrada corresponde ao exemplo de Sinop. Os dois recibos conferem com os respectivos nomes, o resultado e as páginas. Em todos os hashes dos corpos, a entrada foram os bytes antes da decodificação. Total de 136.246 bytes, diferente dos 135.531 da captura de 15/10 usada nos replays de 05/11. Mesma contagem não identifica o material.
- O [replay](../../scripts/replay-environmental-api.ts) em cópia do ZIP retornou HTTP 200 e `INCONCLUSIVE`. Duas páginas verificadas, mesmo status, mesmo total, igualdade exata de `eventAnalyses` e `issues`. Sem nova persistência. O identificador de processamento passou de `6a7c7def…` na captura a `6461662e83aaa95a32d45da7690df702a88fecccb943534e4abe4128ff9eae55` no replay das 22:16 UTC. A [rotina de identificação](../../apps/api/src/plugins/processing-version.ts) inclui fontes da API, bibliotecas e lockfile, sem identificar todo o conteúdo dos scripts. O teste não estabelece equivalência integral da normalização ou identidade do ambiente.
- Node 24.5.0, pnpm 10.34.5, PostgreSQL 17.5 conforme metadados do replay, PostGIS 3.5.2, GEOS 3.9.0 e PROJ 7.2.1. Instâncias descartáveis da imagem local do projeto. As integrações trabalharam em ambiente de teste. O replay e a consulta das geometrias não gravaram histórico.

## Reconciliação e sobreposição

Conferi os 97 IDs distintos, a concordância entre ausência de análise e `INVALID_EVENT_GEOMETRY` e a coincidência entre `UNCERTAIN_EVENT_DATE` e imagens posteriores com área positiva nesta captura. As datas são de imagem. As duas camadas têm `coverage.status = unknown` e `datasetVersion = null`.

| Fonte  | Retornadas | Área positiva e imagem até C | Área positiva e imagem após C | Contato com zero | Inválida, sem medida |
| ------ | ---------: | ---------------------------: | ----------------------------: | ---------------: | -------------------: |
| PRODES |         42 |                           23 |                             9 |                0 |                   10 |
| DETER  |         55 |                           16 |                            35 |                2 |                    2 |
| Total  |         97 |                           39 |                            44 |                2 |                   12 |

Em 15 das 42 feições PRODES, a cena ficou fora de 01/08 do ano anterior a 31/07 do ano de reporte. Destas, 13 eram positivas com imagem até C, uma positiva com imagem posterior e uma inválida. Isso limita o uso do ciclo como calendário da feição. Não estabelece erro do INPE. Das 35 DETER positivas com imagem posterior, 22 indicam `DESMATAMENTO_CR`, seis `DESMATAMENTO_VEG`, quatro cicatriz de queimada, duas degradação e uma corte seletivo geométrico. Não se deduzem 35 supressões posteriores.

**Nova verificação da r2.** Recortei as feições válidas pela mesma entrada em PostGIS. Não houve divergência entre validade e presença de medição, nem entre as áreas recalculadas e as 85 preservadas. Os zeros eram um ponto e uma linha. Calculei pares com interiores comuns de dimensão dois. Em outra execução, comparei esse predicado com área elipsoidal positiva da interseção dos dois recortes. Ambos os critérios identificaram os mesmos pares no exemplo.

| Pares de feições distintas | Ambas as imagens até C | Ambas após C | Em lados diferentes de C | Total de pares |
| -------------------------- | ---------------------: | -----------: | -----------------------: | -------------: |
| PRODES × PRODES            |                      0 |            0 |                        1 |              1 |
| PRODES × DETER             |                     15 |           14 |                        4 |             33 |
| DETER × DETER              |                     10 |           24 |                       71 |            105 |

C é 31/12/2020, inclusivo no período anterior. Nos quatro pares cruzados entre produtos, a imagem PRODES é posterior e a DETER é anterior ou igual a C. Os 33 pares envolvem 17 feições PRODES e 27 DETER distintas, compatíveis com o CSV de BE-01. Uma feição pode participar de muitos pares. **A sobreposição existe também dentro da mesma camada.** Escolher só um produto não resolve a dupla contagem. Datas em lados opostos não demonstram contradição, progressão nem reincidência. A interseção pode ser parcial. Não somei áreas ou converti pares em episódios.

<details>
<summary>Como repetir a contagem sem expor os polígonos</summary>

Usar os bytes verificados antes de interpretar as páginas. Na [consulta da r1](p02-verificacao-2026-12-12.md#conferência-espacial-em-transação-somente-leitura), manter `obj`, `ev` e `clip`. Acrescentar ao vetor e projetar até `clip` o booleano `post`, comparação do dia da imagem com C usando `>`. Não há imagem nula neste recorte. Para outras capturas, preservar a categoria ausente e incluir identidade de página no índice. Substituir a CTE `overlap` e o SELECT final por esta consulta.

```sql
pares AS MATERIALIZED (
  SELECT a.ds AS da, b.ds AS db, a.post AS pa, b.post AS pb,
         ST_Relate(a.g,b.g,'2********') AS dim2,
         ST_Area(ST_Intersection(a.g,b.g)::geography) AS m2
    FROM clip a JOIN clip b ON a.g && b.g
   WHERE (a.ds='PRODES' AND b.ds='DETER')
      OR (a.ds=b.ds AND a.i<b.i)
)
SELECT da, db, count(*) FILTER (WHERE dim2) AS pares,
       count(*) FILTER (WHERE dim2 <> (m2>0)) AS divergencias,
       count(*) FILTER (WHERE m2>0 AND NOT pa AND NOT pb) AS ate,
       count(*) FILTER (WHERE m2>0 AND pa AND pb) AS depois,
       count(*) FILTER (WHERE m2>0 AND pa<>pb) AS lados_distintos
  FROM pares GROUP BY da,db;
```

</details>

O [SQL espacial](../../packages/database/sql/intersection-research.sql) reproduziu 241,02783156 m² para a faixa sintética de −0,0000001° e zero após ajuste experimental à grade de 0,000001°. O reparo experimental produziu MultiPolygon. Nas quatro localizações, os desvios relativos de EPSG:5880 ficaram entre +0,03297% e +0,51471% frente à área elipsoidal. São comparações no mesmo motor. Não são estimativas de erro posicional, limiar de campo ou padrão independente.

## Testes executados

| Código e arquivo                                                                                            | Aprovados na execução técnica | Escopo da prova                                                                   |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------: | --------------------------------------------------------------------------------- |
| [R, regra](../../packages/environmental-oracle/src/validation/decision-rule.test.ts)                        |                            32 | Corte UTC, precisão, ID, cobertura e hipótese de observação anterior              |
| [V, orquestração](../../packages/environmental-oracle/src/validation/validate-environmental-origin.test.ts) |                            12 | A–D, cobertura de outra fonte, medições ausentes, erros                           |
| [W, adaptador](../../packages/environmental-oracle/src/sources/terrabrasilis.source.test.ts)                |                            46 | Atributos, datas, filtro, CRS, páginas, erros e bytes                             |
| [A, API](../../apps/api/src/app.test.ts)                                                                    |                            26 | Pedido, códigos de erro, resultado padrão e motivos                               |
| [E, arquivo](../../apps/api/src/plugins/source-evidence.test.ts)                                            |                             4 | Recibos, corrupção e preservação de bytes                                         |
| [N, repositório](../../packages/database/src/postgis-geometry-repository.test.ts)                           |                             3 | Nulos SQL e rejeição de objetos inválidos                                         |
| [I-API, decisão controlada](../../apps/api/src/decision-proposal.integration.test.ts)                       |                            10 | Injeção, PostGIS, A–D3, mistos, C06 e C07                                         |
| [G, geometria](../../packages/database/src/postgis-geometry-repository.integration.test.ts)                 |                            14 | Ponto, aresta, furo, faixa, simetria, projeção, invalidade e duplicação           |
| [H, histórico](../../apps/api/src/validation-persistence.integration.test.ts)                               |                             9 | Reclassificação, reinício, vazio, falha de ambas as fontes em separado e reversão |

Compilação `pnpm --filter '@jade/api...' -r build`. Executei `pnpm exec vitest run` com os seis primeiros arquivos e `pnpm exec vitest run --config vitest.integration.config.ts` com os três últimos. Foram 123 unitários e 33 de integração, sem falhas na seleção. O replay usou `node --import tsx scripts/replay-environmental-api.ts` com o diretório copiado. Ver [instruções de reprodução](p02-verificacao-2026-12-12.md#como-repetir-o-recorte). Não somar estes números aos da r1. I-API usa uma página marcadora sem vetor de feições. Esse teste não reconstrói a proveniência da fonte. Os exercícios adicionais abaixo são avulsos e não integram os totais de Vitest.

## Contrastes sintéticos

Repeti os [dez contrastes de r1](p02-verificacao-2026-12-12.md#contrastes-sintéticos-adicionais) e acrescentei dez. Em cada caso, apliquei a mesma fonte e medição positiva sintéticas sem persistência, via `app.inject`, primeiro no padrão e depois com injeção explícita de `evaluateDecisionProposal`. As 20 respostas padrão foram HTTP 200, `INCONCLUSIVE`, com aprovação pendente. A regra injetada reproduziu S1–S10, incluindo `PASS` para imagem no corte, `FAIL` mesmo com classe nula e abstenção para a mistura de ocorrência posterior e imagem posterior.

| ID        | Variação sintética adicional, C = 31/12/2020                | Resultado da regra injetada | Interpretação                                                                       |
| --------- | ----------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| S11       | Imagem de 2018 e ocorrência de 01/01/2021 em IDs diferentes | `FAIL`                      | A imagem antiga não bloqueia a conclusão nessa hipótese. Contrastar com S6–S7.      |
| S12       | Duas cópias de S3 com o mesmo ID                            | `INCONCLUSIVE`              | A função recusa IDs repetidos. Não há motivo específico nessa via.                  |
| S13       | Ocorrência de 01/01/2022. Para discussão, F = 31/12/2021    | `FAIL`                      | F não foi enviado nem existe na regra. O ensaio detecta a falta de limite superior. |
| S14 / S15 | Vazio com suficiência sintética ou cobertura desconhecida   | `PASS` / `INCONCLUSIVE`     | A diferença decorre da hipótese de cobertura, sem prova sobre dados reais.          |
| S16       | Uma ocorrência posterior, relatório declara zero retornos   | `FAIL`                      | Inconsistência deliberada. A função não reconcilia totais.                          |
| S17       | Imagem de 2018, cobertura desconhecida                      | `INCONCLUSIVE`              | Aparece aviso de cobertura, sem aviso temporal. Não autoriza datar a ocorrência.    |
| S18       | Ocorrência sintética de 01/01/2028                          | `FAIL`                      | Um valor futuro não é vetado pelo decisor. Não foi observado na captura.            |
| S19       | Sem data, classe nula e cobertura insuficiente              | `INCONCLUSIVE`              | Coexistem avisos de tempo e cobertura.                                              |
| S20       | S3, mas o relatório de fonte informa corte de 31/12/2019    | `FAIL`                      | A regra lê o corte do pedido, sem reconciliar o do relatório.                       |

Os controles S12, S16 e S20 deliberadamente não representam o contrato de uma aquisição correta. A [finalização no banco](../../packages/database/src/postgis-validation-repository.ts) rejeita IDs duplicados e total agregado divergente. Não se demonstrou que a API persistida aceite tais inconsistências. Um rótulo conclusivo no ensaio não torna a classificação válida.

**T1–T7.** Em seguida, usei o adaptador TerraBrasilis 0.4, ambas as fontes, respostas simuladas em memória, geometria e análise fixas, sem injetar a regra proposta. DETER sempre vazio. Coleções com contagens coerentes e CRS 4326, salvo T2. Quando há feição PRODES, ela tem área sintética positiva e, salvo indicação, `image_date=null` e `year=2021`.

| Controle | O que variou                          | API observada                                                                                         |
| -------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| T1       | Ambas vazias válidas                  | 200 I, aviso de cobertura e aprovação pendente                                                        |
| T2       | Igual a T1, mas DETER com `crs=null`  | 503 `SOURCE_UNAVAILABLE`                                                                              |
| T3       | Data de imagem impossível, 30/02/2021 | 503. O ano não encobre data inválida                                                                  |
| T4       | Data ausente permitida, ano numérico  | 200 I, cobertura, aprovação e data incerta                                                            |
| T5       | T4 e `update_at` com 30/02/2021       | 200 I com os mesmos avisos. O XSD indica data. O adaptador conserva texto sem validar esse calendário |
| T6       | T4 e `pub_date` com texto não datável | 200 I com os mesmos avisos. O XSD declara string                                                      |
| T7       | T4 com ano fornecido como string      | 503. O adaptador exige número inteiro válido                                                          |

I representa `INCONCLUSIVE`. O teste T5 limita a generalização de que “toda data inválida do WFS gera D3”. A descrição aplica-se ao dia de observação validado. O tratamento de datas administrativas exige decisão específica.

<details>
<summary>Reproduzir S1–S20 e T1–T7 com as pequenas entradas sintéticas do projeto</summary>

Executar a partir da raiz após a compilação descrita acima. A primeira série usa a fonte e a medida fixas, sem serviço externo. A segunda simula as respostas do WFS e usa o adaptador real com medida fixa, sem banco. A coluna de status no primeiro bloco separa o padrão da injeção. A comparação temporal de S13 com F é uma leitura metodológica posterior. O programa não recebe F.

```bash
node --import tsx --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {buildApp} from './apps/api/src/app.ts'
import {evaluateDecisionProposal} from './packages/environmental-oracle/dist/index.js'
const fixture = name => JSON.parse(readFileSync('docs/examples/evidence-handoff/' + name + '.json'))
const payload = fixture('validation-input')
const ref = fixture('validation-result')
const {analysis} = ref.eventAnalyses[0]
const post='2021-01-01'
const event=(id,temporalBasis,observedAt,className='synthetic',precision='day')=>({
 id,provider:'synthetic',dataset:'fixture',geometry:payload.geometry,
 temporalBasis,observedAt,temporalPrecision:precision,sourceAttributes:{className,satellite:null,sensor:null,pathRow:null}
})
const day=event('day','occurrence',post), image=event('image','observation',post)
const cases=[
 ['S1',[event('cut','observation',payload.cutoffDate)]],
 ['S2',[image]],['S3',[day]],['S4',[event('day','occurrence',post,null)]],
 ['S5',[event('day','occurrence',post,' FUTURE_class ')]],['S6',[day,image]],['S7',[image,day]],
 ['S8',[day],'unknown'],['S9',[event('year','prodes-year','2019','synthetic','year')]],
 ['S10',[event('year','occurrence','2019','synthetic','year')]],
 ['S11',[event('old','observation','2018-01-01'),day]],
 ['S12',[day,day]],
 ['S13',[event('other','occurrence','2022-01-01')]],
 ['S14',[]],['S15',[],'unknown'],['S16',[day],'sufficient',0],
 ['S17',[event('old','observation','2018-01-01')],'unknown'],
 ['S18',[event('day','occurrence','2028-01-01')]],
 ['S19',[event('day','unknown',null,null,'unknown')],'insufficient'],
 ['S20',[day],'sufficient',1,'2019-12-31']
]
for(const [id,events,status='sufficient',matchedEvents=events.length,sourceCut=payload.cutoffDate] of cases){
 const sources=[{...ref.sources[0],pages:[],matchedEvents,cutoffDate:sourceCut,coverage:{status,reason:'Synthetic control only'}}]
 const deps={source:{fetchEvents:async()=>({events,sources})},geometryRepository:{validateProperty:async()=>{},analyzeIntersection:async()=>analysis}}
 const row=[id]
 for(const inject of [false,true]){
  const app=await buildApp({config:{logLevel:'silent',host:'127.0.0.1',port:3000,databaseUrl:''},validationDependencies:inject?{...deps,decisionRule:evaluateDecisionProposal}:deps})
  try{
   const res=await app.inject({method:'POST',url:'/validations',payload})
   const body=res.json()
   const codes=(body.issues??[]).map(i=>i.code)
   if(!inject&&res.statusCode===200){assert.equal(body.status,'INCONCLUSIVE');assert.ok(codes.includes('METHODOLOGY_PENDING_APPROVAL'))}
   row.push([res.statusCode,body.methodologyStatus,body.status,codes])
  }finally{await app.close()}
 }
 console.log(JSON.stringify(row))
}
NODE
```

```bash
node --import tsx --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import {buildApp} from './apps/api/src/app.ts'
import {TerraBrasilisSource} from './packages/environmental-oracle/dist/index.js'
const example=name=>JSON.parse(readFileSync('docs/examples/evidence-handoff/'+name+'.json'))
const payload=example('validation-input')
const {analysis}=example('validation-result').eventAnalyses[0]
for(const id of ['T1','T2','T3','T4','T5','T6','T7']){
 const src=new TerraBrasilisSource({datasets:['PRODES','DETER'],fetch:async(url,opts)=>{
  const p=String(url).includes('prodes-legal-amz')
  const attrs={image_date:null,year:2021,main_class:'synthetic',class_name:'d2021',uuid:'synthetic'}
  if(id==='T3')attrs.image_date='2021-02-30'
  if(id==='T5')attrs.update_at='2021-02-30'
  if(id==='T6')attrs.pub_date='valor-sem-data'
  if(id==='T7')attrs.year='2021'
  const features=(!p||['T1','T2'].includes(id))?[]:[{type:'Feature',id:'synthetic.1',properties:attrs,geometry:payload.geometry}]
  const crs=!p&&id==='T2'?null:{type:'name',properties:{name:'urn:ogc:def:crs:EPSG::4326'}}
  return new Response(JSON.stringify({type:'FeatureCollection',numberReturned:features.length,numberMatched:features.length,features,crs}))
 }})
 const app=await buildApp({config:{logLevel:'silent',host:'127.0.0.1',port:3000,databaseUrl:''},validationDependencies:{source:src,geometryRepository:{validateProperty:async()=>{},analyzeIntersection:async()=>analysis}}})
 try{
 const res=await app.inject({method:'POST',url:'/validations',payload});const b=res.json()
 console.log(JSON.stringify([id,res.statusCode,b.status??b.code,b.eventsFound,(b.issues??[]).map(i=>i.code)]))
 }finally {await app.close()}
}
NODE
```

</details>

## Referências e bloqueios

- INPE, [PRODES](https://data.inpe.br/biomasbr/prodes-monitoramento-anual-da-supressao-de-vegetacao-nativa/), [DETER](https://data.inpe.br/biomasbr/deter-monitoramento-diario-da-supressao-e-degradacao-de-vegetacao-nativa/), [limites dos programas](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/04/Consideracoes-sobre-os-limites-utilizados-pelo-programa-PRODES-INPE-na-Amazonia-Cerrado-e-Pantanal-e-suas-areas-de-sobreposicao.pdf), seções 2–3, e [Marco UE](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/10/NOTA_TECNICA-Mapeamento-do-INPE-para-Marco-da-Uniao-Europeia.pdf), seções 3–5. As páginas descrevem produtos e domínios, sem demonstrar cobertura do polígono.
- Almeida et al., INPE, 2022, [Metodologia utilizada nos sistemas PRODES e DETER](http://urlib.net/8JMKD3MGP3W34T/47GAF6S), seções 3 e 4. A abertura direta do PDF na web falhou nesta consulta. Usei a cópia local cuja integridade conferi com BE-01. Dados de catálogo e esquema referem-se aos XML arquivados, não a uma garantia sobre futuras edições.
- [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946.html), seções 3 e 4. PostGIS 3.5, [ST_Intersection](https://postgis.net/docs/manual-3.5/ST_Intersection.html), [ST_Area](https://postgis.net/docs/manual-3.5/ST_Area.html) e [ST_Transform](https://postgis.net/docs/manual-3.5/ST_Transform.html).
- Não foram encontrados no material examinado máscaras e fechamento suficientes por parcela e período, mapa de elegibilidade aceito, controles externos de posição, referência independente de ocorrência ou decisão científica assinada. Não se estima acurácia, nem se considera o replay uma observação ambiental adicional.
