# Implementation Plan: Integração de dados da Dashboard

## Fase 1 — Verificação dos contratos

- [x] 1.1 Confirmar no frontend os tipos e serviços existentes para áreas, culturas e balanços.
- [x] 1.2 Confirmar no backend os envelopes paginados, `size` de 1 a 100 e ordenação crescente por data (`DATE_ASC`) dos balanços.
- [x] 1.3 Registrar em comentário no módulo de agregação que não existe endpoint agregado de Dashboard e que a composição é feita no frontend.

## Fase 2 — Extração do helper de paginação

- [x] 2.1 Extrair `loadAllPages` de `src/pages/ManejoPage.tsx` para `src/lib/pagination.ts`, exportando a função.
- [x] 2.2 Atualizar `ManejoPage.tsx` para importar o helper, sem alterar comportamento.
- [x] 2.3 Criar `tests/pagination.test.ts` (várias páginas e página única).

## Fase 3 — Agregador de dados (lógica pura)

- [x] 3.1 Criar `src/lib/dashboardData.ts` com `loadDashboardData`, recebendo os serviços por parâmetro.
- [x] 3.2 Carregar todas as áreas via `loadAllPages` (size 100) e obter o total.
- [x] 3.3 Carregar o total de culturas (`size` 1, `totalElements`), tratando falha isolada como indisponível.
- [x] 3.4 Por área: consultar `size` 1 para `totalElements`; se houver registros, consultar a última página com `size` 5.
- [x] 3.5 Limitar a concorrência a 4 requisições simultâneas; lista vazia não gera chamadas.
- [x] 3.6 Somar `totalElements`, agregar candidatos, ordenar por `date` decrescente (desempate por `areaId`), limitar a 5 e associar o nome da área.
- [x] 3.7 Calcular o status (`success`, `partial-error`, `error`) e `failedAreaIds`.
- [x] 3.8 Criar `tests/dashboardData.test.ts` cobrindo totais, múltiplas áreas, última página, ordenação, limite, lista vazia, erro geral, falha parcial, culturas indisponíveis e limite de concorrência.
- [x] 3.9 Atualizar o script `test` do `package.json` para incluir os novos arquivos de teste.

## Fase 4 — Dashboard

- [x] 4.1 Remover a prop `action` do `PageHeader` e o import `Plus` em `src/pages/Dashboard.tsx`.
- [x] 4.2 Alterar o título do card “Próximo passo” para “Prepare seu manejo hídrico”.
- [x] 4.3 Carregar os dados na montagem com contador de carga (`useRef`) para descartar respostas obsoletas e de componente desmontado.
- [x] 4.4 Ligar os três Metric_Cards aos dados, com placeholder de carregamento, estado vazio e nota “Indisponível” ou “Total parcial”.
- [x] 4.5 Renderizar o histórico com até 5 itens (data, área, “Irrigar”/“Sem irrigação”, DH em mm), usando `formatters.ts`; manter o `EmptyState` apenas quando a carga termina sem balanços; `LoadingState` durante a carga; `ErrorState` em erro geral.
- [x] 4.6 Criar o Aviso_Parcial inline com ação “Tentar novamente”, com CSS mínimo se necessário.
- [x] 4.7 Manter o card meteorológico informativo e sem nova chamada.
- [x] 4.8 Garantir que não há link para `/historico` na Dashboard.

## Fase 5 — Verificação

- [x] 5.1 Executar `npm test` e `npm run build`.
- [ ] 5.2 Verificação manual: botão “Nova área” ausente na Dashboard e presente em Áreas de cultivo; título do card; loading; estado vazio; erro total; falha parcial e nova tentativa.
- [ ] 5.3 Registrar arquivos alterados, testes executados e limitações (incluindo a limitação da última página com menos de 5 itens).

## Restrições de entrega

- Não alterar o backend.
- Não criar endpoint novo.
- Não implementar cadastro de área na Dashboard.
- Não implementar indicadores meteorológicos novos.
- Não adicionar dependências de teste.
- Não criar commit automaticamente.
