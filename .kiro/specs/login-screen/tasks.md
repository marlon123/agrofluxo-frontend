# Implementation Plan: Tela de login

## Overview

Plano de implementação da tela de login (`/login`). A lógica pura vem primeiro, em `src/lib/loginForm.ts`, com teste em `tests/loginForm.test.ts`. A página React, a rota e os estilos vêm depois. Os testes seguem o padrão do projeto: `node:test`, `node:assert/strict`, apenas lógica pura, sem novas dependências.

## Tasks

- [x] 1. Criar o módulo puro de lógica do login
  - [x] 1.1 Criar `src/lib/loginForm.ts` com tipos, constantes de rota e mensagem
    - Exportar `LoginFormState`, `LoginFormErrors`, `emptyLoginForm`, `loginRequiredMessage`
    - Exportar `LOGIN_PATH` (`/login`), `LOGIN_REDIRECT_PATH` (`/`), `CREATE_ACCOUNT_PATH` (`/criar-conta`) e `RECOVER_PASSWORD_PATH` (`/recuperar-senha`)
    - Sem importar React, DOM, `import.meta.env` nem CSS
    - _Requirements: 3.1, 4.2, 5.2_
  - [x] 1.2 Implementar `validateLoginForm` e `clearLoginFieldError` em `src/lib/loginForm.ts`
    - `validateLoginForm` retorna `loginRequiredMessage` para cada campo vazio ou só com espaços e não aplica nenhuma outra regra
    - `clearLoginFieldError` devolve uma cópia sem a chave do campo editado, sem alterar o objeto original
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.6_

- [x] 2. Criar `tests/loginForm.test.ts` e registrá-lo no `npm test`
  - [x] 2.1 Criar `tests/loginForm.test.ts` (formulário válido, só usuário vazio, só senha vazia, ambos vazios, valores só com espaços, aceitação de qualquer valor não vazio, `clearLoginFieldError` sem mutação e preservando o outro campo, constantes de rota)
    - Usar `node:test` e `node:assert/strict`, imports com extensão `.ts`, descrições em PT-BR
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.6, 3.1, 4.2, 5.2_
  - [x] 2.2 Adicionar `tests/loginForm.test.ts` ao final do script `test` do `package.json`
    - Manter o comando base `node --experimental-strip-types --test`
    - _Requirements: 2.6_

- [x] 3. Criar a página de login
  - [x] 3.1 Criar `src/pages/LoginPage.tsx` com o formulário
    - Marca Agrofluxo com ícone `Sprout`, título e subtítulo em PT-BR
    - `FormField` local com `<label>` envolvendo `<input>`, classes `form-field`, `field-label` e `has-error`, e `aria-invalid` quando há erro
    - Campo "Usuário" (`type="text"`, `autoComplete="username"`) e campo "Senha" (`type="password"`, `autoComplete="current-password"`)
    - Botão "Entrar" com `type="submit"` e classes `button primary`, dentro de `<form noValidate>`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.2, 6.2, 6.3, 6.6_
  - [x] 3.2 Implementar a validação e a navegação em `LoginPage`
    - No envio, chamar `validateLoginForm`; havendo erros, exibi-los junto aos campos e não navegar
    - Sem erros, chamar `navigate(LOGIN_REDIRECT_PATH, { replace: true })`, sem chamada à API
    - Ao editar um campo, aplicar `clearLoginFieldError`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.3, 3.4, 6.4_
  - [x] 3.3 Adicionar os links "Esqueci minha senha" e "Criar conta" em `LoginPage`
    - Usar `Link` do `react-router-dom` com `RECOVER_PASSWORD_PATH` e `CREATE_ACCOUNT_PATH`
    - _Requirements: 4.1, 4.2, 5.1, 5.2_

- [x] 4. Integrar a rota e os estilos
  - [x] 4.1 Adicionar a rota `/login` em `src/App.tsx`
    - Declarar `<Route path="/login" element={<LoginPage />} />` fora da rota com `AppLayout`, sem alterar a rota curinga
    - _Requirements: 1.1, 1.6_
  - [x] 4.2 Adicionar o bloco `/* Tela de login */` ao final de `src/styles/index.css`
    - Classes `.login-page`, `.login-card`, `.login-brand`, `.login-title`, `.login-links`
    - Usar apenas variáveis e fontes existentes e regra `@media (max-width:620px)` sem rolagem horizontal
    - _Requirements: 6.1, 6.2, 6.5_

