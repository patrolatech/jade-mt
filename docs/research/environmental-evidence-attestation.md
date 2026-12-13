# Evidência ambiental multifonte e atestação verificável na Stellar Testnet

**Experimento de 12/12/2026, horário de Cuiabá · H04 · JADE-ENV-0.2 em DRAFT · INCONCLUSIVE**

**Resultado principal.** A assinatura Ed25519 e o compromisso publicado na Stellar permitiram detectar a substituição integral do pacote quando comparados com referências confiáveis externas ao pacote. O ganho observado da Stellar foi a consulta do digest e do estado da atestação por outro caminho. Uma cópia antiga corretamente assinada continuou a indicar o controle como ativo após a revogação. O histórico assinado atualizado e o contrato informaram a revogação. A consulta pública funcionou sem os arquivos ambientais e sem chave privada. Para examinar ou reproduzir o estudo continuou sendo necessário recuperar os arquivos.

[Recibos, custos, tempos e ensaios](environmental-attestation/observations.json) · [Registro do replay](environmental-attestation/replay.txt) · [Ambiente da reprodução](environmental-attestation/replay-runtime.json) · [Tempos das 55 combinações reexecutadas](environmental-attestation/replay-metrics.csv) · [Scripts](../../scripts/environmental-evidence/)

## 1. Caso, escopo e auditoria do repositório

H04 foi escolhido pela divergência temporal entre a supressão de referência até 2020 e o incremento reportado em 2024. A [análise das geometrias](forest-conversion-validation.md) encontrou 98,22% do incremento na camada complementar m2020. A janela H04 e o incremento maior têm denominadores distintos. A [série histórica](forest-conversion-poc.md) e as observações complementares não demonstram uma única data de conversão agrícola. A apresentação de evidência inclui o conflito, em vez de exigir a escolha de uma classificação vencedora.

| Camada          | Registro neste experimento                                                                                                                                                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API operacional | `JADE-ENV-0.1` em draft. As capturas existentes fornecem contexto de aquisição. Não foi criada uma validação persistida de H04. O campo `apiValidationId` é nulo.                                                                                                                   |
| Experimento     | Estudo offline `forest-conversion/v1`, execução `study-pVL7YB`, concluída em 12/12/2026 às 23:15:00.436 UTC. Segunda execução preservada em `study-2dp66a`. Caso H04, condição local `unresolved`, cobertura desconhecida, unidade inconclusiva, lote e período produtivo ausentes. |
| Revisão         | O acervo de avaliação posterior é suplementar. Pareceres humanos e referência independente pendentes. Os pacotes cegos, a chave dos identificadores e as respostas privadas foram excluídos do pacote de divulgação controlada.                                                     |
| Atestação       | Identifica o registro experimental e seu compromisso. A situação Active ou Revoked é a da publicação. Nenhuma dessas situações aprova a metodologia ou altera o resultado ambiental.                                                                                                |

A inspeção local encontrou `codex/testnet-evidence-demo`, `master` e a referência local `origin/master` em `0ffdfe2c49d170e46d8d1d9abbb7b0b628d5a025`. A branch local `review/testnet-evidence-demo` tem um commit adicional, `d538d9c523e6d4229ceeb4ab0933bce59ab5b42a`, com a demonstração anterior. A árvore de trabalho já continha arquivos alterados e não rastreados, inclusive estudos, código de evidência, cliente e mudanças do contrato. O cliente local não era idêntico ao dessa branch. Não houve troca de branch, publicação de código ou alteração do contrato nesta etapa.

