// Estado visual do formulário de login.
export type LoginFormState = { username: string; password: string }

// Um erro opcional por campo. Objeto vazio significa formulário válido.
export type LoginFormErrors = Partial<Record<keyof LoginFormState, string>>

// Rotas usadas pela tela de login.
export const LOGIN_PATH = '/login'
export const LOGIN_REDIRECT_PATH = '/'
// Os atalhos "Esqueci minha senha" e "Criar conta" abrem modais, sem rotas próprias.

// Mensagem exibida para campo vazio.
export const loginRequiredMessage = 'Campo obrigatório.'

// Subtítulo exibido abaixo do título da tela de login.
export const loginSubtitle = 'Acesse sua conta para seu acompanhamento de manejo.'

export const emptyLoginForm: LoginFormState = { username: '', password: '' }

const loginFields: readonly (keyof LoginFormState)[] = ['username', 'password']

// Retorna um erro por campo vazio ou só com espaços. Objeto vazio significa formulário válido.
// Nenhuma outra regra (tamanho, formato) é aplicada.
export function validateLoginForm(form: LoginFormState): LoginFormErrors {
  const errors: LoginFormErrors = {}
  for (const field of loginFields) {
    if (form[field].trim() === '') errors[field] = loginRequiredMessage
  }
  return errors
}

// Retorna uma cópia dos erros sem a chave do campo editado, sem alterar o objeto original.
export function clearLoginFieldError(errors: LoginFormErrors, field: keyof LoginFormState): LoginFormErrors {
  const { [field]: _removed, ...rest } = errors
  return rest
}
