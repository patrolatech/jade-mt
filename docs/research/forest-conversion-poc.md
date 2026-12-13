# Reconstrução histórica da conversão florestal em Mato Grosso

**Experimento exploratório v1 · 12/12/2026 · JADE-ENV-0.2 em DRAFT**

**Resposta curta.** Foi possível localizar mudanças candidatas na mesma posição. Em **H03**, em Sinop, e **H08**, no recorte norte, cinco e oito pontos, respectivamente, reuniram quatro indícios. Havia incremento PRODES com reporte posterior a 2020, floresta no JRC 2020, classe florestal MapBiomas ainda depois de 2020 seguida de pastagem e nenhum registro da máscara histórica do Marco UE no ponto. Esses 13 pontos são alvos de revisão. Nenhum deles comprova por si a condição jurídica de floresta, a finalidade agrícola, o instante da conversão ou a origem de uma commodity.

Para **localizar** candidatos no fluxo atual, a adição mínima útil observada foi a série anual do MapBiomas sobre as feições já adquiridas. Para **defender a prioridade de investigação**, recomendo C4, com a verificação do Marco UE e uma segunda representação da condição florestal pelo JRC. C5 acrescentou observações datadas, sem resolver sozinha a natureza das transições. Não se demonstrou uma combinação suficiente para emitir PASS ou FAIL. A API segue em 0.1 com resultado padrão `INCONCLUSIVE`.

[Casos e código](../../packages/environmental-oracle/experiments/forest-conversion/) · [Geometrias](../../packages/environmental-oracle/experiments/forest-conversion/v1/regions.geojson) · [99 trajetórias](../../packages/environmental-oracle/experiments/forest-conversion/v1/points.csv) · [55 comparações](../../packages/environmental-oracle/experiments/forest-conversion/v1/stages.csv) · [Pares PRODES–Marco](../../packages/environmental-oracle/experiments/forest-conversion/v1/prodes-marco.csv) · [77 observações datadas](../../packages/environmental-oracle/experiments/forest-conversion/v1/scenes.csv)

![Grades de floresta do JRC, incidência no Marco UE e observações anuais dos mesmos nove pontos por recorte](../../packages/environmental-oracle/experiments/forest-conversion/v1/trajectory.svg)

A figura mostra 2018–2025 para legibilidade. Cada quadrado de 3 × 3 representa amostras pontuais do MapBiomas. Os quadrados de 12 × 12 do JRC mostram pixels contíguos. A coluna final indica o padrão de busca definido nesta experiência. Zero não significa ausência de desmatamento ou dispensa de revisão.

## 1. Amostra e unidade experimental

Reutilizei o [piloto ambiental](environmental-dataset-v1.md) e seu inventário de capturas. R01 e R03 abrangem recortes na Amazônia de MT. R01b repete a área de R01. R02 reproduz erro 503 por CRS ausente em páginas vazias e não serve de controle negativo. H01–H11 **neste estudo** são janelas novas dentro das duas capturas válidas. Usar o prefixo do experimento ao cruzar inventários, pois o piloto já usa H01 para um pacote indisponível.

1. Reapliquei o adaptador TerraBrasilis 0.4 aos bytes arquivados, conferindo SHA-256, requisições e número de eventos. As páginas são das consultas originais às áreas maiores. Não fiz 11 novas consultas WFS nem reutilizei um resultado vazio inválido.
2. Examinei todos os incrementos com `year > 2020` nas duas capturas. Depois explorei [24 centros](../../packages/environmental-oracle/experiments/forest-conversion/screen.mjs) com o WLTS, incluindo dois pontos de contraste e pontos internos obtidos por `ST_PointOnSurface` da feição recortada. Escolhi deliberadamente [11 casos](../../packages/environmental-oracle/experiments/forest-conversion/cases.json) para representar trajetórias variadas. Essa escolha viu os dados e introduz viés de seleção.
3. Cada janela de 0,001° por lado, alinhada à grade nativa JRC, mede aproximadamente 1,2 ha. Amostrei o centro escolhido e oito vizinhos com deslocamento de 1/3000° por eixo, cerca de 36–37 m, nas mesmas coordenadas todos os anos. O espaçamento busca diversificar pixels de 30 m e não comprova independência. O índice 4 é o centro, 0 o noroeste e 8 o sudeste. As dimensões são escolhas de amostragem, sem tolerância ambiental implícita.
4. Não há comprovação de imóvel, talhão produtivo, colheita, trânsito de animais ou lote. O campo de contexto `soy` do piloto não estabelece cultura. As janelas têm coordenadas reais, mas limites construídos. O estudo não estima prevalência estadual, nem avalia adequação ao Cerrado e ao Pantanal.

