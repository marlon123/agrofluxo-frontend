# Design Document

## Overview

A tela de login é uma página em `/login`, exibida fora do `AppLayout` (sem Sidebar e sem Header). Ela reutiliza o Padrao_Visual existente: variáveis CSS de `src/styles/index.css`, a marca do Sidebar (ícone `Sprout` e fonte Space Grotesk), o padrão de campo `form-field`/`field-label`/`has-error` e o botão `button primary`.

Decisões principais:

- **Rota fora do layout:** `/login` é declarada em `App.tsx` como irmã da rota com `AppLayout`, não filha dela. O `Header` e o `Sidebar` não são renderizados.
- **Lógica em módulo puro:** a regra de preenchimento obrigatório do login fica em `src/lib/loginForm.ts`. As regras das modais (e-mail, sexo, nome) ficam em um novo módulo `src/lib/loginModals.ts`. Ambos sem React, DOM ou `import.meta.env`, conforme o padrão de testes do projeto.
- **Sem autenticação:** o envio válido do login chama `navigate('/', { replace: true })`. Não há chamada à API, sessão ou token.
- **Rotas protegidas fora do escopo:** as rotas existentes continuam acessíveis sem login. A rota `/` não muda.
- **Atalhos abrem modais (ajuste pós-validação):** "Esqueci minha senha" e "Criar conta" deixam de ser `Link` para `/recuperar-senha` e `/criar-conta` e passam a ser botões com aparência de link que abrem modais na própria `LoginPage`. As constantes `CREATE_ACCOUNT_PATH` e `RECOVER_PASSWORD_PATH` e o teste que as cobre são removidos, pois deixam de ser usados. A rota curinga `*` não tem mais relação com esses atalhos.
- **Reuso do componente de modal:** o projeto já tem `src/components/ResourceDialog.tsx` (classes `dialog-backdrop`, `resource-dialog`, `dialog-header`, `dialog-body`, `dialog-footer`, `dialog-close`), usado em `AreasPage` e outras páginas. As duas modais usam esse componente. Ele já fecha com o botão "Fechar" (`aria-label="Fechar"`) e com clique no fundo (`onMouseDown` quando `event.target === event.currentTarget`). Ele não trata a tecla Esc. Para não alterar o comportamento das outras telas, o tratamento de Esc fica em um hook local da `LoginPage` (veja abaixo).
- **Sem chamada à API nas modais:** o envio válido apenas troca o formulário pela Mensagem_de_Confirmacao.
- **Sair no Sidebar:** o `Sidebar` ganha um botão "Sair" que chama `navigate(LOGIN_PATH)`. Não há sessão a encerrar nesta etapa.
- **Componente de campo local:** os `FormField` do projeto são definidos dentro de cada página. A `LoginPage` segue a mesma convenção, com variante para `select`, sem criar componente compartilhado (YAGNI).

## Architecture

```mermaid
flowchart TD
  App[App.tsx Routes] -->|/login| LoginPage
  App -->|AppLayout| Layout[AppLayout: Sidebar + Header]
  Layout -->|/| Dashboard
  Layout --> Sidebar
  Sidebar -->|Sair: navigate| LoginPage
  LoginPage --> LF[loginForm.ts: validateLoginForm, constantes]
  LoginPage --> LM[loginModals.ts: validações das modais]
  LoginPage -->|envio válido: navigate replace| Dashboard
  LoginPage -->|botão| MRS[Modal_Recuperar_Senha: ResourceDialog]
  LoginPage -->|botão| MCC[Modal_Criar_Conta: ResourceDialog]
```

Fluxo de envio do login:

```mermaid
sequenceDiagram
  participant U as Usuário
  participant P as LoginPage
  participant L as loginForm.ts
  participant R as Roteador
  U->>P: submit (botão Entrar ou Enter)
  P->>L: validateLoginForm(form)
  alt há erros
    L-->>P: { username?, password? }
    P-->>U: mensagens junto aos campos
  else sem erros
    L-->>P: {}
    P->>R: navigate('/', { replace: true })
    R-->>U: Dashboard
  end
```

Fluxo de uma modal:

