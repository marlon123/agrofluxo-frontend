import { loginRequiredMessage } from './loginForm.ts'

// Opções do campo Sexo da modal Criar conta.
export type Gender = 'masculino' | 'feminino'
export type GenderOption = { value: Gender; label: string }

export const genderOptions: readonly GenderOption[] = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'feminino', label: 'Feminino' },
]

// Mensagens exibidas pelas modais.
export const invalidEmailMessage = 'Informe um e-mail válido.'
export const recoverPasswordSuccessMessage = 'Se o e-mail estiver cadastrado, você receberá uma nova senha em instantes.'
export const createAccountSuccessMessage = 'Solicitação de acesso enviada. Em breve você receberá retorno no e-mail informado.'

// Estado visual dos formulários das modais.
export type RecoverPasswordFormState = { email: string }
export type CreateAccountFormState = { fullName: string; email: string; gender: Gender | '' }

// Um erro opcional por campo. Objeto vazio significa formulário válido.
export type RecoverPasswordFormErrors = Partial<Record<keyof RecoverPasswordFormState, string>>
export type CreateAccountFormErrors = Partial<Record<keyof CreateAccountFormState, string>>

export const emptyRecoverPasswordForm: RecoverPasswordFormState = { email: '' }
export const emptyCreateAccountForm: CreateAccountFormState = { fullName: '', email: '', gender: '' }

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Formato básico de e-mail: parte local, '@' e domínio com ponto, sem espaços internos.
// Espaços nas extremidades são ignorados. Não verifica a existência do endereço.
export function isValidEmail(value: string): boolean {
  return emailPattern.test(value.trim())
}

// Retorna o erro do e-mail: obrigatório quando vazio, formato inválido quando preenchido incorretamente.
function validateEmail(value: string): string | undefined {
  if (value.trim() === '') return loginRequiredMessage
  if (!isValidEmail(value)) return invalidEmailMessage
  return undefined
}

export function validateRecoverPasswordForm(form: RecoverPasswordFormState): RecoverPasswordFormErrors {
  const errors: RecoverPasswordFormErrors = {}
  const emailError = validateEmail(form.email)
  if (emailError) errors.email = emailError
  return errors
}

export function validateCreateAccountForm(form: CreateAccountFormState): CreateAccountFormErrors {
  const errors: CreateAccountFormErrors = {}
  if (form.fullName.trim() === '') errors.fullName = loginRequiredMessage
  const emailError = validateEmail(form.email)
  if (emailError) errors.email = emailError
  if (form.gender === '') errors.gender = loginRequiredMessage
  return errors
}

// Retorna uma cópia dos erros sem a chave do campo editado, sem alterar o objeto original.
export function clearModalFieldError<T extends Record<string, string | undefined>>(
  errors: Partial<T>,
  field: keyof T,
): Partial<T> {
  const copy = { ...errors }
  delete copy[field]
  return copy
}
