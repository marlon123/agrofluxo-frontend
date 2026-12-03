# Requirements Document

## Introduction

Esta funcionalidade conecta o fluxo de manejo hídrico existente (`ManejoPage`) ao motor de cálculo do balanço hídrico no backend. Após o usuário ter selecionado uma área de cultivo, confirmado um plano de manejo ativo e salvo os dados climáticos e de irrigação do dia, a aplicação permite que o usuário dispare o cálculo para uma data escolhida, apresente os indicadores do balanço (ETc, CAD, AFD inicial, AFD final, recomendação de irrigação e tempo de funcionamento do aspersor) e trate todas as condições de erro retornadas pelo backend via Problem Details.

O passo de resultado do assistente de quatro etapas (`ManejoPage`) deixa de ser um placeholder bloqueado e passa a ser um painel funcional que exibe o balanço calculado mais recente para a área e data selecionadas, com feedback adequado durante o processamento e em caso de falha.

## Glossary

- **Water_Balance_Service**: A camada de serviço do frontend responsável por chamar os endpoints de balanço hídrico do backend (`/api/v1/areas/{areaId}/water-balance`).
- **Result_Step**: A quarta e última etapa do assistente de manejo hídrico renderizado em `ManejoPage`.
- **WaterBalanceResult**: O componente dedicado (`WaterBalanceResult.tsx`) que renderiza os indicadores do balanço e a recomendação de irrigação.
- **Calculation_Request**: O corpo do POST enviado para `/api/v1/areas/{areaId}/water-balance/calculate`, contendo a data alvo.
- **Balance_Response**: O payload JSON retornado pelo backend em caso de cálculo ou recuperação bem-sucedida, contendo todos os indicadores do balanço.
- **Problem_Details**: O formato de erro RFC 7807 usado pelo backend para todas as respostas 4xx e 5xx, incluindo um array opcional `preconditions` para respostas 422.
- **Precondition_Violation**: Uma entrada individual no array `preconditions` de uma resposta 422 Problem Details que descreve uma regra de negócio não atendida.
- **Indicator**: Uma saída numérica do balanço hídrico (ETc, CAD, AFD inicial, AFD final, irrigação ideal).
- **Sprinkler_Runtime**: As horas estimadas de funcionamento do aspersor derivadas do resultado do balanço.
- **Revision**: Um snapshot histórico de um recálculo do balanço hídrico para a mesma data, disponível via endpoint de revisões. Apenas o contrato é analisado nesta funcionalidade; nenhuma interface de revisão é implementada.
- **ManejoPage**: O componente de página existente (`src/pages/ManejoPage.tsx`) que orquestra o assistente de quatro etapas.
- **ApiError**: A classe de erro existente em `src/lib/api/client.ts` que encapsula respostas não-2xx.

---

## Requirements

### Requirement 1: Tipos da API de Balanço Hídrico

**User Story:** Como desenvolvedor frontend, quero representações tipadas dos contratos de requisição e resposta do balanço hídrico, para que o compilador detecte incompatibilidades antes da execução.

#### Acceptance Criteria

1. O `Water_Balance_Service` DEVERÁ expor um tipo `WaterBalanceInput` com um único campo `date` do tipo `string` (formato ISO `yyyy-MM-dd`).
2. O `Water_Balance_Service` DEVERÁ expor um tipo `WaterBalanceResult` contendo no mínimo os campos: `id`, `areaId`, `date`, `revision`, `current`, `etcMm`, `cadMm`, `afdInitialMm`, `afdFinalMm`, `irrigationRecommended` (booleano), `recommendedIrrigationMm` (número ou nulo), `sprinklerRuntimeHours` (número ou nulo) e `noIrrigationReason` (string ou nulo).
3. O `Water_Balance_Service` DEVERÁ expor um tipo `WaterBalanceListParams` aceitando os campos opcionais `from`, `to`, `page` e `size` para o endpoint de listagem paginada.
4. QUANDO o backend retornar uma resposta 422, O `Water_Balance_Service` DEVERÁ mapear o array `preconditions` em um `PreconditionViolation[]` tipado acessível a partir do objeto de erro.
5. O `Water_Balance_Service` DEVERÁ ser definido em `src/lib/api/types.ts` junto aos tipos de domínio existentes.

