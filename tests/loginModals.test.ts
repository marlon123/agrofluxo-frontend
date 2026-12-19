import assert from 'node:assert/strict'
import test from 'node:test'
import { loginRequiredMessage } from '../src/lib/loginForm.ts'
import {
  clearModalFieldError,
  createAccountSuccessMessage,
  emptyCreateAccountForm,
  emptyRecoverPasswordForm,
  genderOptions,
  invalidEmailMessage,
  isValidEmail,
  recoverPasswordSuccessMessage,
  validateCreateAccountForm,
  validateRecoverPasswordForm,
} from '../src/lib/loginModals.ts'
import type { CreateAccountFormErrors, CreateAccountFormState } from '../src/lib/loginModals.ts'

const validAccount: CreateAccountFormState = { fullName: 'Ana Silva', email: 'ana@exemplo.com', gender: 'feminino' }

test('isValidEmail aceita e-mails com formato básico válido', () => {
  assert.equal(isValidEmail('ana@exemplo.com'), true)
  assert.equal(isValidEmail('ana@mail.exemplo.com.br'), true)
})

test('isValidEmail aceita espaços nas extremidades', () => {
  assert.equal(isValidEmail('  ana@exemplo.com \t'), true)
})

test('isValidEmail rejeita vazio, sem @, sem domínio e sem ponto no domínio', () => {
  assert.equal(isValidEmail(''), false)
  assert.equal(isValidEmail('   '), false)
  assert.equal(isValidEmail('anaexemplo.com'), false)
  assert.equal(isValidEmail('ana@'), false)
  assert.equal(isValidEmail('@exemplo.com'), false)
  assert.equal(isValidEmail('ana@exemplo'), false)
})

test('isValidEmail rejeita espaço interno e dois @', () => {
  assert.equal(isValidEmail('ana silva@exemplo.com'), false)
  assert.equal(isValidEmail('ana@@exemplo.com'), false)
  assert.equal(isValidEmail('ana@a@exemplo.com'), false)
})

test('validateRecoverPasswordForm retorna erro de obrigatório quando o e-mail está vazio', () => {
  assert.deepEqual(validateRecoverPasswordForm(emptyRecoverPasswordForm), { email: loginRequiredMessage })
})

test('validateRecoverPasswordForm trata e-mail só com espaços como vazio', () => {
  assert.deepEqual(validateRecoverPasswordForm({ email: '   ' }), { email: loginRequiredMessage })
})

test('validateRecoverPasswordForm retorna erro de formato quando o e-mail é inválido', () => {
  assert.deepEqual(validateRecoverPasswordForm({ email: 'ana@exemplo' }), { email: invalidEmailMessage })
})

test('validateRecoverPasswordForm retorna objeto vazio quando o e-mail é válido', () => {
  assert.deepEqual(validateRecoverPasswordForm({ email: 'ana@exemplo.com' }), {})
  assert.deepEqual(validateRecoverPasswordForm({ email: ' ana@exemplo.com ' }), {})
})

test('validateCreateAccountForm retorna objeto vazio quando todos os campos são válidos', () => {
  assert.deepEqual(validateCreateAccountForm(validAccount), {})
})

test('validateCreateAccountForm retorna erro de obrigatório nos três campos quando tudo está vazio', () => {
  assert.deepEqual(validateCreateAccountForm(emptyCreateAccountForm), {
    fullName: loginRequiredMessage,
    email: loginRequiredMessage,
    gender: loginRequiredMessage,
  })
})

test('validateCreateAccountForm retorna erro apenas para o nome quando ele está vazio', () => {
  assert.deepEqual(validateCreateAccountForm({ ...validAccount, fullName: '' }), { fullName: loginRequiredMessage })
})

test('validateCreateAccountForm retorna erro apenas para o sexo quando ele está vazio', () => {
  assert.deepEqual(validateCreateAccountForm({ ...validAccount, gender: '' }), { gender: loginRequiredMessage })
})

test('validateCreateAccountForm retorna erro de formato apenas para o e-mail inválido', () => {
  assert.deepEqual(validateCreateAccountForm({ ...validAccount, email: 'ana@exemplo' }), { email: invalidEmailMessage })
})

test('validateCreateAccountForm trata nome só com espaços como vazio', () => {
  assert.deepEqual(validateCreateAccountForm({ ...validAccount, fullName: '   ' }), { fullName: loginRequiredMessage })
})

test('genderOptions tem exatamente Masculino e Feminino, nessa ordem', () => {
  assert.deepEqual(genderOptions, [
    { value: 'masculino', label: 'Masculino' },
    { value: 'feminino', label: 'Feminino' },
  ])
})

test('clearModalFieldError remove apenas a chave editada e preserva as demais', () => {
  const errors: CreateAccountFormErrors = { fullName: loginRequiredMessage, email: invalidEmailMessage, gender: loginRequiredMessage }
  assert.deepEqual(clearModalFieldError(errors, 'email'), { fullName: loginRequiredMessage, gender: loginRequiredMessage })
})

test('clearModalFieldError não altera o objeto original', () => {
  const errors: CreateAccountFormErrors = { fullName: loginRequiredMessage, email: invalidEmailMessage }
  const result = clearModalFieldError(errors, 'fullName')
  assert.notEqual(result, errors)
  assert.deepEqual(errors, { fullName: loginRequiredMessage, email: invalidEmailMessage })
})

test('clearModalFieldError devolve objeto vazio quando o campo não tinha erro', () => {
  assert.deepEqual(clearModalFieldError({}, 'email'), {})
})

test('as mensagens das modais têm o texto esperado', () => {
  assert.equal(invalidEmailMessage, 'Informe um e-mail válido.')
  assert.equal(recoverPasswordSuccessMessage, 'Se o e-mail estiver cadastrado, você receberá uma nova senha em instantes.')
  assert.equal(createAccountSuccessMessage, 'Solicitação de acesso enviada. Em breve você receberá retorno no e-mail informado.')
})

test('os formulários vazios iniciais têm todos os campos em branco', () => {
  assert.deepEqual(emptyRecoverPasswordForm, { email: '' })
  assert.deepEqual(emptyCreateAccountForm, { fullName: '', email: '', gender: '' })
})
