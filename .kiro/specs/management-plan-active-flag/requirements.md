# Requirements Document

> Documento de requisitos em PT-BR. Os títulos de seção exigidos pelo validador de formato ficam em inglês.

## Introduction

Esta spec adapta o frontend à spec `water-balance-plan-chain-independence` do backend (repositório `C:\dev\saas-manejo-irrigacao-be`, metodologia `WATER_BALANCE_AFD` versão "5.0"), que mudou o contrato do plano de manejo e a regra de cálculo do balanço.

### O que mudou no backend

| Área | Mudança | Impacto no frontend |
|---|---|---|
| Plano de manejo, `POST` e `PUT` em `/api/v1/areas/{areaId}/management-plans` | O campo `active` (boolean) passa a ser **obrigatório**, sem valor padrão. O campo `endDate` também passa a ser **obrigatório**. Requisição sem eles recebe HTTP 400 com `violations[]`. | O formulário atual (data final opcional, sem `active`) deixa de funcionar. |
| Plano de manejo, respostas | Devolvem `active` (boolean) e `endDate` sempre preenchida (nunca nula). | Os tipos e toda lógica que usa `endDate === null` para "ativo" ficam errados. |
| Definição de plano ativo | Só a flag `active` define se o plano está ativo. `active` é independente das datas. A área tem no máximo um plano ativo. Criar ou atualizar um plano com `active = true` quando outro já está ativo devolve HTTP 422, sem desativar o outro. | O front passa a decidir "ativo" pela flag e a evitar o conflito antes de enviar. |
| Períodos | Podem se sobrepor. A única validação é `endDate >= startDate`. | Remover a ideia de que a data final "encerra" o plano. |
| Cálculo do balanço | Usa o plano ativo da área. Sem plano ativo, ou com data fora de `[startDate, endDate]` do plano ativo, devolve HTTP 422. Planos inativos são ignorados, mesmo cobrindo a data. | O front deve avisar essas situações antes do cálculo. |
| Cadeia do balanço | Cada plano é uma cadeia independente. O primeiro dia do plano começa do zero e a verificação de dias faltantes só considera dias do próprio plano. A mensagem de lacuna cita o início do **plano**. | Nenhuma mudança de tela. Resolve o cenário em que um plano novo exigia calcular os dias do plano anterior. |
| Migração V12 | Todos os planos existentes ficam com `active = false`. Planos sem data final recebem uma. | Após a implantação, nenhuma área tem plano ativo até alguém ativar um. O front precisa deixar isso claro. |
| `control.methodologyVersion` | Passa a ser "5.0". | Nenhuma. O front não depende da versão. |

### Escopo no frontend

- Tipos, regras puras e testes do plano com `active` e `endDate` obrigatória.
- Formulário do plano com data final obrigatória e campo "Plano ativo".
- Telas de Manejo e Histórico decidindo "ativo" pela flag.
- Avisos de plano ativo ausente e de data fora do período do plano ativo.

### Fora do escopo

- Alterar regras do backend ou da cadeia do balanço.
- Reprocessamento de balanços.
- Desativar automaticamente o plano ativo ao ativar outro (o backend não faz isso).
- Excluir planos.
- Novas dependências, testes de componentes React e testes end-to-end.

## Glossary

- **Plano_de_Manejo**: Registro `ManagementPlan`, que passa a ter `active: boolean` e `endDate: string`.
- **Plano_Ativo**: Plano_de_Manejo com `active` verdadeiro. A área tem no máximo um.
- **Plano_Inativo**: Plano_de_Manejo com `active` falso, independentemente das datas.
- **Periodo_do_Plano**: Intervalo de `startDate` a `endDate`, ambos inclusivos.
- **Formulario_de_Plano**: Diálogo `ManagementPlanDialog`, com validação e conversão em `src/lib/managementPlans.ts`.
- **Modulo_de_Planos**: Módulo puro `src/lib/managementPlans.ts`.
- **Conflito_de_Plano_Ativo**: Situação em que o formulário marcaria um plano como ativo e a área já tem outro Plano_Ativo.
- **Situacao_da_Data**: Resultado de comparar a data do lançamento com o Plano_Ativo: `no-active-plan`, `before-start`, `after-end` ou `within`.
- **Tela_Manejo**: Página `ManejoPage` e seus componentes (resumo do plano, lançamento, revisão e resultado).
- **Tela_Historico**: Página `HistoricoPage`, com `historyData.ts` e `historyFilters.ts`.

