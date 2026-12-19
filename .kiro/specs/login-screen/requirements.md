# Requirements Document

## Introduction

Esta funcionalidade adiciona a tela de login ao Agrofluxo. A tela apresenta os campos de usuário e senha, um botão de entrada e atalhos para criar conta e recuperar senha, seguindo o padrão estético do projeto (paleta verde, fontes DM Sans e Space Grotesk, painéis brancos com borda e campos de formulário existentes).

Neste primeiro momento a tela não autentica ninguém. A única validação do login é exigir o preenchimento de usuário e senha. Com os dois campos preenchidos, o usuário é direcionado ao Dashboard. A tela de login é exibida fora do layout principal (sem Sidebar e sem Header).

Após a validação manual, a spec foi ajustada em quatro pontos: (1) o subtítulo da tela passa a ser "Acesse sua conta para seu acompanhamento de manejo."; (2) "Esqueci minha senha" abre uma modal com campo de e-mail e botão "Enviar nova senha"; (3) "Criar conta" abre uma modal com nome completo, e-mail e sexo e botão "Solicitar acesso"; (4) o Sidebar ganha a opção "Sair", que leva o usuário à Tela_de_Login.

As modais não chamam API. Ao enviar com dados válidos, cada modal exibe uma mensagem de confirmação e pode ser fechada. As rotas `/criar-conta` e `/recuperar-senha` deixam de ser usadas pelos atalhos.

Fora do escopo: autenticação real, chamada de API (inclusive envio real de nova senha ou solicitação de acesso), armazenamento de sessão ou token, encerramento real de sessão no "Sair", proteção das demais rotas, e as telas dedicadas `/criar-conta` e `/recuperar-senha`.

## Glossary

- **Tela_de_Login**: Página do frontend exibida na rota `/login`, com formulário de usuário e senha.
- **Formulario_de_Login**: Formulário da Tela_de_Login com os campos Usuario e Senha e o botão Entrar.
- **Usuario**: Campo de texto do Formulario_de_Login onde se informa o nome de usuário.
- **Senha**: Campo do Formulario_de_Login onde se informa a senha, com o conteúdo oculto.
- **Campo_Vazio**: Valor de campo que está vazio ou contém apenas espaços em branco.
- **Email_Valido**: Texto que, após remover espaços nas extremidades, possui parte local, o caractere `@` e um domínio com ponto, sem espaços internos (formato básico, sem verificar existência do endereço).
- **Dashboard**: Página inicial do sistema, exibida na rota `/`.
- **Subtitulo_do_Login**: Texto de apoio exibido abaixo do título "Entrar" na Tela_de_Login.
- **Link_Criar_Conta**: Botão em formato de link da Tela_de_Login com o texto "Criar conta", que abre a Modal_Criar_Conta.
- **Link_Recuperar_Senha**: Botão em formato de link da Tela_de_Login com o texto "Esqueci minha senha", que abre a Modal_Recuperar_Senha.
- **Modal_Recuperar_Senha**: Janela modal com o campo Email_Recuperacao e o botão "Enviar nova senha".
- **Email_Recuperacao**: Campo de e-mail da Modal_Recuperar_Senha.
- **Modal_Criar_Conta**: Janela modal com os campos Nome_Completo, Email_Cadastro e Sexo e o botão "Solicitar acesso".
- **Nome_Completo**: Campo de texto da Modal_Criar_Conta com o nome completo da pessoa.
- **Email_Cadastro**: Campo de e-mail da Modal_Criar_Conta.
- **Sexo**: Campo de seleção da Modal_Criar_Conta com as opções "Masculino" e "Feminino".
- **Modal_de_Login**: Qualquer uma das duas modais da Tela_de_Login, isto é, a Modal_Criar_Conta ou a Modal_Recuperar_Senha.
- **Mensagem_de_Confirmacao**: Texto exibido dentro da modal após o envio válido, no lugar do formulário.
- **Sidebar**: Menu lateral do layout principal, definido em `src/components/Sidebar.tsx`.
- **Botao_Sair**: Opção "Sair" do Sidebar.
- **Padrao_Visual**: Conjunto de variáveis de cor, fontes, bordas, raios e estilos de campo, botão e modal (`resource-dialog`) definidos em `src/styles/index.css`.
- **Roteador**: Configuração de rotas da aplicação em `src/App.tsx`.

## Requirements

### Requirement 1: Exibição da tela de login

**User Story:** Como usuário, quero acessar uma tela de login com usuário e senha, para entrar no sistema.

#### Acceptance Criteria

1. WHEN o usuário acessa a rota `/login`, THE Tela_de_Login SHALL exibir o Formulario_de_Login.
2. THE Formulario_de_Login SHALL conter o campo Usuario com rótulo "Usuário".
3. THE Formulario_de_Login SHALL conter o campo Senha com rótulo "Senha".
4. THE Formulario_de_Login SHALL conter um botão com o texto "Entrar".
5. THE Senha SHALL ocultar os caracteres digitados.
6. THE Roteador SHALL exibir a Tela_de_Login sem o Sidebar e sem o Header do layout principal.
7. THE Tela_de_Login SHALL exibir o Subtitulo_do_Login com o texto "Acesse sua conta para seu acompanhamento de manejo."