```mermaid
sequenceDiagram
  participant U as Usuário
  participant P as LoginPage
  participant M as Modal (ResourceDialog)
  participant L as loginModals.ts
  U->>P: clica em "Criar conta" ou "Esqueci minha senha"
  P->>M: abre com formulário vazio
  U->>M: preenche e envia
  M->>L: validate...Form(form)
  alt há erros
    L-->>M: erros por campo
    M-->>U: mensagens junto aos campos
  else sem erros
    L-->>M: {}
    M-->>U: Mensagem_de_Confirmacao + botão Fechar
  end
  U->>M: Fechar, Esc ou clique no fundo
  M->>P: onClose (estado da modal descartado)
```

## Components and Interfaces

### `src/lib/loginForm.ts` (alterado, módulo puro)

```ts
export type LoginFormState = { username: string; password: string }
export type LoginFormErrors = Partial<Record<keyof LoginFormState, string>>

export const LOGIN_PATH = '/login'
export const LOGIN_REDIRECT_PATH = '/'
// CREATE_ACCOUNT_PATH e RECOVER_PASSWORD_PATH são removidos (atalhos agora abrem modais).

export const loginRequiredMessage = 'Campo obrigatório.'
export const loginSubtitle = 'Acesse sua conta para seu acompanhamento de manejo.'
export const emptyLoginForm: LoginFormState = { username: '', password: '' }

export function validateLoginForm(form: LoginFormState): LoginFormErrors
export function clearLoginFieldError(errors: LoginFormErrors, field: keyof LoginFormState): LoginFormErrors
```

Mudanças: remover as duas constantes de rota e adicionar `loginSubtitle`, que a `LoginPage` exibe como Subtitulo_do_Login. As funções existentes não mudam.

### `src/lib/loginModals.ts` (novo, módulo puro)

Reaproveita `loginRequiredMessage` e a regra de Campo_Vazio de `loginForm.ts` (nenhum validador de e-mail existe em `src/lib`).

```ts
import { loginRequiredMessage } from './loginForm.ts'

export type Gender = 'masculino' | 'feminino'
export type GenderOption = { value: Gender; label: string }
export const genderOptions: readonly GenderOption[] // [{masculino,'Masculino'},{feminino,'Feminino'}]

export const invalidEmailMessage = 'Informe um e-mail válido.'
export const recoverPasswordSuccessMessage = 'Se o e-mail estiver cadastrado, você receberá uma nova senha em instantes.'
export const createAccountSuccessMessage = 'Solicitação de acesso enviada. Em breve você receberá retorno no e-mail informado.'

export type RecoverPasswordFormState = { email: string }
export type CreateAccountFormState = { fullName: string; email: string; gender: Gender | '' }
export type RecoverPasswordFormErrors = Partial<Record<keyof RecoverPasswordFormState, string>>
export type CreateAccountFormErrors = Partial<Record<keyof CreateAccountFormState, string>>

export const emptyRecoverPasswordForm: RecoverPasswordFormState
export const emptyCreateAccountForm: CreateAccountFormState

// Formato básico: parte local, '@' e domínio com ponto, sem espaços internos. Remove espaços nas extremidades antes de testar.
export function isValidEmail(value: string): boolean

export function validateRecoverPasswordForm(form: RecoverPasswordFormState): RecoverPasswordFormErrors
export function validateCreateAccountForm(form: CreateAccountFormState): CreateAccountFormErrors

// Cópia dos erros sem a chave do campo editado, sem alterar o objeto original.
export function clearModalFieldError<T extends Record<string, string | undefined>>(errors: Partial<T>, field: keyof T): Partial<T>
```

Regras:

- `isValidEmail`: aplica `trim()` e testa a expressão `^[^\s@]+@[^\s@]+\.[^\s@]+$`. Sem verificação de existência do endereço.
- `validateRecoverPasswordForm`: e-mail vazio ou só espaços retorna `loginRequiredMessage`. E-mail preenchido e inválido retorna `invalidEmailMessage`. E-mail válido retorna `{}`.
- `validateCreateAccountForm`: `fullName` vazio ou só espaços e `gender === ''` retornam `loginRequiredMessage`. `email` segue a mesma regra do recuperar senha. Nenhuma regra extra de tamanho para o nome.
- `clearModalFieldError` remove só a chave editada (Requisitos 4.8 e 5.7).

