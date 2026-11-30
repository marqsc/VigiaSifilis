import { useEffect, useMemo, useState } from 'react'
import Button from '../../components/common/Button'
import Card from '../../components/common/Card'
import Modal from '../../components/common/Modal'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import { PERFIS } from '../../utils/perfis'
import AdminTabs from './AdminTabs'
import './Administracao.css'

const formularioVazio = { nome: '', cnes: '', tipo: '' }

export default function UnidadesAdmin({ onSectionChange }) {
  const { usuario } = useAuth()
  const podeManter = usuario?.perfil === PERFIS.ADMINISTRADOR
  const [unidades, setUnidades] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [consulta, setConsulta] = useState('')
  const [status, setStatus] = useState('all')
  const [tentativa, setTentativa] = useState(0)
  const [aviso, setAviso] = useState('')
  const [unidadeEditada, setUnidadeEditada] = useState(null)
  const [formularioAberto, setFormularioAberto] = useState(false)
  const [formulario, setFormulario] = useState(formularioVazio)
  const [erroFormulario, setErroFormulario] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [operacaoId, setOperacaoId] = useState(null)

  useEffect(() => {
    let ativa = true
    const parametros = status === 'all' ? '' : `?ativas=${status === 'active'}`

    api(`/unidades${parametros}`)
      .then((data) => {
        if (ativa) setUnidades(Array.isArray(data?.unidades) ? data.unidades : [])
      })
      .catch((error) => {
        if (ativa) setErro(error.message || 'Não foi possível carregar as unidades.')
      })
      .finally(() => {
        if (ativa) setCarregando(false)
      })

    return () => { ativa = false }
  }, [status, tentativa])

  const unidadesFiltradas = useMemo(() => {
    const termo = consulta.trim().toLocaleLowerCase('pt-BR')
    if (!termo) return unidades
    return unidades.filter((unidade) =>
      [unidade.nome, unidade.cnes, unidade.tipo].some((valor) =>
        String(valor || '').toLocaleLowerCase('pt-BR').includes(termo),
      ),
    )
  }, [consulta, unidades])

  function abrirFormulario(unidade = null) {
    setUnidadeEditada(unidade)
    setFormularioAberto(true)
    setFormulario(unidade
      ? { nome: unidade.nome || '', cnes: unidade.cnes || '', tipo: unidade.tipo || '' }
      : formularioVazio)
    setErroFormulario('')
    setAviso('')
  }

  function fecharFormulario() {
    if (salvando) return
    setFormularioAberto(false)
    setUnidadeEditada(null)
    setErroFormulario('')
  }

  async function salvar(event) {
    event.preventDefault()
    setSalvando(true)
    setErroFormulario('')
    try {
      await api(unidadeEditada ? `/unidades/${unidadeEditada.id}` : '/unidades', {
        method: unidadeEditada ? 'PATCH' : 'POST',
        body: {
          nome: formulario.nome,
          cnes: formulario.cnes.trim() ? formulario.cnes.trim().toUpperCase() : null,
          tipo: formulario.tipo || null,
        },
      })
      setFormularioAberto(false)
      setUnidadeEditada(null)
      setErro('')
      setAviso(`Unidade ${unidadeEditada ? 'atualizada' : 'cadastrada'} com sucesso.`)
      setCarregando(true)
      setTentativa((valor) => valor + 1)
    } catch (error) {
      setErroFormulario(error.message || 'Não foi possível salvar a unidade.')
    } finally {
      setSalvando(false)
    }
  }

  async function alternarStatus(unidade) {
    const ativa = !unidade.ativa
    const acao = ativa ? 'ativar' : 'inativar'
    if (!window.confirm(`Confirma ${acao} a unidade "${unidade.nome}"?`)) return

    setOperacaoId(unidade.id)
    setAviso('')
    setErro('')
    try {
      await api(`/unidades/${unidade.id}/status`, {
        method: 'PATCH',
        body: { ativa },
      })
      setAviso(`Unidade ${ativa ? 'ativada' : 'inativada'} com sucesso.`)
      setCarregando(true)
      setTentativa((valor) => valor + 1)
    } catch (error) {
      setErro(error.message || 'Não foi possível alterar a situação da unidade.')
    } finally {
      setOperacaoId(null)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <span className="admin-header__eyebrow">GESTÃO DO SISTEMA</span>
          <h1 className="admin-header__title">Unidades de saúde</h1>
          <p className="admin-header__subtitle">Consulte e mantenha atualizadas as unidades de acompanhamento de casos.</p>
        </div>
        {podeManter && (
          <Button className="admin-new-button" onClick={() => abrirFormulario()}>
            + Nova unidade
          </Button>
        )}
      </header>

      <AdminTabs active="units" onChange={onSectionChange} />

      <Card className="admin-card" padding="none">
        {aviso && <p className="admin-inline-success" role="status">{aviso}</p>}
        {erro && (
          <div className="admin-inline-error" role="alert">
            <p className="form-card__error">{erro}</p>
            <button type="button" className="text-action" onClick={() => {
              setCarregando(true)
              setTentativa((valor) => valor + 1)
            }}>
              Tentar novamente
            </button>
          </div>
        )}

        <div className="summary-row">
          <div className="summary-number">{unidades.length.toString().padStart(2, '0')}</div>
          <div className="summary-copy">
            <strong>unidades encontradas</strong>
            <span>{unidades.filter((unidade) => unidade.ativa).length} ativas nesta lista</span>
          </div>
        </div>

        <div className="table-toolbar user-filters">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              value={consulta}
              onChange={(event) => setConsulta(event.target.value)}
              placeholder="Buscar por nome, CNES ou tipo..."
              aria-label="Buscar unidades"
            />
          </label>
          <label className="filter-control">
            <span>Situação</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setCarregando(true)
                setErro('')
                setAviso('')
              }}
              aria-label="Filtrar unidades por situação"
            >
              <option value="all">Todas</option>
              <option value="active">Ativas</option>
              <option value="inactive">Inativas</option>
            </select>
          </label>
        </div>

        <div className="table-scroll" role="region" aria-label="Lista de unidades" tabIndex={0} aria-busy={carregando}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CNES</th>
                <th>Tipo</th>
                <th>Situação</th>
                {podeManter && <th><span className="sr-only">Ações</span></th>}
              </tr>
            </thead>
            <tbody>
              {carregando && (
                <tr>
                  <td className="empty-state" colSpan={podeManter ? 5 : 4}>Carregando unidades...</td>
                </tr>
              )}
              {!carregando && !erro && unidadesFiltradas.map((unidade) => (
                <tr key={unidade.id}>
                  <td><strong className="row-title">{unidade.nome}</strong></td>
                  <td><span className="code-tag">{unidade.cnes || '—'}</span></td>
                  <td>{unidade.tipo || '—'}</td>
                  <td>
                    <span className={`status-pill ${unidade.ativa ? 'is-active' : 'is-inactive'}`}>
                      <span /> {unidade.ativa ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  {podeManter && (
                    <td className="unit-actions">
                      <button type="button" className="text-action" onClick={() => abrirFormulario(unidade)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className={`text-action ${unidade.ativa ? 'text-action--danger' : ''}`}
                        onClick={() => alternarStatus(unidade)}
                        disabled={operacaoId === unidade.id}
                      >
                        {operacaoId === unidade.id ? 'Salvando...' : unidade.ativa ? 'Inativar' : 'Ativar'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!carregando && !erro && unidadesFiltradas.length === 0 && (
                <tr>
                  <td className="empty-state" colSpan={podeManter ? 5 : 4}>
                    {unidades.length ? 'Nenhuma unidade encontrada para esta busca.' : 'Nenhuma unidade encontrada nesta situação.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!carregando && !erro && (
          <footer className="table-footer">
            <span>Exibindo <strong>{unidadesFiltradas.length}</strong> de <strong>{unidades.length}</strong> unidades</span>
            <span>Dados fornecidos pela API</span>
          </footer>
        )}
      </Card>

      <Modal
        isOpen={formularioAberto}
        onClose={fecharFormulario}
        title={unidadeEditada ? 'Editar unidade' : 'Nova unidade'}
        disableClose={salvando}
      >
        <form className="unit-form" onSubmit={salvar}>
          {erroFormulario && <p className="form-card__error" role="alert">{erroFormulario}</p>}
          <label className="icon-field">
            <span className="icon-field__label">Nome</span>
            <span className="icon-field__box">
              <input
                autoFocus
                required
                minLength={2}
                maxLength={150}
                value={formulario.nome}
                onChange={(event) => setFormulario({ ...formulario, nome: event.target.value })}
                disabled={salvando}
              />
            </span>
          </label>
          <label className="icon-field">
            <span className="icon-field__label">CNES</span>
            <span className="icon-field__box">
              <input
                pattern="[A-Za-z0-9]{7}"
                maxLength={7}
                placeholder="7 caracteres (opcional)"
                value={formulario.cnes}
                onChange={(event) => setFormulario({ ...formulario, cnes: event.target.value.toUpperCase() })}
                disabled={salvando}
              />
            </span>
            <span className="icon-field__hint">Informe 7 caracteres alfanuméricos ou deixe em branco.</span>
          </label>
          <label className="icon-field">
            <span className="icon-field__label">Tipo</span>
            <span className="icon-field__box">
              <select
                value={formulario.tipo}
                onChange={(event) => setFormulario({ ...formulario, tipo: event.target.value })}
                disabled={salvando}
              >
                <option value="">Não informado</option>
                <option value="UBS">UBS</option>
                <option value="CTA">CTA</option>
                <option value="MATERNIDADE">Maternidade</option>
              </select>
            </span>
          </label>
          <div className="unit-form__actions">
            <Button type="button" variant="outline" onClick={fecharFormulario} disabled={salvando}>Cancelar</Button>
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar unidade'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