| Componente existente                                                                                                                                | Reutilização e mudança                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Manifesto e pacote 0.1](../../packages/evidence/src/evidence-bundle.ts)                                                                            | Exige `StoredValidation` concluída com UUID, páginas e metodologia 0.1. Continua disponível com suas regras originais.                                                                                                                                                                              |
| [Evidência 0.2](../../packages/evidence/src/multisource.ts)                                                                                         | Novo perfil de estudo offline. Usa JCS e SHA-256 existentes, hash de geometria e inventário de arquivos com tamanho e digest. Acrescenta leitura em fluxo para arquivos grandes.                                                                                                                    |
| [Histórico assinado](../../packages/evidence/src/signed-history.ts)                                                                                 | Assinatura documental e declarações de estado separadas do manifesto, com versão, digest anterior e verificação por chave pública fixada de forma independente.                                                                                                                                     |
| [Oráculo](../../packages/environmental-oracle/experiments/forest-conversion/) e [API](../../apps/api/src/modules/validations/validation.service.ts) | Nenhuma mudança no decisor ou na persistência. Reutiliza os artefatos reais e os scripts de replay. Sem endpoint adicional.                                                                                                                                                                         |
| [Cliente](../../packages/stellar/src/testnet-client.ts) e [demo](../../packages/stellar/src/testnet-demo.ts)                                        | Reuso do RPC, preparação, assinatura, confirmação, leitura e identidade restrita à Testnet. A extensão admite a etiqueta exata `JADE-ENV-0.2-DRAFT` com identificadores opacos e apenas INCONCLUSIVE. O caminho antigo mantém a etiqueta 0.1.                                                       |
| [Contrato](../../contracts/jade-attestation/src/lib.rs)                                                                                             | Reutilização da implantação da demonstração anterior. O build Rust local com dependências fixadas coincidiu com o Wasm consultado na rede. O construtor inicializa Admin. A emissão valida a igualdade com Admin e exige autorização. A revogação exige Admin. Não há necessidade de novo contrato. |

A [demonstração 0.1](testnet-demo.md) usa páginas sintéticas para testar o fluxo persistido. Aqui o objeto é o registro real de pesquisa. O campo `validation_id` da ABI é uma string e recebe um identificador de execução experimental com prefixo próprio. Não representa uma consulta GET por UUID. A árvore local relevante foi congelada no pacote, incluindo fontes, testes, scripts, configuração, Wasm, documentação metodológica e lockfiles. O inventário identifica os bytes efetivos. O SHA do commit base sozinho não reproduz a entrega.

## 2. Modelo e recuperação

**Perfil** `jade-evidence/0.2` com `forest-conversion-research/1`. O identificador principal usa `fc02-` seguido do SHA-256 da representação canônica de estudo, caso, conclusão temporal da execução e digest do arquivo original do caso. O prefixo `rv02-` reserva um segundo registro para o controle de revogação sobre a mesma evidência. Ambos os propósitos aparecem no histórico assinado. Mudar o prefixo não cria uma segunda análise ambiental.