- [x] 5. Verificação final
  - [x] 5.1 Executar `npm test` e `npm run build`
    - Confirmar que todos os testes passam, sem `skip`, `todo` nem `only`, e que `tests/loginForm.test.ts` está no script `test`
    - Registrar arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente: exibição, ocultação da senha, ausência de Sidebar e Header, mensagens de erro, envio por Enter, navegação dos links e responsividade)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 5.1, 5.2, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 6. Ajustar o login: subtítulo e remoção das rotas de atalho (ajuste pós-validação)
  - [x] 6.1 Alterar `src/lib/loginForm.ts`
    - Exportar `loginSubtitle` com o texto "Acesse sua conta para seu acompanhamento de manejo."
    - Remover `CREATE_ACCOUNT_PATH` e `RECOVER_PASSWORD_PATH`, que deixam de ser usadas
    - _Requisitos: 1.7, 4.2, 5.2_
  - [x] 6.2 Atualizar `tests/loginForm.test.ts` (subtítulo exato, `LOGIN_PATH` e `LOGIN_REDIRECT_PATH`)
    - Remover apenas o caso das constantes `CREATE_ACCOUNT_PATH` e `RECOVER_PASSWORD_PATH`, pois o requisito mudou; manter as demais asserções
    - _Requisitos: 1.7, 3.1, 7.2_

- [x] 7. Criar o módulo puro das modais
  - [x] 7.1 Criar `src/lib/loginModals.ts` com tipos, constantes e validações
    - Exportar `Gender`, `genderOptions` (Masculino, Feminino), `invalidEmailMessage`, `recoverPasswordSuccessMessage`, `createAccountSuccessMessage`, `emptyRecoverPasswordForm`, `emptyCreateAccountForm` e os tipos de estado e de erros
    - Implementar `isValidEmail`, `validateRecoverPasswordForm`, `validateCreateAccountForm` e `clearModalFieldError`, reaproveitando `loginRequiredMessage` de `src/lib/loginForm.ts`
    - Sem importar React, DOM, `import.meta.env` nem CSS; imports relativos com extensão `.ts`
    - _Requisitos: 4.3, 4.4, 4.6, 4.7, 4.8, 4.9, 5.5, 5.6, 5.7, 5.8_
  - [x] 7.2 Criar `tests/loginModals.test.ts` (e-mail válido e inválido, e-mail com espaços nas extremidades, recuperar senha vazio, inválido e válido, criar conta válido, vazio, só nome vazio, só sexo vazio, e-mail inválido e nome só com espaços, opções de sexo, `clearModalFieldError` sem mutação, textos das mensagens, formulários vazios iniciais)
    - Usar `node:test` e `node:assert/strict`, imports com extensão `.ts`, descrições em PT-BR
    - _Requisitos: 4.4, 4.6, 4.7, 4.8, 4.9, 4.10, 5.5, 5.6, 5.7, 5.8, 5.9_
  - [x] 7.3 Adicionar `tests/loginModals.test.ts` ao final do script `test` do `package.json`
    - Manter o comando base `node --experimental-strip-types --test`
    - _Requisitos: 4.6, 5.5_