### `src/pages/LoginPage.tsx` (alterado)

- Subtítulo: `<p className="login-subtitle">{loginSubtitle}</p>`.
- Rodapé `.login-links`: dois `<button type="button" className="link-button">` ("Esqueci minha senha" e "Criar conta") no lugar dos `Link`. O import de `Link` e das constantes de rota removidas sai do arquivo.
- Estado `modal: 'recover' | 'create' | null` com `useState`. Os botões chamam `setModal('recover')` e `setModal('create')`. `onClose` chama `setModal(null)`.
- Hook local `useCloseOnEscape(active, onClose)` com `useEffect`: enquanto há modal aberta, registra `keydown` no `document` e chama `onClose` quando `event.key === 'Escape'`, removendo o listener na limpeza. Fica dentro de `LoginPage.tsx` (não é lógica pura de `src/lib`, portanto verificado manualmente).
- Subcomponente `RecoverPasswordDialog({ onClose })` com `form`, `errors` e `sent` em `useState`. Usa `<ResourceDialog title="Esqueci minha senha" kicker="Acesso" description="..." onClose={onClose} footer={...}>`. Como o estado vive no subcomponente, que é desmontado ao fechar, a reabertura mostra o formulário vazio (Requisitos 4.10 e 5.9).
  - Antes do envio: `<form noValidate onSubmit>` com campo "E-mail" (`type="email"`, `autoComplete="email"`) e botão `button primary` "Enviar nova senha". Rodapé com botão `button secondary` "Cancelar".
  - Após o envio válido: exibe `recoverPasswordSuccessMessage` e botão "Fechar" (`button secondary`).
- Subcomponente `CreateAccountDialog({ onClose })` com a mesma estrutura: campos "Nome completo" (`autoComplete="name"`), "E-mail" e "Sexo" (`<select>` com opção inicial vazia "Selecione" e as opções de `genderOptions`), botão "Solicitar acesso" e mensagem `createAccountSuccessMessage`.
- `FormField` local ganha prop opcional `options` para renderizar `<select>`, no mesmo formato do `FormField` de `AreasPage`. O rótulo continua envolvendo o controle (Requisito 8.6).
- Os dois `<form>` das modais ficam fora do `<form>` do login (irmãos), para evitar formulário aninhado. O `ResourceDialog` é renderizado no fim do `<main>`.

### `src/components/Sidebar.tsx` (alterado)

- Importar `LogOut` de `lucide-react`, `useNavigate` de `react-router-dom` e `LOGIN_PATH` de `../lib/loginForm`.
- Acima do `sidebar-bottom` (ou logo após o `nav-list`), adicionar `<button type="button" className="nav-item logout-button" onClick={logout} aria-label="Sair"><LogOut size={18} strokeWidth={1.8} /><span>Sair</span></button>`.
- `logout`: `onClose()` (fecha o menu móvel) e `navigate(LOGIN_PATH)`. Sem chamada à API.
- O `nav-item` já oculta o texto no estado recolhido; o `aria-label` garante o rótulo acessível (Requisito 7.5).

### `src/App.tsx` (sem mudança neste ajuste)

A rota `/login` já existe. Nenhuma rota nova.

### `src/styles/index.css` (alterado)

No bloco `/* Tela de login */`:

- `.link-button`: sem borda e sem fundo, cor `var(--green-700)`, 12px, peso 600, `cursor:pointer`, sublinhado no `:hover`, para reproduzir a aparência dos links atuais.
- `.login-card` mantém o layout; os links continuam em `.login-links`.
- Mensagem de confirmação: reutilizar um estilo existente do Padrao_Visual (por exemplo o de aviso de sucesso) quando houver; caso contrário, adicionar `.login-success` com variáveis existentes.
- `.logout-button`: `width:100%`, `background:none`, `border:0`, `text-align:left`, `font:inherit`, `cursor:pointer`, para que o `button` fique igual aos `NavLink` `nav-item`.
- `@media (max-width:620px)`: as modais herdam a responsividade existente de `.resource-dialog`; conferir manualmente que não há rolagem horizontal.