| Componente                      | Conteúdo e vinculação                                                                                                                                                                                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bundle/workspace/`             | Entradas, respostas WFS e WLTS, faixas raster originais, catálogos, grades e recortes, geometrias, classes, datas, medições, regras, resultados, código e versões. Inclui o contexto dos outros recortes porque os scripts executam comparações conjuntas. |
| `bundle/study.json`             | Seleção de execução e caso, fontes, versões conhecidas ou nulas, metodologia, referências, observações, limitações e base Git.                                                                                                                             |
| `bundle/bundle-files.json`      | Inventário JCS de 4.076 artefatos com SHA-256 dos bytes e tamanho individual. Nomes relativos restritos, sem travessia de caminho, symlinks, arquivos extras ou ausentes.                                                                                  |
| `bundle/evidence-manifest.json` | Projeção canônica do caso e do estudo, versão, condição de aprovação, geometria, conflitos, questões abertas, resultado e endereço de conteúdo do inventário.                                                                                              |
| `bundle/manifest.sha256`        | Marcador local para diagnóstico. A verificação de 0.2 exige também um compromisso externo.                                                                                                                                                                 |
| `signed/`                       | Assinatura Ed25519 dos bytes canônicos do manifesto e um diretório por publicação. A revisão 1 é ativa. A revisão 2 do controle é revogada e referencia o hash do primeiro registro assinado.                                                              |
| `testnet/`                      | Preparação, hash previsto, confirmação, resultado XDR, chamada, ledger, custos e leitura de volta. Fica fora da estrutura comprometida para evitar dependência circular.                                                                                   |

O inventário compromete as respostas brutas antes de qualquer interpretação. JCS é aplicado aos documentos estruturados do protocolo, conforme o [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785). Mantive os bytes originais de cada página e faixa. Não refiz digest a partir de JSON analisado, raster decodificado ou texto reconstruído. O ZIP do Marco é o original, com a cópia expandida de 2,65 GB recuperável por extração e conferência contra o digest histórico. Os registros de versão de produto indisponíveis continuam nulos. As versões por cena constam nos artefatos vinculados. As fontes que usam os mesmos sensores continuam correlacionadas.

O SHA-256 do inventário integra `evidenceUri` como URN. O SHA-256 do manifesto JCS é o `evidenceHash`. O verificador confere esse valor externo, exige representação canônica, valida a lista exata e cada corpo de arquivo e reconstrói o manifesto a partir dos artefatos conferidos. A verificação estrutural não reclassifica o território. O replay científico é uma segunda operação.

| Medida observada                                                 |                     Valor |
| ---------------------------------------------------------------- | ------------------------: |
| Artefatos indexados                                              |                     4.076 |
| Soma dos bytes indexados                                         |             1.842.137.886 |
| Inventário                                                       |             876.916 bytes |
| Manifesto                                                        |               3.289 bytes |
| Assinatura documental                                            |                  64 bytes |
| TAR de distribuição controlada                                   |       1.846.242.304 bytes |
| Kit de verificação comprimido                                    |              68.159 bytes |
| Composição inicial                                               |               7.512,21 ms |
| Verificação durante a composição                                 |               1.518,09 ms |
| Recuperação por cópia local e verificação                        | 4.120,12 ms e 1.560,09 ms |
| Verificação do TAR extraído pelo kit, com assinatura e histórico |               1.942,84 ms |

**Acesso.** Repositório local privado com diretório de lançamento 0700, TAR 0600, entradas de versão criadas exclusivamente e chaves fora do pacote. A chave de assinatura documental foi gerada para o experimento e mantida separada da identidade da Testnet. A verificação requer autenticar a chave do emissor por canal independente. A posse dessa chave não comprova vínculo institucional. Os arquivos não são criptografados pelo empacotador, nem há serviço remoto ou controle de acesso por usuário na aplicação. Transportar e disponibilizar o TAR somente por canal autorizado. Um usuário com controle total do armazenamento pode apagar histórico. A assinatura detecta falsificação, enquanto a detecção de apresentação de uma versão antiga exige uma referência de atualidade.

## 3. Publicação e recibos reais

Rede Stellar Testnet, protocolo 30 observado, cliente `@stellar/stellar-sdk` 17.4.0, CLI 27.1.0. Contrato e administrador confirmados por consulta de instância e comparação do Wasm local. A conta isolada da demonstração foi signatária, pagadora e administradora. A [autorização do contrato](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization) vincula a chamada à conta autorizada. A Stellar não interpreta a legislação ou os dados geográficos.

| Referência              | Valor                                                                   |
| ----------------------- | ----------------------------------------------------------------------- |
| Contrato                | `CAMVAL6SWRUEZ2MAMSYGCWHJOAS6BROZ6L4IDVF6P3TQQVD3UGF3WDW3`              |
| Administrador público   | `GCV7JPLNS77G6ZQ5LYEBZZKMMKWAUFYVNNCK22JY6ET7CZNDYE7QKM2L`              |
| SHA-256 do Wasm         | `6075100d95424a94d60280095317d7be09a5da6e4ae45840f4e6300f96b129e0`      |
| Identificador principal | `fc02-129e2edafa2197e04e3a3adcfc6e9c66e41f004e6eb3fc8ede6fbefce2aaac95` |
| Controle                | `rv02-129e2edafa2197e04e3a3adcfc6e9c66e41f004e6eb3fc8ede6fbefce2aaac95` |
| SHA-256 do inventário   | `6db71dfd2c8d7412381c7606a137f6192b34f6dbef0d1658e40a283b29f27f57`      |
| **evidenceHash**        | `45d63a9795974e689bc81030a5bfeefdf19ccb3011c728e0dd2cf934f708f103`      |

| Operação e link de consulta                                                                                                          |    Ledger | UTC            | Simulação estimada em stroops | Cobrança no XDR em stroops | Submissão até confirmação | Total medido |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------: | -------------- | ----------------------------: | -------------------------: | ------------------------: | -----------: |
| [Principal](https://stellar.expert/explorer/testnet/tx/4d53beef3727c1ea8b3cbcbf906cb8a9e518f16657f320c5941392f1f719eae4)             | 6.219.260 | 12/12 23:59:12 |                     4.213.609 |                  3.660.431 |               4.092,23 ms |  6.289,47 ms |
| [Controle](https://stellar.expert/explorer/testnet/tx/9921f372f10e5a95219d19e4ace68dfc943674734363073447970d5d7114269f)              | 6.219.261 | 12/12 23:59:17 |                     4.213.609 |                  3.660.431 |               1.724,22 ms |  3.910,63 ms |
| [Revogação do controle](https://stellar.expert/explorer/testnet/tx/7ce654f68b283a57074e7370d949f4f5c68b96da676d70711470b3465bd5f44f) | 6.219.272 | 13/12 00:00:12 |                         9.251 |                      4.386 |               6.439,52 ms |  8.620,08 ms |

Todas as operações tiveram `SUCCESS` e foram verificadas novamente por RPC. Os links de explorador são uma conveniência. Os [recibos com XDR e medições](environmental-attestation/observations.json) preservam a evidência observada. As últimas leituras conjuntas registraram o principal **Active** no ledger 6.219.276 e o controle **Revoked** no 6.219.277. Em ambos, o digest coincidiu e permaneceram `JADE-ENV-0.2-DRAFT` e `INCONCLUSIVE`. Nenhuma coordenada, imagem, identificação comercial ou parecer humano foi argumento da chamada.

A cobrança incremental da emissão principal foi de 0,3660431 XLM de teste. Com o controle e sua revogação, o total foi 0,7325248 XLM de teste. Usei `feeCharged` do resultado, separando-o do orçamento simulado. Ver [unidades e taxas](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering). A implantação já existente não foi cobrada novamente. O tempo total por operação começa na preparação, inclui confirmação, nova consulta da transação e leitura. Exclui composição, validação prévia e implantação. Custos de infraestrutura, armazenamento, renovação e trabalho humano não foram monetizados.

## 4. Comparação com a custódia assinada

### Controles e resultado

Os braços compartilham os mesmos bytes de evidência, assinatura, autoridade documental, histórico e permissões. A usa exclusivamente o repositório assinado. B acrescenta a consulta do compromisso e estado publicados. O ensaio aproveita o [desenho P03, E2–E5](p03/protocolo-v1.0-rc1.md), com um caso, um controle separado e duas épocas. É uma execução preliminar. Não cumpre as repetições e a contrabalança de ordem do estudo confirmatório.

| Tarefa                          | A · repositório assinado                                                                                                     | B · mesmo repositório e Stellar                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Integridade e origem documental | Assinatura do manifesto, hashes e referência confiável detectaram alterações.                                                | Mesmas verificações e confronto com o valor recuperado da rede.                                     |
| Autoridade                      | Chave pública confiável do emissor documental.                                                                               | Adicionalmente a conta autorizada pelo contrato identificado e conferido.                           |
| Histórico e revogação           | A cadeia de duas versões validou a revogação. A versão antiga isolada permaneceu uma assinatura válida de um estado passado. | O estado público mostrou Revoked mesmo na consulta isolada por ID e sem material privado.           |
| Sem acesso aos arquivos         | Uma cópia previamente obtida pode ser conferida. Sem cópia ou outro canal não se recupera o acervo.                          | O kit isolado conseguiu ler o compromisso e a situação. A rede não recuperou imagens ou documentos. |
| Rede ausente                    | O verificador de pacote e assinatura operou offline.                                                                         | A mesma via documental continua disponível. Não houve ensaio de queda real do RPC.                  |
| Operação                        | Chave Ed25519, arquivo privado, histórico, controle de atualização e restauração.                                            | Acrescenta RPC, conta da rede, contrato, autorização, taxas, retenção e reconciliação.              |

**Teste de adulteração.** Usei uma cópia descartável e preservei o original. Alteração de um byte raster, modificação do resultado derivado H04, mudança do manifesto, remoção do arquivo, substituição da versão e troca do inventário foram rejeitadas. Uma substituição coerente de nota com novo inventário, manifesto e todos os marcadores locais passou quando o próprio digest substituto foi tratado como referência. Foi rejeitada pelo digest original confirmado na rede e pela assinatura documental original. Os testes sintéticos também cobrem emissor estranho, arquivos extras, symlinks e regressão para versão assinada antiga. A assinatura já oferecia a proteção contra a substituição por terceiro sem a chave. O ganho da rede é fornecer um ponto adicional de consulta e responsabilização.

| Época do controle |     A total | B verificação local | B consulta pública adicional |     B total |
| ----------------- | ----------: | ------------------: | ---------------------------: | ----------: |
| Ativo             | 2.275,71 ms |         1.481,87 ms |                  1.342,98 ms | 2.824,86 ms |
| Revogado          | 1.890,88 ms |         1.423,65 ms |                  1.338,09 ms | 2.761,76 ms |

A assinatura e a gravação das duas declarações iniciais levaram 3,34 ms, excluída a geração da chave e a verificação do pacote. A atualização assinada do controle foi medida em 13,97 ms com leitura e conferência do estado. As duas consultas sem conteúdo tiveram duração de 1.247,41 e 1.266,20 ms. A comparação preservou a cópia do manifesto, assinatura e estado ativo antes de revogar. Em seguida a referência atualizada detectou a defasagem dessa cópia. Não houve desligamento físico do repositório. O isolamento consistiu em consultar com a chave pública e o identificador sem fornecer a pasta do pacote. Uma consulta adicional foi executada a partir do kit reduzido.

Os tempos locais variam com a ordem A→B e o cache do sistema. A coluna de consulta pública mede melhor o trabalho adicional que a subtração de dois totais não controlados. Não há inferência estatística a partir de uma única execução por época. Um histórico assinado com distribuição por múltiplos meios independentes e checkpoints atualizados poderia oferecer resultado equivalente em vários cenários. A Stellar acrescenta outra infraestrutura de consulta, com custos próprios.

## 5. Instruções reproduzíveis

### Materiais locais e confiança

Os arquivos novos estão em `.data/environmental-evidence/`, fora do Git. O TAR é para acesso autorizado. O kit separado contém apenas código, schemas e arquivos de build para verificação. Não inclui o acervo nem segredos. A cópia completa de trabalho está em `h04-v1/bundle/workspace/`. O conteúdo do TAR foi extraído novamente e conferido com o kit. O uso do kit exige verificar sua procedência antes de executar código.

Obter de fonte confiável o contrato, Wasm, identidade esperada e o identificador. Para A, obter também a chave pública do emissor documental e uma referência recente de estado. Conferir os digests por canal independente. Um invasor capaz de trocar o pacote e a única cópia das referências pode enganar o verificador.

```sh
id=fc02-129e2edafa2197e04e3a3adcfc6e9c66e41f004e6eb3fc8ede6fbefce2aaac95
controle=rv02-129e2edafa2197e04e3a3adcfc6e9c66e41f004e6eb3fc8ede6fbefce2aaac95
digest=45d63a9795974e689bc81030a5bfeefdf19ccb3011c728e0dd2cf934f708f103
emissor=302a300506032b657003210069bbf730dc856f3639289ca866082f048c58e8876107dcae25bb1e835deb7c37
cabeca=fe53bdd40442078d8fbc27806629f7f6bcdd7f4b39b82b3aeb46e18b935aa613
```

Os valores acima são públicos. A cabeça é o digest da revisão 2 do controle nesta época. O emissor é SPKI DER em hexadecimal. Não confundir com a conta Stellar. No checkout de pesquisa preparado, usar Node 24.5.0 e pnpm 10.34.5. Os comandos de verificação não assinam nem submetem transações.

```sh
pnpm install --frozen-lockfile
pnpm build:packages
p=scripts/environmental-evidence
d=.data/environmental-evidence/h04-v1
node --import tsx "$p/network.ts" lookup "$id"
node --import tsx "$p/network.ts" lookup "$controle"
node --import tsx "$p/offline.ts" verify "$d" "$digest" "$emissor" "$cabeca"
node --import tsx "$p/network.ts" check "$d" "$digest" "$emissor"
```

`lookup` requer RPC, contrato e conta pública, sem pacote ou chave de assinatura. `verify` exige o digest externo e, com os dois parâmetros adicionais, verifica assinatura, histórico e proteção contra retornar à revisão 1 do controle. A omissão da chave faz somente o exame de integridade. `check` repete a leitura e verifica ledger, hash, sucesso e conteúdo da chamada para as transações esperadas. A disponibilidade de transações históricas no [getTransaction](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction) é limitada. Se o histórico sair da janela, distinguir indisponibilidade de uma falha de integridade. Ver também [getLedgerEntries](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries) e os [resets de Testnet](https://developers.stellar.org/docs/networks).

### Recuperação por terceiro autorizado

Em diretório novo com os dois arquivos recebidos e as variáveis acima, conferir primeiro o transporte. O hash do TAR é distinto do compromisso do manifesto. Guardar a versão recebida intacta.

```sh
set -eu
umask 077
echo 'd2469c4da49cdc78d157dd88c1a242880e513a6b2da21cac4e17f82cb6dc11cc  JADE-verifier-kit.tar.gz' | shasum -a 256 -c -
echo '01a238fd428e7f250cd3c6e35320a13be6861988dccb075891bd87688448b43f  H04-v1.tar' | shasum -a 256 -c -
mkdir kit entrega
tar -xzf JADE-verifier-kit.tar.gz -C kit
tar -xf H04-v1.tar -C entrega
cd kit
pnpm install --frozen-lockfile --ignore-scripts
pnpm build:packages
node --import tsx scripts/environmental-evidence/offline.ts verify ../entrega "$digest" "$emissor" "$cabeca"
node --import tsx scripts/environmental-evidence/network.ts lookup "$id"
```

Na execução local o cache já continha as dependências e a instalação usou também `--offline`. Outra máquina precisa do cache ou de acesso ao registro de dependências. Não distribuir a identidade privada. O pacote não fornece dependências binárias de terceiros, Docker, banco ou garantia de rede.

### Reexecução das evidências

Em cópia descartável fora do pacote, com `DATABASE_URL` exportada para um PostgreSQL 17 local descartável com PostGIS 3.5.2 ativo, repetir a partir do diretório pai de `entrega`. O arquivo original permaneceu íntegro.

```sh
cp -R entrega/bundle/workspace reproducao
cd reproducao
pnpm install --frozen-lockfile --ignore-scripts
pnpm build:packages
p=packages/environmental-oracle/experiments/forest-conversion
v="$p/validation"
d=.data/research/forest-conversion/v1
unzip -n "$d/marco.zip" -d "$d"
shasum -a 256 -c "$p/v1/inputs.sha256"
node packages/environmental-oracle/experiments/run.mjs verify
node "$p/inspect.mjs"
node "$p/jrc.mjs"
node "$p/study.mjs"
```

Usar o diretório de saída impresso pela última chamada para verificar `replay.sha256`. Os scripts de análise complementar recebem a mesma cópia local sem `--acquire`.

```sh
checks="$PWD/$p/v1/replay.sha256"
replica=$(ls -td "$d"/runs/study-* | head -1)
(cd "$replica" && shasum -a 256 -c "$checks")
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
node "$v/inventory.mjs"
for t in events pairs rejected sampling sampling-scl additional-use timeseries ablation; do
  cmp "$v/results/$t.csv" ".data/research/forest-conversion/validation-v1/$t.csv"