### Requirement 2: Validação de preenchimento obrigatório

**User Story:** Como usuário, quero ser avisado quando esquecer de preencher usuário ou senha, para corrigir antes de entrar.

#### Acceptance Criteria

1. WHEN o usuário envia o Formulario_de_Login com o Usuario como Campo_Vazio, THE Formulario_de_Login SHALL exibir a mensagem "Campo obrigatório." junto ao Usuario.
2. WHEN o usuário envia o Formulario_de_Login com a Senha como Campo_Vazio, THE Formulario_de_Login SHALL exibir a mensagem "Campo obrigatório." junto à Senha.
3. WHEN o usuário envia o Formulario_de_Login com Usuario e Senha como Campo_Vazio, THE Formulario_de_Login SHALL exibir a mensagem "Campo obrigatório." junto a cada um dos dois campos.
4. IF o Formulario_de_Login possui algum campo como Campo_Vazio no envio, THEN THE Tela_de_Login SHALL permanecer na rota `/login`.
5. WHEN o usuário altera o valor de um campo que exibe mensagem de campo obrigatório, THE Formulario_de_Login SHALL remover a mensagem desse campo.
6. THE Formulario_de_Login SHALL aplicar a Usuario e Senha somente a validação de preenchimento obrigatório.

### Requirement 3: Acesso ao Dashboard

**User Story:** Como usuário, quero ser levado ao Dashboard depois de informar usuário e senha, para começar a usar o sistema.

#### Acceptance Criteria

1. WHEN o usuário envia o Formulario_de_Login com Usuario e Senha preenchidos, THE Tela_de_Login SHALL direcionar o usuário ao Dashboard.
2. WHEN o usuário pressiona a tecla Enter com foco em um campo do Formulario_de_Login, THE Formulario_de_Login SHALL executar o mesmo envio do botão Entrar.
3. WHEN o usuário envia o Formulario_de_Login com Usuario e Senha preenchidos, THE Tela_de_Login SHALL concluir o direcionamento sem realizar chamada à API.
4. WHEN o Dashboard é exibido após o login, THE Roteador SHALL substituir a entrada `/login` no histórico de navegação.

### Requirement 4: Criar conta por modal

**User Story:** Como novo usuário, quero solicitar acesso por uma modal na própria tela de login, para me cadastrar sem sair da tela.

#### Acceptance Criteria

1. THE Tela_de_Login SHALL exibir o Link_Criar_Conta com o texto "Criar conta".
2. WHEN o usuário aciona o Link_Criar_Conta, THE Tela_de_Login SHALL abrir a Modal_Criar_Conta sem alterar a rota `/login`.
3. THE Modal_Criar_Conta SHALL conter os campos Nome_Completo com rótulo "Nome completo", Email_Cadastro com rótulo "E-mail" e Sexo com rótulo "Sexo".
4. THE Sexo SHALL oferecer exatamente as opções "Masculino" e "Feminino".
5. THE Modal_Criar_Conta SHALL conter um botão com o texto "Solicitar acesso".
6. WHEN o usuário envia a Modal_Criar_Conta com Nome_Completo, Email_Cadastro ou Sexo sem preenchimento, THE Modal_Criar_Conta SHALL exibir a mensagem "Campo obrigatório." junto a cada campo sem preenchimento.
7. WHEN o usuário envia a Modal_Criar_Conta com Email_Cadastro preenchido que não é Email_Valido, THE Modal_Criar_Conta SHALL exibir a mensagem "Informe um e-mail válido." junto ao Email_Cadastro.
8. WHEN o usuário altera o valor de um campo da Modal_Criar_Conta que exibe mensagem de erro, THE Modal_Criar_Conta SHALL remover a mensagem desse campo.
9. WHEN o usuário envia a Modal_Criar_Conta com todos os campos válidos, THE Modal_Criar_Conta SHALL exibir a Mensagem_de_Confirmacao "Solicitação de acesso enviada. Em breve você receberá retorno no e-mail informado." sem realizar chamada à API.
10. WHEN a Modal_Criar_Conta é fechada e aberta novamente, THE Modal_Criar_Conta SHALL exibir o formulário vazio e sem mensagens de erro.

### Requirement 5: Recuperar senha por modal

**User Story:** Como usuário que esqueceu a senha, quero pedir uma nova senha por uma modal na tela de login, para voltar a acessar o sistema.

#### Acceptance Criteria