---

### Requirement 2: Serviço da API de Balanço Hídrico

**User Story:** Como desenvolvedor frontend, quero um objeto de serviço dedicado para os endpoints de balanço hídrico, para que todas as chamadas HTTP sejam centralizadas e consistentes com as convenções de serviço existentes.

#### Acceptance Criteria

1. O `Water_Balance_Service` DEVERÁ implementar uma operação `calculate(areaId, input)` que envia `POST /api/v1/areas/{areaId}/water-balance/calculate` e retorna um `WaterBalanceResult`.
2. O `Water_Balance_Service` DEVERÁ implementar uma operação `list(areaId, params)` que envia `GET /api/v1/areas/{areaId}/water-balance` com parâmetros de consulta opcionais e retorna um `PagedResponse<WaterBalanceResult>`.
3. O `Water_Balance_Service` DEVERÁ implementar uma operação `get(areaId, date)` que envia `GET /api/v1/areas/{areaId}/water-balance/{date}` e retorna um `WaterBalanceResult`.
4. QUANDO o backend responder com HTTP 201 no `calculate`, O `Water_Balance_Service` DEVERÁ retornar o corpo `WaterBalanceResult` parseado sem tratar o 201 como erro.
5. O `Water_Balance_Service` DEVERÁ ser definido em `src/lib/api/services.ts` como `waterBalanceService`, seguindo o mesmo padrão de exportação de `areasService` e `dailyWeatherService`.

---

### Requirement 3: Disparo do Cálculo na Etapa de Resultado

**User Story:** Como agrônomo, quero disparar o cálculo do balanço hídrico a partir da etapa de resultado, para obter recomendações sem sair do fluxo de trabalho.

#### Acceptance Criteria

1. QUANDO o usuário chegar ao Result_Step com uma área válida, plano de manejo ativo e dados diários confirmados, O Result_Step DEVERÁ exibir um botão de calcular habilitado para envio.
2. QUANDO o usuário clicar no botão de calcular, O Result_Step DEVERÁ chamar `Water_Balance_Service.calculate` com o ID da área e a data do formulário diário confirmado.
3. ENQUANTO um cálculo estiver em andamento, O Result_Step DEVERÁ desabilitar o botão de calcular e exibir um indicador de processamento, impedindo reenvios repetidos.
4. QUANDO o cálculo for concluído com sucesso, O Result_Step DEVERÁ passar o `Balance_Response` para o `WaterBalanceResult` para exibição e ocultar o indicador de processamento.
5. SE o Result_Step for acessado sem uma área confirmada, plano ativo ou dados diários, ENTÃO O Result_Step DEVERÁ exibir um estado bloqueado explicando o pré-requisito ausente em vez do botão de calcular.

---

### Requirement 4: Exibição do Resultado do Balanço Hídrico

**User Story:** Como agrônomo, quero ver o conjunto completo de indicadores do balanço e a recomendação de irrigação após o cálculo, para decidir se e por quanto tempo irrigar.

#### Acceptance Criteria

1. QUANDO um `Balance_Response` estiver disponível, O componente `WaterBalanceResult` DEVERÁ exibir os valores de ETc, CAD, AFD inicial, AFD final e a data do cálculo.
2. QUANDO `irrigationRecommended` for `true`, O componente `WaterBalanceResult` DEVERÁ exibir o volume de irrigação recomendado em mm e o `Sprinkler_Runtime` em horas.
3. QUANDO `irrigationRecommended` for `false`, O componente `WaterBalanceResult` DEVERÁ exibir o texto de `noIrrigationReason` no lugar dos campos de recomendação.
4. O componente `WaterBalanceResult` DEVERÁ exibir o número de revisão e indicar visualmente se o resultado exibido é a revisão atual.
5. O componente `WaterBalanceResult` DEVERÁ ser definido em `src/components/WaterBalanceResult.tsx` e aceitar o `Balance_Response` como uma prop tipada.

---

