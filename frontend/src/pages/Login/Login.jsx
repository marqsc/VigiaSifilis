import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, Shield } from 'lucide-react'
import IconInput from '../../components/common/IconInput'
import { useAuth } from '../../context/AuthContext'
import '../../components/common/FormCard.css'
import './Login.css'

export default function Login() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const destino = location.state?.from || '/'

  if (usuario) return <Navigate to={destino} replace />

  async function enviar(event) {
    event.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await login(form.email.trim(), form.senha)
      navigate(destino, { replace: true })
    } catch (error) {
      setErro(error.status === 401 ? 'E-mail ou senha incorretos.' : error.status === 400 ? 'Informe um e-mail válido e a senha.' : error.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-page">
      <form className="form-card" onSubmit={enviar} noValidate>
        <div className="login-brand"><span className="login-logo"><Shield size={20} strokeWidth={2.4} /></span><div><strong>Vigia</strong><small>Sífilis</small></div></div>
        <h1>Entrar</h1>
        <p className="form-card__subtitle">Acesse com o e-mail e a senha cadastrados pela administração.</p>
        <IconInput label="Email" icon={Mail} type="email" name="email" placeholder="nome@exemplo.com" autoComplete="username" autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <IconInput label="Senha" icon={Lock} type="password" name="senha" placeholder="••••••••" autoComplete="current-password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
        {erro && <p className="form-card__error" role="alert">{erro}</p>}
        <button type="submit" className="form-card__submit" disabled={enviando || !form.email || !form.senha}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}