### `package.json` e testes

Criar `tests/loginModals.test.ts` e adicioná-lo ao final do script `test`. Ajustar `tests/loginForm.test.ts`: remover o teste das constantes de rota removidas e acrescentar o teste de `loginSubtitle`.

## Data Models

```ts
type LoginFormState = { username: string; password: string }
type LoginFormErrors = Partial<Record<'username' | 'password', string>>
type Gender = 'masculino' | 'feminino'
type RecoverPasswordFormState = { email: string }
type CreateAccountFormState = { fullName: string; email: string; gender: Gender | '' }
```

Estado apenas em memória dos componentes. Nada é persistido ou enviado a serviço externo.

## Error Handling

| Situação | Tratamento |
|---|---|
| Usuário vazio ou só espaços | `errors.username = 'Campo obrigatório.'`, campo com `has-error`, sem navegação |
| Senha vazia ou só espaços | `errors.password = 'Campo obrigatório.'`, campo com `has-error`, sem navegação |
| Ambos vazios | Os dois erros exibidos, sem navegação |
| Usuário edita campo com erro | Erro desse campo é removido; o outro permanece |
| E-mail da modal vazio | `'Campo obrigatório.'` junto ao campo, modal permanece aberta |
| E-mail da modal sem formato válido | `'Informe um e-mail válido.'` junto ao campo |
| Nome completo vazio ou sexo não selecionado | `'Campo obrigatório.'` junto ao campo |
| Várias falhas na Modal_Criar_Conta | Todas as mensagens exibidas ao mesmo tempo |
| Envio válido de uma modal | Mensagem de confirmação exibida no lugar do formulário, sem chamada à API |
| Fechar com Esc, fundo ou botão | Modal desmontada, estado descartado, `/login` inalterado |

Não há erros de rede nem de autenticação nesta etapa.

## Testing Strategy

Segue o padrão do projeto: `node:test` com `node:assert/strict`, apenas lógica pura de `src/lib/`, sem novas dependências, sem testes de renderização React, sem property-based testing com bibliotecas externas. Execução por `npm test` (`node --experimental-strip-types --test`).

Módulos a testar:

1. `src/lib/loginForm.ts`, em `tests/loginForm.test.ts` (existente, ajustado). Casos:
   - `validateLoginForm` retorna `{}` com usuário e senha preenchidos (Req. 3.1).
   - Retorna só `username` quando só o usuário está vazio (Req. 2.1).
   - Retorna só `password` quando só a senha está vazia (Req. 2.2).
   - Retorna os dois erros quando ambos estão vazios (Req. 2.3).
   - Trata valores só com espaços como vazios (Req. 2).
   - Não rejeita valores curtos ou fora de qualquer formato, só vazios (Req. 2.6).
   - `clearLoginFieldError` remove apenas o campo editado e não altera o objeto original (Req. 2.5).
   - `LOGIN_PATH` é `/login`, `LOGIN_REDIRECT_PATH` é `/` (Req. 3.1, 7.2) e `loginSubtitle` é o texto do Requisito 1.7.
   - Remover o caso das constantes `CREATE_ACCOUNT_PATH` e `RECOVER_PASSWORD_PATH`, pois o requisito mudou (Requisitos 4 e 5).
2. `src/lib/loginModals.ts`, em `tests/loginModals.test.ts` (novo). Casos:
   - `isValidEmail` aceita `ana@exemplo.com` e `ana@mail.exemplo.com.br`, aceita espaços nas extremidades, e rejeita vazio, sem `@`, sem domínio, sem ponto no domínio, com espaço interno e com dois `@` (Req. 4.7, 5.6).
   - `validateRecoverPasswordForm`: e-mail vazio, só espaços, inválido e válido (Req. 5.5, 5.6, 5.8).
   - `validateCreateAccountForm`: formulário válido retorna `{}`; todos vazios retornam três erros obrigatórios; só nome vazio; só sexo vazio; e-mail inválido retorna `invalidEmailMessage` e não `loginRequiredMessage`; nome só com espaços (Req. 4.6, 4.7, 4.9).
   - `genderOptions` tem exatamente Masculino e Feminino, nessa ordem (Req. 4.4).
   - `clearModalFieldError` remove só a chave editada e não altera o objeto original (Req. 4.8, 5.7).
   - Mensagens exportadas (`invalidEmailMessage`, `recoverPasswordSuccessMessage`, `createAccountSuccessMessage`) têm o texto dos requisitos (Req. 4.7, 4.9, 5.6, 5.8).
   - Formulários vazios iniciais (`emptyRecoverPasswordForm`, `emptyCreateAccountForm`) têm todos os campos vazios (Req. 4.10, 5.9).

