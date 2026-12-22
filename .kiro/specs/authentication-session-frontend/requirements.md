# Requirements Document

## Introduction

Esta spec implementa no frontend a experiência de autenticação do Agrofluxo com sessão gerenciada pelo backend Spring Security. A tela de login já existe como protótipo; esta mudança integra login, estado de sessão, proteção de navegação, solicitação de acesso e logout. O cookie de sessão não será lido nem armazenado pelo JavaScript. A configuração final de origem, credenciais cross-origin e atributos de cookie depende da decisão de implantação, ainda pendente.

## Requirements

### Requirement 1: Login e sessão

**User Story:** Como usuário autorizado, quero entrar com email ou nome de usuário e senha, para acessar apenas os dados da minha conta.

#### Acceptance Criteria

1. QUANDO o usuário submeter credenciais válidas, o frontend DEVERÁ chamar o endpoint de login do backend e, após confirmação, direcioná-lo ao Dashboard.
2. O campo de identificador DEVERÁ aceitar email ou nome de usuário e a senha DEVERÁ permanecer oculta.
3. QUANDO as credenciais forem inválidas, o frontend DEVERÁ exibir mensagem clara e genérica junto ao formulário, sem revelar se o identificador existe.
4. ENQUANTO o login estiver em andamento, o controle de envio DEVERÁ indicar carregamento e impedir envios duplicados.
5. O frontend NÃO DEVERÁ persistir senha, identificador autenticado, ID de sessão ou token em `localStorage` ou `sessionStorage`.

### Requirement 2: Estado autenticado e rotas protegidas

**User Story:** Como usuário, quero que minha sessão seja reconhecida ao navegar, para não precisar entrar em cada tela.

#### Acceptance Criteria

1. QUANDO a aplicação iniciar, o frontend DEVERÁ consultar o estado atual da sessão no backend antes de liberar rotas protegidas.
2. SE não houver sessão válida, ENTÃO todas as telas da aplicação, exceto `/login`, DEVERÃO direcionar para `/login`.
3. SE houver sessão válida e o usuário acessar `/login`, ENTÃO o frontend DEVERÁ direcioná-lo ao Dashboard.
4. O frontend DEVERÁ enviar cookies de sessão nas chamadas autenticadas conforme a configuração segura de origem definida para os ambientes.
5. O frontend DEVERÁ distinguir carregamento inicial de sessão, sessão válida e sessão inválida, evitando exibir conteúdo protegido antes da validação.

### Requirement 3: Expiração e erros de sessão

**User Story:** Como usuário, quero receber orientação quando minha sessão expirar, para poder entrar novamente.

#### Acceptance Criteria

1. QUANDO a API responder que a sessão expirou ou não é válida, o frontend DEVERÁ limpar o estado em memória e direcionar para `/login` com aviso de sessão expirada.
2. O frontend DEVERÁ tratar respostas de acesso negado com mensagem apropriada, sem confundir falta de permissão com credenciais inválidas.
3. Erros temporários de rede ou indisponibilidade da API DEVERÃO ser apresentados como falha de comunicação, sem encerrar a sessão local automaticamente.
4. A interface NÃO DEVERÁ oferecer opção “manter conectado”.

### Requirement 4: Solicitação de acesso

**User Story:** Como visitante, quero solicitar acesso ao Agrofluxo, para que um administrador avalie meu pedido.

#### Acceptance Criteria

1. A tela `/login` DEVERÁ oferecer a ação “Criar conta”, com formulário contendo nome completo, email, sexo e telefone, e botão “Solicitar acesso”.
2. O campo sexo DEVERÁ oferecer exatamente “Masculino” e “Feminino”.
3. O formulário DEVERÁ validar campos obrigatórios e formato básico de email e telefone, apresentando erros junto aos campos correspondentes.
4. QUANDO o pedido for aceito pelo backend, a interface DEVERÁ confirmar que foi encaminhado para aprovação, sem autenticar o solicitante.
5. O frontend DEVERÁ apresentar falhas de validação e indisponibilidade da API sem apagar os dados digitados no formulário.

### Requirement 5: Logout

**User Story:** Como usuário autenticado, quero encerrar minha sessão, para impedir acesso posterior pelo navegador.

#### Acceptance Criteria

1. QUANDO o usuário acionar “Sair”, o frontend DEVERÁ chamar o endpoint de logout do backend.
2. Após a resposta de logout, o frontend DEVERÁ limpar o estado autenticado em memória e direcionar para `/login`.
3. QUANDO o logout falhar por indisponibilidade, o frontend DEVERÁ limpar o estado local e direcionar para `/login`, apresentando aviso de que o encerramento no servidor não pôde ser confirmado.

## Glossary

- **Sessão**: estado autenticado mantido pelo backend Spring Security e identificado pelo cookie HTTP-only.
- **Solicitação de acesso**: pedido pendente criado por visitante, sujeito à aprovação administrativa.
- **Rota protegida**: qualquer rota da aplicação diferente de `/login`.
- **Nome de usuário**: identificador formado pelo primeiro nome e último sobrenome, normalizados em minúsculas e separados por ponto; colisões são resolvidas pelo backend.
