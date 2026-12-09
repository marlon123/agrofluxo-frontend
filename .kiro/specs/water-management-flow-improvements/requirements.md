# Requirements Document

## Introduction

Esta spec define melhorias de texto, carregamento de histórico e navegação no fluxo de Manejo hídrico, composto pelas etapas de dados diários, revisão e resultado.

O escopo é frontend e deve preservar os serviços, contratos e regras de cálculo existentes. A interface não deve calcular DH, AFDf, LA ou tempo de irrigação. O botão de irrigação automática terá, nesta etapa, o mesmo comportamento informativo do botão de conexão meteorológica da Dashboard; não há autorização para criar uma chamada de acionamento real ao backend.

## Glossary

- **Daily_Launch_Step**: etapa “Informe os dados diários”, renderizada por `DailyLaunchStep`.
- **Review_Step**: etapa “Revise as informações”, renderizada por `ReviewStep` (arquivo `src/components/ReviewStep.tsx`).
- **Result_Step**: etapa “Resultado do balanço hídrico”, renderizada por `ResultStep` em `ManejoPage`.
- **Daily_Launch_History**: histórico combinado de `DailyWeather` e `ManualIrrigation` exibido na etapa de dados diários.
- **Info_Dialog**: `ResourceDialog` informativo, com o mesmo layout e comportamento do popup “Conectar a estação meteorológica” da Dashboard (botão × de fechar, clique fora e botão de rodapé “Entendi”).
- **Station_Dialog**: `Info_Dialog` aberto pelo botão “Conectar a estação meteorológica”.
- **Automatic_Irrigation_Dialog**: `Info_Dialog` aberto pelo botão “Acionar irrigação automaticamente”.
- **Initial_Manejo_State**: estado limpo da tela inicial do fluxo, sem área, plano, data, dados diários, avisos, erros, resultado ou revisão confirmada.
- **DH**: campo `results.waterDeficitMm` retornado pelo backend; nunca calculado pelo frontend.
- **History_Context**: combinação de área e período (`from`, `to`) usada para identificar uma consulta do histórico.

## Requirements

### Requirement 1: Ajustes na etapa de dados diários

**User Story:** Como usuário do manejo hídrico, quero uma etapa de lançamento mais limpa e com histórico disponível desde a abertura, para informar os dados do dia com menos mensagens técnicas.

#### Acceptance Criteria

1. O campo “Data do lançamento” DEVERÁ usar exatamente a dica “Datas futuras não são aceitas.”
2. A dica NÃO DEVERÁ mencionar “backend”.
3. A div `.input-note` que contém o texto “O déficit hídrico (DH) é calculado pelo sistema a partir destes dados; não é informado aqui.” DEVERÁ ser removida completamente de `DailyLaunchStep`.
4. QUANDO a etapa de dados diários for aberta com uma área selecionada, a aplicação DEVERÁ carregar o `Daily_Launch_History` automaticamente, sem exigir que o usuário informe uma data ou clique em salvar.
5. O histórico DEVERÁ ser obtido por `dailyWeatherService.list` e `manualIrrigationService.list`, sem criar endpoint novo. QUANDO não houver data preenchida, o período DEVERÁ terminar na data atual UTC (`todayUtc()`) e ser calculado por `getDailyQueryRange`.
6. ENQUANTO o histórico estiver sendo carregado, a etapa DEVERÁ manter o estado de carregamento existente.
7. SE o histórico não possuir registros, ENTÃO a etapa DEVERÁ exibir o estado vazio existente.
8. SE a consulta do histórico falhar, ENTÃO a etapa DEVERÁ exibir o erro conforme o padrão atual (`dailyError`). Não será criado botão de nova tentativa.
9. A aplicação NÃO DEVERÁ repetir a consulta do histórico ao reabrir a etapa para o mesmo `History_Context`. A consulta DEVERÁ ser repetida QUANDO a área mudar, QUANDO um lançamento for salvo ou QUANDO o fluxo for reiniciado.
10. O preenchimento dos campos ETP, precipitação e irrigação manual DEVERÁ usar somente o registro da data selecionada e NÃO DEVERÁ substituir a lista do `Daily_Launch_History`. QUANDO a etapa for aberta sem data selecionada, os campos NÃO DEVERÃO ser alterados.

### Requirement 2: Botão de estação meteorológica