Verificado apenas manualmente (limitações, pois não há teste de UI): exibição de campos, rótulos, botão e subtítulo (Req. 1.1 a 1.4, 1.7), ocultação da senha (1.5), ausência de Sidebar e Header (1.6), permanência em `/login` e exibição das mensagens (2.1 a 2.4), envio por Enter (3.2), ausência de chamada à API (3.3), substituição da entrada no histórico (3.4), abertura das modais, campos, botões e confirmação (4.1 a 4.5, 4.9, 4.10, 5.1 a 5.4, 5.8, 5.9), fechamento por botão, Esc e clique no fundo (6.1 a 6.7), botão Sair no Sidebar aberto, recolhido e em tela pequena (7.1 a 7.5) e consistência visual e responsividade (8.1 a 8.10).

## Correctness Properties

Não aplicáveis. A lógica é pequena (verificações de campo vazio e de formato básico de e-mail) e coberta por testes de exemplo. O restante é interface e navegação, verificados manualmente. O padrão de testes do projeto não permite property-based testing com bibliotecas externas.

## Requirements Traceability

| Requisito | Onde é atendido |
|---|---|
| 1.1 a 1.5 | `LoginPage` (campos, rótulos, botão, `type="password"`) |
| 1.6 | Rota `/login` fora do `AppLayout` em `App.tsx` |
| 1.7 | `loginSubtitle` em `loginForm.ts`, exibido por `LoginPage` |
| 2.1 a 2.4 | `validateLoginForm`, `LoginPage.submit` |
| 2.5 | `clearLoginFieldError`, `LoginPage.update` |
| 2.6 | `validateLoginForm` (somente regra de vazio) |
| 3.1, 3.3, 3.4 | `LoginPage.submit` com `navigate(LOGIN_REDIRECT_PATH, { replace: true })` |
| 3.2 | `<form onSubmit>` nativo |
| 4.1, 4.2 | Botão "Criar conta" e estado `modal` em `LoginPage` |
| 4.3 a 4.5 | `CreateAccountDialog`, `genderOptions` |
| 4.6 a 4.8 | `validateCreateAccountForm`, `isValidEmail`, `clearModalFieldError` |
| 4.9, 4.10 | `createAccountSuccessMessage`, desmontagem de `CreateAccountDialog` ao fechar |
| 5.1, 5.2 | Botão "Esqueci minha senha" e estado `modal` em `LoginPage` |
| 5.3, 5.4 | `RecoverPasswordDialog` |
| 5.5 a 5.7 | `validateRecoverPasswordForm`, `isValidEmail`, `clearModalFieldError` |
| 5.8, 5.9 | `recoverPasswordSuccessMessage`, desmontagem de `RecoverPasswordDialog` ao fechar |
| 6.1 a 6.3, 6.5 | `ResourceDialog` (botão "Fechar" e clique no fundo) |
| 6.4 | Hook `useCloseOnEscape` em `LoginPage` |
| 6.6, 6.7 | Botão "Fechar" na confirmação, `setModal(null)` |
| 7.1 a 7.5 | Botão "Sair" em `Sidebar` com `navigate(LOGIN_PATH)` e `aria-label` |
| 8.1 a 8.6 | Classes reutilizadas e bloco "Tela de login" em `index.css`, `<label>` envolvendo o campo |
| 8.7, 8.8 | `ResourceDialog` nas duas modais |
| 8.9 | Classe `nav-item` no botão "Sair" |
| 8.10 | Estilos responsivos existentes de `.resource-dialog` |
