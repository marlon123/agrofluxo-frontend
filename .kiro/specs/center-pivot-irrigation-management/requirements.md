# Requirements Document

> Documento de requisitos em PT-BR. Os títulos de seção exigidos pelo validador de formato ficam em inglês.

## Introduction

Esta spec adapta o frontend ao manejo de irrigação por **pivô central**, já implementado no backend pela spec `center-pivot-irrigation-timing` (repositório `C:\dev\saas-manejo-irrigacao-be`, metodologia `WATER_BALANCE_AFD` versão "4.0").

### O que mudou no backend (contrato da API)

| Área | Mudança | Impacto no frontend |
|---|---|---|
| Plano de manejo (`POST` e `PUT` em `/api/v1/areas/{areaId}/management-plans`) | Novo campo **obrigatório** `irrigationSystem`, com os valores `SPRINKLER` e `CENTER_PIVOT`. Sem valor padrão: requisição sem o campo, ou com outro valor (inclusive `DRIP`), recebe HTTP 400 com `violations[]` e `field` igual a `irrigationSystem`. | O formulário atual de plano passa a falhar com 400. É uma quebra de contrato que precisa ser corrigida. |
| Plano de manejo (respostas) | `irrigationSystem` é devolvido em criação, atualização, consulta e listagem. Planos antigos foram migrados para `SPRINKLER`. | Exibir o sistema do plano. |
| Atualização do plano | `irrigationSystem` pode ser alterado junto de F, taxa do aspersor, TR e data final. Cultura e solo continuam imutáveis. | O modo de edição deve permitir trocar o sistema. |
| Balanço hídrico, `inputs.irrigationSystem` | Instantâneo do sistema do plano no momento do cálculo. Nulo em balanços anteriores à metodologia 4.0. | Tipo novo e leitura tolerante a nulo. |
| Balanço hídrico, `results.pivotTiming` | Objeto com `status` (`CONFIGURATION_FOUND` ou `REIRRIGATION_REQUIRED`), `speedPercent`, `depthMm` e `lapTimeHours`. Presente só em dia recomendado de plano de pivô; nulo nos demais casos. | Exibir velocidade, lâmina e tempo de volta, e o aviso de nova irrigação. |
| Balanço hídrico, `results.operatingTime` | Em plano de pivô com recomendação, é o tempo de **uma volta** do pivô (em `REIRRIGATION_REQUIRED`, 74,40 h = 74 h 24 min). Em aspersor continua `DH ÷ taxa`. | O rótulo "Tempo de aspersor" fica incorreto para pivô. |
| Área, `irrigationSystemType` | Campo legado, obsoleto no OpenAPI e sem efeito em cálculo. Continua aceito e devolvido. | Não usar o campo para decidir nada. Preservá-lo nas atualizações da área. |
| Balanço hídrico, requisições | Sem mudança (cálculo, irrigação manual, reprocessamento). | Nenhuma. |

A taxa do aspersor (`sprinklerRateMmPerHour`) continua obrigatória em todo plano, inclusive de pivô, mas não entra no tempo do pivô.

### Escopo no frontend

- Cadastro e edição do plano com a escolha do sistema de irrigação.
- Exibição do sistema do plano nas telas Manejo hídrico e Histórico.
- Exibição do resultado do balanço com o tempo e os dados do pivô, e o aviso de nova irrigação.
- Lógica pura em `src/lib/` com testes em `tests/`, conforme o padrão de testes do projeto.

### Fora do escopo

- Cadastro ou edição da tabela do pivô (ela é fixa no backend e não tem endpoint).
- Edição do campo legado `irrigationSystemType` da área e qualquer uso dele em decisão de tela.
- Cálculo de múltiplas voltas ou do déficit remanescente no frontend. O frontend só exibe o que a API devolve.
- Reprocessamento de balanços, filtro por sistema de irrigação no Histórico e acionamento automático do pivô.
- Novas dependências, testes de renderização de componentes e testes end-to-end.

## Glossary

