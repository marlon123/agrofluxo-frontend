import { Sprout } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearLoginFieldError, emptyLoginForm, LOGIN_REDIRECT_PATH, loginSubtitle, validateLoginForm } from '../lib/loginForm'
import type { LoginFormErrors, LoginFormState } from '../lib/loginForm'
import { clearModalFieldError, createAccountSuccessMessage, emptyCreateAccountForm, emptyRecoverPasswordForm, genderOptions, recoverPasswordSuccessMessage, validateCreateAccountForm, validateRecoverPasswordForm } from '../lib/loginModals'
import type { CreateAccountFormErrors, CreateAccountFormState, RecoverPasswordFormErrors, RecoverPasswordFormState } from '../lib/loginModals'
import { ResourceDialog } from '../components/ResourceDialog'

// Fecha a modal ao pressionar Esc. O listener existe apenas enquanto há modal aberta e é removido na limpeza.
function useCloseOnEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [active, onClose])
}

export function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<LoginFormState>(emptyLoginForm)
  const [errors, setErrors] = useState<LoginFormErrors>({})
  // Modal aberta no momento.
  const [modal, setModal] = useState<'recover' | 'create' | null>(null)
  const closeModal = () => setModal(null)
  useCloseOnEscape(modal !== null, closeModal)
  // Ao editar um campo, atualiza o valor e remove o erro daquele campo.
  const update = (field: keyof LoginFormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => clearLoginFieldError(current, field))
  }
  // Valida o formulário: com erros, exibe-os e permanece na tela; sem erros, limpa e navega (sem chamada à API).
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const validationErrors = validateLoginForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    setErrors({})
    navigate(LOGIN_REDIRECT_PATH, { replace: true })
  }
  return <main className="login-page">
    <section className="login-card">
      <div className="login-brand"><span className="brand-mark"><Sprout size={19} /></span><span className="brand-name">Agrofluxo</span></div>
      <h1 className="login-title">Entrar</h1>
      <p className="login-subtitle">{loginSubtitle}</p>
      <form noValidate onSubmit={submit}>
        <FormField label="Usuário" type="text" autoComplete="username" value={form.username} error={errors.username} onChange={(value) => update('username', value)} />
        <FormField label="Senha" type="password" autoComplete="current-password" value={form.password} error={errors.password} onChange={(value) => update('password', value)} />
        <button type="submit" className="button primary">Entrar</button>
      </form>
      <div className="login-links">
        <button type="button" className="link-button" onClick={() => setModal('recover')}>Esqueci minha senha</button>
        <button type="button" className="link-button" onClick={() => setModal('create')}>Criar conta</button>
      </div>
    </section>
    {modal === 'recover' && <RecoverPasswordDialog onClose={closeModal} />}
    {modal === 'create' && <CreateAccountDialog onClose={closeModal} />}
  </main>
}

// Modal "Criar conta". O estado é local: ao fechar, o subcomponente é desmontado e a reabertura mostra o formulário vazio.
function CreateAccountDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<CreateAccountFormState>(emptyCreateAccountForm)
  const [errors, setErrors] = useState<CreateAccountFormErrors>({})
  const [sent, setSent] = useState(false)
  const update = (field: keyof CreateAccountFormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value } as CreateAccountFormState))
    setErrors((current) => clearModalFieldError<CreateAccountFormErrors>(current, field))
  }
  // Envio válido apenas exibe a confirmação, sem chamada à API.
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const validationErrors = validateCreateAccountForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    setErrors({})
    setSent(true)
  }
  return <ResourceDialog
    title="Criar conta"
    kicker="Acesso"
    description="Informe seus dados para solicitar acesso ao Agrofluxo."
    onClose={onClose}
    footer={sent
      ? <button type="button" className="button secondary" onClick={onClose}>Fechar</button>
      : <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>}
  >
    {sent
      ? <p>{createAccountSuccessMessage}</p>
      : <form noValidate onSubmit={submit}>
        <FormField label="Nome completo" autoComplete="name" value={form.fullName} error={errors.fullName} onChange={(value) => update('fullName', value)} />
        <FormField label="E-mail" type="email" autoComplete="email" value={form.email} error={errors.email} onChange={(value) => update('email', value)} />
        <FormField label="Sexo" value={form.gender} error={errors.gender} options={[{ value: '', label: 'Selecione' }, ...genderOptions]} onChange={(value) => update('gender', value)} />
        <button type="submit" className="button primary">Solicitar acesso</button>
      </form>}
  </ResourceDialog>
}

// Modal "Esqueci minha senha". O estado é local: ao fechar, o subcomponente é desmontado e a reabertura mostra o formulário vazio.
function RecoverPasswordDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<RecoverPasswordFormState>(emptyRecoverPasswordForm)
  const [errors, setErrors] = useState<RecoverPasswordFormErrors>({})
  const [sent, setSent] = useState(false)
  const update = (field: keyof RecoverPasswordFormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => clearModalFieldError<RecoverPasswordFormState>(current, field))
  }
  // Envio válido apenas exibe a confirmação, sem chamada à API.
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const validationErrors = validateRecoverPasswordForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    setErrors({})
    setSent(true)
  }
  return <ResourceDialog
    title="Esqueci minha senha"
    kicker="Acesso"
    description="Informe o e-mail da sua conta para receber uma nova senha."
    onClose={onClose}
    footer={sent
      ? <button type="button" className="button secondary" onClick={onClose}>Fechar</button>
      : <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>}
  >
    {sent
      ? <p>{recoverPasswordSuccessMessage}</p>
      : <form noValidate onSubmit={submit}>
        <FormField label="E-mail" type="email" autoComplete="email" value={form.email} error={errors.email} onChange={(value) => update('email', value)} />
        <button type="submit" className="button primary">Enviar nova senha</button>
      </form>}
  </ResourceDialog>
}

function FormField({ label, value, onChange, error, type = 'text', autoComplete, options }: { label: string; value: string; onChange: (value: string) => void; error?: string; type?: string; autoComplete?: string; options?: readonly { value: string; label: string }[] }) {
  return <label className={`form-field ${error ? 'has-error' : ''}`}><span className="field-label">{label}</span>{options
    ? <select value={value} aria-invalid={error ? true : undefined} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
    : <input type={type} autoComplete={autoComplete} value={value} aria-invalid={error ? true : undefined} onChange={(event) => onChange(event.target.value)} />}<small>{error}</small></label>
}
