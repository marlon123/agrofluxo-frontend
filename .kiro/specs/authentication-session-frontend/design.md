# Design

## Contexto

O projeto usa React, TypeScript, React Router e serviços HTTP em `src/lib/`. A tela protótipo `/login` já contém formulário de credenciais, modal de solicitação de acesso e ação de sair. Esta spec integra esses componentes aos contratos do backend, mantendo o cookie de sessão inacessível ao JavaScript.

## Decisões

- Criar um serviço de autenticação em `src/lib/` para login, consulta de sessão, solicitação de acesso e logout, seguindo a organização dos serviços HTTP existentes.
- Configurar as chamadas autenticadas para incluir cookies. O valor de `credentials`, CORS e os atributos `SameSite` dependem de frontend/API same-site ou cross-site, decisão de implantação ainda pendente. Não fixar `SameSite=None` sem HTTPS.
- O estado do usuário autenticado ficará em memória; a fonte de verdade será a consulta de sessão ao backend.
- Proteger as rotas no roteador usando estado de sessão com estados explícitos de carregamento, autenticado e não autenticado.
- Tratar CSRF conforme o contrato Spring Security: obter e enviar o token conforme mecanismo acordado com backend. A integração precisa ser validada em conjunto nos ambientes de implantação.
- O formulário de solicitação envia nome completo, email, sexo (`Masculino` ou `Feminino`) e telefone. O backend gera nome de usuário e status pendente.
- O padrão visual e mensagens seguem os componentes e estilos existentes da tela de login e `ResourceDialog`.

## Contratos de integração

Os caminhos e formatos finais devem ser alinhados à spec backend antes da implementação. A implementação consumirá operações equivalentes a: autenticar credenciais, consultar usuário/sessão atual, solicitar acesso e encerrar sessão. Não armazenar tokens no navegador.

## Estratégia de testes

Seguir `.kiro/steering/testes.md`: `node:test` e `node:assert/strict`, sem dependências novas e sem testes de renderização ou end-to-end. Extrair validação pura de solicitação/autenticação para `src/lib/` e cobrir campos obrigatórios, email, telefone, sexo e conversão segura de respostas de erro. Fluxos visuais, roteamento e interação com cookies serão verificados manualmente.

## Pendências

- Confirmar domínios/origens e HTTPS de frontend e API para fechar CORS, CSRF, `SameSite` e `credentials`.
- Fechar os caminhos e schemas dos endpoints com a spec backend.