- **Sistema_de_Irrigacao**: Valor `SPRINKLER` (aspersor) ou `CENTER_PIVOT` (pivô central) do campo `irrigationSystem` de um Plano_de_Manejo ou de um balanço.
- **Plano_de_Manejo**: Registro `ManagementPlan` da área, que passa a ter o campo `irrigationSystem`.
- **Plano_de_Pivo**: Plano_de_Manejo com `irrigationSystem` igual a `CENTER_PIVOT`.
- **Plano_de_Aspersor**: Plano_de_Manejo com `irrigationSystem` igual a `SPRINKLER`.
- **Formulario_de_Plano**: Diálogo `ManagementPlanDialog`, com validação e conversão em `src/lib/managementPlans.ts`.
- **Resultado_do_Balanco**: Registro `WaterBalanceResult` exibido pelo componente `WaterBalanceResult`.
- **Temporizacao_do_Pivo**: Objeto `results.pivotTiming` do balanço, com `status`, `speedPercent`, `depthMm` e `lapTimeHours`.
- **Status_do_Pivo**: `CONFIGURATION_FOUND` (uma volta aplica a lâmina necessária) ou `REIRRIGATION_REQUIRED` (o pivô não aplica a lâmina necessária em uma única volta, aplica a lâmina máxima de 22,0 mm por volta e é preciso irrigar novamente).
- **Modulo_de_Sistema**: Módulo puro novo `src/lib/irrigationSystem.ts`, com rótulos, opções e preparação dos dados de exibição.
- **Balanco_Legado**: Balanço calculado antes da metodologia 4.0, com `inputs.irrigationSystem` e `results.pivotTiming` nulos.
- **Campo_Legado_da_Area**: Campo `irrigationSystemType` da Área, obsoleto no backend.

## Requirements

### Requirement 1: Tipos do contrato da API

**User Story:** Como desenvolvedor do frontend, quero que os tipos TypeScript reflitam o contrato novo do backend, para que o compilador aponte todos os pontos que precisam tratar o sistema de irrigação.

#### Acceptance Criteria

1. O arquivo `src/lib/api/types.ts` DEVERÁ declarar o tipo `PlanIrrigationSystem` com os valores `'SPRINKLER' | 'CENTER_PIVOT'`, separado do tipo existente `IrrigationSystemType` da área, que NÃO DEVERÁ ser alterado
2. O tipo `ManagementPlan` DEVERÁ ter o campo `irrigationSystem: PlanIrrigationSystem`, e o tipo `ManagementPlanInput` DEVERÁ ter o campo `irrigationSystem: PlanIrrigationSystem`
3. O tipo `WaterBalanceInputsSnapshot` DEVERÁ ter o campo `irrigationSystem: PlanIrrigationSystem | null`
4. O arquivo DEVERÁ declarar `PivotTimingStatus` (`'CONFIGURATION_FOUND' | 'REIRRIGATION_REQUIRED'`) e `PivotTiming` (`status`, `speedPercent: number`, `depthMm: number`, `lapTimeHours: number`)
5. O tipo `WaterBalanceResults` DEVERÁ ter o campo `pivotTiming: PivotTiming | null`
6. O tipo `Area` e o tipo `AreaInput` NÃO DEVERÃO ser alterados, e `src/lib/areaForm.ts` DEVERÁ continuar preservando `irrigationSystemType` da área original ao atualizar

### Requirement 2: Sistema de irrigação no formulário do plano

**User Story:** Como agrônomo, quero informar no plano de manejo se a irrigação é por aspersor ou por pivô central, para que o sistema calcule o tempo de irrigação do equipamento correto.

#### Acceptance Criteria