- [x] 8. Implementar as modais na página de login
  - [x] 8.1 Alterar `src/pages/LoginPage.tsx`: subtítulo e botões de atalho
    - Exibir `loginSubtitle` no subtítulo
    - Trocar os `Link` por `<button type="button" className="link-button">` e remover os imports de `Link` e das constantes de rota removidas
    - Criar o estado `modal` (`'recover' | 'create' | null`)
    - _Requisitos: 1.7, 4.1, 4.2, 5.1, 5.2_
  - [x] 8.2 Criar `RecoverPasswordDialog` em `src/pages/LoginPage.tsx` com `ResourceDialog`
    - Campo "E-mail" (`type="email"`), botão `button primary` "Enviar nova senha" e botão "Cancelar" no rodapé
    - Validar com `validateRecoverPasswordForm`, limpar erro do campo com `clearModalFieldError` e, no envio válido, exibir `recoverPasswordSuccessMessage` com botão "Fechar", sem chamada à API
    - Estado local ao subcomponente para que a reabertura mostre o formulário vazio
    - _Requisitos: 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.6, 8.8_
  - [x] 8.3 Criar `CreateAccountDialog` em `src/pages/LoginPage.tsx` com `ResourceDialog`
    - Campos "Nome completo", "E-mail" e "Sexo" (`select` com `genderOptions`) e botão `button primary` "Solicitar acesso"
    - Validar com `validateCreateAccountForm`, limpar erro do campo editado e, no envio válido, exibir `createAccountSuccessMessage` com botão "Fechar", sem chamada à API
    - Estender o `FormField` local com `options` para o `select`, mantendo o `<label>` envolvendo o controle
    - _Requisitos: 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 6.6, 8.6, 8.7_
  - [x] 8.4 Implementar o fechamento das modais em `src/pages/LoginPage.tsx`
    - Passar `onClose` (`setModal(null)`) ao `ResourceDialog` (botão "Fechar" e clique no fundo já existem no componente)
    - Criar o hook local `useCloseOnEscape` com `useEffect` e listener `keydown` para `Escape`, removido na limpeza, sem alterar `ResourceDialog`
    - Manter o `<form>` do login intacto e as modais fora dele
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7_
  - [x] 8.5 Adicionar em `src/styles/index.css`, no bloco `/* Tela de login */`, `.link-button` e, se não houver estilo existente de sucesso, `.login-success`
    - Usar apenas variáveis e fontes existentes; conferir `@media (max-width:620px)` sem rolagem horizontal
    - _Requisitos: 8.1, 8.10_

- [x] 9. Adicionar "Sair" ao menu lateral
  - [x] 9.1 Alterar `src/components/Sidebar.tsx`
    - Importar `LogOut` (`lucide-react`), `useNavigate` (`react-router-dom`) e `LOGIN_PATH` (`../lib/loginForm`)
    - Adicionar `<button type="button" className="nav-item logout-button" aria-label="Sair">` com ícone e texto "Sair"
    - No clique, chamar `onClose()` e `navigate(LOGIN_PATH)`, sem chamada à API
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5, 8.9_
  - [x] 9.2 Adicionar `.logout-button` em `src/styles/index.css`
    - Reproduzir a aparência de `nav-item` em um `button` (largura total, sem borda e fundo, fonte herdada, cursor pointer)
    - _Requisitos: 8.9_

- [x] 10. Verificação final dos ajustes
  - [x] 10.1 Executar `npm test` e `npm run build`
    - Confirmar que todos os testes passam, sem `skip`, `todo` nem `only`, e que `tests/loginForm.test.ts` e `tests/loginModals.test.ts` estão no script `test`
    - Registrar arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente: subtítulo, abertura e conteúdo das modais, mensagens de erro e confirmação, fechamento por botão, Esc e clique no fundo, reabertura com formulário vazio, botão Sair com menu aberto, recolhido e em tela pequena, e responsividade)
    - _Requisitos: 1.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2, 7.3, 7.4, 7.5, 8.6, 8.7, 8.8, 8.9, 8.10_

## Notes

- Esta etapa não autentica: o envio válido do login apenas navega ao Dashboard, e o "Sair" apenas navega para `/login`.
- As modais de criar conta e recuperar senha não chamam API; o envio válido só exibe a confirmação.
- As rotas `/criar-conta` e `/recuperar-senha` e suas constantes deixam de ser usadas. As tarefas 1.1, 2.1 e 3.3 já concluídas refletem o escopo anterior e são ajustadas pelas tarefas 6 e 8.
- A tarefa 5.1 concluída verificou o escopo anterior. A tarefa 10.1 repete a verificação após os ajustes.
- O `ResourceDialog` existente não trata Esc; o tratamento fica em `LoginPage` para não alterar as outras telas.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2", "3.2", "3.3", "4.2"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["6.1", "7.1"] },
    { "id": 7, "tasks": ["6.2", "7.2", "8.1", "9.1"] },
    { "id": 8, "tasks": ["7.3", "8.2"] },
    { "id": 9, "tasks": ["8.3"] },
    { "id": 10, "tasks": ["8.4"] },
    { "id": 11, "tasks": ["8.5", "9.2"] },
    { "id": 12, "tasks": ["10.1"] }
  ]
}
```
