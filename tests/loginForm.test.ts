import assert from 'node:assert/strict'
import test from 'node:test'
import { LOGIN_PATH, LOGIN_REDIRECT_PATH, clearLoginFieldError, emptyLoginForm, loginRequiredMessage, loginSubtitle, validateLoginForm } from '../src/lib/loginForm.ts'
import type { LoginFormErrors } from '../src/lib/loginForm.ts'

test('validateLoginForm retorna objeto vazio quando usuário e senha estão preenchidos', () => {
  assert.deepEqual(validateLoginForm({ username: 'maria', password: 'segredo' }), {})
})

test('validateLoginForm retorna erro apenas para o usuário quando ele está vazio', () => {
  assert.deepEqual(validateLoginForm({ username: '', password: 'segredo' }), { username: loginRequiredMessage })
})

test('validateLoginForm retorna erro apenas para a senha quando ela está vazia', () => {
  assert.deepEqual(validateLoginForm({ username: 'maria', password: '' }), { password: loginRequiredMessage })
})

test('validateLoginForm retorna erro nos dois campos quando ambos estão vazios', () => {
  assert.deepEqual(validateLoginForm(emptyLoginForm), { username: loginRequiredMessage, password: loginRequiredMessage })
})

test('validateLoginForm trata valores só com espaços como vazios', () => {
  assert.deepEqual(validateLoginForm({ username: '   ', password: '\t \n' }), { username: loginRequiredMessage, password: loginRequiredMessage })
})

test('validateLoginForm aceita qualquer valor não vazio, sem outras regras', () => {
  assert.deepEqual(validateLoginForm({ username: 'a', password: '1' }), {})
  assert.deepEqual(validateLoginForm({ username: ' x ', password: '!@# $%' }), {})
})

test('clearLoginFieldError remove apenas o campo editado e preserva o outro', () => {
  const errors: LoginFormErrors = { username: loginRequiredMessage, password: loginRequiredMessage }
  assert.deepEqual(clearLoginFieldError(errors, 'username'), { password: loginRequiredMessage })
  assert.deepEqual(clearLoginFieldError(errors, 'password'), { username: loginRequiredMessage })
})

test('clearLoginFieldError não altera o objeto original', () => {
  const errors: LoginFormErrors = { username: loginRequiredMessage, password: loginRequiredMessage }
  const result = clearLoginFieldError(errors, 'username')
  assert.notEqual(result, errors)
  assert.deepEqual(errors, { username: loginRequiredMessage, password: loginRequiredMessage })
})

test('clearLoginFieldError devolve objeto vazio quando o campo não tinha erro', () => {
  assert.deepEqual(clearLoginFieldError({}, 'password'), {})
})

test('as constantes de rota do login têm os caminhos esperados', () => {
  assert.equal(LOGIN_PATH, '/login')
  assert.equal(LOGIN_REDIRECT_PATH, '/')
})

test('loginSubtitle tem o texto exato do subtítulo da tela de login', () => {
  assert.equal(loginSubtitle, 'Acesse sua conta para seu acompanhamento de manejo.')
})