1. O Formulario_de_Plano DEVERÁ exibir o campo obrigatório "Sistema de irrigação", como lista de seleção com as opções "Aspersor" (`SPRINKLER`) e "Pivô central" (`CENTER_PIVOT`)
2. QUANDO o usuário abrir o formulário em modo de criação, O Formulario_de_Plano DEVERÁ iniciar o campo sem valor selecionado e NÃO DEVERÁ assumir `SPRINKLER` como padrão
3. QUANDO o usuário abrir o formulário em modo de edição, O Formulario_de_Plano DEVERÁ preencher o campo com o `irrigationSystem` do plano e DEVERÁ permitir a troca do valor
4. SE o campo estiver vazio ao salvar, ENTÃO `validateManagementPlanForm` DEVERÁ devolver erro em `irrigationSystem`, e o formulário NÃO DEVERÁ enviar a requisição
5. SE o valor do campo for diferente de `SPRINKLER` e `CENTER_PIVOT`, ENTÃO `validateManagementPlanForm` DEVERÁ devolver erro em `irrigationSystem`
6. `toManagementPlanInput` DEVERÁ incluir `irrigationSystem` no corpo enviado, nos modos `create` e `edit`, sem alterar os demais campos já enviados
7. QUANDO a API responder HTTP 400 com violação no campo `irrigationSystem`, O Formulario_de_Plano DEVERÁ exibir a mensagem junto do campo, pelo mecanismo existente `getFieldErrors`
8. O campo "Taxa do aspersor (mm/h)" DEVERÁ continuar obrigatório e com a validação atual em qualquer sistema
9. QUANDO o sistema selecionado for `CENTER_PIVOT`, O Formulario_de_Plano DEVERÁ exibir junto da taxa do aspersor a dica de que a taxa continua obrigatória, mas não é usada no tempo de irrigação do pivô
10. O Formulario_de_Plano DEVERÁ exibir junto do campo "Sistema de irrigação" a dica de que, no pivô central, o tempo de irrigação vem da tabela do pivô e, no aspersor, é o déficit hídrico dividido pela taxa do aspersor
11. QUANDO o usuário trocar o sistema de um plano que já tem balanços calculados, O Formulario_de_Plano DEVERÁ informar que a troca vale para os cálculos seguintes e que os balanços já gravados não mudam

### Requirement 3: Exibição do sistema do plano

**User Story:** Como usuário, quero ver qual sistema de irrigação cada plano usa, para saber como o tempo de irrigação é calculado.

#### Acceptance Criteria

1. O resumo do plano ativo (`ManagementPlanSummary`) DEVERÁ exibir "Sistema de irrigação" com o rótulo do Sistema_de_Irrigacao do plano
2. A lista de planos encerrados do resumo DEVERÁ exibir o rótulo do sistema de cada plano
3. A tela de Histórico DEVERÁ exibir uma coluna "Sistema de irrigação" na tabela e o campo "Sistema de irrigação" no detalhe do plano, ambos de consulta, sem filtro novo
4. QUANDO o plano for um Plano_de_Pivo, a tela DEVERÁ exibir a taxa do aspersor sem sugerir que ela determina o tempo de irrigação (por exemplo, com o complemento "não usada no pivô")
5. SE o valor de `irrigationSystem` vier ausente ou desconhecido, ENTÃO a tela DEVERÁ exibir "Não informado" e NÃO DEVERÁ falhar

### Requirement 4: Tempo de irrigação e dados do pivô no resultado do balanço

**User Story:** Como agrônomo, quero ver a velocidade, a lâmina e o tempo de uma volta do pivô quando há recomendação de irrigar, para programar o equipamento sem consultar a tabela.

#### Acceptance Criteria

1. QUANDO o dia for recomendado e `results.pivotTiming` estiver presente, O Resultado_do_Balanco DEVERÁ exibir o rótulo "Tempo de uma volta do pivô" no lugar de "Tempo de aspersor", com o valor de `operatingTime` no formato `{wholeHours}h {minutes}min`
2. QUANDO `results.pivotTiming` estiver presente, O Resultado_do_Balanco DEVERÁ exibir a velocidade (`speedPercent`, em %), a lâmina por volta (`depthMm`, em mm por volta) e o tempo de volta (`lapTimeHours`, em horas), com os valores exatos devolvidos pela API e vírgula decimal, sem recalcular nenhum deles
3. QUANDO o dia for recomendado e `results.pivotTiming` for nulo, O Resultado_do_Balanco DEVERÁ manter o rótulo "Tempo de aspersor" e o formato atual, o que cobre Plano_de_Aspersor e Balanco_Legado
4. SE o dia não for recomendado, ENTÃO O Resultado_do_Balanco NÃO DEVERÁ exibir tempo de irrigação nem dados do pivô, como hoje
5. O Resultado_do_Balanco DEVERÁ exibir "Sistema de irrigação" com o rótulo de `inputs.irrigationSystem` quando o campo estiver preenchido, e NÃO DEVERÁ exibir o item quando for nulo (Balanco_Legado)
6. O Resultado_do_Balanco NÃO DEVERÁ usar o Campo_Legado_da_Area nem o plano atual para decidir o rótulo do tempo ou a exibição do pivô: a decisão usa só `results.pivotTiming` e `inputs.irrigationSystem` do próprio balanço
7. A escolha do rótulo, a montagem dos textos do pivô e a decisão de exibição DEVERÃO ficar em função pura do Modulo_de_Sistema, e o componente DEVERÁ apenas renderizar o resultado

