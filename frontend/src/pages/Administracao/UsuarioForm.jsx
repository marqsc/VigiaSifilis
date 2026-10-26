import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Building2, Lock, Mail, User } from 'lucide-react'
import IconInput from '../../components/common/IconInput'
import { ApiError, api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { PERFIS, PERFIL_LABEL } from '../../utils/perfis'
import '../../components/common/FormCard.css'

const vazio = { nome: '', email: '', senha: '', perfil: PERFIS.PROFISSIONAL, unidades: [''] }

export default function UsuarioForm() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { usuario: atual } = useAuth()
  const [form, setForm] = useState(vazio)
  const [original, setOriginal] = useState(null)
  const [unidades, setUnidades] = useState([])
  const [campos, setCampos] = useState({})
  const [erro, setErro] = useState('')
  const [falhaCarregamento, setFalhaCarregamento] = useState(null)
  const aviso = location.state?.aviso || ''
  const [tentativaCarregamento, setTentativaCarregamento] = useState(0)
  const loadKey = `${id || 'novo'}:${tentativaCarregamento}`
  const [carregamentoConcluido, setCarregamentoConcluido] = useState('')
  const carregando = carregamentoConcluido !== loadKey
  const erroCarregamento = falhaCarregamento?.key === loadKey ? falhaCarregamento.message : ''
  const [salvando, setSalvando] = useState(false)
  const [senhaInteragida, setSenhaInteragida] = useState(false)
  const ehVoce = editando && Number(id) === atual?.id

  useEffect(() => {
    let ativo = true
    Promise.all([api('/unidades'), editando ? api(`/usuarios/${id}`) : null])
      .then(([un, u]) => {
        if (!ativo) return
        setUnidades(un.unidades)
        if (u) {
          setOriginal(u.usuario)
          setForm({ nome: u.usuario.nome, email: u.usuario.email, senha: '', perfil: u.usuario.perfil, unidades: u.usuario.unidades.length ? u.usuario.unidades.map((x) => String(x.id)) : [''] })
        }
      })
      .catch((e) => { if (ativo) setFalhaCarregamento({ key: loadKey, message: e.message }) })
      .finally(() => { if (ativo) setCarregamentoConcluido(loadKey) })
    return () => { ativo = false }
  }, [id, editando, loadKey])

  // Unidades ativas + vínculos atuais, mesmo que a unidade tenha sido inativada depois.
  const opcoes = useMemo(() => {
    const base = unidades.filter((u) => u.ativa)
    const extras = (original?.unidades || []).filter((x) => !base.some((u) => u.id === x.id))
    return [...base, ...extras.map((x) => ({ ...x, nome: `${x.nome} (inativa)` }))]
  }, [unidades, original])

  const unidadeIds = form.unidades.filter(Boolean).map(Number)
  const precisaUnidade = form.perfil === PERFIS.PROFISSIONAL
  const senhaBytes = new TextEncoder().encode(form.senha).length
  const erroSenhaLocal = !editando && senhaInteragida
    ? (form.senha.length === 0
      ? 'Informe uma senha.'
      : form.senha.length < 12
        ? 'A senha deve ter pelo menos 12 caracteres.'
        : senhaBytes > 72
          ? 'A senha deve ter no máximo 72 bytes.'
          : '')
    : ''
  const valido = form.nome.trim().length >= 2
    && (editando || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && form.senha.length >= 12 && senhaBytes <= 72))
    && (!precisaUnidade || unidadeIds.length > 0)

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value })
  const setSenha = (event) => {
    setSenhaInteragida(true)
    setCampos({ ...campos, senha: undefined })
    setForm({ ...form, senha: event.target.value })
  }
  const setUnidade = (i, valor) => setForm({ ...form, unidades: form.unidades.map((u, j) => (j === i ? valor : u)) })
  const removerUnidade = (i) => setForm({ ...form, unidades: form.unidades.length > 1 ? form.unidades.filter((_, j) => j !== i) : [''] })

  async function salvar(event) {
    event.preventDefault()
    setSalvando(true); setCampos({}); setErro('')
    try {
      if (editando) await api(`/usuarios/${id}`, { method: 'PATCH', body: { nome: form.nome, perfil: form.perfil, unidadeIds } })
      else await api('/usuarios', { method: 'POST', body: { nome: form.nome, email: form.email, senha: form.senha, perfil: form.perfil, unidadeIds } })
      navigate('/administracao', { state: { aviso: editando ? 'Usuário atualizado com sucesso.' : 'Usuário cadastrado com sucesso.' } })
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.campos).length) setCampos(e.campos)
      else setErro(e.message)
      setSalvando(false)
    }
  }

  async function alternarStatus() {
    const desativar = original.ativo
    if (desativar && !window.confirm(`Desativar ${original.nome}? A pessoa perderá o acesso imediatamente.`)) return
    try {
      await api(`/usuarios/${id}/status`, { method: 'PATCH', body: { ativo: !desativar } })
      navigate('/administracao', { state: { aviso: desativar ? 'Usuário desativado.' : 'Usuário ativado.' } })
    } catch (e) {
      setErro(e.message)
    }
  }

  if (carregando) return <p className="form-page-state" role="status" aria-live="polite">Carregando dados do usuário…</p>
  if (erroCarregamento) {
    return (
      <section className="form-page-state" role="alert">
        <p>Não foi possível carregar os dados necessários: {erroCarregamento}</p>
        <button type="button" className="form-card__submit" onClick={() => setTentativaCarregamento((tentativa) => tentativa + 1)}>
          Tentar novamente
        </button>
      </section>
    )
  }

  return (
    <div className="form-page">
      <form className="form-card" onSubmit={salvar} noValidate>
        <h1>{editando ? 'Editar usuário' : 'Novo usuário'}</h1>
        <p className="form-card__subtitle">Cadastre ou edite um usuário com acesso administrativo.</p>
        {aviso && <p className="form-card__success" role="status">{aviso}</p>}

        <IconInput label="Nome" icon={User} placeholder="Digite o nome completo" value={form.nome} onChange={set('nome')} maxLength={150} error={campos.nome} autoFocus />
        <IconInput label="Email" icon={Mail} type="email" placeholder="nome@exemplo.com" value={form.email} onChange={set('email')} disabled={editando} maxLength={254} error={campos.email} />
        {!editando && (
          <IconInput label="Senha" icon={Lock} type="password" placeholder="Mínimo de 12 caracteres" autoComplete="new-password" value={form.senha} onChange={setSenha} error={campos.senha || erroSenhaLocal} hint="Mínimo de 12 caracteres; máximo de 72 bytes." />
        )}

        <label className="icon-field">
          <span className="icon-field__label">Perfil</span>
          <span className="icon-field__box">
            <select value={form.perfil} onChange={set('perfil')} disabled={ehVoce} title={ehVoce ? 'Você não pode alterar o seu próprio perfil' : undefined}>
              {Object.entries(PERFIL_LABEL).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </span>
          {campos.perfil && <span className="icon-field__error">{campos.perfil}</span>}
        </label>

        <div className="icon-field">
          <span className="icon-field__label">Local de trabalho{precisaUnidade ? '' : ' (opcional)'}</span>
          {form.unidades.map((valor, i) => (
            <div className="unit-row" key={i}>
              <span className="icon-field__box">
                <Building2 size={16} className="icon-field__icon" aria-hidden="true" />
                <select value={valor} onChange={(e) => setUnidade(i, e.target.value)} aria-label={`Local de trabalho ${i + 1}`}>
                  <option value="">Selecione a unidade</option>
                  {opcoes.filter((u) => String(u.id) === valor || !form.unidades.includes(String(u.id))).map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
                </select>
              </span>
              {form.unidades.length > 1 && <button type="button" className="unit-row__remove" onClick={() => removerUnidade(i)} aria-label="Remover unidade">×</button>}
            </div>
          ))}
          {opcoes.length > form.unidades.filter(Boolean).length && form.unidades.every(Boolean) && (
            <button type="button" className="link-action" onClick={() => setForm({ ...form, unidades: [...form.unidades, ''] })}>+ Adicionar outra unidade</button>
          )}
          {campos.unidadeIds && <span className="icon-field__error">{campos.unidadeIds}</span>}
          {opcoes.length === 0 && <span className="icon-field__hint">Nenhuma unidade ativa cadastrada.</span>}
        </div>

        {erro && <p className="form-card__error" role="alert">{erro}</p>}
        <button type="submit" className="form-card__submit" disabled={!valido || salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        {editando && !ehVoce && (
          <button type="button" className={`form-card__secondary ${original?.ativo ? 'form-card__secondary--danger' : ''}`} onClick={alternarStatus}>
            {original?.ativo ? 'Desativar usuário' : 'Ativar usuário'}
          </button>
        )}
        <p className="form-card__footer"><Link to="/administracao">Voltar para a lista de usuários</Link></p>
      </form>
    </div>
  )
}
