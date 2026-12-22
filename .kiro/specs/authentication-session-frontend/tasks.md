# Implementation Plan

## Tasks

- [ ] 1. Alinhar contrato de autenticação com backend
  - [ ] 1.1 Confirmar rotas, payloads, respostas e códigos HTTP de login, sessão atual, solicitação de acesso e logout.
  - [ ] 1.2 Registrar configuração de cookies, CSRF e CORS após decisão dos domínios de implantação.

- [ ] 2. Implementar lógica pura de formulários
  - [ ] 2.1 Atualizar módulo de formulário de login para permitir email ou nome de usuário sem expor diferenças de existência de conta.
  - [ ] 2.2 Criar validações puras para nome completo, email, sexo (`Masculino`/`Feminino`) e telefone.
  - [ ] 2.3 Criar `tests/accessRequestForm.test.ts` cobrindo campos obrigatórios, email, telefone, opções de sexo e limpeza de erros; adicionar o arquivo ao script `test` do `package.json`.

- [ ] 3. Integrar serviços de autenticação
  - [ ] 3.1 Criar serviço em `src/lib/` para login, sessão atual, solicitação e logout, usando os contratos acordados e cookies de sessão.
  - [ ] 3.2 Tratar erros de credenciais, validação, sessão expirada, acesso negado e indisponibilidade.

- [ ] 4. Proteger navegação
  - [ ] 4.1 Consultar sessão na inicialização e proteger todas as rotas, liberando apenas `/login` quando não autenticado.
  - [ ] 4.2 Direcionar usuário autenticado que visita `/login` ao Dashboard.
  - [ ] 4.3 Ao receber resposta de sessão inválida em qualquer chamada, limpar estado autenticado e direcionar ao login.

- [ ] 5. Ligar a tela de login e solicitação
  - [ ] 5.1 Substituir o envio demonstrativo do login por chamada real, mantendo email ou nome de usuário e senha.
  - [ ] 5.2 Integrar modal “Criar conta” ao endpoint de solicitação com nome completo, email, sexo e telefone.
  - [ ] 5.3 Apresentar confirmações e erros sem perder os dados preenchidos em falhas recuperáveis.

- [ ] 6. Integrar logout
  - [ ] 6.1 Substituir navegação simulada de “Sair” por chamada de logout e direcionar para `/login`.
  - [ ] 6.2 Cobrir falha de rede limpando estado local e apresentando aviso.

- [ ] 7. Verificação
  - [ ] 7.1 Executar `npm test` e `npm run build`; registrar quantidade de testes e limitações manuais.
  - [ ] 7.2 Verificar manualmente login, expiração, rotas protegidas, solicitação, logout e configuração de cookie/CSRF nos domínios reais.