## Requirements

### Requirement 1: Tipos do contrato do plano

**User Story:** Como desenvolvedor do frontend, quero que os tipos reflitam o contrato novo do plano, para que o compilador aponte todo uso da regra antiga de plano ativo.

#### Acceptance Criteria

1. O tipo `ManagementPlan` DEVERÁ ter `endDate: string` (sem nulo) e `active: boolean`
2. O tipo `ManagementPlanInput` DEVERÁ ter `endDate: string` e `active: boolean`, ambos obrigatórios
3. QUANDO a edição enviar o plano, `ManagementPlanInput` DEVERÁ continuar com `cropId`, `soilProfileId` e `startDate` nulos, como hoje

### Requirement 2: Plano ativo pela flag

**User Story:** Como usuário, quero que o sistema trate como ativo o plano marcado como ativo, para que a tela de Manejo reflita a regra do backend.

#### Acceptance Criteria

1. `getActiveManagementPlan` DEVERÁ devolver o primeiro plano com `active` verdadeiro, ou `null` quando não houver
2. O Modulo_de_Planos DEVERÁ expor `getInactiveManagementPlans`, que devolve os planos com `active` falso, em substituição a `getClosedManagementPlans`
3. A decisão de "ativo" NÃO DEVERÁ usar `endDate`, em nenhuma tela ou módulo
4. Um plano ativo com `endDate` no passado DEVERÁ continuar sendo tratado como ativo
5. Um plano inativo que cobre a data de hoje DEVERÁ continuar sendo tratado como inativo

### Requirement 3: Formulário do plano

**User Story:** Como agrônomo, quero informar a data final e se o plano está ativo, para criar e editar planos conforme a regra do backend.

#### Acceptance Criteria

1. O Formulario_de_Plano DEVERÁ exibir a "Data final" como campo obrigatório, sem a dica "Deixe em branco para manter o plano ativo"
2. SE a data final estiver vazia, ENTÃO `validateManagementPlanForm` DEVERÁ devolver erro em `endDate`
3. SE a data final for anterior à data inicial, ENTÃO `validateManagementPlanForm` DEVERÁ devolver erro em `endDate`, e datas iguais DEVERÃO ser aceitas
4. O Formulario_de_Plano DEVERÁ exibir o campo "Plano ativo" (caixa de seleção) com a explicação de que a área tem no máximo um plano ativo e de que só o plano ativo é usado no cálculo do balanço
5. QUANDO o usuário abrir o formulário em modo de criação, O Formulario_de_Plano DEVERÁ iniciar "Plano ativo" marcado se a área não tiver Plano_Ativo, e desmarcado se tiver
6. QUANDO o usuário abrir o formulário em modo de edição, O Formulario_de_Plano DEVERÁ preencher "Plano ativo" com o valor `active` do plano
7. `toManagementPlanInput` DEVERÁ incluir `active` (boolean) e `endDate` (texto) no corpo enviado, nos modos `create` e `edit`
8. A função pura `getActivePlanConflict(plans, editingPlanId, active)` DEVERÁ devolver o outro Plano_Ativo da área quando `active` for verdadeiro, ignorando o próprio plano em edição, e `null` nos demais casos
9. SE houver Conflito_de_Plano_Ativo, ENTÃO O Formulario_de_Plano DEVERÁ exibir o erro no campo "Plano ativo", informando o período do plano que já está ativo e orientando a desativá-lo antes, e NÃO DEVERÁ enviar a requisição
10. QUANDO a API responder HTTP 400 ou 422 com violação em `active` ou `endDate`, O Formulario_de_Plano DEVERÁ exibir a mensagem junto do campo, pelo mecanismo existente, e a mensagem geral nos demais casos
11. O Formulario_de_Plano DEVERÁ manter inalterados os campos já existentes (cultura, solo, sistema de irrigação, TR, fator F, taxa do aspersor) e o seu layout

### Requirement 4: Resumo do plano e tela de Manejo

**User Story:** Como usuário, quero ver qual plano está ativo e quais estão inativos, e saber o que fazer quando não há plano ativo.

#### Acceptance Criteria

