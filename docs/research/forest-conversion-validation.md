# Avaliação das inferências de conversão florestal do JADE-MT

**12/12/2026 · avaliação exploratória 1 · referência humana pendente · JADE-ENV-0.2 em DRAFT**

**H03 e H08 são compatíveis com alteração da cobertura depois do corte e posterior uso como pastagem.** A hipótese é mais específica que um alerta de supressão e continua sem confirmação independente. Em H03, imagens ópticas e radar mostram uma mudança persistente entre 2021 e 2022. Em H08, o contraste entre estações impede ler o retorno do verde como recuperação da floresta. **H04 permanece indeterminado.** Há sinais de perturbação antes e depois do corte, com forte coincidência espacial entre produtos que atribuem períodos distintos à supressão.

O exame técnico abaixo conhecia os resultados anteriores. Ele verifica coerência por outras medições e produtos. Não houve acesso a dois intérpretes independentes, vistoria, histórico de manejo ou documentação de produção. Não atribuí rótulos de referência nem calculei acurácia. A PoC descreve áreas de estudo, sem comprovação de vínculo com um produto.

[Congelamento](../../packages/environmental-oracle/experiments/forest-conversion/validation/frozen.txt) · [Código](../../packages/environmental-oracle/experiments/forest-conversion/validation/) · [23 incrementos](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/events.csv) · [101 pares](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/pairs.csv) · [Série multissensor](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/timeseries.csv) · [TerraClass e LAPIG](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/additional-use.csv) · [Ablações](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/ablation.csv) · [Protocolo anterior](environmental-validation-protocol.md)

## 1. Desenho e auditoria

**Objetivo.** Testar se o padrão de busca da [PoC](forest-conversion-poc.md) se sustenta diante de observações adicionais no mesmo lugar, separando estrutura anterior, alteração física, uso posterior e localização temporal. A pergunta regulatória e os critérios gerais estão na [proposta 0.2](../methodology/JADE-ENV-0.2-proposal.md). O presente ensaio avalia hipóteses de sensoriamento remoto.

Antes da comparação, em 12/12/2026 às 23:27:58 UTC, fixei os digests dos inventários da PoC e das execuções originais `study-pVL7YB` e `study-2dp66a`. Conferi 28 componentes do primeiro inventário, 676 arquivos de entrada, 16 referências auxiliares, os 13 artefatos em cada replay e o piloto de origem. A base Git era `0ffdfe2` com alterações locais. Reutilizei o acervo de aproximadamente 3,9 GB. Os novos arquivos ficam em `.data/research/forest-conversion/validation-v1/`. O congelamento local identifica conteúdos e momento registrado na máquina. Não é carimbo de tempo externo.

| Nível                    | Exemplo auditado                                                                                                                                          | O que sustenta                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Medição de processamento | Área via PostGIS, data do arquivo de cena, valores de banda e número de centros utilizáveis                                                               | Resultado reprodutível sob as versões e máscaras declaradas             |
| Classificação da fonte   | m2020, d2024, floresta JRC, pastagem MapBiomas, SCL 4/5, legenda TerraClass                                                                               | Atribuição do produto segundo seu método e sua edição                   |
| Inferência do JADE       | Posição com PRODES posterior, JRC florestal, mapa florestal posterior ao corte seguido de agropecuária e ausência de coincidência com a máscara histórica | Prioridade de investigação em 13 pontos, reproduzida antes das ablações |
| Hipótese por confirmar   | A formação era floresta, foi convertida para finalidade agrícola depois do corte e está vinculada à produção                                              | Exige interpretação independente, qualificação de uso e prova de origem |

Conservei os 11 recortes e 99 posições. H01 e H02 controlam o comportamento sem feições WFS. H05 contrasta uso anterior, H06 uma detecção que ultrapassa o último mapa anual, H07 a passagem pela data de corte, H09 mineração, H10 uso urbano e H11 exploração seletiva. H04 testa conflito. Esses controles não têm rótulo negativo garantido. A seleção original foi dirigida após inspeção dos mapas e não permite inferência para a população de imóveis de MT.

## 2. Evidência adicional e independência