done
```

A variável `replica` seleciona a pasta mais recente na cópia isolada. Conferir se é a mesma saída impressa pelo estudo. Nesta execução foi `study-W24W1l`. A recuperação usou apenas a árvore materializada no pacote, dependências no cache e PostGIS descartável. Os 13 arquivos reproduzíveis e oito tabelas conferiram. As novas medições de tempo ficaram separadas. O índice complementar voltou a identificar 1.403 respostas e 3.099 objetos com digest `c4dd4a537dc6fb8d106098df3996a9bd1d6ba030409fd996fb816d6b1320d17f`. O reprocessamento foi feito no mesmo computador. A portabilidade para outro ambiente ainda exige ensaio externo.

### Ordem de produção das observações

Da raiz da revisão local com o acervo, antes de publicar, executei o build Rust normal, verifiquei o Wasm e o administrador e usei os scripts abaixo. A composição exige uma pasta nova. As ações de emissão e revogação são históricas e não integram o roteiro de conferência do auditor. Não repetir os identificadores já ocupados. Os scripts não tentam substituir atestações.

| Fase                   | Comando ou parâmetros da execução                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Build do contrato      | `cargo build --offline --release --locked --target wasm32v1-none -p jade-attestation`             |
| Empacotamento          | `node --import tsx scripts/environmental-evidence/compose.ts .data/environmental-evidence/h04-v1` |
| Assinatura             | `offline.ts sign DIRETORIO DIGEST`                                                                |
| Ensaios de integridade | `trials.ts DIRETORIO DIGEST EMISSOR`, apenas cópias isoladas                                      |
| Emissão                | `network.ts issue DIRETORIO DIGEST EMISSOR`, duas chamadas na Testnet                             |
| Época ativa            | `compare.ts DIRETORIO CONTROLE EMISSOR active`                                                    |
| Revogação separada     | `network.ts revoke-control DIRETORIO DIGEST EMISSOR`                                              |
| Época revogada         | `compare.ts DIRETORIO CONTROLE EMISSOR revoked`, depois `network.ts check`                        |

O lançamento usa criação exclusiva. Se houver interrupção após a preparação, examinar os hashes gravados antes de iniciar outra operação. Não há atomicidade entre publicar a declaração assinada e atualizar a rede. As cópias de teste foram descartadas depois da conferência. Os recibos e registros de resultados permanecem preservados. A instalação offline da recuperação inicialmente encontrou uma restrição do sandbox no registro do cache pnpm. A execução permitida posteriormente completou o build sem baixar dependências. Não houve falha de confirmação de transação.

**Regressão.** `pnpm test` passou em 230 testes, e `pnpm typecheck` passou no monorepo. A conferência offline adicional de um pacote real da demonstração sintética 0.1, com seis artefatos e digest histórico `063491cd04fffaa6b709a9309906818319fd168f4ba3481d73dbee4a433ad121`, também passou. Esse último ensaio verificou a compatibilidade do formato anterior sem consultar novamente a transação antiga.

## 6. Texto para a dissertação

A auditabilidade da análise ambiental multifonte depende da possibilidade de identificar os insumos efetivamente empregados, reproduzir as transformações e examinar as incertezas associadas à interpretação. Como produtos de monitoramento podem ser revistos e uma única execução pode reunir respostas vetoriais, recortes raster e observações temporais, a preservação de endereços de consulta isolados não garante a reconstrução do estudo. No JADE-MT, um inventário de arquivos vinculado ao manifesto comprometeu os bytes adquiridos, o processamento e as ressalvas do caso H04.

A comparação conservou o mesmo pacote, assinatura documental e histórico de estados nos dois braços. A configuração adicional registrou na Stellar Testnet o compromisso do manifesto, uma identidade opaca, a versão metodológica, o resultado inconclusivo e a autoridade da publicação. Foi possível recuperar o pacote e reproduzir o processamento local. A substituição coerente de conteúdo e marcadores locais foi detectada tanto pela assinatura preexistente quanto pelo compromisso externo. Não se observou necessidade de uma rede pública para detectar essa alteração quando a autoridade documental já era conhecida e a assinatura original permanecia disponível.

A diferença observada apareceu na consulta do estado. Depois da revogação experimental, uma cópia assinada antiga continuou válida como evidência de emissão anterior. O histórico atualizado e o contrato indicaram revogação. A possibilidade de consultar o contrato sem dispor do repositório introduziu um canal adicional de verificação sob uma política de autorização explícita. Essa propriedade exige disponibilidade da rede e do estado consultado e não restaura os arquivos ambientais.

O ensaio tem limitações de generalização por usar um caso principal, um controle, uma única autoridade da rede, a mesma máquina e medições em ordem fixa. O comportamento e os custos de Testnet não representam produção. A custódia local, a distribuição de chaves, a retenção dos arquivos e o acesso ao RPC são pressupostos de confiança. O compromisso criptográfico preserva a relação verificável entre a publicação e o material disponibilizado. A correção ambiental, a procedência institucional do dado e a conformidade jurídica permanecem questões independentes.