1. O resumo do plano DEVERÁ exibir o Plano_Ativo com o período completo (data inicial e data final) e NÃO DEVERÁ exibir "Em aberto"
2. A lista secundária do resumo DEVERÁ se chamar "Planos inativos", listar os Planos_Inativos com período, cultura, solo, TR e sistema, e manter a ação de editar
3. O texto de ajuda da lista DEVERÁ explicar que só um plano por área fica ativo e que, para ativar um plano inativo, o usuário deve editá-lo e marcar "Plano ativo" depois de desativar o atual
4. SE a área tiver planos e nenhum Plano_Ativo, ENTÃO O resumo DEVERÁ exibir um aviso de que o cálculo do balanço exige um plano ativo e orientar a ativar um plano pela edição
5. SE a área não tiver planos, ENTÃO O resumo DEVERÁ manter o comportamento atual de configuração do primeiro plano
6. A etapa de área DEVERÁ continuar liberando o avanço somente quando houver Plano_Ativo
7. QUANDO o formulário salvar com sucesso, A Tela_Manejo DEVERÁ recarregar a lista de planos da área, como hoje

### Requirement 5: Aviso de data fora do plano ativo

**User Story:** Como usuário, quero ser avisado antes de calcular quando a data do lançamento está fora do período do plano ativo, para não receber um erro 422 sem contexto.

#### Acceptance Criteria

1. A função pura `getPlanDateStatus(activePlan, date)` DEVERÁ devolver `no-active-plan` quando o plano for nulo, `before-start` quando a data for anterior a `startDate`, `after-end` quando for posterior a `endDate`, e `within` nos demais casos, com limites inclusivos
2. A função pura `describePlanDateStatus(status, plan)` DEVERÁ devolver o texto de aviso em PT-BR, ou `null` para `within`, citando o período do plano nos casos `before-start` e `after-end`
3. QUANDO a Situacao_da_Data não for `within` e houver data de lançamento, A etapa de revisão DEVERÁ exibir o aviso de que o backend recusará o cálculo, citando o período do plano ativo
4. A etapa de revisão NÃO DEVERÁ bloquear o avanço por causa do aviso, porque a validação definitiva é do backend
5. QUANDO o cálculo devolver HTTP 422, A tela de resultado DEVERÁ exibir a mensagem do backend, como hoje, sem texto do front que contradiga a mensagem
6. SE a data de lançamento estiver vazia, ENTÃO NÃO DEVERÁ haver aviso de período

### Requirement 6: Tela de Histórico

**User Story:** Como usuário, quero que o Histórico mostre a situação real do plano (ativo ou inativo), para consultar o que está em uso.

#### Acceptance Criteria

1. `buildHistoryItems` DEVERÁ definir `active` do item a partir de `plan.active`
2. A coluna "Situação" e o detalhe DEVERÃO exibir "Ativo" ou "Inativo", no lugar de "Encerrado"
3. O filtro de situação DEVERÁ ter as opções "Todos", "Ativos" e "Inativos", com valores `all`, `active` e `inactive` em `HistoryStatusFilter`
4. A coluna "Fim", o campo "Período" do detalhe e o filtro de período DEVERÃO tratar `endDate` como sempre preenchida, sem o texto "Em aberto" e sem o caso de limite superior ausente
5. A Tela_Historico DEVERÁ continuar somente de consulta
6. O botão "Ir para manejo" do detalhe DEVERÁ continuar exibido apenas para Plano_Ativo

### Requirement 7: Qualidade, testes e verificação

**User Story:** Como mantenedor, quero testes da lógica nova e a confirmação de que o projeto compila.

#### Acceptance Criteria

1. Os testes de `tests/managementPlans.test.ts` DEVERÃO cobrir `getActiveManagementPlan`, `getInactiveManagementPlans`, `getActivePlanConflict`, `getPlanDateStatus`, `describePlanDateStatus`, a validação de `endDate` e `active`, e `toManagementPlanInput` com os campos novos
2. Os testes de `tests/historyData.test.ts` e `tests/historyFilters.test.ts` DEVERÃO ser atualizados para a regra pela flag (fábricas com `active` e `endDate` preenchida, filtro `inactive`), sem remover nem enfraquecer asserções
3. Alterações em testes existentes DEVERÃO ocorrer apenas onde o requisito mudou
4. NÃO DEVERÁ ser criado módulo novo em `src/lib/` e, portanto, o script `test` do `package.json` NÃO DEVERÁ mudar
5. `npm test` e `npm run build` DEVERÃO passar ao final
6. O comportamento visual DEVERÁ ser verificado manualmente contra o backend e registrado na seção de limitações da tarefa final