### Requirement 5: Tratamento de Erros em Falhas de Cálculo

**User Story:** Como agrônomo, quero um feedback claro quando um cálculo não puder ser concluído, para entender quais dados estão faltando ou qual conflito ocorreu.

#### Acceptance Criteria

1. QUANDO o backend retornar HTTP 400, O Result_Step DEVERÁ exibir o campo `detail` do Problem_Details como mensagem de erro.
2. QUANDO o backend retornar HTTP 404, O Result_Step DEVERÁ exibir uma mensagem indicando que a área ou uma entidade necessária não foi encontrada.
3. QUANDO o backend retornar HTTP 409, O Result_Step DEVERÁ exibir uma mensagem indicando que outra operação está em andamento e que o usuário deve aguardar antes de tentar novamente.
4. QUANDO o backend retornar HTTP 422, O Result_Step DEVERÁ exibir cada mensagem de `Precondition_Violation` em uma lista, deixando claro quais pré-condições não foram atendidas.
5. QUANDO qualquer erro HTTP ocorrer durante o cálculo, O Result_Step DEVERÁ reabilitar o botão de calcular após a exibição do erro para que o usuário possa tentar novamente.
6. SE a requisição de rede falhar completamente (sem resposta), ENTÃO O Result_Step DEVERÁ exibir a mensagem retornada por `getApiErrorMessage` de `src/lib/api/client.ts`.

---

### Requirement 6: Recuperar Balanço Existente ao Entrar na Etapa

**User Story:** Como agrônomo, quero ver um balanço calculado anteriormente ao retornar à etapa de resultado, para não precisar recalcular se os dados não mudaram.

#### Acceptance Criteria

1. QUANDO o usuário entrar no Result_Step e uma área e data estiverem confirmadas, O Result_Step DEVERÁ chamar `Water_Balance_Service.get(areaId, date)` para verificar se existe um balanço.
2. QUANDO `Water_Balance_Service.get` retornar um `Balance_Response`, O Result_Step DEVERÁ renderizar o `WaterBalanceResult` imediatamente sem exigir que o usuário dispare o cálculo.
3. QUANDO `Water_Balance_Service.get` retornar HTTP 404, O Result_Step DEVERÁ exibir o botão de calcular sem mostrar um erro, tratando o 404 como "nenhum resultado ainda".
4. ENQUANTO a requisição de consulta estiver em andamento, O Result_Step DEVERÁ exibir um indicador de carregamento e desabilitar o botão de calcular.
5. QUANDO a área ou data confirmada mudar após um resultado ter sido carregado, O Result_Step DEVERÁ limpar o resultado exibido e executar novamente a consulta para a nova área e data.

---

### Requirement 7: Verificação do Contrato do Backend Antes da Implementação

**User Story:** Como desenvolvedor frontend, quero confirmar os DTOs reais do backend antes de escrever os tipos, para que a implementação não divirja do contrato real da API.

#### Acceptance Criteria

1. O desenvolvedor DEVERÁ inspecionar `WaterBalanceController`, os DTOs de requisição e resposta, `WaterBalanceService`, `WaterBalanceQueryService`, `WaterBalanceDtoMapper`, `WaterBalanceOutput` e os tipos de exceção do backend antes de finalizar os campos do tipo `WaterBalanceResult`.
2. O desenvolvedor DEVERÁ confirmar os nomes exatos dos campos, tipos e flags de nulabilidade a partir das fontes dos DTOs, em vez de inferi-los apenas a partir deste documento.
3. ONDE o contrato do backend diferir dos nomes de campos listados no Requisito 1, O desenvolvedor DEVERÁ atualizar os campos do tipo `WaterBalanceResult` para corresponder ao contrato real.
4. O desenvolvedor DEVERÁ observar a estrutura do array `preconditions` (nomes de campos, tipos) a partir das fontes de exceção e DTO do backend, e refletir isso no tipo `PreconditionViolation`.
5. O desenvolvedor DEVERÁ tratar o contrato do endpoint de Revisões como análise somente de leitura para esta funcionalidade; nenhuma interface de revisão DEVERÁ ser implementada nesta iteração.