**User Story:** Como usuário, quero um atalho para conectar a estação meteorológica na etapa de dados diários, para saber como obter ETP e precipitação automaticamente.

#### Acceptance Criteria

1. Abaixo dos campos de Evapotranspiração e Precipitação DEVERÁ existir um botão com o texto “Conectar a estação meteorológica”.
2. O botão DEVERÁ usar a mesma classe visual (`button primary`) do botão equivalente da Dashboard.
3. QUANDO o usuário clicar no botão, o sistema DEVERÁ abrir o `Station_Dialog` com o título “Conectar a estação meteorológica”, a mensagem “Contate o administrador do sistema para conectar a estação meteorológica” e o botão de rodapé “Entendi”, exatamente como na Dashboard.
4. O `Station_Dialog` DEVERÁ fechar pelo botão ×, pelo clique fora do popup e pelo botão “Entendi”.
5. O botão NÃO DEVERÁ alterar os campos ETP, precipitação ou histórico, NÃO DEVERÁ realizar chamada HTTP e NÃO DEVERÁ simular dados meteorológicos.
6. O `Info_Dialog` DEVERÁ ser implementado em um componente compartilhado em `src/components/`, usado por `Daily_Launch_Step` e `Result_Step`. O arquivo `src/pages/Dashboard.tsx` NÃO DEVERÁ ser alterado.

### Requirement 3: Mensagens após salvar o lançamento

**User Story:** Como usuário, quero ver apenas mensagens relevantes ao salvar o lançamento, para seguir à revisão sem avisos desnecessários.

#### Acceptance Criteria

1. A mensagem “Lançamento carregado do backend.” DEVERÁ deixar de ser exibida após carregar ou salvar os dados diários.
2. A mensagem de sucesso “Lançamento diário salvo com sucesso.” PODERÁ continuar sendo exibida após a ação “Salvar lançamento”.
3. QUANDO o usuário clicar em “Salvar e revisar” e o salvamento for concluído com sucesso, a mensagem de sucesso DEVERÁ ser fechada antes da transição para a etapa de revisão.
4. O fechamento da mensagem NÃO DEVERÁ apagar os dados do formulário nem impedir a transição para a revisão.
5. SE ocorrer erro no salvamento, ENTÃO a mensagem de sucesso NÃO DEVERÁ ser criada ou mantida como se a operação tivesse sido concluída.

### Requirement 4: Ajustes na etapa de revisão

**User Story:** Como usuário, quero uma revisão sem avisos obsoletos sobre indisponibilidade da execução, para conferir os dados com clareza.

#### Acceptance Criteria

1. A div `.review-warning` de `src/components/ReviewStep.tsx` que contém “A execução ainda não está disponível. Você pode avançar para consultar a etapa de resultado, que permanecerá indisponível até a integração do cálculo.” DEVERÁ ser removida.
2. Os componentes inline não utilizados `DailyStep` e `ReviewStep` de `src/pages/ManejoPage.tsx`, que contêm textos antigos (DH e “Esta etapa apenas organiza a revisão dos dados.”), DEVERÃO ser removidos, desde que a busca no repositório confirme que não são referenciados. Imports que ficarem sem uso DEVERÃO ser removidos.
3. A revisão DEVERÁ continuar exibindo os grupos e dados já existentes, sem alterar valores ou contratos.
4. Os botões “Voltar e corrigir” e “Consultar resultado” DEVERÃO manter o comportamento atual.

### Requirement 5: Déficit Hídrico no resultado

**User Story:** Como usuário, quero visualizar o Déficit Hídrico junto da recomendação, para entender o valor que fundamenta a decisão de irrigação.

#### Acceptance Criteria

1. A seção visual `.wb-recommendation` DEVERÁ exibir o indicador com o rótulo exato “Déficit Hídrico”, usando exclusivamente `result.results.waterDeficitMm`.
2. O indicador DEVERÁ estar sempre visível na seção, tanto QUANDO `irrigationRecommended` for `true` quanto QUANDO for `false`.
3. O valor DEVERÁ ser formatado com o formatador de milímetros já usado pelo componente (`fmtMm`).
4. O indicador DEVERÁ aparecer uma única vez na seção. O indicador atual “Volume (déficit hídrico)” DEVERÁ ser substituído por ele, sem duplicação.
5. O frontend NÃO DEVERÁ recalcular, arredondar novamente ou substituir o valor de DH.
6. QUANDO houver recomendação, a seção DEVERÁ continuar exibindo o tempo de aspersor e o status “Irrigação recomendada”.
7. QUANDO não houver recomendação, a seção DEVERÁ continuar exibindo o status “Sem recomendação de irrigação” e o motivo, se o backend o fornecer.

