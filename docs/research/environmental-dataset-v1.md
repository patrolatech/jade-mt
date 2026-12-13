# Dataset experimental do JADE-MT · piloto v1

**12/12/2026 · desenvolvimento · recorte e avaliação pendentes de Gabriel.**
A unidade é uma **execução identificada sobre uma geometria declarada**, com
corte, configuração, versões e evidências daquela aquisição. O piloto contém
12 casos sintéticos e quatro execuções com dados reais sobre três geometrias.
Há **zero referências ambientais independentes** e **zero casos de avaliação
confirmatória**. Os resultados permitem testar o comportamento e a reprodução
da PoC. Não estimam acurácia, prevalência ou regularidade ambiental.

[Catálogo e perfis](../../packages/environmental-oracle/experiments/v1/catalog.json)
· [Controles](../../packages/environmental-oracle/experiments/v1/controls.json)
· [Runner](../../packages/environmental-oracle/experiments/run.mjs)
· [Checksums](../../packages/environmental-oracle/experiments/v1/SHA256SUMS)
· [Deliberações pendentes](#deliberações-de-gabriel)

## Origem e cadeia de custódia

- **Inspecionado.** O HEAD de `codex/testnet-evidence-demo` coincidia com
  [master em 0ffdfe2](https://github.com/patrolatech/jade-mt/commit/0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025)
  no GitHub. Havia alterações locais anteriores, incluindo o adaptador 0.4,
  o lockfile, os testes e as minutas P02. A versão remota isolada não contém
  todo o piloto. Consultei a [JADE-ENV](../methodology/JADE-ENV-0.1.md),
  a [minuta P02 r2](../methodology/JADE-ENV-0.1-P02-r2.md), o
  [registro sem deliberação](../methodology/JADE-ENV-0.1-P02-registro.md),
  os [perfis WFS](environmental-sources-v01.md) e o
  [parecer técnico](inpe-jade-env-2026-12-12.md). Na pasta de planejamento
  compartilhada, usei `01-planejamento/decisoes-e-riscos.md`, D01–D05,
  D08 e D10, e `03-pesquisa/protocolo-experimental.md` de 01/10, Q1–Q2.
- **Apenas relatado, H01.** O [PR 33](https://github.com/patrolatech/jade-mt/pull/33)
  e o [relatório histórico](geospatial-poc-week-01.md) indicam
  `pacote-capturas-semana-05-09.tar.gz`, SHA-256
  `99c77f70b1bea7d5c5c2dd277d02b228925963f478f18e36467c9675b7d2ec8a`.
  A base de outubro é descrita com 135.531 bytes de páginas. O relato inclui
  97 feições, 85 medições e 12 ausências. O arquivo não foi localizado nos
  diretórios consultados, no histórico Git ou nos anexos da discussão do PR.
  O solicitante confirmou a indisponibilidade. Não há recibos verificados
  dessa edição. H01 não participa dos replays nem dos denominadores.
- **Recuperado, R01.** Validei o ZIP local `jade-env-20261212-evidencias.zip`
  contra o [hash registrado em dezembro](inpe-jade-env-2026-12-12.md#rastreabilidade)
  `f450c3b8e8df9c11836aa8fd232396f3370dc0e42918ad28841756c775347510`.
  Conferi seus 16 arquivos e a igualdade byte a byte com os originais locais.
  Extraí somente a captura de Sinop para o inventário. São 136.246 bytes de
  páginas. Contagens coincidentes com H01 não estabelecem identidade.
- **Recuperado, R01b.** Uma segunda aquisição local em `web-sinop-20261212`
  trouxe a mesma entrada e contagens, com outros recibos e hashes. Seu
  `metadata.json` não informa commit nem estado da árvore. Conservo os nulos.
  É repetição técnica do grupo Sinop, sem independência espacial.
- **Adquiridos neste piloto, R02 e R03.** Executei o
  [verificador existente](../../scripts/verify-environmental-api.ts) com
  dois novos retângulos construídos e as duas fontes públicas. Mantive a
  tentativa com falha no inventário. A ampliação posterior é exploratória.
  Não há dados de titular, CAR ou origem comercial comprovada.

Se H01 reaparecer, guardar a cópia recebida separadamente, comparar primeiro
o SHA-256 externo com o PR e só então conferir o conteúdo, recibos, entradas,
resultados e versões em ambiente isolado. Registrar a verificação em nova
revisão. Divergência ou falta de bytes mantém o bloqueio. Nunca consultar
o serviço atual para preencher o pacote histórico.

## Recorte observado e limites

**Proposta de D01.** Soja como contexto declarado, bioma Amazônia
intersectado com Mato Grosso, geometria 2D em EPSG:4326, dia de corte
31/12/2020 UTC incluído no período anterior. `F`, a data até a qual se
pretenderia demonstrar observação, permanece indefinida. Nenhum ponto de
grade comprova lavoura de soja ou coincide necessariamente com um talhão.

| Grupo                                                 | Construção em graus, longitude e latitude      | Seleção e papel                                                    |
| ----------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------ |
| [Sinop](../examples/validation-input-sinop.json)      | Centro (−55,5, −11,9), lado 0,2                | Exemplo de conveniência já conhecido. R01 e R01b permanecem juntos |
| [Norte 1](../examples/validation-input-mt-grid.json)  | Mesma longitude, centro 1° ao norte, lado 0,01 | R02 testa uma janela pequena escolhida antes de consultar eventos  |
| [Norte 2](../examples/validation-input-mt-north.json) | Mesma longitude, centro 2° ao norte, lado 0,1  | R03 testa outra escala após a falha de R02. Não houve substituição |

Verifiquei no [WFS 2.0.0 do INPE](https://terrabrasilis.dpi.inpe.br/geoserver/ows?service=WFS&version=2.0.0&request=GetCapabilities)
o predicado `CONTAINS(geom,SRID=4326;POLYGON(...))` para cada retângulo
completo nas camadas `prodes-amazon-nb:amazon_biome_border` e
`prodes-amazon-nb:states_amazon_biome`. Cada consulta retornou uma
correspondência, com `sigla=MT` na segunda camada. As seis consultas,
horários e hashes ficam em `profiles/boundary-requests.json` e
`profiles/boundary-north.json`. Pedi somente atributos de identificação
nessa etapa. A inclusão territorial é a informada pelo serviço, sem
validação cartográfica independente ou prova de cobertura ambiental.

**Fontes de eventos.** INPE / TerraBrasilis, Programa BiomasBR,
[PRODES](https://data.inpe.br/biomasbr/prodes-monitoramento-anual-da-supressao-de-vegetacao-nativa/)
e [DETER](https://data.inpe.br/biomasbr/deter-monitoramento-diario-da-supressao-e-degradacao-de-vegetacao-nativa/),
acesso público em 12/12/2026. O [portal de licenciamento](https://terrabrasilis.dpi.inpe.br/citacoes-e-licenca-de-uso/)
e os dois registros ISO de eventos indicam CC BY-SA 4.0, com atribuição
e compartilhamento pela mesma licença. Conservar o crédito, as referências
e a indicação de modificações. A permissão de acesso ao pacote JADE é
separada. As geometrias construídas e controles são material interno para
revisão e teste. Não houve autorização de publicação. Reavaliar direitos
para cada entrada externa, imagem auxiliar ou referência de campo.

O catálogo fixa endpoints, camadas, CRS, XSD, perfis e SHA-256 dos XML,
páginas e recibos. O serviço não fornece aqui uma versão imutável do acervo.
`year` é reporte. `image_date` e `view_date` são dias de observação.
Sucesso de transporte, contagem de feições e respostas vazias deixam sem
prova a capacidade de observar o imóvel ao longo de todo o período.

## Resultados observados

| ID   | Feições P + D | Área positiva | Zero medido | Inválida sem área | Data incerta em área positiva | Resposta                  |
| ---- | ------------: | ------------: | ----------: | ----------------: | ----------------------------: | ------------------------- |
| R01  |       42 + 55 |            83 |           2 |                12 |                            44 | 200, `INCONCLUSIVE`       |
| R01b |       42 + 55 |            83 |           2 |                12 |                            44 | 200, `INCONCLUSIVE`       |
| R02  |   Sem análise |             — |           — |                 — |                             — | 503, `SOURCE_UNAVAILABLE` |
| R03  |       99 + 39 |           112 |           1 |                25 |                            19 | 200, `INCONCLUSIVE`       |

P e D significam PRODES e DETER. Nas execuções concluídas há
`coverage=unknown` e `methodologyStatus=draft`. Das 83 positivas em R01,
39 têm imagem até o corte e 44 depois. Em R03 são 93 e 19. A sobreposição
entre fontes no recorte de Sinop foi [documentada no ensaio anterior](inpe-jade-env-2026-12-12.md).
Não executei nova estimativa de união. As áreas continuam por evento.
Os totais de feições não estimam a quantidade de episódios ambientais.

**R02 é D3.** As duas páginas originais de 147 bytes cada têm vetor vazio,
`numberMatched=0`, `numberReturned=0` e `crs=null`. A validação do protocolo
de eventos exige o CRS solicitado. A API interrompeu a execução sem parecer.
O script de captura, que exige HTTP 200, saiu com erro e preservou
`failure.json`. Não há `result.json`. A reprodução exige as duas páginas
e seus recibos íntegros, o mesmo defeito e HTTP 503. Não simula falta de
rede histórica ou sucesso ambiental. C05 exercita separadamente a resposta
válida vazia com cobertura insuficiente.

### Controles por construção

Os [casos versionados](../../packages/environmental-oracle/experiments/v1/controls.json)
compartilham o polígono de exemplo. Cada arquivo sintético contém as
feições, geometria e base temporal declaradas. O
[teste integrado](../../apps/api/src/decision-proposal.integration.test.ts)
arquiva os bytes efetivos e confere o hash e a posição `/features/N` no
histórico. As expectativas decorrem da igualdade, separação ou topologia dos
polígonos e das datas construídas antes da execução. O ensaio repete cada
caso no padrão DRAFT e com injeção explícita de `evaluateDecisionProposal`.

| IDs      | Condições de referência                                                            | Esperado somente na proposta                            |
| -------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- |
| C01, C07 | Longitude disjunta ou aresta comum sem interior comum                              | `PASS` com área zero e cobertura sintética suficiente   |
| C02, C10 | Coincidência de polígonos e ocorrência anterior ou no corte                        | `PASS`                                                  |
| C03      | Coincidência e ocorrência no dia seguinte ao corte                                 | `FAIL`                                                  |
| C04, C11 | Apenas observação posterior ou ocorrência posterior junto a ano de reporte ambíguo | `INCONCLUSIVE`                                          |
| C05, C12 | Vazio com cobertura insuficiente ou interseção sem data e cobertura desconhecida   | `INCONCLUSIVE`                                          |
| C06      | Autointerseção em evento                                                           | `INCONCLUSIVE`, problema identificado e medição ausente |
| C08      | PRODES vazio válido e falha HTTP de DETER                                          | 503 em ambos os modos, nenhuma decisão parcial          |
| C09      | Dois eventos idênticos à entrada em lados opostos do corte, sem incerteza          | `FAIL`, cada recorte mede 100%, sem soma                |

A API padrão retornou `INCONCLUSIVE` nos 11 controles concluídos.
O erro operacional não entra na fração de inconclusivos. A decisão real
permanece condicionada a aprovação documentada e mudança de código revisada.

## Seleção e separação propostas para Gabriel

**O piloto inteiro é desenvolvimento.** As quatro aquisições já foram
inspecionadas. As duas de Sinop compartilham a mesma unidade espacial.
Oito cenários mínimos do protocolo de 01/10 foram ampliados com quatro
variações para sobreposição, igualdade e incerteza mista. Os três replays
de cada aquisição verificam repetibilidade. A amostra de conveniência
permite dimensionar trabalho posterior, sem inferência para o estado.

**Proposta para a próxima avaliação técnica.** Reservar até 24 novas
geometrias antes de inspecionar resultados. Um desenho possível combina
três blocos geográficos separados dentro do domínio aprovado, duas escalas
de janela (0,01° e 0,1°) e quatro unidades por combinação. A repetição
dentro de cada uma das seis combinações permite investigar variações locais
sem depender de um caso único. É um orçamento de até 24 aquisições e
72 replays, sujeito à disponibilidade. Nenhuma dessas unidades foi obtida
ou aprovada. As janelas angulares têm áreas variáveis em m².

1. **Construir o universo antes do sorteio.** Documentar versões das
   máscaras estaduais, de bioma e de domínio observável, blocos, grade,
   época, período pretendido, fonte da geometria, permissões e semente.
   Para uma pergunta sobre produção efetiva de soja, exigir talhões e
   evidência independente do uso agrícola no período. Nesse caso, redesenhar
   os estratos por área do talhão antes de selecionar.
2. **Incluir** polígonos e multipolígonos válidos, 2D, de área positiva,
   inteiramente no domínio aprovado, com entrada admitida pelo
   [contrato](validation-input-v01.md), origem rastreável, autorização e
   avaliação de sensibilidade concluídas. **Excluir antes do sorteio**
   entradas sem direitos, sem procedência, fora do recorte, duplicadas ou
   inválidas. Guardar motivos e contagens no inventário restrito. Tratar
   transições como estrato separado se Gabriel as aprovar.
3. **Evitar vazamento.** Manter a mesma área, vizinhos dependentes,
   revisões, reamostragens e recortes do mesmo episódio no mesmo grupo.
   Retirar do universo de avaliação os grupos do piloto e vizinhanças sob
   a margem acordada antes do sorteio. Conferir interseções e dependência
   por cena entre partições. Resolver conflitos antes de liberar o conjunto.
4. **Selecionar sem olhar a decisão.** Com o quadro e a semente congelados,
   ordenar cada estrato pelo SHA-256 de `semente + LF + ID opaco do grupo`
   em UTF-8. Desempatar por ID. Escolher os primeiros grupos distintos
   elegíveis e registrar a ordem de reserva. Sem candidatos suficientes,
   informar déficit. Não trocar casos com base no status, tamanho da
   interseção, cobertura, nuvens ou indisponibilidade.
5. **Reter após inclusão** tentativas falhas, alertas ambíguos, eventos
   inválidos, interseções positivas, ausentes e sobrepostas. Uma falha
   pertence ao denominador operacional. Uma repetição posterior recebe
   outro ID ligado à tentativa anterior. Uma captura sem páginas não pode
   ter replay integral. Para fenômenos raros, manter uma série dirigida
   separada da amostra sorteada.
6. **Congelar antes da avaliação.** Registrar inventário elegível,
   rejeições, atribuição de grupos, plano de revisão, métricas, tolerâncias
   e hipóteses antes de rodar a regra. Fechar depois os bytes, recibos,
   falhas, versões e hashes em nova edição imutável. Não ajustar a decisão
   com o conjunto reservado. Se for utilizado para desenvolvimento,
   retirar esse grupo da avaliação futura e declarar a revisão.

**Referência ambiental.** O campo `independentEnvironmentalReference` é
nulo em todo o piloto e `independentlyLabelled` está vazio. Uma referência
admissível deve ter cadeia de origem diferente dos polígonos avaliados,
direitos de uso, geometria e período compatíveis, qualidade e incerteza
documentadas. Exemplos a buscar incluem observações de campo geolocalizadas
e datadas ou série externa de imagens anterior e posterior interpretada às
cegas. Exigir evidência de observabilidade também para rotular ausência.
Registrar em separado o identificador opaco, versão, hashes, datas ou
intervalos, classe, rótulo, suporte espacial, limitações, revisores e
adjudicação. Manter divergências sem solução como indeterminadas.

QGIS sobre a mesma camada é comparação de cálculo. A saída do JADE,
o próprio PRODES, o DETER e produtos derivados deles não fornecem, por si
sós, rótulos independentes. Não houve comparação QGIS neste piloto.
O tamanho necessário para estimar sensibilidade ou especificidade deverá
ser dimensionado separadamente, com prevalência, precisão desejada,
dependência espacial e perdas por referência indisponível conhecidas.
Não calcular falsos positivos, falsos negativos ou acurácia com estes dados.

## Reprodução e acesso

O [catálogo](../../packages/environmental-oracle/experiments/v1/catalog.json)
diferencia expectativas técnicas de `observedForReplay`, que contém apenas
a linha de base arquivada. Cada ID real aponta para o input, perfil,
grupo, edição de processamento, metadados, métricas, resultado ou falha,
corpos e recibos. `pages` é um índice por fonte, sem inferência pela ordem
dos arquivos. Para resolver a página e o recibo na pasta da captura, usar
`<payloadHash>.json` e `<receiptHash>.receipt.json`. O recibo contém URL,
método, horário e hash do corpo original. Validar bytes antes de decodificar.
Os controles têm página e hash no Git. Seus recibos locais são transitórios,
gerados pelo teste e conferidos antes da limpeza do banco e diretório de teste.

**Custódia local.** As 49 peças de captura e perfil foram guardadas em
`.data/research/dataset-env-v1/`. A pasta tem modo 0700 e os arquivos 0600.
O ZIP `.data/research/jade-env-pilot-v1.zip` tem modo 0600. Ele inclui
`inventory/`, `profiles/`, o relatório e métricas por repetição em `report/`
e uma cópia dos índices, entradas e controles em `snapshot/`. São 93 arquivos
verificados mais `SHA256SUMS`. O ZIP não contém checkout, dependências ou
dump do banco. Seu SHA-256 é
`bd35600e2450373593d57ec3b9bbfbe5531010c3531d152574a6249b9691cf68`.
Permissões locais restringem o acesso na máquina. O arquivo não é criptografado.
Preservar o original e o hash confiável em locais separados. Autorizar
nominalmente destinatário, finalidade, prazo e canal antes de fornecer
uma cópia. Não há compartilhamento externo nem política D08 aprovada.

**Preparação.** Executar na raiz do checkout com dependências instaladas,
Node 24, pnpm 10 e PostGIS local descartável. Os modos `controls` e `all`
criam e removem um banco de teste próprio e precisam de `CREATEDB`.
O modo `replay` usa PostGIS para cálculo. Os modos `check` e `verify`
dispensam banco, WFS e instalação de dependências de aplicação.

```bash
piloto=packages/environmental-oracle/experiments
node "$piloto/run.mjs" check
shasum -a 256 -c "$piloto/v1/processing.sha256"
node "$piloto/run.mjs" verify

# Para verificar uma cópia recebida do acervo em diretório novo
umask 077
(cd .data/research && shasum -a 256 -c jade-env-pilot-v1.zip.sha256)
copia=$(mktemp -d .data/research/piloto-copia-XXXXXX)
unzip -q .data/research/jade-env-pilot-v1.zip -d "$copia"
(cd "$copia" && shasum -a 256 -c SHA256SUMS)
node "$piloto/run.mjs" verify "$copia"

# Usar DATABASE_URL configurada para o PostGIS local de teste
pnpm --filter '@jade/api...' -r build
node "$piloto/run.mjs" all "$copia"
```

`check` valida os checksums versionados e os controles. `verify` inclui
a custódia real e as consultas territoriais. `controls` executa apenas
os ensaios sintéticos e `replay` apenas as repetições reais. `all` combina
as verificações e os dois ensaios. O runner cria uma pasta privada
`.data/research/pilot-v1-…/`, grava `summary.json` com `complete=false`
até concluir e entrega ao script de replay somente cópias dos bytes
verificados. O script legado escreve métricas e metadados no diretório
recebido. Não o apontar diretamente para um original. Não reformatar
arquivos de evidência. O modo de falha `--empty-crs-failure` é restrito
ao cenário observado em R02 e não habilita decisões na API.

Para obter outra captura pública, em uma pasta **nova**, com o banco local
de teste migrado, usar `pnpm exec tsx scripts/verify-environmental-api.ts
<pasta-nova> <exemplo>`. Os exemplos permitidos são `sinop`, `mt-grid` e
`mt-north`. A execução consulta o INPE e não integra o runner offline.
Registrar nova identidade mesmo com a mesma contagem de feições.

### Evidência de execução

- **Ambiente.** Node 24.5.0, pnpm 10.34.5, PostgreSQL 17.5, PostGIS 3.5.2,
  GEOS 3.9.0 e PROJ 7.2.1 em contêiner descartável encerrado ao fim de cada
  ensaio. O [inventário de processamento](../../packages/environmental-oracle/experiments/v1/processing.sha256)
  registra hashes dos fontes, migrations e lockfile. O ID executado foi
  `sha256:6461662e83aaa95a32d45da7690df702a88fecccb943534e4abe4128ff9eae55`.
  Os IDs originais de R01 e R01b diferem desse ID e permanecem no catálogo.
- **Lote.** `.data/research/pilot-v1-6vyHDJ/summary.json`, SHA-256
  `d014e0f11409029c65e061dbac5ad4ba6b8f6f259e19c4aebe7e10933d3d2273`.
  Os 12 controles passaram nos dois modos. As 12 repetições reais coincidiram
  com os respectivos registros. As nove concluídas conferiram contagem,
  status, análises por evento, problemas e cobertura. As três de R02
  reproduziram a rejeição operacional. A igualdade é exata para os campos
  comparados, sem exigir UUID ou relógio iguais. O replay não repete a escrita
  do histórico da captura.
- **Integridade.** Verificação do ZIP após extração limpa. Em cópias
  descartáveis a verificação recusou separadamente corpo, recibo e entrada
  modificados em um byte e entrada ausente. Os originais continuaram válidos.
- **Engenharia.** Passaram 132 testes unitários do recorte GIS/API e scripts
  de pesquisa e 77 de integração. Os 12 controles estão incluídos na suíte
  de integração. Não somar execuções repetidas dos mesmos testes.

| ID   | Aquisição e processamento originais (ms) | Replays 1, 2, 3 (ms)     | Mediana (ms) |
| ---- | ---------------------------------------: | ------------------------ | -----------: |
| R01  |                                 6.758,03 | 383,22 · 378,09 · 394,33 |       383,22 |
| R01b |                                 7.815,86 | 379,52 · 373,64 · 377,36 |       377,36 |
| R02  |                                 2.931,21 | 188,55 · 181,02 · 180,05 |       181,02 |
| R03  |                                 5.499,35 | 442,53 · 448,76 · 440,64 |       442,53 |

Valores de `totalMs`, arredondados apenas para apresentação. As aquisições
R01 e R01b foram lidas dos metadados de tempo existentes. R02 mede um caminho
de erro. Não comparar esses tempos como se fossem trabalhos equivalentes.

## Deliberações de Gabriel

O solicitante confirmou que não há deliberação registrada. A proposta de
piloto não libera a coleta confirmatória. Associar a cada decisão responsável,
data, justificativa, versão e referência verificável.

| Item    | Escolha a revisar                                                                                    | Estado          |
| ------- | ---------------------------------------------------------------------------------------------------- | --------------- |
| D01     | Execução e geometria, soja declarada, limite MT × bioma Amazônia, janela e unidade territorial       | Pendente        |
| D02–D05 | Evento elegível, cobertura, corte e F, reclassificação, limiares, sobreposição e incerteza           | Pendente em P02 |
| D08     | Custódia, autorização nominal, validade do acesso, proteção e retenção de cada versão                | Pendente        |
| D10     | Quadro amostral, blocos, semente, separação, amostra proposta, referência independente e adjudicação | Pendente em P03 |

Até essas decisões, manter a avaliação vazia, a execução real em DRAFT e
a distinção entre reprodução técnica e validação ambiental.