### Requirement 5: Aviso de nova irrigação

**User Story:** Como agrônomo, quero um aviso claro quando o pivô não consegue aplicar o déficit em uma única volta, para saber que preciso irrigar novamente.

#### Acceptance Criteria

1. QUANDO `results.pivotTiming.status` for `REIRRIGATION_REQUIRED`, O Resultado_do_Balanco DEVERÁ exibir um aviso destacado, em PT-BR, que informe que o pivô não aplica a lâmina necessária em uma única volta, que a lâmina máxima de 22,0 mm por volta foi aplicada e que é necessário irrigar novamente
2. QUANDO o status for `CONFIGURATION_FOUND`, O Resultado_do_Balanco NÃO DEVERÁ exibir o aviso
3. O aviso DEVERÁ ser distinguido pelo `status`, e NÃO pelo valor de `operatingTime`, porque 74,40 horas também é o tempo de uma configuração válida
4. O aviso DEVERÁ usar o padrão visual existente de alerta ou destaque do projeto, sem nova biblioteca
5. O Resultado_do_Balanco DEVERÁ continuar exibindo o déficit hídrico e a recomendação sem alteração quando o status for `REIRRIGATION_REQUIRED`, porque o backend mantém DH, AFDf e LA inalterados
6. SE o `status` vier com valor desconhecido, ENTÃO O Resultado_do_Balanco DEVERÁ exibir os dados do pivô sem aviso e NÃO DEVERÁ falhar

### Requirement 6: Compatibilidade com balanços e planos anteriores

**User Story:** Como usuário, quero que balanços calculados antes da mudança continuem aparecendo corretamente, para não perder o histórico.

#### Acceptance Criteria

1. QUANDO o balanço tiver `inputs.irrigationSystem` nulo e `results.pivotTiming` nulo (metodologias "1.0", "2.0" e "3.0"), O Resultado_do_Balanco DEVERÁ ser exibido como hoje, sem erro e sem inferir o sistema pelo plano atual, pela área ou pelo `operatingTime`
2. QUANDO a resposta do balanço não trouxer o campo `pivotTiming` (campo ausente, e não nulo), o frontend DEVERÁ tratá-lo como nulo
3. QUANDO a resposta do balanço não trouxer o campo `inputs.irrigationSystem`, o frontend DEVERÁ tratá-lo como nulo
4. Os fluxos de cálculo, irrigação manual, clima diário e listagem de balanços DEVERÃO continuar funcionando sem mudança de requisição

### Requirement 7: Qualidade, testes e verificação

**User Story:** Como mantenedor, quero testes da lógica nova e a confirmação de que o projeto compila, para evitar regressões.

#### Acceptance Criteria

1. O Modulo_de_Sistema DEVERÁ ser testado em `tests/irrigationSystem.test.ts`, conforme o padrão de testes do projeto (`node:test`, lógica pura em `src/lib/`, sem novas dependências)
2. Os testes de `tests/managementPlans.test.ts` DEVERÃO ser atualizados somente nos dados de entrada (a fábrica de plano e os formulários válidos passam a ter `irrigationSystem`), sem remover nem enfraquecer asserções existentes, e DEVERÃO ganhar casos para validação e conversão do campo novo
3. O script `test` do `package.json` DEVERÁ listar `tests/irrigationSystem.test.ts`
4. `npm test` e `npm run build` DEVERÃO passar ao final
5. O comportamento visual (diálogo, resumo, Histórico e resultado do balanço) DEVERÁ ser verificado manualmente contra o backend e registrado na seção de limitações da tarefa final
