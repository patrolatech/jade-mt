# Checklist de congelamento • P03 1.0-rc1

**Formulário para preenchimento humano. Todas as decisões estão abertas.** Marcar um item somente com referência verificável. Ausência de decisão não vale como aceite. Uma revisão metodológica não concede permissão para usar chaves, realizar transações ou publicar material.

[Protocolo](protocolo-v1.0-rc1.md) · [Matriz](matriz-rq.md) · [Dados](dados-brutos.md) · [Deliberação ambiental](../../methodology/JADE-ENV-0.1-P02-registro.md)

## A. Antes do sorteio e da coleta

| Campo do ato                                                             | Preenchimento |
| ------------------------------------------------------------------------ | ------------- |
| ID, revisão candidata, revisão anterior e motivo da mudança              |               |
| Pesquisador, orientador, revisores, data UTC e referência da decisão     |               |
| Hipóteses, controles, escopo, resultados permitidos e questões excluídas |               |
| Aprovações e condições de acesso, responsável pela custódia e prazo      |               |
| Versão do código, ambiente, conjunto de dados, instrumentos e hashes     |               |
| Escopo liberado por experimento, bloqueios específicos e data de revisão |               |

- [ ] Ratificar RQ, Q1–Q4, R1–R5, parâmetros de E1–E5 e o alcance exclusivamente técnico desta etapa. Identificar as escolhas que permanecem pendentes em D01–D05, D08 e D10.
- [ ] Congelar esta versão, matriz, esquema, scripts analíticos, gabaritos, mapa de mutações e plano de tentativas antes dos desfechos. Depositar cópia datada e hash em custódia separada. Não fazer o índice depender do próprio hash.
- [ ] Registrar SHA do commit, alterações rastreadas e arquivos locais necessários, verificação de árvore, lockfile, scripts, dependências, SO e arquitetura, Node, pnpm, PostgreSQL, PostGIS, GEOS, PROJ e, quando aplicável, Rust, SDK, contrato e rede. Testar reconstrução em cópia limpa. Não incluir segredos no inventário.
- [ ] Identificar versões do adaptador, metodologia DRAFT, conjunto de camadas, máscaras, edições conhecidas, C e alcance de F. Sem F demonstrado, restringir a descrição à captura.
- [ ] Separar desenvolvimento, bancada e amostra reservada. H01 permanece histórico. Não mover os grupos de Sinop ou outros casos conhecidos para a avaliação final.
- [ ] Aprovar blocos, escalas, margem de dependência, fontes dos limites, quadro elegível, ID anterior ao sorteio, semente, algoritmo, ordem e critérios de exclusão. Registrar contagens de candidatos, duplicatas, exclusões e déficits.
- [ ] Fixar a comparação primária exata no ambiente congelado, zero m² e zero ponto percentual de diferença, regras de ausência, casos sem denominador, limites de tempo, falhas, censuras, aquecimentos, ordem e análises suplementares. Manter erros e resultados desfavoráveis.
- [ ] Congelar o conjunto de tentativas previstas com ID do estudo, braço, condição, ordem, repetição, método de análise e resultado esperado dos controles. Preservar registro de impedimentos e da decisão de prosseguir ou suspender por experimento.

## B. Antes de cada experimento

| Experimento | Condições mínimas a verificar                                                                                                                                                                                                      | Decisão, referência e pendências |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| E1          | Novos grupos reservados, captura e cópia separadas, recibos verificáveis, gabaritos conferidos, comparador por feição e instalação limpa. Três replays por captura reproduzível.                                                   |                                  |
| E2          | Quatro pacotes B recuperáveis, referência externa protegida, campo e valor de cada mutação definidos, original intacto. M0–M9 e controles anteriores e posteriores.                                                                |                                  |
| E3          | L0 assinado e versionado disponível, inclusive histórico de estado autenticado. L1 conserva a mesma base. Paridade documental comprovada, visibilidade e acesso fixados. Autorização de rede e de eventual uso de chaves separada. |                                  |
| E4          | Fronteiras e relógios conferidos, serialização da carga, condições de cache, orçamento, moedas e fontes de custos fixados. Contar uma só vez fases reutilizadas.                                                                   |                                  |
| E5          | Somente clones descartáveis. Backup coerente testado, referência externa, pontos de interrupção, restauração limpa, responsáveis e inventário de perdas. Três ciclos por condição.                                                 |                                  |

- [ ] Para E3, lacrar as épocas ativa e revogada por UUID. Preparar P0–P5, a posse anterior e o roteiro K/S/A/V. Alternar sequências e bloquear vazamento de referências. Sem paridade, não interpretar o contraste.
- [ ] Para E4, separar emissão, revogação, consulta, extensão, restauro, simulação e pagamento comprovado. Se parte das taxas não for acessível, delimitar expressamente a análise.
- [ ] Para E5, impedir acesso acidental aos originais, à produção e a cópias em cache. Demonstrar que o defeito realmente ocorreu. Preservar registros em andamento e não fabricar sua conclusão.

## C. Após a aquisição e antes da análise

- [ ] Preservar todas as tentativas, inclusive as falhas, com tempos UTC, relógios monotônicos, recibos, falhas de protocolo e versões. Conferir a integridade dos bytes brutos antes da decodificação. Nunca reformatar capturas.
- [ ] Fechar uma segunda edição imutável com as capturas, os documentos assinados e os dados observados. Registrar hashes e cadeia de custódia em local confiável. Manter a cópia de trabalho separada.
- [ ] Validar cada linha com o esquema e executar as verificações relacionais. Conciliar tentativas previstas e realizadas, chaves, denominadores e grupos. Conservar valores nulos com motivos.
- [ ] Conferir que a API padrão continua em DRAFT e que a proposta aparece apenas por injeção explícita em controles sintéticos. Nenhum erro operacional ou ausência de medida se torna zero ou aprovação ambiental.
- [ ] Identificar desvios sem alterar os critérios da rodada. Reexecuções são suplementares. Correção de código, vazamento de casos ou mudança de tolerância gera nova edição e reavaliação dos casos afetados.
- [ ] Executar a análise em cópia congelada, revisar uma amostra de cada estrato e todos os casos discordantes com outro revisor, registrar critérios não atendidos e preservar as limitações.
- [ ] Verificar a distinção entre dados de desenvolvimento, resultados técnicos, hipóteses, tarefas futuras e inferência ambiental. Não declarar acurácia sem referência independente nem divulgar dados sem autorização específica.

## D. Condição independente para o episódio naturalístico

- [ ] Formalizar a parceria, acesso, autorizações institucionais e avaliação ética aplicável antes de recrutar ou coletar.
- [ ] Aprovar a unidade tarefa por pessoa, seleção de emissores e revisores, amostra justificada, consentimento aplicável, retirada, instruções e gabaritos independentes.
- [ ] Congelar a ordem das tarefas e controles de aprendizagem, medidas de acerto e esforço, análise por papel, proteção de identidades, retenção e descarte em base separada.

## Registro de desvios e encerramento

| Data e ID | Experimento e tentativa | Regra afetada e motivo | Destino na análise | Responsável, revisão e evidência |
| --------- | ----------------------- | ---------------------- | ------------------ | -------------------------------- |
|           |                         |                        |                    |                                  |

| Decisão final do responsável                                         | Registro |
| -------------------------------------------------------------------- | -------- |
| Experimentos efetivamente concluídos e critérios atendidos           |          |
| Experimentos bloqueados, falhas, pendências e limites de comunicação |          |
| Inventário final, localização sob acesso controlado e hashes         |          |
| Responsável, data e referência verificável da deliberação            |          |