1. THE Tela_de_Login SHALL exibir o Link_Recuperar_Senha com o texto "Esqueci minha senha".
2. WHEN o usuário aciona o Link_Recuperar_Senha, THE Tela_de_Login SHALL abrir a Modal_Recuperar_Senha sem alterar a rota `/login`.
3. THE Modal_Recuperar_Senha SHALL conter o campo Email_Recuperacao com rótulo "E-mail".
4. THE Modal_Recuperar_Senha SHALL conter um botão com o texto "Enviar nova senha".
5. WHEN o usuário envia a Modal_Recuperar_Senha com o Email_Recuperacao como Campo_Vazio, THE Modal_Recuperar_Senha SHALL exibir a mensagem "Campo obrigatório." junto ao Email_Recuperacao.
6. WHEN o usuário envia a Modal_Recuperar_Senha com Email_Recuperacao preenchido que não é Email_Valido, THE Modal_Recuperar_Senha SHALL exibir a mensagem "Informe um e-mail válido." junto ao Email_Recuperacao.
7. WHEN o usuário altera o valor do Email_Recuperacao que exibe mensagem de erro, THE Modal_Recuperar_Senha SHALL remover a mensagem.
8. WHEN o usuário envia a Modal_Recuperar_Senha com Email_Valido, THE Modal_Recuperar_Senha SHALL exibir a Mensagem_de_Confirmacao "Se o e-mail estiver cadastrado, você receberá uma nova senha em instantes." sem realizar chamada à API.
9. WHEN a Modal_Recuperar_Senha é fechada e aberta novamente, THE Modal_Recuperar_Senha SHALL exibir o formulário vazio e sem mensagens de erro.

### Requirement 6: Fechamento das modais

**User Story:** Como usuário, quero fechar as modais de formas comuns, para voltar ao login quando desistir.

#### Acceptance Criteria

1. THE Modal_Criar_Conta SHALL conter um botão de fechar com o rótulo acessível "Fechar".
2. THE Modal_Recuperar_Senha SHALL conter um botão de fechar com o rótulo acessível "Fechar".
3. WHEN o usuário aciona o botão de fechar de uma modal, THE Tela_de_Login SHALL fechar essa modal.
4. WHEN o usuário pressiona a tecla Esc com uma modal aberta, THE Tela_de_Login SHALL fechar essa modal.
5. WHEN o usuário clica no fundo escurecido fora do painel de uma modal, THE Tela_de_Login SHALL fechar essa modal.
6. WHILE a Mensagem_de_Confirmacao está exibida, THE Modal_de_Login SHALL oferecer um botão "Fechar" que fecha a modal.
7. WHEN uma modal é fechada, THE Tela_de_Login SHALL permanecer na rota `/login` com o Formulario_de_Login inalterado.

### Requirement 7: Opção Sair no menu lateral

**User Story:** Como usuário autenticado, quero sair pelo menu lateral, para voltar à tela de login.

#### Acceptance Criteria

1. THE Sidebar SHALL exibir o Botao_Sair com o texto "Sair".
2. WHEN o usuário aciona o Botao_Sair, THE Roteador SHALL navegar para a rota `/login`.
3. WHEN o usuário aciona o Botao_Sair, THE Sidebar SHALL concluir a navegação sem realizar chamada à API.
4. WHEN o usuário aciona o Botao_Sair com o menu lateral aberto em tela pequena, THE Sidebar SHALL fechar o menu.
5. WHILE o Sidebar está recolhido, THE Sidebar SHALL exibir o ícone do Botao_Sair com o rótulo acessível "Sair".

### Requirement 8: Consistência visual

**User Story:** Como usuário, quero que a tela de login e suas modais tenham a mesma identidade visual do restante do sistema, para ter uma experiência consistente.

#### Acceptance Criteria

1. THE Tela_de_Login SHALL usar as cores, fontes, bordas e raios do Padrao_Visual.
2. THE Tela_de_Login SHALL exibir a marca Agrofluxo com o mesmo ícone e tipografia usados no Sidebar.
3. THE Formulario_de_Login SHALL usar os estilos de campo (`form-field`) e botão primário (`button primary`) do Padrao_Visual.
4. THE Tela_de_Login SHALL exibir mensagens de campo obrigatório com o estilo de erro de campo (`has-error`) do Padrao_Visual.
5. WHILE a largura da janela é menor que 620 pixels, THE Tela_de_Login SHALL exibir o Formulario_de_Login ocupando a largura disponível sem rolagem horizontal.
6. THE Tela_de_Login SHALL associar cada rótulo ao respectivo campo para uso por leitores de tela.
7. THE Modal_Criar_Conta SHALL usar o componente de modal existente `ResourceDialog` e os estilos de campo e botão do Padrao_Visual.
8. THE Modal_Recuperar_Senha SHALL usar o componente de modal existente `ResourceDialog` e os estilos de campo e botão do Padrao_Visual.
9. THE Botao_Sair SHALL usar o estilo de item de navegação (`nav-item`) do Sidebar.
10. WHILE a largura da janela é menor que 620 pixels, THE Modal_de_Login SHALL ocupar a largura disponível sem rolagem horizontal.