## 2. O que foi adquirido e como foi medido

### C1 e C2 · Sinais vetoriais e referência histórica

Os [perfis WFS](environmental-sources-v01.md) continuam delimitando o alcance do PRODES e DETER. Mantive bases temporais, IDs, atributos, camada, posição e hash de página. Para selecionar sinais posteriores, usei o ano de reporte PRODES ou a data de observação DETER. Não converti esses campos em ocorrência. Na consulta completa, uma feição inválida tem diagnóstico e área ausente. Nos casos pequenos, uma geometria inválida com envelope candidato permanece como pendência sem forçar interseção.

A [nota do INPE, §§3–5](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/10/NOTA_TECNICA-Mapeamento-do-INPE-para-Marco-da-Uniao-Europeia.pdf) descreve uma referência nacional por bioma para supressões visíveis até 31/12/2020. Usa Sentinel-2 a 10 m, apoio Sentinel-1 e imagens Landsat históricas, com unidade de mapeamento de 0,5 ha e ajustes menores. Sobreposições com edições posteriores do PRODES são preservadas. O [catálogo de downloads](https://terrabrasilis.dpi.inpe.br/business/api/v1/download/all) do [TerraBrasilis](https://terrabrasilis.dpi.inpe.br/downloads/) forneceu o [GeoPackage amazônico v20261119](https://terrabrasilis.dpi.inpe.br/download/dataset/amz-prodes/vector/marco_biome_amazonia_v20261119.gpkg.zip). O ZIP de 1.192.105.461 bytes foi obtido sem credenciais em 75,752 s. A resposta a Range foi 206, mas o conteúdo comprimido requer extração. Não identifiquei camada equivalente no GetCapabilities WFS do piloto.

O arquivo extraído contém **oito** tabelas espaciais em EPSG:4674. As quatro funções da nota aparecem em duas famílias. Há acumulados de 2007 e 2000 (esta última em não floresta), incrementos anuais, resíduos e complemento `marco_eu_deforestation`, com sufixos `_biome` e `_nf_biome` conforme a tabela. Validei o cabeçalho GeoPackage, consultei os índices RTree por envelope transformado, li WKB e usei `ST_Transform` para 4326 em tabelas temporárias PostGIS. As quatro tabelas com `_nf_biome` não retornaram candidatos para esses dois envelopes. Houve 397 e 384 feições da máscara com área positiva em R01 e R03, das quais 355 e 283 com classe m2020.

| Recorte | PRODES com reporte 2021 em diante | Inválidas | Válidas | Com sobreposição positiva em m2020 e ao menos um def_prodes correspondente | Com alguma camada histórica |
| ------- | --------------------------------: | --------: | ------: | -------------------------------------------------------------------------: | --------------------------: |
| R01     |                                12 |         3 |       9 |                                                                          8 |                           8 |
| R03     |                                18 |         4 |      14 |                                                                         10 |                          11 |
| Total   |                                30 |         7 |      23 |                                                                         18 |                          19 |

Cada contagem é de feições PRODES distintas por recorte. A última coluna inclui acumulados e resíduos. Não somei áreas sobrepostas. Há inclusive pares muito pequenos e, em dois eventos de R03, também coincidência com etiqueta de ano diferente. A tabela de pares contém uma linha por cruzamento, ou uma linha sem cruzamento quando aplicável. A área do incremento se repete e não deve ser somada.

**Exemplo de revisão efetiva.** Em R01, o incremento `cfa877b7-1740-4b92-a577-18e0ee228666`, d2024, mede 295.047,82 m² dentro da janela do piloto. Uma única feição m2020, fid 1163669, com `def_prodes=d2024`, incide em 285.107,56 m². H04 está nessa coincidência. Atribuir a supressão a 2024 pelo código anual perderia o registro de supressão anterior do INPE. Também seria incorreto encerrar o caso pelo Marco. MapBiomas e JRC sugerem condição florestal no corte. Revisar a edição, a máscara, a cobertura de copa, o histórico de degradação e possível regeneração na mesma mancha.

### C3 · Floresta em 2020

Li as quadrículas [JRC GFC2020 v4](https://forobs.jrc.ec.europa.eu/GFC/v4) de [distribuição analítica](https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/FOREST/GFC2020/LATEST/tiles/) S10_W60 e N0_W60. Usei intervalos de bytes HTTP de GeoTIFFs BigTIFF com compressão LZW. A imagem RGB de WMS não participa. A distribuição está em diretório mutável. Os recibos fixam caminho, intervalo, tamanho total, ETag, data e hash dos bytes utilizados. As tentativas lentas de download integral por outra rota foram interrompidas e excluídas da análise.

[O JRC combina informações de cobertura, altura e uso](https://forest-observatory.ec.europa.eu/forest), com tratamento de formações temporariamente sem árvores e exclusões agrícolas. O produto mundial representa o estado de referência em 2020. A distribuição consultada anuncia relatório técnico específico de v4 ainda previsto. Não adotei a acurácia de outra edição como medida local.

Verificados nos arquivos, 120.000 × 120.000 células por quadrícula, uma banda de 8 bits, área de pixel, EPSG:4326, passo 1/12.000° em cada eixo, resolução nominal de 10 m. Na [simbologia oficial v4](https://forobs.jrc.ec.europa.eu/GFC/download?version=v4&type=symbology&output=qgis), 0 indica não floresta e 1 floresta. Não havia etiqueta GDAL NoData. Só observei 0 e 1 nos recortes. Não tratei 0 como ausência de dado. Não transferir esta convenção para outro produto.

Preservei matrizes de 2.520 × 2.520 e 1.320 × 1.320 com metadados espaciais e margens de 60 células. Para cada janela, examinei a componente do pixel central conectada pelos lados em **120 × 120** células. Em H03 e H08 havia 4.925 e 6.498 células conectadas, respectivamente. Ambas alcançaram a borda, de modo que a extensão foi truncada. Essa verificação evita tomar um único pixel como evidência suficiente. Não mede altura, potencial de crescimento ou uso predominante, e a grade angular não autoriza multiplicar a contagem por 100 m².

### C4 · Uso por ponto fixo

A [Coleção 11 do MapBiomas Brasil](https://brasil.mapbiomas.org/iniciativas-e-produtos/cobertura-e-uso-da-terra/cobertura-30m/cobertura/) oferece histórico Landsat anual de 30 m, 1985–2025. O link de GeoTIFF nacional de 2025 retornou HTTP 403. A [documentação do WLTS](https://data.inpe.br/docs/wlts/) exemplifica v10, que respondeu 404. O [catálogo ativo do INPE](https://data.inpe.br/bdc/wlts/v1/list_collections) ofereceu `mapbiomas-v11`, consultada sem token. A rota de metadados de coleção testada retornou 404. A API identificou coleção e classe anual, sem informar no retorno a revisão interna do asset, a confiança por pixel ou a grade original. Não se presume equivalência bit a bit com a versão distribuída pelo Earth Engine.

Foram recuperados **4.058 rótulos para 4.059 combinações ponto-ano**. A posição 3 de H02 não retornou 2024. Mantive a lacuna no CSV. Não se sabe se decorre de NoData do raster ou da entrega do serviço. Conservar a ausência sem interpolação. O [dicionário da coleção](https://brasil.mapbiomas.org/wp-content/uploads/sites/3/2026/08/CodigosDeLegenda_LegendCodes_MapBiomas_Brazil_Collection11_PDF.pdf) orienta a interpretação. O serviço fornece nomes, não códigos numéricos nessa resposta.

O [rastreamento experimental](../../packages/environmental-oracle/src/validation/trajectory-evidence.ts) procura, por ponto, sequência de classe florestal seguida de classe explicitamente agrícola ou pastagem, registrando o último mapa florestal e o primeiro agropecuário. Mosaico de usos, mineração, área urbana, outras áreas não vegetadas e vegetação natural não florestal não confirmam agricultura. Formação florestal e floresta alagável são candidatas. A lista de classes é restrita a esta experiência. Classes ausentes ou desconhecidas não são prova negativa. Em H02, ponto 8, há retorno à etiqueta florestal em 2004 após lavoura, seguido de nova lavoura em 2006. Isso motiva conferir regeneração e oscilação classificatória.

### C5 · Observações datadas

Consultei [Earth Search STAC](https://earth-search.aws.element84.com/v1) e os [Sentinel-2 L2A COG públicos](https://registry.opendata.aws/sentinel-2-l2a-cogs/). Para cada centro e julho de 2020 a 2026 filtrei cenas com grade compatível em EPSG:32721. Ordenei por menor porcentagem de NoData da cena, depois nuvens, depois ID. A comparação em julho reduz variação de época entre anos e pode ocultar ciclos agrícolas. Não escolhi cenas por concordarem com o MapBiomas.

Obtive 77 observações centro-ano em 19 cenas distintas. Guardei os recortes de 13 × 13 pixels de B04 e B08 a 10 m e 7 × 7 da [classificação SCL](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/S2L2A.html) a 20 m, transformações, janelas, datas e baseline. Os valores de banda são números digitais originais. Não comparei amplitudes como refletância entre baselines. Na [legenda SCL](https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-2/scene-classification/), 4 indica vegetação, 5 superfície não vegetada. O classificador de cena agrupa pasto, cultura verde e floresta na mesma categoria possível. Essas imagens servem para revisar mudanças espectrais e qualidade. Não substituem uma interpretação multissazonal.

## 3. Resultados por região

Todos os casos foram executados de C1 até C5. A coluna central representa o ponto índice 4. A barra em “JRC” conta células florestais entre 144. As sequências SCL mostram julho de 2020 a 2026 em ordem. Tempo e MB decimais são cumulativos de C5 no primeiro replay local. [A tabela por etapa inclui os dois replays](../../packages/environmental-oracle/experiments/forest-conversion/v1/stages.csv).

| Caso e área em m² | C1 e C2 no recorte                                     |     JRC | Antes e depois no centro MapBiomas                                 | SCL     | Leitura e limite                                                                    |     ms / MB |
| ----------------- | ------------------------------------------------------ | ------: | ------------------------------------------------------------------ | ------- | ----------------------------------------------------------------------------------- | ----------: |
| H01 · 12.048      | Sem feição WFS, acumulado d2007                        |   0/144 | Soja em 2002 e novamente de 2013 a 2025                            | 5555555 | Agricultura anterior plausível. Superfície sem vegetação em julho não refuta safra. | 836 / 1.228 |
| H02 · 12.053      | Sem feição WFS, acumulado d2007                        | 120/144 | Formação florestal 1985–2025 no centro                             | 4444444 | Dado histórico discordante e uma lacuna vizinha. Investigar regeneração e borda.    | 662 / 1.228 |
| H03 · 12.050      | PRODES d2022 e DETER de 09/04/2022, sem Marco          |  57/144 | Floresta até 2021, mosaico em 2022, pastagem desde 2023            | 4455555 | Padrão conjunto em 5/9. Heterogeneidade anterior na mesma janela.                   | 670 / 1.229 |
| H04 · 12.050      | PRODES d2024, vários DETER, m2020 cobrindo os 9 pontos | 144/144 | Floresta até 2023, mosaico em 2024, pastagem em 2025               | 4444445 | Conflito temporal nos nove pontos. Investigar perda, retorno e nova mudança.        | 656 / 1.229 |
| H05 · 12.056      | PRODES d2021, DETER, d2007 e m2020                     |   0/144 | Mosaico em 2018, pastagem desde 2019                               | 4445444 | Sinal posterior compatível com uso anterior. Rever cronologia.                      | 608 / 1.225 |
| H06 · 12.052      | DETER de 29/03/2026, sem Marco nem PRODES no recorte   | 144/144 | Floresta até 2025                                                  | 4444445 | Último ano MapBiomas não alcança o aviso. SCL de 2026 não prova destino.            | 633 / 1.229 |
| H07 · 12.132      | PRODES d2021, sem Marco                                | 144/144 | Floresta em 2020, pastagem desde 2021                              | 4444444 | Par anual atravessa o corte. Falta floresta comprovada já após C.                   | 731 / 1.227 |
| H08 · 12.130      | PRODES d2022, sem Marco                                | 120/144 | Floresta até 2021, pastagem desde 2022                             | 4445444 | Padrão conjunto em 8/9. Vegetação em 2022 também é compatível com pasto.            | 691 / 1.227 |
| H09 · 12.131      | DETER mineração, m2020 em 1 ponto                      | 144/144 | Floresta em 2020, outras áreas não vegetadas desde 2021            | 4544444 | Mudança sem evidência suficiente de agricultura. Há mineração em ponto vizinho.     | 681 / 1.227 |
| H10 · 12.051      | PRODES d2021 e DETER, sem Marco                        |   0/144 | Floresta até 2020, área não vegetada em 2021–22, urbana desde 2023 | 4555555 | Hipótese urbana, com discordância sobre o estado inicial.                           | 664 / 1.229 |
| H11 · 12.055      | DETER corte seletivo geométrico, sem Marco             | 144/144 | Formação florestal até 2025                                        | 4444444 | Alerta de exploração sem prova de uso agrícola.                                     | 604 / 1.224 |

### O que significa um intervalo neste ensaio

Em H03, o intervalo **entre rótulos anuais** de interesse no centro vai de 2021 a 2023. Em H08, de 2021 a 2022. Em H03 a SCL central passou de vegetada em 20/07/2021 a não vegetada em 30/07/2022. Essa dupla delimita observações espectrais. Em H08 a SCL ainda indicava vegetação em 30/07/2022, quando o mapa anual já indicava pastagem. Logo a última classe “vegetada” não é uma data de floresta intacta.

Os campos `lastForestMap` e `firstFarmMap` indicam anos de busca para uma mudança candidata. Para os 11 casos, **limites inferior e superior defensáveis da ocorrência ficaram nulos**. Uma classe anual pode resultar de composições e filtros, e as cenas analisadas não demonstram simultaneamente floresta anterior e implantação agrícola. A área reportada é da janela ou da interseção por feição, nunca área confirmada de conversão. Exemplos de incidência parcial são 11.252 m² do incremento em H05 e 9.145 m² do alerta de mineração em H09. Não multipliquei fração de pontos por hectares.

## 4. Ganho incremental e combinação mínima

| Etapa               | Evidência acrescentada e pergunta respondida                                                                      | O que continua aberto e dificuldade técnica                                                                                       | Mediana adicional / acumulada em ms |                              Volume adicional na amostra |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------: | -------------------------------------------------------: |
| C1 · PRODES + DETER | Localização, rótulo, observação e incidência individual. Nove janelas com sinal posterior.                        | Ocorrência, estado anterior e destino. Integração existente.                                                                      |                       6,931 / 6,931 |                                   327.793 B reutilizados |
| C2 · + Marco UE     | Sinais sobre referência de supressão anterior em H04 e H05. Contraste histórico em H01, H02 e H09.                | Máscara dependente de PRODES, geometrias grandes, oito tabelas e transformação de CRS.                                            |                   119,161 / 130,565 |                                   1.192.105.461 B no ZIP |
| C3 · + JRC          | Distribuição de floresta candidata e continuidade além do recorte. Sinal histórico discordante em H02, H04 e H09. | Formação real, altura, uso e regeneração. Leitura parcial de BigTIFF e alinhamento.                                               |                     6,083 / 137,868 |                             14.680.077 B em 13 respostas |
| C4 · + MapBiomas    | Localização de mudanças para uso agropecuário nos pontos fixos e divergências com JRC em H03, H08 e H10.          | Sem dia da alteração, sem mapa anual de 2026, lacuna em H02. Consulta pontual simples, sem cobertura integral.                    |                     3,827 / 141,696 |                                537.064 B em 99 respostas |
| C5 · + Sentinel-2   | Data, cena e observação local. H06 muda de classe SCL após o aviso. H07 permanece vegetada.                       | Sazonalidade, uso misto, observações anuais espaçadas e transformação para UTM. Maior custo de leitura de blocos e descompressão. |                   522,576 / 664,189 | 5.142.790 B STAC e 177.366.382 B em 206 respostas raster |

Medições com `performance.now()` no primeiro replay offline. As medianas das somas diferem das somas de medianas. São custos marginais sequenciais de leitura e análise com dados locais e processo aquecido, sem estimativa de desempenho em produção. Fora do cronômetro por janela ficaram download, descompactação, verificação integral, pré-recorte JRC, preparação compartilhada PostGIS e emissão dos arquivos. Na execução A, a carga compartilhada levou 58,0 ms nas páginas WFS e 506,9 ms nos registros do Marco. O recorte JRC foi reproduzido separadamente em cerca de 2,57 e 1,35 s. Os 332 recibos do estudo registram tamanho e latência de cada nova requisição usada, inclusive faixas potencialmente sobrepostas. A soma do tempo de resposta não é tempo de parede.

O volume analítico total de entrada foi **1.390.159.567 bytes**, contando o ZIP uma vez, as quatro páginas WFS e cada corpo de resposta utilizado uma vez. Exclui sondagens, metadados auxiliares, triagem preliminar descartada, cópias descomprimidas e saídas. O CSV atribui a cada caso o custo de uma aquisição isolada com o respectivo pacote compartilhado. Somar os volumes das 11 linhas duplicaria insumos.

### Contraste sobre os mesmos pontos

Apliquei filtros descritivos aos 99 registros já adquiridos, mantendo ambas as fontes obrigatórias funcionais. Não simulei sucesso quando uma delas falhou.

| Pergunta sobre os pontos                                                                                                            | Quantidade |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------: |
| Têm PRODES com ano posterior e transição de rótulo florestal para agropecuário com primeiro rótulo agropecuário posterior ao corte? |         36 |
| Entre esses, o último mapa florestal antes da transição é de 2021 ou posterior?                                                     |         24 |
| Entre os 24, quantos não coincidem com a máscara histórica?                                                                         |         15 |
| Entre os mesmos 24, quantos coincidem com floresta no JRC?                                                                          |         22 |
| Quantos satisfazem simultaneamente os dois critérios espaciais anteriores?                                                          |         13 |

O predicado conjunto separa pontos para investigação dirigida. Os nove de H04 exigem revisão do conflito, não descarte. A diferença de nove pontos em H07 é temporal. O JRC distingue ainda dois pontos entre os 15 restantes. A sequência C1–C5 e esse contraste posterior à seleção não provam minimalidade universal. Dentro desse desenho, C1 mais uso anual localiza a hipótese. **C4 é a menor das cinco configurações executadas que permite também questionar o ano PRODES, examinar o contexto florestal e identificar o uso subsequente.** C5 vale principalmente para agendar e orientar a revisão de cenas. Uma conclusão requer observação anterior e posterior interpretadas, cobertura e prova produtiva adicionais.

PRODES e Marco compartilham insumos e revisões. O Marco usa Sentinel, que também pode alimentar monitoramento posterior. Uso anual MapBiomas e edições PRODES compartilham a família Landsat. JRC integra diversas camadas, sem independência local demonstrada. As nove posições de uma janela são correlacionadas. Não houve votação, taxa de erro ou estimativa de acurácia ambiental.

## 5. Ajustes propostos à JADE-ENV-0.2

**Evidência adversa.** Recomendo ao pesquisador avaliar precedência assimétrica. Uma conversão comprovada, inequivocamente incidente em unidade vinculada, basta para responder à pergunta existencial dessa unidade, mesmo com uma lacuna independente em outra parte. A lacuna deve permanecer visível. Se a dúvida afeta justamente a identidade, data, formação anterior ou extensão do fato alegado, a prova positiva continua incompleta. A negativa requer observabilidade suficiente da unidade inteira. Falha operacional de fonte obrigatória continua D3, sem parecer parcial. Não implementamos essa alteração decisória.

**Janela.** Manter três referências separadas. A produção documentada delimitaria F para a origem e permanência. O último período anual disponível do MapBiomas é 2025, usado como horizonte comparativo do experimento. A execução em dezembro de 2026 permite conhecer avisos e cenas posteriores. H06 ilustra esse descompasso. Se um alerta chega após a colheita ou saída do animal, investigar se o intervalo possível retroage à permanência. Uma mudança demonstrada apenas depois da saída deve gerar novo achado com revisão do vínculo e dos reflexos, sem FAIL retroativo automático. Se o intervalo cruza F, preservar a incerteza. Essas são propostas a aprovar, sem equiparar 31/12/2025 ao fim da produção.

**Separação das saídas.** A função [qualifySignal](../../packages/environmental-oracle/src/validation/trajectory-evidence.ts) chama [assessConversionCandidate](../../packages/environmental-oracle/src/validation/conversion-evidence.ts) apenas para o sinal observado. A interseção confirma incidência geométrica do sinal e não de uma conversão adjudicada. Floresta jurídica e conversão agrícola permanecem desconhecidas. O resultado local é `unresolved`, a unidade experimental fica `INCONCLUSIVE`, cobertura `unknown` e lote `null`. Não há novo status na API. A [proposta 0.2](../methodology/JADE-ENV-0.2-proposal.md) continua pendente de revisão.

Automatizar consultas, integridade, recortes, classes, associação por posição, conflitos e intervalos entre mapas. Reservar aos especialistas a interpretação de fisionomia, uso predominante, pastagem natural ou implantada, regeneração, discordâncias, correção posicional e suficiência. Priorizar H03 e H08 para imagens independentes e histórico de manejo e H04 para revisão de divergência. Incluir H02 sem alerta para estudar omissões. Seguir o [protocolo de referência independente](environmental-validation-protocol.md) antes de avaliar erros.

## 6. Arquitetura, evidência e reprodução

A extensão fica em [experiments/forest-conversion](../../packages/environmental-oracle/experiments/forest-conversion/). O adaptador vetorial, validação de geometria, pool PostGIS, hash de bytes e predicado de conversão são reutilizados. As séries permanecem observações pontuais e grades com semântica própria. Não forcei um pixel a ser `EnvironmentalEvent`. O código usa `node:sqlite` em modo leitura para o GeoPackage e `geotiff@2.1.3` como dependência de desenvolvimento do pacote ambiental. A biblioteca permite leitura de faixas em Node e replay dos mesmos bytes. GDAL seria adequado para processamento em lote e reprojeção de grades inteiras, mas não estava instalado. PostGIS Raster exigiria infraestrutura de ingestão de blocos para um ensaio de janelas pequenas. As tabelas espaciais são temporárias, sem novas migrations, serviço, endpoint ou alteração do contrato.

Os [digests de entrada](../../packages/environmental-oracle/experiments/forest-conversion/v1/inputs.sha256) identificam 676 arquivos locais do ensaio. Os recibos em `http/` distinguem endereço, Range, instante, ETag, tamanho, status, tempo e SHA-256 dos bytes antes de decodificar. Cada resposta raster deve retornar 206, tamanho e intervalo corretos e identidade de versão coerente. O código falha se faltar um objeto no replay. `jrc/*.bin` preserva grades derivadas com transformação em JSON. Cada H contém geometria, observações, áreas individuais, classes, ocorrências ausentes, conflitos e sete recortes multibanda. As origens completas ficam fora do Git em `.data/`. Os arquivos de referência e sondagens têm inventário auxiliar local `metadata.sha256`. Não alterar hashes de aquisições passadas.

### Reproduzir com o acervo local

Requer Node 24, pnpm do projeto, PostGIS local descartável com extensão espacial ativa e `DATABASE_URL` exportada para esse banco. Não usar banco de produção. Rodar da raiz em um checkout que contenha as mudanças locais e o piloto. Primeiro conferir o acervo. O runner v1 exige o inventário original do piloto em `.data/research/dataset-env-v1/`.

```sh
p=packages/environmental-oracle/experiments/forest-conversion
d=.data/research/forest-conversion/v1
pnpm install --frozen-lockfile
pnpm build:packages
shasum -a 256 -c "$p/SHA256SUMS"
node packages/environmental-oracle/experiments/run.mjs verify
shasum -a 256 -c "$p/v1/inputs.sha256"
node --test "$p/spatial.test.mjs"
pnpm exec vitest run packages/environmental-oracle/src/validation
node "$p/inspect.mjs"
node "$p/jrc.mjs"
node "$p/collect.mjs"
node "$p/images.mjs"
node "$p/study.mjs"
node "$p/study.mjs"
```

Cada execução imprime novo diretório em `runs/`. Passar os dois caminhos impressos ao comparador. Para conferir as execuções de referência deste estudo:

```sh
node "$p/summarize.mjs" "$d/runs/study-pVL7YB" "$d/runs/study-2dp66a"
checks="$PWD/$p/v1/replay.sha256"
(cd "$d/runs/study-pVL7YB" && shasum -a 256 -c "$checks")
```

O comparador exige igualdade dos 11 dossiês, do resumo e dos recibos e grava nova pasta `comparison-*`. Tempos e datas da execução ficam separados. A comparação de referência foi `comparison-FzuiUf`. Os ensaios de depuração em `development/` não entram nas tabelas. Um primeiro processamento recebeu índices SQL como texto e perdeu vínculos pontuais. Corrigi a conversão para inteiro e adicionei verificações de intervalo e de incidência do centro antes das duas rodadas finais.

### Nova aquisição com piloto disponível

Apenas em cópia separada, com diretório novo. O acervo WFS v1 não é público no Git e uma nova consulta ao vivo não o substitui. O ZIP e o GeoPackage são fixados por digest. Se a edição tiver mudado, registrar nova versão do estudo. A leitura da rede pelos módulos experimentais ocorre somente com `--acquire` para insumos faltantes. As fontes podem mudar ou negar acesso.

```sh
mkdir -p "$d"
set -e
curl -fL --retry 2 --output "$d/marco.zip" https://terrabrasilis.dpi.inpe.br/download/dataset/amz-prodes/vector/marco_biome_amazonia_v20261119.gpkg.zip
echo "f030ec1f98c1bd3a0a3fe77312ee38e60de1772035e557f7c180d4d25740de6e  $d/marco.zip" | shasum -a 256 -c -
unzip -n "$d/marco.zip" -d "$d"
node "$p/inspect.mjs"
node "$p/jrc.mjs" --acquire
node "$p/screen.mjs" --acquire
node "$p/collect.mjs" --acquire
node "$p/images.mjs" --acquire
node "$p/study.mjs"
```

Não usar o inventário antigo como se certificasse essa nova coleta. Mesmo com pixels iguais, novos horários e recibos mudam os compromissos. O catálogo de metadados, os hashes e a consulta documentam a proveniência, sem garantia de disponibilidade futura.

**Verificação em 12/12/2026.** Node 24.5.0, PostgreSQL 17, PostGIS 3.5.2, GEOS 3.9.0 e PROJ 7.2.1. Passaram 218 testes da suíte unitária, três testes sintéticos adicionais de GeoPackage, posição e alinhamento e 77 testes de integração em banco descartável. O [inventário de replay](../../packages/environmental-oracle/experiments/forest-conversion/v1/replay.sha256) confere os 13 artefatos. A inclusão de GeoTIFF mudou o lockfile do monorepo. Conservei em `.data/research/forest-conversion/v1/pilot-v1-lock.yaml` uma reconstrução validada contra o SHA-256 histórico do piloto. O inventário original continua inalterado. As outras duas diferenças, relativas aos bytes obrigatórios de fonte, já existiam na [revisão anterior](environmental-validation-protocol.md#verificação-técnica-nesta-revisão).

Os produtos INPE seguem os [créditos e termos TerraBrasilis](https://terrabrasilis.dpi.inpe.br/citacoes-e-licenca-de-uso/). Os dados MapBiomas foram consultados via BDC/INPE, [Coleção 11 e termos de atribuição](https://brasil.mapbiomas.org/uso-de-dados/). JRC GFC2020 v4, Bourgoin et al. (2026), [DOI 10.2905/JRC.3KATEH8](https://doi.org/10.2905/JRC.3KATEH8). Contém dados Copernicus Sentinel modificados, 2020–2026, acessados em 12/12/2026 pelo serviço público Earth Search. Conservar créditos e verificar condições de redistribuição de cada produto.

## 7. Texto para a dissertação

Realizou-se um estudo exploratório de reconstrução do uso da terra em onze janelas de Mato Grosso. O delineamento combinou duas capturas vetoriais do piloto JADE-MT com uma referência histórica de supressão, um mapa de floresta para 2020 e séries de uso e cobertura em posições fixas. As observações foram complementadas por imagens Sentinel-2 de julho de 2020 a 2026. A preservação da posição permitiu distinguir mudanças locais de variações de proporções agregadas que poderiam ocorrer em setores diferentes da mesma área.

Dos trinta incrementos PRODES com ano de reporte posterior a 2020, sete apresentaram geometria inválida e não receberam área de interseção. Entre os 23 mensuráveis, 18 apresentaram sobreposição com a camada complementar de supressão de referência até 2020. O resultado evidencia o risco de atribuir a ocorrência ao ano de mapeamento. Nos 99 pontos da amostra intencional, treze posições de duas janelas satisfizeram conjuntamente o padrão de investigação proposto. Em outra janela, a sequência de floresta e pastagem coexistiu com a indicação de supressão anterior, demandando revisão histórica.

A concordância dos artefatos em duas execuções offline demonstrou reprodutibilidade para os insumos preservados. A correlação entre produtos, a seleção dirigida, as limitações de resolução e a ausência de referência independente impedem estimar acurácia. A falta de documentação produtiva impede ainda transferir o achado ao produto comercial. O resultado da experiência é a identificação reproduzível de locais e intervalos para investigação ambiental, mantendo explícitas as condições que impedem uma conclusão.