### Requirement 6: Acionamento automático informativo

**User Story:** Como usuário, quero um ponto de acesso ao acionamento automático da irrigação, para saber como habilitá-lo quando estiver disponível.

#### Acceptance Criteria

1. A seção de recomendação DEVERÁ conter, abaixo dos campos de recomendação, um botão com o texto “Acionar irrigação automaticamente”, sempre visível QUANDO houver um resultado de balanço carregado, independentemente de `irrigationRecommended`.
2. O botão DEVERÁ usar a classe visual `button primary`, igual ao botão de estação meteorológica da Dashboard.
3. QUANDO o usuário clicar no botão, o sistema DEVERÁ abrir o `Automatic_Irrigation_Dialog` com o título “Acionar irrigação automaticamente”, a mensagem “Contate o administrador do sistema para habilitar o acionamento automático da irrigação” e o botão de rodapé “Entendi”, no mesmo layout e comportamento de fechamento do `Station_Dialog`.
4. O popup DEVERÁ ser informativo e NÃO DEVERÁ executar `waterBalanceService.calculate`, `reprocess`, `manualIrrigationService.upsert` ou qualquer chamada de acionamento real.
5. O botão NÃO DEVERÁ aparecer nos estados bloqueado, carregando ou sem balanço.
6. A ausência de recomendação NÃO DEVERÁ produzir uma recomendação artificial. Nesse caso, o indicador “Déficit Hídrico”, o status atual e o botão permanecem visíveis.

### Requirement 7: Fechar e reiniciar o fluxo

**User Story:** Como usuário, quero fechar o resultado e iniciar um novo manejo com a tela limpa, para não carregar dados do manejo anterior.

#### Acceptance Criteria

1. A etapa de resultado DEVERÁ exibir um botão “Fechar”.
2. QUANDO o usuário clicar em “Fechar”, o sistema DEVERÁ retornar à etapa “Selecionar área” (`currentStep = 0`).
3. O retorno DEVERÁ restaurar o `Initial_Manejo_State`, limpando: área selecionada, planos, plano em diálogo (`planDialog`), data, ETP, precipitação, irrigação manual, histórico em memória, erros de campo, erros e flags de carregamento e salvamento do lançamento (`dailyError`, `dailyLoading`, `dailySaving`, `dailySaved`), aviso (`notice`), revisão confirmada (`reviewConfirmed`) e resultado disponível (`resultAvailable`).
4. O retorno DEVERÁ invalidar requisições pendentes de planos, histórico diário e catálogos, de modo que respostas antigas não repopulem o fluxo limpo. Também DEVERÁ descartar o `History_Context` armazenado.
5. A tela inicial DEVERÁ recarregar os catálogos (áreas, culturas e perfis de solo) conforme o comportamento atual da abertura do `ManejoPage`.
6. O botão “Fechar” NÃO DEVERÁ depender de navegar para a mesma URL; a limpeza de estado DEVERÁ ocorrer mesmo quando a rota já for `/manejo`.
7. O botão “Voltar para revisão” DEVERÁ continuar disponível e com comportamento distinto de “Fechar”.

### Requirement 8: Compatibilidade e testes

**User Story:** Como mantenedor, quero que as mudanças preservem contratos e sigam o padrão de testes do projeto, para evitar regressões.

#### Acceptance Criteria

1. Nenhum endpoint novo DEVERÁ ser criado.
2. Nenhuma regra de negócio ou fórmula do backend DEVERÁ ser reproduzida no frontend.
3. A implementação DEVERÁ seguir `.kiro/steering/testes.md`: `node:test`, `node:assert/strict`, lógica pura em `src/lib/`, sem testes de React/UI e sem novas dependências.
4. A lógica pura nova ou alterada (estado inicial/reset do fluxo e consulta do histórico diário) DEVERÁ ter testes em `tests/manejoFlow.test.ts` e `tests/dailyLaunch.test.ts`, ambos registrados no script `test` do `package.json`.
5. Comportamentos visuais, textos, popups e navegação DEVERÃO ser verificados manualmente e registrados nas limitações da entrega.
