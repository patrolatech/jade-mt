# Matriz RQ × experimento • P03 1.0-rc1

[Protocolo e hipóteses](protocolo-v1.0-rc1.md) · [Registros necessários](dados-brutos.md) · [Congelamento](congelamento.md)

**RQ principal.** Como projetar e avaliar um oráculo ambiental que produza pareceres auditáveis a partir de dados geoespaciais públicos, preserve evidências suficientes para reprodução e vincule esses pareceres a um registro mínimo verificável em blockchain pública?

A resposta depende de identificar, para uma mesma execução, a tarefa possível, os registros necessários e o ponto de falha. Uma célula descreve o papel do experimento na pergunta. Não contém um resultado.

| Pergunta existente                                                   | E1 Reprodução                                   | E2 Adulteração                                   | E3 L0/L1                                     | E4 Desempenho e custo                 | E5 Recuperação                                   |
| -------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------ | -------------------------------------------- | ------------------------------------- | ------------------------------------------------ |
| Q1. Quais registros permitem reproduzir a triagem?                   | Principal. Por ID, medidas, ausências e motivos | Efeito de retirar ou trocar um item              | Arquivos recuperáveis em cada condição       | Tempo e volume por caminho            | Principal. Banco e arquivos após falha           |
| Q2. Quando falta evidência para decidir?                             | Principal. C01–C12, D1/D2 e D3                  | Preservação da justificativa                     | Fora da inferência ambiental                 | Separar abstenções de falhas          | Distinguir perda técnica de incerteza preservada |
| Q3. Quando a atestação pública acrescenta capacidade de verificação? | Identificar qual execução foi reproduzida       | Principal. Integridade contra referência externa | Principal. Comparação pareada de K, S, A e V | Acréscimo de tempo e taxa por tarefa  | Limite da recuperação com compromisso preservado |
| Q4. Quanto custa cada operação?                                      | Medições de aquisição e replay                  | Tempo por verificação                            | Diferenças no mesmo par                      | Principal. Síntese por fase e unidade | Tempo até histórico e até recuperação integral   |

## Rastreabilidade até o aceite

Os requisitos da tabela 3 do artigo são R1, escopo declarado, R2, insuficiência, R3, responsabilidade, R4, conteúdo verificável, e R5, histórico. As condições de aceite valem apenas para o ambiente estudado.

| Experimento e requisitos | Mecanismo e evidência de referência                                                                                 | Desfecho primário e regra                                                                                                              | Limite ou condição de bloqueio                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| E1 · R1, R2, R4, R5      | Captura original e recibos, histórico, gabarito analítico, reprocessamento offline                                  | Concordância integral nas três repetições por original. Zero diferença numérica no ambiente fixado. Ausências comparadas separadamente | Igualdade de status isolada não basta. Sem versão ou insumos, registrar a limitação                 |
| E2 · R3, R4              | Digest protegido antes da cópia, índice, manifesto JCS, páginas e mapa M0–M9                                        | Detectar todas as alterações previstas e não rejeitar originais válidos. Classificar falhas de formato, vínculo e ausência à parte     | Corrupção detectada localmente não demonstra ganho de Stellar                                       |
| E3 · R3, R4, R5          | Mesma assinatura, histórico de versão e diário de referência em ambas as condições. Leitura pública adicional em L1 | Pares por cenário e ordem. Ganho verificável somente por tarefa, nas duas ordens, sem declaração falsa                                 | Sem L0 comprovado ou sem confirmação de L1, não afirmar vantagem                                    |
| E4 · R1, R3, R4, R5      | Relógio, contador de bytes, recibos de execução e de taxa                                                           | Atribuição auditável a fase, origem e unidade ou motivo de ausência. Mediana, amplitude e Δ dentro do par                              | Sem tarifa efetiva, não converter a simulação em pagamento. Sem requisito externo, não declarar SLA |
| E5 · R2, R4, R5          | Cópia coerente, estado esperado, inventário externo e consulta posterior à restauração                              | Integridade integral dos registros anteriores ao corte em todos os ciclos. Incompletude detectada sem falso sucesso                    | Reinício isolado não demonstra recuperação de desastre                                              |

## Continuidade com os controles do protocolo de outubro

| Controle  | Uso na versão candidata                                                                         | Distinção necessária                                                                        |
| --------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| C01–C08   | E1, gabarito controlado e regressão. C08 também orienta E5                                      | Ausência de cobertura não equivale a falha de transporte                                    |
| C09–C12   | E1, sobreposição, igualdade no corte, mistura e falta de data                                   | Duas medições integrais não autorizam somar áreas                                           |
| I01       | E2, M1 e M2                                                                                     | Invariância de JCS após canonicalização e exigência de bytes canônicos no transporte        |
| I02       | E2, M3–M6, M8 e M9. E3, P3                                                                      | Alteração de conteúdo, substituição conjunta e troca de referência são controles diferentes |
| I03 e I04 | E3, negativa de autorização, revogação e bloqueio de sobrescrita. E4 mede a operação autorizada | Ensaios locais de contrato não comprovam disponibilidade de rede                            |
| I05       | E1, retirada de página. E2, M7. E3, P2. E5, F1 e F3                                             | Compromisso consultável não recompõe o conteúdo                                             |
| I06       | E4, custo e ciclo de vida sob autorização própria. E5 delimita a recuperação documental         | TTL na rede e backup do acervo são mecanismos diferentes                                    |

## Síntese por execução

Para cada UUID de origem, tabular as quatro tarefas de E3 (K, compromisso, S, estado vigente, A, arquivos, V, conferência), a reprodução E1, os motivos preservados e a recuperação E5. Usar “não previsto”, “bloqueado”, “falhou” ou “verificado” por célula e referenciar o registro bruto. Não preencher uma célula com o resultado de outro UUID. Separar o conjunto reservado, os controles e os pacotes B. E4 reaproveita observações dos outros experimentos sem somá-las como novas execuções. A avaliação com usuários terá matriz e base próprias após autorização.