| Produto e aquisição                                                                                                                                                                                                              | Procedimento aplicado                                                                                                                                                                                                                                                                        | Relação com a PoC                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Landsat 8/9 Collection 2 Level-2](https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products) pelo [Planetary Computer](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2) | 220 recortes de 31 × 31 células de 30 m, 20 datas por janela, entre 2015 e 2026. Tier 1, WRS 226/068 e 227/067. Primeira cena por menor cobertura de nuvens declarada na cena, desempate por ID. Junho–agosto de cada ano, novembro–dezembro de 2020 e 2021 e janeiro–março de 2021 a 2026.  | Novas leituras de reflectância. MapBiomas e parte do PRODES usam Landsat. A escolha não garante cena diferente das usadas na classificação.                                                                       |
| [Sentinel-1 RTC](https://planetarycomputer.microsoft.com/dataset/sentinel-1-rtc)                                                                                                                                                 | 110 recortes de 41 × 41, Sentinel-1A, banda C, VH, órbita relativa 141 descendente, espaçamento de 10 m. Julho de 2019–2025 e dezembro de 2020–2022. Escolhi a órbita com maior cobertura de meses, depois a cena mais próxima do dia 15. Sem cena elegível para julho de 2026.              | Resposta de radar diferente da óptica. A máscara Marco UE admite SAR, inclusive na feição principal de H04. Não contar como testemunha independente dela.                                                         |
| [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/)                                                                                                                                                             | 77 recortes de julho preservados e 45 novos, 15 por caso focal, entre 2018 e 2025. Vermelho e infravermelho próximo a 10 m. SWIR2 e classificação de cena a 20 m nos adicionais. Seleção prévia por cobertura de grade, porcentagem de NoData, nuvens da cena e ID, sem usar o rótulo local. | Há dependência com C5, Marco UE e edições do PRODES. Novos meses testam variação sazonal. A série focal adicional fica separada dos pacotes cegos.                                                                |
| [TerraClass Amazônia](https://data.inpe.br/biomasbr/terraclass-monitoramento-sistemico-de-uso-e-cobertura-da-terra/) e LAPIG via [WLTS do INPE](https://data.inpe.br/docs/wlts/)                                                 | 99 consultas. Encontrados 495 rótulos TerraClass nos anos 2016, 2018, 2020, 2022 e 2024 e 41 registros LAPIG de pastagem. A [página de avaliação do TerraClass](https://www.terraclass.gov.br/acuracia-amz) inclui 2024, embora a apresentação do BiomasBR cite série mais curta.            | TerraClass qualifica áreas previamente mapeadas pelo PRODES. O retorno pontual do LAPIG não forneceu linhagem suficiente para excluir insumos comuns. Ausência de linha no LAPIG não indica ausência de pastagem. |

**Controle geométrico e radiométrico.** Reprojetei centros e contornos no PostGIS. O Landsat recuperado usa EPSG:32621 com coordenadas norte negativas. Conferi a equivalência local com 32721 considerando a falsa ordenada de 10.000.000 m. O GeoTIFF PixelIsPoint registra o centro e o catálogo, o canto. Conferi o deslocamento de meio pixel de 15 m nos dois eixos antes da leitura. Esse ajuste de convenção não mede erro posicional observado em campo.

Calculei medianas por data apenas de centros de célula dentro do polígono real. Para Landsat, rejeitei preenchimento, dilatação de nuvem, cirrus, nuvem, sombra e neve nos bits 0–5 de QA_PIXEL, QA_RADSAT diferente de zero, NoData ou reflectância fora de [0,1] nas três bandas. Usei escala e offset dos metadados. Os índices são [NDVI](https://www.usgs.gov/landsat-missions/landsat-normalized-difference-vegetation-index), (B5 − B4)/(B5 + B4), e [NBR](https://www.usgs.gov/landsat-missions/landsat-normalized-burn-ratio), (B5 − B7)/(B5 + B7). Denominador nulo produz medição ausente. Das 220 janelas-data, 29 não tiveram célula válida. Ver [QA do USGS](https://www.usgs.gov/landsat-missions/landsat-collection-2-quality-assessment-bands). Nuvem residual, relevo e aerossóis ainda podem interferir.

Para radar, relato a mediana de gamma zero VH linear positiva, sem NoData. Umidade, precipitação, rugosidade, geometria e ruído granular também alteram a resposta, como discutido no [estudo amazônico sobre detecção com Sentinel-1](https://doi.org/10.3390/rs12233922). Para Sentinel-2, aceitei SCL 4, 5 ou 6 para comparação de superfícies, com bandas não nulas. Três recortes não tiveram centro óptico utilizável. A [SCL](https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-2/scene-classification/) distingue superfície vegetada e não vegetada, sem separar pastagem, cultivo e floresta. Não usei limiar de índice para decidir conversão.

![Série Landsat em falsa cor nos mesmos recortes](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/landsat.png)

![Sentinel-2 em diferentes estações nos três recortes priorizados](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/sentinel.png)

Os originais e saídas derivados de satélite permanecem vinculados aos catálogos, datas, janelas, grades, transformações e hashes dos blocos. Os limites de contraste das figuras servem exclusivamente à leitura visual. [Todas as datas e contagens válidas](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/timeseries.csv) incluem cenas mascaradas e períodos com valores distintos das datas destacadas.

## 3. Reconstrução dos casos

### H03 · Sinop

**Observações.** Janela de 12.050,49 m². O incremento d2022, imagem de 02/08/2022, e o aviso DETER de 09/04/2022 incidem em toda a janela. Há 57 células JRC florestais entre 144 e cinco dos nove pontos satisfazem o padrão congelado. A componente do centro alcança a borda do contexto da PoC com 4.925 células. A parte norte da janela já era heterogênea. A parcela experimental não pode ser tratada como uma formação homogênea.

| Data ou período               | Leitura no recorte                                                                                                                                                                                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2015–2021                     | Medianas NDVI de junho/julho próximas de 0,84–0,86. TerraClass indica floresta primária até 2020 em todos os pontos. Em novembro de 2021 o NDVI caiu a 0,63 com 13 de 16 centros válidos.                                                                    |
| 22/01 a 23/06/2022            | NDVI 0,836 → 0,581 e NBR 0,669 → 0,375, com 16 centros válidos em cada data. Em 11/04 apenas um de 30 centros SCL mudou de 4 para 5 em relação a julho de 2020. Em 30/07 já eram 18.                                                                         |
| Julho de 2021 a julho de 2025 | VH de 0,04577 para 0,01588 em 2022, depois 0,01112, 0,00983 e 0,01208. Queda persistente também no radar.                                                                                                                                                    |
| 2022–2026                     | TerraClass registra desflorestamento do ano em 2022 e pastagem herbácea em 2024 nos nove pontos. MapBiomas no centro passa por mosaico em 2022 e pastagem em 2023–2025. NDVI de estação seca de 0,277 em 2023, 0,429 em 2024, 0,351 em 2025 e 0,388 em 2026. |

**Interpretação.** A última condição de alto vigor bem observada antes da mudança persistente foi em janeiro de 2022. Em abril já aparecem contrastes locais. Em junho e julho a mudança física se torna mais extensa. O DETER em abril e o retorno do verde em épocas úmidas são compatíveis com alteração progressiva ou manejo. Na imagem contextual aparecem faixas lineares e uma área triangular. É preciso separar vias, solo exposto e área efetivamente utilizada. O primeiro indício de pastagem no centro vem do mapa de 2023 e a primeira classificação adicional de pastagem é de 2024. Não há demonstração de manejo, rebanho ou cultura no solo alterado. Os 57 pixels de floresta candidata não bastam para qualificar toda a formação. **Prioridade de campo** para os cinco pontos e a borda norte, com imagem de maior detalhe de janeiro a julho de 2022, registros de uso e investigação da possibilidade de fogo ou abertura não agrícola.

### H08 · recorte norte de Mato Grosso

**Observações.** Janela de 12.129,58 m², coberta pelo incremento d2022 com imagem de 01/08/2022. Nenhum alerta DETER na janela da captura. O JRC indica 120 células florestais e a componente do centro, truncada no entorno, contém 6.498 células. Oito pontos satisfazem o padrão. O TerraClass classifica os nove pontos como floresta primária até 2020, desflorestamento do ano em 2022 e pastagem em 2024, quatro herbáceas e cinco arbustivas/arbóreas.

| Data ou período            | Leitura no recorte                                                                                                                                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2015–2021                  | NDVI de junho/julho de 0,85–0,89. Em 13/07/2021, NDVI 0,862 e NBR 0,696 com 12 centros. Em setembro ainda há superfície vegetada nos centros Sentinel-2.                                                                   |
| Novembro/2021 a junho/2022 | Novembro sem centros Landsat válidos. Em 22/02/2022 só 2 de 12 válidos. Em 26/04, 13 dos 30 centros SCL antes vegetados estão não vegetados. Em 14/06, NDVI 0,616 e NBR 0,357, agora com os 12 centros.                    |
| 2022–2025                  | VH de julho de 0,04058 em 2021 para 0,02743 em 2022, 0,03409 em 2023, 0,02914 em 2024 e 0,02416 em 2025. MapBiomas indica pastagem nos nove pontos a partir de 2022. O LAPIG devolveu pastagem em 2022 somente no ponto 2. |
| 2024–2026                  | NDVI de 0,825 em março de 2024 e 0,694 em junho. Em setembro de 2024 os 30 centros SCL estavam não vegetados. Em julho de 2025 e de 2026 estavam vegetados. Em julho de 2026 o NDVI foi 0,565.                             |

**Interpretação.** Julho–setembro de 2021 é o último período com suporte óptico espacialmente amplo para vegetação antes do contraste de abril–junho de 2022. Os dois pixels válidos de fevereiro não estreitam com segurança o intervalo da janela. A resposta sazonal é compatível com a hipótese de pastagem e também demanda exame de vegetação secundária, manejo e estresse hídrico. O retorno de SCL 4 não estabelece regeneração florestal. Verificar a permanência do uso nos talhões, os limites da formação anterior e a cobertura em dezembro de 2021 a abril de 2022. Não há prova independente da finalidade pecuária.

### H04 · discordância com alta coincidência espacial

**Geometria e edição.** O incremento `cfa877b7-1740-4b92-a577-18e0ee228666` cobre 295.047,82 m² dentro do recorte R01. O PRODES registra d2024, corte raso com solo exposto, Sentinel-2/MSI, imagem de 29/07/2024 e publicação indicada em 16/10/2026. A principal feição m2020, fid 1163669, UUID `13e90f11-a7af-4abe-ab54-3657bdb9b86d`, identifica SAR/MSI, referência 31/12/2020, `def_prodes=d2024` e publicação indicada em 19/11/2026. A referência do Marco não informa por si uma cena inequívoca tomada naquele dia.

| Comparação com o mesmo incremento                            |    Área comum | Leitura                                                                                                       |
| ------------------------------------------------------------ | ------------: | ------------------------------------------------------------------------------------------------------------- |
| Só fid 1163669                                               | 285.107,56 m² | Par destacado na PoC.                                                                                         |
| Máscara m2020, quatro feições, sem contar fragmento repetido | 289.795,74 m² | 98,22%, com 5.252,08 m² remanescentes.                                                                        |
| Todas as camadas históricas, incluindo um incremento antigo  | 291.299,36 m² | 98,73%, com 3.748,46 m² remanescentes.                                                                        |
| Janela H04                                                   |  12.050,15 m² | Toda a janela está na interseção com a feição principal. A coincidência do incremento maior continua parcial. |

**Cronologia.** A captura contém DETER de remoção em 05/09/2016, degradação em 30/05/2018 e 09/07/2019, cicatriz de queimada em 22/08/2020 e remoção em 09/07/2025. O LAPIG marca pastagem em oito dos nove pontos tanto em 2018 como em 2019. Já o TerraClass indica floresta primária em todos até 2022 e desflorestamento do ano em 2024. JRC tem 144/144 pixels florestais em 2020. MapBiomas indica formação florestal até 2023, mosaico em 2024 e pastagem em 2025. As classificações não fecham uma única história.

- **Antes do corte.** Em junho de 2020 NDVI 0,859 e NBR 0,683. Em 13/09 os 30 centros SCL antes vegetados mudam para classe 5. Em 24/11 o NBR era 0,334 e em 02/12 os 30 centros retornam à condição vegetada. A sequência é compatível com perturbação seguida de rebrota. A cicatriz DETER é um indício de fogo, sem comprovar causa, extensão do dano florestal ou conversão agrícola.
- **Depois do corte.** No Landsat de 04/06/2021 e 23/06/2022 o NDVI ficava próximo de 0,78. O contraste de setembro de 2023 volta a atingir todos os centros SCL. Em junho de 2024 NDVI 0,676 e NBR 0,361. Em 24/07/2024 havia 5 centros não vegetados e em 02/09, 18. Em fevereiro de 2025 NDVI 0,459 e NBR 0,102. Em setembro de 2025 todos os centros voltam a classe 5. A mediana de VH dos julhos de 2023, 2024 e 2025 variou de 0,03647 a 0,03464, sem uma ruptura comparável à de H03.

| Hipótese                              | Confronto com o acervo                                                                                                          | O que falta para distinguir                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Mesmo episódio registrado tardiamente | Interseção extensa e atributo d2024 no Marco tornam plausível a relação entre delineamentos.                                    | Linhagem das edições, imagens-fonte e histórico de revisão do INPE.                                  |
| Conversão anterior ao corte           | LAPIG, DETER e alteração de 2020 são compatíveis com uso ou perturbação anterior.                                               | Confirmar formação e finalidade anterior, contrapondo TerraClass e JRC.                              |
| Conversão posterior                   | Mapas de 2024–2025 e queda óptica admitem a hipótese.                                                                           | Mostrar que havia floresta antes da transição e que a finalidade mudou efetivamente depois do corte. |
| Vários episódios                      | Sinais em 2016, 2018–2020 e 2023–2025, com recuperação intermediária de verde, justificam investigar ciclos distintos.          | Distinguir rebrota, floresta secundária, manejo do pasto, fogo recorrente e novo corte.              |
| Divergência cartográfica              | Resíduos de borda existem. Uma simples diferença de perímetro não explica por si a mesma discordância nos nove pontos internos. | Corregistro independente, erro posicional e verificação das manchas restantes.                       |
| Informação insuficiente               | **Conclusão da análise atual.** Há mudança observável e discordância sobre o estado inicial, o número de episódios e o destino. | Adjudicação, documentos de uso e cenas de maior detalhe nos dois períodos.                           |

Não encontrei no acervo a trilha completa de correções da mesma feição em sucessivas edições do INPE. A [nota do Marco UE, §§3–5](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/10/NOTA_TECNICA-Mapeamento-do-INPE-para-Marco-da-Uniao-Europeia.pdf) explica a manutenção de coincidências com mapeamentos posteriores. A [nota de ajuste geométrico](https://data.inpe.br/biomasbr/wp-content/uploads/sites/3/2026/09/nt_deslocamentomascara.pdf) documenta o problema geral. Nenhuma permite afirmar qual correção ocorreu neste par. Em todos os casos focais, os limites formais da ocorrência e a última data de floresta juridicamente comprovada continuam desconhecidos.

## 4. O que significa 18 em 23

Reexecutei a leitura do GeoPackage e o recorte das páginas WFS com as mesmas funções da PoC. Dos 30 incrementos com reporte posterior, [sete continuam sem medição por invalidade](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/rejected.csv). Todos os 23 mensuráveis tiveram área e pares de interseção conferidos contra a execução anterior. Cada denominador é a geometria do incremento **dentro da janela original R01 ou R03**, não sua área cadastral nem o recorte de 1,2 ha.

Para diagnóstico, dissolvi apenas os polígonos da máscara de referência pertinentes a cada incremento usando `ST_UnaryUnion` sobre a coleção de geometrias. Fiz a interseção em 4326 e a medição em geography. Calculei 100 × área comum / área do incremento. Verifiquei contenção integral com `ST_Covers`, independentemente do arredondamento. A operação não soma áreas de eventos nem altera o campo de agregação da API.

| Janela · prefixo do UUID | Ano PRODES | Data da imagem |  Área m² | m2020 m² | m2020 % | Máscara total % |
| ------------------------ | ---------: | -------------- | -------: | -------: | ------: | --------------: |
| R01 · 0473fa9f           |       2021 | 2021-07-22     |  78268,9 |  42819,1 |   54,71 |           55,53 |
| R01 · 67e7d958           |       2021 | 2021-07-29     |  46293,7 |  44579,9 |   96,30 |           97,71 |
| R01 · 8038290f           |       2021 | 2021-07-22     |  66585,8 |  64430,7 |   96,76 |           99,30 |
| R01 · 8d4c1515           |       2021 | 2021-07-22     | 127736,9 |   2515,1 |    1,97 |            2,74 |
| R01 · 9dfb2c61           |       2023 | 2023-07-28     | 457128,1 |  24667,9 |    5,40 |            6,56 |
| R01 · bc66a58a           |       2024 | 2024-07-29     |  91879,5 |  45308,7 |   49,31 |           50,27 |
| R01 · cfa877b7           |       2024 | 2024-07-29     | 295047,8 | 289795,7 |   98,22 |           98,73 |
| R01 · ed1eda04           |       2022 | 2022-08-02     | 301022,6 |  72304,0 |   24,02 |           24,67 |
| R01 · eda99f07           |       2024 | 2024-07-29     | 113561,1 |      0,0 |    0,00 |            0,00 |
| R03 · 025bf5f3           |       2024 | 2024-08-03     |  25835,3 |  12876,7 |   49,84 |           50,83 |
| R03 · 08325459           |       2023 | 2023-07-27     |   9096,9 |   8904,0 |   97,88 |           99,98 |
| R03 · 1544124a           |       2021 | 2021-07-29     | 407377,9 | 404466,5 |   99,29 |           99,67 |
| R03 · 303c3f42           |       2021 | 2021-07-29     | 104212,1 |      0,0 |    0,00 |            0,00 |
| R03 · 49f70790           |       2021 | 2021-07-29     | 167481,2 |      0,0 |    0,00 |            0,26 |
| R03 · 51c6ce42           |       2021 | 2021-07-29     | 258188,2 | 173958,7 |   67,38 |           68,90 |
| R03 · 5badbc47           |       2021 | 2021-07-29     |  17712,6 |      0,0 |    0,00 |            0,00 |
| R03 · 6ee16287           |       2021 | 2021-07-29     |  98004,2 |  96526,1 |   98,49 |           99,58 |
| R03 · 7663675e           |       2022 | 2022-08-01     |  73323,2 |   5776,1 |    7,88 |            7,88 |
| R03 · 7760a371           |       2023 | 2023-07-27     |  19710,0 |  18984,5 |   96,32 |           98,97 |
| R03 · 8c307d44           |       2021 | 2021-07-29     | 102755,3 |      0,0 |    0,00 |            0,00 |
| R03 · a1811d90           |       2023 | 2023-07-27     | 187033,5 |  76481,6 |   40,89 |           42,07 |
| R03 · d6282acf           |       2024 | 2024-08-03     |  49912,0 |  48444,2 |   97,06 |           99,59 |
| R03 · f6c66039           |       2021 | 2021-07-29     |  61738,5 |  59023,9 |   95,60 |           95,83 |

A referência comum do Marco é a supressão detectável até **31/12/2020**. O [CSV por incremento](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/events.csv) inclui IDs integrais, áreas de ambas as máscaras, remanescentes, relação espacial, interpretação candidata e limitações. O [CSV por par](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/pairs.csv) mantém os períodos e campos originais. Não somar suas linhas.

**Resultado.** Oito de nove em R01 e dez de catorze em R03 intersectam m2020. Todas as 18 coincidências são parciais, de 1,97% a 99,29%, com mediana de 81,49% entre as positivas. Outras cinco não têm incidência nessa camada. Considerando todas as camadas históricas, há 19 positivos e quatro sem área comum. O caso adicional de R03, `49f70790`, tem 0,26% na máscara completa. A estatística 18/23 mede presença de alguma área comum entre produtos relacionados e pré-selecionados. Não mede erro do PRODES, percentual da área convertida, identidade de episódios ou probabilidade de fraude.

## 5. Cobertura espacial e sensibilidade

![Mapa dos incrementos e recortes, pixels JRC e mudanças locais de classificação Sentinel-2](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/footprints.svg)

Os nove pontos ocupam nove de 144 células JRC na regra de índice nativo. Sob contato fechado, uma posição na borda pode tocar duas células, chegando a 12 células tocadas em H04, H05 e H10. Isso não aumenta o número de observações independentes. Em H03, 52 das 57 células florestais não continham ponto. Em H08 foram 112 das 120. Os cinco pontos de H03 compartilham um incremento e os oito de H08 compartilham outro. Não são treze episódios.

Desloquei somente a leitura JRC em uma célula nas quatro direções cardeais, mantendo os demais registros fixos. O número de posições com o padrão variou de 3 a 5 em H03 e de 7 a 9 em H08. Trata-se de perturbação diagnóstica na resolução nativa, não de erro posicional estimado ou franquia. [Resultado dos 11 recortes](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/sampling.csv).

Como alternativa à amostragem, comparei todas as células SCL de 20 m com centro interno, pareadas por coordenada UTM entre julho de 2020 e cada data. Nas três janelas focais havia 30 centros e nove células com ponto. Em H03, em 30/07/2022, 14 das 18 mudanças de 4 para 5 ficaram fora das células com ponto. Em H08, em 26/04/2022, foram 9 de 13. Em H04, em 13/09/2020, 21 de 30. A [tabela de mudanças](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/sampling-scl.csv) separa suporte válido, pontos e centros não amostrados. Não converter essas contagens em hectares. Pixels mistos e bordas exigem interseção dos polígonos dos pixels e validação de registro para estimar área. O MapBiomas foi consultado por ponto, logo não delimitei pastagem contínua interpolando nove classes.

## 6. Ablação de C4

Reconstruí o predicado com os achados primitivos congelados, confirmei os índices dos candidatos e os conflitos originais em cada recorte e retirei uma fonte por execução. Usei lógica de três valores. Um predicado sem a fonte necessária fica desconhecido. A coluna “compatíveis” conserva posições que não foram excluídas pelos requisitos ainda observáveis. Isso não valida as posições extras. Os ensaios são offline. Falha operacional real de qualquer fonte obrigatória continua D3.

| Fonte removida | Sinais posteriores | Padrão demonstrável | Compatíveis | Pares caso × conflito | Bytes do conjunto | Mediana em ms |
| -------------- | -----------------: | ------------------: | ----------: | --------------------: | ----------------: | ------------: |
| Nenhuma        |                 13 |                  13 |          13 |                     8 |     1.207.650.395 |       0,10750 |
| PRODES         |                  7 |                   0 |          13 |                     8 |     1.207.424.001 |       0,10628 |
| DETER          |                  6 |                  13 |          13 |                     8 |     1.207.548.996 |       0,10624 |
| Marco UE       |                 13 |                   0 |          22 |                     3 |        15.544.934 |       0,10557 |
| JRC            |                 13 |                   0 |          15 |                     5 |     1.192.970.318 |       0,10710 |
| MapBiomas      |                 13 |                   0 |          22 |                     5 |     1.207.113.331 |       0,00386 |

- **PRODES.** Perde a identificação anual requerida pela própria definição do padrão. H08 não tem aviso DETER correspondente na janela. A preservação de oito conflitos temáticos não restaura a linhagem perdida.
- **DETER.** O predicado congelado não o exige. A retirada preserva os 13 pontos e oito conflitos computados, mas perde sete sinais posteriores e o contexto de fogo, degradação e exploração. H06, H09 e H11 ficam sem sinal vetorial posterior. O número de conflitos computados não mede todas as dúvidas ambientais.
- **Marco UE.** A exclusão histórica deixa de ser verificável. Os nove pontos de H04 passam ao conjunto compatível e somem conflitos em H02, H04, H05 e H09.
- **JRC.** Sem a condição cartográfica de 2020, surgem mais um ponto em H03 e outro em H08. Somem divergências JRC–MapBiomas nesses locais e em H10.
- **MapBiomas.** Não se observa a sequência de uso. H07 acrescenta nove posições possíveis sem permitir verificar floresta mapeada após o corte seguida de agricultura.

[Resultados por caso](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/ablation.csv) · [custos e quartis](../../packages/environmental-oracle/experiments/forest-conversion/validation/results/costs.csv). As medianas cobrem a reavaliação dos 99 pontos em memória, com seis rodadas de aquecimento, 30 medidas por configuração, 40 repetições por medida e ordem rotativa. Excluem leitura, montagem das máscaras, consulta externa e PostGIS. A diferença de poucos microssegundos entre as primeiras linhas não sustenta conclusão de desempenho. Os volumes são corpos de origem uma vez por recurso utilizado, com ZIP integral do Marco, sem duplicar arquivos descomprimidos. Os [tempos completos do ensaio original](forest-conversion-poc.md) têm outro denominador.

**Revisão da recomendação.** PRODES, Marco, JRC e MapBiomas reproduzem o padrão observado sem DETER. C4 completa não é mínima para esse predicado. A dependência das outras quatro fontes decorre em parte da construção da própria regra. A ablação individual não prova que seja a menor combinação científica possível. Manter DETER para identificação de sinais e hipóteses alternativas. Também manter a distinção entre ausência da fonte em pesquisa e indisponibilidade na execução.

## 7. Referência ambiental e pacotes cegos

Adaptei a separação de desenho amostral, protocolo de resposta e análise de [Olofsson et al., 2014, Remote Sensing of Environment 148, 42–57](https://doi.org/10.1016/j.rse.2014.02.015). O resumo indexado foi acessível. A abertura integral pelo DOI não se completou. A [metodologia FRA da FAO](https://www.fao.org/forest-resources-assessment/remote-sensing-survey/methodology/en) enfatiza interpretação qualificada e conhecimento local. O [relatório JRC141231](https://publications.jrc.ec.europa.eu/repository/handle/JRC141231) informa o desenho de referência para um produto florestal específico. Nenhuma acurácia publicada é transferível a estes onze recortes.

**Situação.** Dois pacotes prontos, zero fichas humanas recebidas, zero rótulos de referência independentes. Não existe dataset de verdade de campo. As observações adicionais são insumos para revisão. Os intérpretes devem ser distintos, qualificados em vegetação, uso da terra e interpretação multitemporal, sem conhecimento prévio da classificação. Alguém que leu este relatório deve participar como custodiante ou adjudicador, não como intérprete cego.

1. **Custódia.** Na pasta local `.data/research/forest-conversion/validation-v1/review/`, entregar separadamente `Reader-A.html` e `Reader-B.html`. Cada página funciona offline com imagens, fichas, contorno, desenho de perímetro, salvamento e reabertura de JSON. Códigos e ordem são aleatórios e distintos. Manter `custodian.json` em acesso restrito. Não distribuir relatório, códigos H, nomes de locais, máscaras temáticas, resultados, pasta de trabalho ou tabela de correspondência.
2. **Simetria.** Cada avaliador recebe os onze casos e 37 observações por caso, 20 Landsat, dez radar e sete Sentinel-2. Não aparecem legendas do JADE, PRODES, DETER, JRC, TerraClass ou MapBiomas. As datas e imagens podem permitir reconhecer um local, por isso registrar reconhecimento ou conflito de interesses. Os 45 recortes extras focais não entram no primeiro pacote, para não revelar a seleção. Disponibilizá-los só em fase posterior documentada. Não há independência de aquisição nas imagens de C5 reaproveitadas.
3. **Unidades.** Interpretar a janela inteira ao longo do tempo. Delimitar manchas e episódios distintos, incluindo aqueles fora das posições amostradas. Registrar cada um no texto da ficha, com datas e coordenadas de vértices na grade da cena, a partir do canto superior esquerdo. Reconstruir geografia com janela, origem e resolução preservadas. Para múltiplas manchas na mesma cena, anexar delineamentos separados, pois a ficha desenha um perímetro por cena. A unidade produtiva exige posterior documentação.
4. **Resposta.** Conferir alinhamento, clareiras, nuvem, sombra, sazonalidade, proporção observável, pixels mistos, confiabilidade do contexto e versão. Registrar última condição anterior, primeira alteração, primeiro uso e persistência, separando observação de ocorrência. Buscar evidência da extensão contínua, altura, copa, capacidade local de desenvolvimento e uso predominante conforme a [definição estudada](eudr-regulatory-analysis.md#o-fato-ambiental). Procurar limites de manejo, ciclos, plantio, criação efetiva e documentos contemporâneos. Comparar explicações de fogo, pousio, corte, vegetação secundária, infraestrutura e mineração. Se não puder demonstrar conversão ou exclusão, usar indeterminado.
5. **Independência.** Uma interpretação diferente da mesma cena testa leitura. Uma aquisição diferente do mesmo sensor ajuda a testar a trajetória. Radar e óptica respondem a propriedades diferentes, mas podem integrar produtos comuns. Para referência principal, procurar material independente de maior detalhe, histórico de manejo conferido, inventário anterior ou vistoria documentada. Marcar dependência total, parcial ou desconhecida por episódio. Não resolver por maioria de mapas.
6. **Divergência.** Congelar os dois JSON antes de reuni-los. Executar `node "$v/compare.mjs" arquivo-A.json arquivo-B.json` apenas após receber ambos. O script confere códigos, completude e identificadores diferentes, preserva hashes e pareia seis dimensões sem atribuir verdade. Verificar também discordâncias de data, geometria, fonte e explicação. Terceiro especialista adjudica com justificativa sem conhecer a saída JADE. Se faltar prova, manter indeterminado. Fixar referência e alterações antes de revelar os achados.
7. **Estudo confirmatório.** Recrutar amostra nova de origens documentadas com sorteio e probabilidades de inclusão conhecidas, incluindo ausência de alertas, bordas, biomas e diferentes classes de uso. Agrupar polígonos vizinhos, observações do mesmo episódio e aquisições comuns. Determinar precisão, tamanho, admissibilidade e critérios de pareamento antes de abrir o teste. Os casos presentes ficam no desenvolvimento. Ver [protocolo de avaliação](environmental-validation-protocol.md).

## 8. Métricas futuras e condições para decisão

Registrar a matriz de referência presente, ausente e indeterminada contra conversão, ausência, inconclusivo e falha operacional. O padrão de investigação não é uma predição conclusiva. Definir como positivo o episódio de conversão enquadrado na janela. VP significa conversão corretamente atribuída, FP atribuição indevida, VN negativa correta e FN negativa diante de conversão real. Usar um denominador por nível e informar contagens nulas como não estimáveis quando impedirem a divisão.

| Medida                                    | Cálculo quando houver referência                                                                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Precisão e recall                         | VP/(VP+FP) e VP/(VP+FN)                                                                                                                                                               |
| Especificidade e F1                       | VN/(VN+FP) e 2VP/(2VP+FP+FN)                                                                                                                                                          |
| Acurácia entre conclusivos                | (VP+VN)/(VP+FP+VN+FN), apenas com referência resolvida                                                                                                                                |
| Cobertura decisória                       | Decisões conclusivas / tentativas elegíveis, também relatar entre execuções concluídas                                                                                                |
| Inconclusão, falha e lacuna da referência | Contar separadamente cada situação sobre tentativas elegíveis e por classe de referência. Mostrar FN sobre todos os positivos e FP sobre todos os negativos.                          |
| Concordância humana inicial               | Tabela antes de adjudicar, acordo observado e kappa (acordo observado − esperado)/(1 − esperado), se definido. Preservar a categoria indeterminada e distinguir ausência de resposta. |

No nível **pontual**, parear posição e data. Para **episódio**, exigir correspondência espaço-temporal um a um entre manchas, tratando divisão e fusão antes da avaliação. Para **unidade**, examinar a janela completa e conservar o vínculo com o grupo de produção quando existir. Não agregar pontos como se fossem episódios independentes. Para amostra probabilística, aplicar pesos de desenho, intervalos por estrato e reamostragem dos grupos, preservando pares. A presente amostra intencional não oferece estimativas populacionais.

**Proposta ao pesquisador.** Uma ocorrência adversa efetivamente demonstrada em local vinculado pode responder à pergunta existencial da unidade mesmo se outra parte tiver cobertura incompleta. Quando a lacuna afeta a prova adversa, permanece inconclusiva. Exigir suficiência integral para sustentar uma negativa. Conservar achado por candidato, parecer por unidade e síntese do lote separadamente. Para soja ou bovino, documentar F pela colheita ou permanência pertinente, data de conhecimento e última observação utilizável. Se o fato for detectado depois de F, investigar se a ocorrência pode retroagir. Se o intervalo atravessa F, não escolher um lado. Não usar mudança posterior provada como reprovação retroativa automática. Aqui F produtivo é desconhecido.

O experimento não justifica alterar [conversion-evidence.ts](../../packages/environmental-oracle/src/validation/conversion-evidence.ts). A função pode verificar limites qualificados, sem produzir a prova que falta. Mantidos DRAFT, `INCONCLUSIVE` em execuções concluídas e erro operacional separado. Nenhum lote foi inferido ou classificado.

## 9. Reprodução

Executar na raiz com Node 24, pnpm do projeto, acervo v1 preservado e `DATABASE_URL` de PostGIS local descartável. O ensaio usou PostgreSQL 17 e PostGIS 3.5.2. Os scripts usam o adaptador e tabelas temporárias existentes, SQLite de leitura e GeoTIFF já instalado na PoC. A versão original e os hashes históricos não foram modificados.

```sh
v=packages/environmental-oracle/experiments/forest-conversion/validation
d=.data/research/forest-conversion/validation-v1
pnpm install --frozen-lockfile
pnpm build:packages
sh "$v/freeze.sh"
shasum -a 256 -c "$v/SHA256SUMS"
shasum -a 256 -c "$d/validation-inputs.sha256"
node --test "$v/check.test.mjs"
node "$v/locations.mjs"
node "$v/overlay.mjs"
node "$v/landsat.mjs" --early
node "$v/landsat.mjs"
node "$v/radar.mjs"
node "$v/sentinel-extra.mjs"
node "$v/terraclass.mjs"
node "$v/evaluate.mjs"
node "$v/continuity.mjs"
node "$v/ablation.mjs"
node "$v/plates.mjs"
node "$v/packets.mjs"
node "$v/inventory.mjs"
```

A primeira verificação de entradas adicionais pressupõe a cópia local. O [congelamento](#1-desenho-e-auditoria) e seu registro distinguem o estado anterior das novas saídas. O índice de **3.099 objetos adicionais** tem SHA-256 `c4dd4a537dc6fb8d106098df3996a9bd1d6ba030409fd996fb816d6b1320d17f`. Foram preservados 1.403 corpos HTTP usados pela aquisição complementar, 402.542.549 bytes. Cada recibo identifica URL sem token, faixa, ETag para os rasters, tamanho, instante e hash antes de decodificar. O diretório de dados não vai para o Git. A chave dos avaliadores permanece local. Em uma repetição, os tempos variáveis ficam em `timing-*`. Os demais arquivos existentes são conferidos sem sobrescrita. Os painéis ópticos foram renderizados dos SVG locais com `rsvg-convert -w 1920`.

Para nova aquisição, conservar o acervo original da PoC e usar uma cópia de trabalho sem a pasta de avaliação complementar. Omitir a verificação do índice complementar antigo e adicionar `--acquire` apenas às duas chamadas Landsat, ao radar, a Sentinel extra e a TerraClass. Os serviços públicos podem mudar. A leitura Azure usa autorização pública temporária do Planetary Computer em memória, sem armazenar credenciais. Não substituir o registro congelado por conteúdo recém-coletado. Pacotes regenerados sem a chave original terão outros códigos.

A abertura direta do artigo de Olofsson e o histórico individual de edições de alguns produtos ficaram limitados. As amostras adicionais não dispõem de referência de campo. A validação técnica inclui reprocessamento offline dos rasters, repetição espacial, reprodução do predicado C4, três testes sintéticos e inspeção do pacote de leitura. Não houve envio a terceiros.

## 10. Seção para a dissertação

O estudo examinou a compatibilidade entre inferências de conversão florestal e evidências adicionais de sensoriamento remoto em onze janelas exploratórias de Mato Grosso. Após o congelamento das inferências, foram integradas séries ópticas Landsat e Sentinel-2, retroespalhamento Sentinel-1 e classificações complementares de uso da terra. A análise preservou a unidade de observação e comparou mudanças nas posições amostradas e em grades contíguas. O desenho distinguia a verificação de consistência entre produtos da avaliação futura com referência ambiental independente.

Em dois recortes, a redução do vigor espectral e a mudança na resposta de radar em 2022 foram compatíveis com alteração da vegetação seguida de uso agropecuário indicado por mapas anuais. A ocorrência de treze posições prioritárias correspondia a dois incrementos, evidenciando dependência espacial. No terceiro recorte, sinais anteriores ao corte, recuperação do verde e alterações posteriores favoreceram a investigação de múltiplos episódios. Não foi possível estabelecer uma data única de conversão para uso agrícola.

A análise vetorial reproduziu a sobreposição entre dezoito de 23 incrementos mensuráveis e a referência complementar de 2020. A fração coincidente variou de menos de 2% a mais de 99%. Essa amplitude evidencia que um indicador binário de interseção pode reunir situações ambientais e cartográficas distintas. A coincidência entre produtos relacionados não estima erro de mapeamento. A retirada individual de fontes também demonstrou que a utilidade de um alerta para contextualizar perturbações pode persistir mesmo quando sua retirada não altera o conjunto de candidatos.

As principais ameaças à validade são a seleção dirigida, a ausência de confirmação produtiva, a dependência entre insumos, os pixels mistos, as lacunas temporais e o conhecimento prévio das inferências pelo analista. A avaliação humana cega permanece pendente. A contribuição empírica consiste em localizar onde uma mudança merece investigação, indicar quais observações podem modificar a interpretação e estabelecer quando a evidência continua insuficiente para uma conclusão ambiental.
