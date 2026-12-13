# PRODES e DETER no JADE-MT — parecer técnico para Gabriel

**12/12/2026 · JADE-ENV-0.1 · DRAFT · P02/G02/G04.** A execução de Sinop
sustenta uma triagem por feição com evidências reproduzíveis. Ainda faltam uma
regra aprovada para classes e datas, observabilidade demonstrada para toda a
área e o período, e um limite de incerteza espacial. Recomenda-se manter
`INCONCLUSIVE`. A [matriz de revisão](#matriz-para-gabriel) indica o que decidir
antes de implementar conclusões. A [tabela da metodologia](../methodology/JADE-ENV-0.1.md#executable-decision-table)
separa a proposta controlada do comportamento da API.

## O que foi verificado

- **Inspeção.** [Commit 0ffdfe2](https://github.com/patrolatech/jade-mt/commit/0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025)
  em `codex/testnet-evidence-demo`. A comparação do GitHub com `master` indicou
  zero commits de diferença. A árvore já continha trabalho local, inclusive
  no lockfile. O identificador de processamento abaixo inclui o código carregado
  e o lockfile. O commit isolado não reproduz essas mudanças.
- **Documentos e fluxo.** [Perfis WFS](environmental-sources-v01.md),
  [política GIS](geometry-crs-policy.md), [pendências](open-questions.md),
  [entrada](validation-input-v01.md), [fluxo](../architecture/environmental-flow.md)
  e [persistência](../architecture/database-model.md). Consultei também os
  documentos locais de planejamento `02-equipe/pesquisador.md` (P02),
  `02-equipe/estagiario-2.md` e `03-pesquisa/protocolo-experimental.md`
  (proposta de 01/10/2026, Q2, C01–C08). Não localizei aceite científico nesses registros.
- **Relatos anteriores.** Os perfis de 18/09 e o
  [relatório de outubro/novembro](geospatial-poc-week-01.md) descrevem outras
  consultas, falhas e tempos. As contagens abaixo vêm de nova execução. Não
  reutilizei capturas históricas como se fossem atuais.
- **Execução.** Consultas públicas, testes sintéticos, medições em PostGIS
  descartável, captura pela API local, leitura agregada da persistência e
  replay. Um retângulo de exemplo, sem identificação de produtor. Não houve
  validação de campo ou estimativa da acurácia do JADE-MT.

## Evidência primária do INPE

Consulta em 12/12/2026. As páginas indicadas contam a partir da capa do PDF.
Os trechos entre aspas são literais, com espaços e quebras de linha normalizados. Versão do serviço, revisão do catálogo,
edição metodológica e versão de um conjunto de dados são informações distintas.

### Perfis ligados pelas próprias camadas

**P — PRODES Amazônia Legal.** [GetCapabilities WFS 2.0.0](https://terrabrasilis.dpi.inpe.br/geoserver/prodes-legal-amz/wfs?service=WFS&version=2.0.0&request=GetCapabilities)
e [DescribeFeatureType](https://terrabrasilis.dpi.inpe.br/geoserver/prodes-legal-amz/wfs?service=WFS&version=2.0.0&request=DescribeFeatureType&typeName=prodes-legal-amz%3Ayearly_deforestation).
O título “Yearly deforestation since 2008” identifica
`prodes-legal-amz:yearly_deforestation`. O `MetadataURL` leva ao
[registro ISO do INPE, CSW 2.0.2, a5220c18](https://terrabrasilis.dpi.inpe.br/geonetwork/srv/por/csw?service=CSW&version=2.0.2&request=GetRecordById&elementSetName=full&outputSchema=csw:IsoRecord&id=a5220c18-f7fa-4e3e-b39b-feeb3ccc4830).
Revisão declarada em 23/10/2026, `dateStamp` de 24/11/2026, manutenção anual,
extensão temporal cadastrada de 01/04/2008 a 31/07/2025. O resumo delimita
“áreas desmatadas maiores que 6,25 hectares”. Essa extensão é metadado do
produto. Ela não garante visibilidade contínua de um ponto nem permite afirmar
que o WFS já contém todos os incrementos de 2026.

**D — DETER Amazônia.** [GetCapabilities WFS 2.0.0](https://terrabrasilis.dpi.inpe.br/geoserver/deter-amz/wfs?service=WFS&version=2.0.0&request=GetCapabilities)
e [DescribeFeatureType](https://terrabrasilis.dpi.inpe.br/geoserver/deter-amz/wfs?service=WFS&version=2.0.0&request=DescribeFeatureType&typeName=deter-amz%3Adeter_amz).
O resumo de `deter-amz:deter_amz` informa “Filtered by areatotalkm >= 0.0625”
para acesso anônimo. O [registro ISO do INPE, CSW 2.0.2, f2153c4a](https://terrabrasilis.dpi.inpe.br/geonetwork/srv/por/csw?service=CSW&version=2.0.2&request=GetRecordById&elementSetName=full&outputSchema=csw:IsoRecord&id=f2153c4a-915b-48a6-8658-963bdce7366c)
indica revisão `2025-06`, `dateStamp` de 24/11/2026, manutenção diária
e avisos desde agosto de 2016. Não encontrei data final de completude.
O dicionário usa `areatotkm` para a área anterior à fragmentação. Essa grafia
difere do resumo e nenhum dos dois campos consta no XSD público. O filtro
anunciado equivale a 6,25 ha se a unidade for km². Os campos `areamunkm` e
`areauckm` podem representar frações administrativas. Um fragmento ou recorte
no imóvel pode ser menor. Não reaplicar o filtro à interseção.

Ambos anunciam `DefaultCRS` 4674, paginação sem garantia transacional e
ausência de versionamento de feições pelo WFS. O XSD rege o formato recebido.
Por exemplo, `image_date` consta como texto no catálogo e `xsd:date` no serviço.
O catálogo descreve identificadores que podem diferir do esquema público.
Conservar `feature.id`, camada, página e posição. Usar `fid`/`gid` para ordenar
a consulta não demonstra identidade entre revisões.

### O que as datas e classes permitem afirmar

**M — Almeida et al., INPE, 2022, [Metodologia utilizada nos sistemas PRODES e DETER, 2ª edição atualizada](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/04/METODOLOGIA-UTILIZADA-NOS-SISTEMAS-PRODES.pdf)**,
`sid.inpe.br/mtc-m21d/2022/08.25.11.46-NTC`, PDF pp. 16, 22, 26, 29, 33 e 40.
A seção 4.1 explicita a “distinção entre o tempo de ocorrência e o tempo de detecção”.
O PRODES compara cenas, às vezes compostas com datas diferentes. A estimativa
estatística sob nuvens serve ao cálculo da taxa regional. Não permite atribuir
uma área ou data de supressão a um imóvel. O DETER pode observar apenas parte
da região em um dia e trabalha com máscaras de exclusão. O método descrito
incorpora desmatamentos anteriores, hidrografia e não floresta à máscara e
admite reclassificação parcial ou total da degradação. A máscara aplicável
deve ser confirmada para cada período e produto.

| Campo da camada                           | Evidência                                                                                                                                                                                                                                            | Uso defensável no JADE                                                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| DETER `view_date`                         | D, dicionário, “Data das imagens usadas na identificação do aviso”                                                                                                                                                                                   | Dia da observação. Pode haver atraso, inclusive supressão gradual. Não data o início da mudança, sua auditoria ou divulgação.       |
| PRODES `image_date`                       | P, dicionário, “data da cena usada para obter a feição”                                                                                                                                                                                              | Dia da cena. Não prova por si só quando mudou a parcela recortada. Persistir mesmo se o ano aparente divergir.                      |
| PRODES `year`                             | P usa “ano do desmatamento”. M, p. 16, separa o intervalo entre imagens do ano da taxa. O [BiomasBR, PRODES, seção Classes](https://data.inpe.br/biomasbr/prodes-monitoramento-anual-da-supressao-de-vegetacao-nativa/) especifica “ano de detecção” | Manter o rótulo anual de reporte. Sem cena, `prodes-year` com limites nulos. Nunca criar 01/01, 31/12 ou uma ocorrência anual.      |
| PRODES `def_cloud`                        | P descreve o ano inicial de cobertura por nuvens quando aplicável                                                                                                                                                                                    | Preservar o número. Nem zero nem nulo comprova observação sem nuvens sobre todo o imóvel. Não inferir a data inicial da ocorrência. |
| `publish_year` e `publish_month`          | P e D os associam à dimensão temporal do GeoServer                                                                                                                                                                                                   | Guardar como metadados. Não datam o fato nem garantem disponibilidade pública naquele dia.                                          |
| PRODES `pub_date`, `update_at` e `source` | P associa publicação à exportação, revisão a correção/contestação e origem à incorporação de outro projeto                                                                                                                                           | Distinguir exportação, revisão, origem e coleta. Nenhum desses campos identifica uma versão imutável do conjunto.                   |

**Classes PRODES.** P descreve `main_class`, `class_name=dYYYY` e
`sub_class`. O incremento é candidato à análise de supressão primária após
verificar origem, classe, edição e intervalo observável. O
[BiomasBR, PRODES](https://data.inpe.br/biomasbr/prodes-monitoramento-anual-da-supressao-de-vegetacao-nativa/)
(portal v.2.0, página sem edição própria) separa incrementos, acumulado,
resíduos, hidrografia, não floresta e polígonos pequenos. Tratar máscaras
e nuvens como contexto. Não interpolar anos no acumulado nem atribuir
significado adicional a uma subclasse repetida. Preservar grafia e caixa.

**Classes DETER.** D e [BiomasBR, DETER, seção Classes](https://data.inpe.br/biomasbr/deter-monitoramento-diario-da-supressao-e-degradacao-de-vegetacao-nativa/)
(portal v.2.0, página sem edição própria) diferenciam os sete códigos a seguir.
A página informa “área mínima de 3 hectares” para mapeamento. A publicação
anônima tem o filtro próprio de D. A revisita combinada de um ou dois dias
da constelação descrita em M, p. 26, não assegura imagem utilizável.

| `classname`                          | Interpretação do produto                                                   | Proposta para triagem                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `DESMATAMENTO_CR`                    | Remoção completa observada                                                 | Investigar a supressão e obter a última cena anterior válida.                           |
| `DESMATAMENTO_VEG`                   | Supressão com outra cobertura vegetal, eventualmente detectada tardiamente | Conferir progressão e nuvens antes de atribuir período.                                 |
| `MINERACAO`                          | Conversão associada à extração mineral                                     | Rever se a conversão pertence ao escopo. Não inferir vínculo com a commodity.           |
| `DEGRADACAO`, `CICATRIZ_DE_QUEIMADA` | Perda parcial do dossel ou sinal de fogo                                   | Sinal para revisão. Exigir confirmação de supressão completa se esse for o evento-alvo. |
| `CS_DESORDENADO`, `CS_GEOMETRICO`    | Padrões espaciais de corte seletivo                                        | Tratar separadamente da remoção total. Não inferir autorização ou infração.             |

Um alerta **não decide sozinho**. Uma classe ausente, nova ou conflitante
que possa alterar o resultado requer revisão. Não descartá-la silenciosamente.
Atribuir as classes a categorias JADE continua pendente.

### Limitações que mudam a decisão

- **T — Taxa e edição.** [INPE, estimativa PRODES Amazônia Legal 2026, p. 1](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/10/Nota_tecnica_EstimativaPRODES_AMZ_2026.pdf),
  [divulgada em 16/10/2026](https://data.inpe.br/biomasbr/estimativa-de-desmatamento-na-amazonia-legal-para-2026/).
  O intervalo “01 de agosto de 2025 a 31 de julho de 2026” refere-se à taxa.
  A nota distingue detecção acima de 1 ha da contribuição acima de 6,25 ha e
  registra a seleção de 271 quadrículas prioritárias entre 516, com Sentinel-2
  e complemento Sentinel-1 em nuvens/sombras. Não estender automaticamente
  a vigência de P ou atribuir a cada feição o intervalo da taxa.
- **L — Lacunas de publicação.** M, p. 33, descreve “entre 48 e 72 horas”
  até inserção interna, sujeitas ao calendário. A
  [nota do INPE de 10/07/2026, atualizada às 14h40](https://www.gov.br/inpe/pt-br/assuntos/ultimas-noticias/dados-do-deter-referentes-a-junho-de-2026-estao-disponiveis-na-plataforma-terra-brasilis)
  anuncia avisos “referentes a junho de 2026”. Não fixar uma carência universal
  com base nesse exemplo. Exigir uma data de fechamento documentada.
- **B — Domínio espacial.** [INPE, limites e sobreposições, 2024, seções 2–3, fig. 2](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/04/Consideracoes-sobre-os-limites-utilizados-pelo-programa-PRODES-INPE-na-Amazonia-Cerrado-e-Pantanal-e-suas-areas-de-sobreposicao.pdf),
  `sid.inpe.br/mtc-m21d/2024/03.26.19.29-NTC`. Há zonas florestais comuns
  e áreas não florestais monitoradas “exclusivamente pelos programas PRODES
  Cerrado e PRODES Pantanal”. A Amazônia Legal contém partes de ambos os
  biomas. O BiomasBR descreve DETER Cerrado desde 2018, Pantanal desde 2023
  e não floresta amazônica desde 2024. A existência desses produtos não
  demonstra sua inclusão no par P+D. Particionar imóveis de transição e
  verificar cada parcela e edição dos dados.
- **R — Resíduos e pequenos polígonos.** [INPE, Polígonos de resíduos do PRODES, edição 2024, PDF pp. 4–5](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/04/POLIGONOS-DE-RESIDUOS-DO-PRODES.pdf),
  `id.inpe.br/mtc-m21d/2024/12.02.13.49-NTC`. O exemplo “ocorreu em 2020
  foi apenas mapeado em 2021” explica por que resíduos entram no acumulado
  sem compor o incremento daquele ano. A
  [nota de 17/02/2023 sobre 1 a 6,25 ha, pp. 1–2](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/04/nota_tecnica_poligonos_entre_1_e_625_ha.pdf)
  registra “O ano de 2016 traz um acumulado” e incrementos desde 2017
  nessa série. Pequenos polígonos podem ser incorporados à base principal
  após expansão. Não somar as séries nem inferir que a área era intacta.
- **U — Recorte específico de 31/12/2020.** A
  [nota técnica do INPE sobre o Marco UE, seções 3–5](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/10/NOTA_TECNICA-Mapeamento-do-INPE-para-Marco-da-Uniao-Europeia.pdf),
  [publicada em 09/10/2026](https://data.inpe.br/biomasbr/mapeamento-do-inpe-para-marco-da-uniao-europeia/),
  descreve “quatro camadas” por bioma. Acumulado, incrementos, resíduos
  e `marco_ue` compõem a referência espacial. Essa camada complementar
  usa a classe `m2020`, unidade de 0,5 ha e inclui ajustes menores. Há interseções
  com mapeamentos PRODES de 2021–2024 sinalizadas por `def_prodes`.
  Proponho avaliar o pacote completo para esse corte específico, conferindo
  o talhão produtivo e a procedência de cada parte. A consulta atual não o lê.
  A orientação para uma referência histórica difere da busca de eventos
  posteriores. Não transportar o critério para outros cortes, nem usar
  esta nota como certificação jurídica.
- **G — Precisão.** [INPE, correção geométrica de dados pretéritos, seções 3–4, p. 2](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/09/nt_deslocamentomascara.pdf),
  [página de 29/09/2026](https://data.inpe.br/biomasbr/correcao-geometrica-dados-prodes-preteritos/),
  documenta ajuste histórico por cena com “fator de deslocamento”.
  A [nota de acurácia de março de 2026, pp. 1–2](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/03/Nota-sobre-a-acuracia-dos-dados-Prodes.pdf)
  descreve “amostragem aleatória estratificada por classes”.
  Acurácia temática global não fornece erro posicional local em metros
  nem tolerância de interseção. Os deslocamentos históricos tampouco são
  buffers para a edição atual.

## Execução e evidências de 12/12

**Perfil técnico.** `pnpm research:sources` executou 16 consultas WFS 2.0.0
com o [retângulo de Sinop](../examples/validation-input-sinop.json) e corte
em 31/12/2020. Todas retornaram HTTP 200. Verifiquei os 16 SHA-256 dos bytes
contra o manifesto. As páginas de índice 0 e 1 têm IDs distintos. O POST e
o primeiro GET recuperaram o mesmo ID em cada fonte. Consultei os dois
registros CSW indicados nos perfis em separado. Os filtros de pesquisa
são por dia de **imagem** e a API padrão aplica só o filtro espacial.

| Fonte  | Total espacial WFS | Até o corte | Depois | Data nula | Intervalo de imagens na captura completa |
| ------ | -----------------: | ----------: | -----: | --------: | ---------------------------------------- |
| PRODES |                 42 |          30 |     12 |         0 | 10/08/2008 a 08/08/2024                  |
| DETER  |                 55 |          16 |     39 |         0 | 05/09/2016 a 11/09/2026                  |

**Fluxo real, uma execução local.** A API recebeu duas páginas públicas
(136.246 bytes). HTTP 200, `draft`, `INCONCLUSIVE`, `coverage=unknown`
e `datasetVersion=null` em ambas. O banco preservou a classe de origem das 97
feições, todas com `kind_code=unknown` e `temporal_basis=observation`.
Códigos gerais `METHODOLOGY_PENDING_APPROVAL` e `INSUFFICIENT_COVERAGE`.

**Modelo normalizado.** O [mapeamento do adaptador 0.4](environmental-sources-v01.md#normalized-source-labels-and-lineage)
é aditivo ao evento interno. Não altera o formato HTTP nem a metodologia.
Em verificação offline separada do replay, validei os 97 eventos com
`EnvironmentalEventSchema` e conferi ID, classe, data e ano aplicável
com o registro apontado na página original. O schema aceitou os mesmos
eventos sem `sourceAttributes` e rejeitou classe numérica. A integração
sintética verifica que uma reclassificação cria outra versão, com seu próprio
hash, sem sobrescrever a anterior. Não há reprocessamento automático do histórico.

| Fonte  | Feições | Área positiva | Zero medido | Inválida, sem área | `UNCERTAIN_EVENT_DATE` | Com sobreposição à outra fonte |
| ------ | ------: | ------------: | ----------: | -----------------: | ---------------------: | -----------------------------: |
| PRODES |      42 |            32 |           0 |                 10 |                      9 |                             17 |
| DETER  |      55 |            51 |           2 |                  2 |                     35 |                             27 |

Conferi os achados por versão e página no banco. As 12 inválidas têm
`INVALID_EVENT_GEOMETRY` e área SQL nula. A coluna de incerteza conta
apenas feições medidas com área positiva que a função temporal marcou.
As 44 ocorrências do código estão contidas nas 83 interseções positivas.
A última coluna conta, por fonte, feições com ao menos uma interseção de
interiores de dimensão 2 com a outra fonte após recorte no imóvel, via
`ST_Relate(..., '2********')`. Essas contagens não representam pares,
episódios independentes ou hectares. A identidade do distúrbio continua aberta.

- Das 42 feições PRODES, **15** têm `image_date` fora do intervalo
  `[01/08/(year−1), 31/07/year]`. Exemplo na segunda página unitária da
  pesquisa, `d2019` e `2019-08-09`. A comparação é diagnóstica. Não indica
  por si só erro do INPE. Há `desmatamento` e `DESMATAMENTO`, subclasses
  `dYYYY` ou `corte raso com solo exposto`, 35 valores `def_cloud=0`,
  sete nulos e 42 `update_at` nulos. O XSD de dezembro lista `update_at`,
  ausente no inventário escrito em setembro.
- Das 55 DETER, há 36 `DESMATAMENTO_CR`, seis `DESMATAMENTO_VEG`, seis
  `DEGRADACAO`, cinco `CICATRIZ_DE_QUEIMADA` e duas `CS_GEOMETRICO`.
  A distribuição é local e não esgota o vocabulário.
- **Replay em cópia** do diretório para preservar `metadata.json` original.
  As duas páginas foram verificadas antes do processamento. Igualdade exata
  de status, contagem, 85 medições e lista de problemas. O replay cria outro
  ID e não escreve histórico. A aquisição e validação levaram 6.758,0 ms.
  O primeiro replay levou 420,2 ms. Não estimar desempenho ou acurácia
  com essa amostra.

### Rastreabilidade

Node 24.5.0, pnpm 10.34.5, PostgreSQL 17.5, PostGIS 3.5.2, GEOS 3.9.0,
PROJ 7.2.1. Adaptador `terrabrasilis-wfs/0.4`.
`processingVersion` da captura
`sha256:6a7c7def76356fb2dd6aef4853d4fddbf9865079f6b702f776036729d8c51715`.
SHA-256 dos arquivos originais, sem serializar o conteúdo novamente.

| Artefato                 | SHA-256                                                            |
| ------------------------ | ------------------------------------------------------------------ |
| P, GetCapabilities       | `a518440bb38823220fee37c9b0227938e4d7bc991fab2b8601b35a3dddfd2922` |
| P, XSD                   | `3252fbdf9ea30bc99f0a23a50de683ac8aeb1ef1e07f7162b139efe6f8108325` |
| P, CSW                   | `beff9a99774b903a69b867e1f36e34581a1fab0cb4b6f5f8f4924875a0ae1659` |
| D, GetCapabilities       | `a81680e417ea4f808b21421564d1933c89719d4265c8b3dd2f64fe6c724cc7c2` |
| D, XSD                   | `b72286732923f313f6aed9840268368dc828c0baab7bfe2eede5cab15108c83d` |
| D, CSW                   | `09eb116876af852b7da93adc582e8f212dc25afece44ebec070681676fc0003d` |
| M, PDF                   | `016ba5603b8ad515cde6a8ceb0a7d56e3fa64850b5d3b606d5c86da4fcd9f4e4` |
| API, P, 21:58:34.229 UTC | `30e92277e5dc8bd5a48a1136c9b71728e3c52eddf309d96a8952280fde1cb8f6` |
| API, D, 21:58:38.840 UTC | `44b135e052ce0736aefe4e9d49817a53d54408e438882fe218ce171f842d57fd` |

Arquivos locais fora do Git, sob `.data/research/`. A pasta
`terrabrasilis-2026-12-12T21-54-21.677Z` tem os recibos WFS, XML do
catálogo e M. `jade-env-20261212-sinop` contém a captura completa e
`jade-env-20261212-sinop-replay` sua cópia de trabalho.
`jade-env-20261212-auditoria` contém a consulta SQL de leitura vinculada
à execução e a tabela agregada. O [ensaio de precisão](geometry-crs-policy.md)
gerou `geometry-2026-12-12T21-58-17.570Z.json`. O banco é descartável.
O replay offline requer os arquivos e PostGIS. Para repetir a consulta SQL
em outro banco é necessária uma execução persistida e seu próprio ID.

O pacote local `.data/research/jade-env-20261212-evidencias.zip` reúne
a captura da API, os recibos, os resultados de replay, a consulta agregada
e os ensaios de geometria. Verifiquei os 16 arquivos contra `SHA256SUMS`
e os dois payloads contra os recibos. SHA-256 do ZIP
`f450c3b8e8df9c11836aa8fd232396f3370dc0e42918ad28841756c775347510`.
O manifesto de perfil acompanha o pacote. Os XML do catálogo, os corpos das
16 consultas de perfil e o PDF metodológico ficam na pasta de pesquisa.

**Segunda verificação, a partir do ZIP.** Durante a revisão houve mudanças
paralelas no workspace, inclusive no `pnpm-lock.yaml` que integra o identificador
de processamento. Preservei o original e recompilei os quatro pacotes. Conferi
`SHA256SUMS` após extrair o ZIP e executei o replay em uma cópia, com outro
PostGIS descartável. As duas páginas, status, contagem, 85 análises e problemas
coincidiram novamente em 391,7 ms. O novo `processingVersion` foi
`sha256:6461662e83aaa95a32d45da7690df702a88fecccb943534e4abe4128ff9eae55`.
Os metadados e tempos desta repetição estão em
`.data/research/jade-env-20261212-verificacao-zip/replay/`. São dois
replays do mesmo exemplo. A equivalência verificada vale para os campos
comparados pelo script, sem implicar que os ambientes sejam idênticos.

```bash
# DATABASE_URL deve apontar para um PostGIS local de teste.
pnpm --filter '@jade/api...' -r build
pnpm exec vitest run packages/environmental-oracle packages/database apps/api scripts/research
pnpm test:integration
pnpm exec tsx scripts/research-geometry.ts
# Apenas replay, usando uma cópia da captura original
destino=$(mktemp -d .data/research/replay-XXXXXX)
cp -R .data/research/jade-env-20261212-sinop/. "$destino/"
pnpm exec tsx scripts/replay-environmental-api.ts "$destino"
# Aquisições novas e independentes, sujeitas a revisões do INPE
pnpm research:sources
pnpm exec tsx scripts/verify-environmental-api.ts
```

O Git do sistema exigiu aceite de licença do Xcode. Usei outro Git já instalado,
sem alterar a licença. Após ajustar o PATH do processo, os testes de metadados
também passaram. Compilação e tipos dos quatro pacotes envolvidos, ESLint
dos arquivos TypeScript alterados, 132 testes unitários do recorte e 65 de
integração passaram. O piloto não equivale à coleta principal proposta em P03.

## Proposta de revisão da JADE-ENV-0.1

**Hipótese a submeter.** Avaliar se há evidência de supressão primária
elegível dentro da geometria entre o fim do dia de corte `C` e um fim de
avaliação documentado `F`. Uma resposta favorável só descreveria o escopo
observável aprovado. Falta definir `F`. Horário da consulta, última feição
recebida e ano mais recente do catálogo não comprovam fechamento.

### Como verificar cobertura antes de classificar

1. Dividir o polígono por bioma, fisionomia e máscara do produto pertinente,
   respeitando furos e todos os componentes. Documentar área fora da máscara,
   sem observação, coberta e em conflito. Medir a união das máscaras de
   **observação válida** por intervalo, separadamente dos eventos. Não usar
   como máscara o envelope WFS nem a distribuição das detecções.
2. Para cada parte e intervalo, registrar fonte exigida, edição, classes,
   unidade mínima e filtro de publicação, cenas úteis, nuvem/sombra,
   qualidade, exclusões e maior lacuna entre observações. Exigir referência
   inicial e confirmação de publicação até `F`. Uma área excluída por
   desmatamento prévio exige a linha de base e a política de reincidência.
3. Vincular cada linha da avaliação aos artefatos e recibos. Conferir edição
   ou congelamento coerente entre páginas, revisões e completude do transporte.
   Tratar mudanças comprovadas durante paginação como D3. Se apenas faltar
   garantia de consistência da edição, manter a cobertura desconhecida.
4. **`unknown`** se faltarem provas ou política aplicável. **`insufficient`**
   se uma lacuna violar o critério aprovado. **`sufficient`** somente se todas
   as partes e todos os intervalos exigidos satisfizerem os critérios registrados.
   Nenhuma fração de cobertura, cadência, margem posicional ou tolerância a
   nuvens foi aprovada. O adaptador atual sempre informa `unknown`.

### Como testar o tempo de uma ocorrência

Em um caso sintético de mudança persistente, seja `L` o último dia com
estado anterior verificado e `U` o primeiro com mudança confirmada, no mesmo
recorte e para a mesma classe. Com observações comparáveis e incerteza
controlada, a janela possível é `(L,U]`. Com dias inteiros e corte ao fim de
31/12/2020, uma cena de 02/01/2021 isolada permite uma mudança anterior.
Com estado ainda intacto ao fim de 01/01/2021, a janela ficaria toda após o
corte. Uma imagem durante o dia do corte não certifica seu estado no fim
daquele dia. Para `U ≤ C`, a alteração já visível pode fornecer limite
superior apenas para a área efetivamente confirmada. A inferência permanece
pendente por classe. Não concluir sobre outras partes ou novos episódios.

O modelo hoje guarda uma observação por evento. Não implementa pareamento
de cenas nem intervalos arbitrários de ocorrência. Nos testes, datas mensais
e anuais de **ocorrência sintética** delimitam todo o mês ou ano civil.
`year` de P nunca recebe esse tratamento.

### Casos controlados e critérios de aceite

A referência vem da construção dos polígonos e dos estados declarados.
Resultados conclusivos abaixo pertencem apenas à injeção explícita de
`evaluateDecisionProposal`. A API padrão continua em `INCONCLUSIVE`
para execuções ambientais concluídas.

| Caso     | Construção e referência independente da decisão                                                                                            | Esperado no ensaio                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| C01 / A  | Retângulos disjuntos, universo sintético completo                                                                                          | `PASS`, zero medido                                                                                                                      |
| C02 / B  | Interseção total com ocorrência anterior ou no dia do corte                                                                                | `PASS`                                                                                                                                   |
| C03 / C  | Interseção total com ocorrência no dia seguinte, sem pendências                                                                            | `FAIL`                                                                                                                                   |
| C04 / D2 | Data ausente, mês/ano cruzando o corte, só observação posterior ou ano PRODES. Também misturar ocorrência posterior com observação ambígua | `INCONCLUSIVE` mesmo havendo um candidato a `FAIL`                                                                                       |
| C05 / D1 | Resposta vazia sem cobertura demonstrada ou segunda fonte desconhecida/insuficiente com ocorrência posterior na primeira                   | `INCONCLUSIVE`                                                                                                                           |
| C06      | Laço autointersectante em evento ou no imóvel                                                                                              | Evento gera problema sem medição e `INCONCLUSIVE`. Imóvel gera HTTP 400 antes de consultar a fonte                                       |
| C07      | Retângulos com aresta comum, contato pontual, evento dentro de furo. Variação com faixa estreita                                           | Contato sem área mede zero. Aresta com cobertura sintética suficiente permite `PASS` na proposta. A faixa positiva é sensível à precisão |
| C08 / D3 | Uma das fontes falha ou falta uma página                                                                                                   | HTTP 503, sem parecer parcial                                                                                                            |

Ver [casos A–D em PostGIS](../../apps/api/src/decision-proposal.integration.test.ts),
[orquestração e múltiplas fontes](../../packages/environmental-oracle/src/validation/validate-environmental-origin.test.ts),
[calendário e ordem dos eventos](../../packages/environmental-oracle/src/validation/decision-rule.test.ts),
[geometria](../../packages/database/src/postgis-geometry-repository.integration.test.ts),
[WFS](../../packages/environmental-oracle/src/sources/terrabrasilis.source.test.ts)
e [histórico e reclassificação](../../apps/api/src/validation-persistence.integration.test.ts).
Também se verificou por simetria uma área de dois componentes congruentes,
um inteiramente contido no evento e o outro disjunto, com percentual esperado de 50%.
A comparação com outra projeção no mesmo PostGIS é um ensaio de sensibilidade.

## Matriz para Gabriel

**Todas as linhas estão pendentes.** Os códigos de evidência remetem às fontes
acima. As recomendações delimitam hipóteses para revisão, sem alterar a regra
executável. A aceitação de uma linha não resolve as demais.

| ID  | Decisão a registrar                    | Recomendação e fundamento                                                                                                                        | Condição ainda necessária                                                                                                                           |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Pergunta, unidade e vigência           | Triagem de supressão primária por polígono em `(C,F]`, sem afirmar origem de lote ou regularidade. T, U                                          | Escolher imóvel ou talhão produtivo, região, evento-alvo, períodos e redação do parecer                                                             |
| 02  | Produtos obrigatórios e complementares | PRODES como candidato a inventário, DETER como alerta. Separar floresta, não floresta, Cerrado, Pantanal e transições. P, D, B                   | Aprovar mapa por bioma, fisionomia e período, incluindo tratamento de parcelas fora de domínio                                                      |
| 03  | Classes e conflitos                    | Mapear códigos por edição. Manter alertas, resíduos e revisões conflitantes sob revisão. M, R, C04                                               | Lista de inclusão/exclusão e critério de confirmação. Definir o efeito de degradação, fogo, mineração e reclassificação                             |
| 04  | Cobertura mínima e publicação          | Exigir a verificação por parcela e período acima. D, M, L, T, C05                                                                                | Evidência de máscaras, intervalos, nuvens, lacunas admissíveis, fechamento e revisão coerente                                                       |
| 05  | Data, calendário e linha de base       | Dia UTC inclusivo para o período anterior. Usar intervalos confirmados e avaliar as quatro camadas de U apenas para 31/12/2020. P, D, R, C02–C04 | Aceitar ou rejeitar a inferência de limite superior por classe, definir a prova do limite inferior e como conciliar `def_prodes`                    |
| 06  | CRS, validade e borda                  | Manter o método experimental documentado, área zero para toque exato e reparo desabilitado. G, C06–C07                                           | Definir extensão admissível, projeção, densificação, deslocamento, tolerância numérica e casos para revisão manual                                  |
| 07  | Limiar e incerteza                     | Separar unidade mínima do produto de limiar do recorte e percentual. Nenhum valor científico proposto sem calibração. P, D, G                    | Referência independente para selecionar limiar, igualdade e faixa de incerteza. Se o resultado mudar sob perturbação plausível, manter inconclusivo |
| 08  | Duplicidade, máscaras e agregação      | Manter medidas por evento e agregados nulos. B, R, U, sobreposição observada                                                                     | Aprovar identidade de episódio, revisão prevalente, união espacial por classe/período e política de reincidência                                    |
| 09  | Precedência e erro                     | D3 interrompe a execução. D1, D2 e análise incompleta bloqueiam ambos os resultados conclusivos. C01–C08                                         | Decidir se evidência posterior confirmada pode prevalecer sobre lacunas não relacionadas. Até lá, incerteza prevalece                               |
| 10  | Validação e ativação                   | Congelar amostra estratificada, rótulos independentes e tolerâncias antes da avaliação. G, P03                                                   | Aprovar protocolo, revisar divergências e registrar revisão de código e testes de produção separadamente                                            |

Para cada ID, registrar no [registro de aprovação](../methodology/JADE-ENV-0.1.md#researcher-approval-record)
decisão, justificativa, pessoa responsável, data, recorte e restrições,
versão da metodologia e referência verificável. Uma alteração posterior de
código deve citar o aceite, cobrir limites e regressões e passar por revisão.
Sem esse registro, preservar o DRAFT.
