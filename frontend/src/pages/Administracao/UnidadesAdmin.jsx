import { useEffect, useMemo, useState } from 'react'
import Button from '../../components/common/Button'
import Card from '../../components/common/Card'
import { api } from '../../services/api'
import AdminTabs from './AdminTabs'
import './Administracao.css'

export default function UnidadesAdmin({ onSectionChange }) {
  const [unidades, setUnidades] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [consulta, setConsulta] = useState('')
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativa = true

    api('/unidades?ativas=true')
      .then((data) => {
        if (ativa) setUnidades(Array.isArray(data?.unidades) ? data.unidades : [])
      })
      .catch(() => {
        if (ativa) setErro('Não foi possível carregar as unidades. Tente novamente.')
      })
      .finally(() => {
        if (ativa) setCarregando(false)
      })

    return () => { ativa = false }
  }, [tentativa])

  const unidadesFiltradas = useMemo(() => {
    const termo = consulta.trim().toLocaleLowerCase('pt-BR')
    if (!termo) return unidades
    return unidades.filter((unidade) =>
      [unidade.nome, unidade.cnes, unidade.tipo].some((valor) =>
        String(valor || '').toLocaleLowerCase('pt-BR').includes(termo),
      ),
    )
  }, [consulta, unidades])

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <span className="admin-header__eyebrow">GESTÃO DO SISTEMA</span>
          <h1 className="admin-header__title">Unidades de saúde</h1>
          <p className="admin-header__subtitle">Consulte as unidades disponíveis para acompanhamento de casos.</p>
        </div>
      </header>

      <AdminTabs active="units" onChange={onSectionChange} />

      <Card className="admin-card" padding="none">
        <div className="admin-readonly-note" role="note">
          A manutenção de unidades não está disponível nesta versão. Esta lista é atualizada a partir da API.
        </div>

        {carregando && <p className="admin-feedback" role="status">Carregando unidades…</p>}

        {!carregando && erro && (
          <div className="admin-feedback admin-feedback--error" role="alert">
            <p>{erro}</p>
            <Button
              variant="outline"
              onClick={() => {
                setCarregando(true)
                setErro('')
                setTentativa((valor) => valor + 1)
              }}
            >
              Tentar novamente
            </Button>
          </div>
        )}

        {!carregando && !erro && (
          <>
            <div className="summary-row">
              <div className="summary-number">{unidades.length.toString().padStart(2, '0')}</div>
              <div className="summary-copy">
                <strong>unidades encontradas</strong>
                <span>{unidades.filter((unidade) => unidade.ativa).length} ativas neste momento</span>
              </div>
            </div>

            <div className="table-toolbar">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  value={consulta}
                  onChange={(event) => setConsulta(event.target.value)}
                  placeholder="Buscar unidades..."
                  aria-label="Buscar unidades"
                />
              </label>
            </div>

            <div className="table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>CNES</th>
                    <th>Tipo</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {unidadesFiltradas.map((unidade) => (
                    <tr key={unidade.id}>
                      <td><strong className="row-title">{unidade.nome}</strong></td>
                      <td><span className="code-tag">{unidade.cnes}</span></td>
                      <td>{unidade.tipo}</td>
                      <td>
                        <span className={`status-pill ${unidade.ativa ? 'is-active' : 'is-inactive'}`}>
                          <span /> {unidade.ativa ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {unidadesFiltradas.length === 0 && (
                    <tr>
                      <td className="empty-state" colSpan="4">
                        {unidades.length ? 'Nenhuma unidade encontrada para esta busca.' : 'Nenhuma unidade ativa encontrada.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="table-footer">
              <span>Exibindo <strong>{unidadesFiltradas.length}</strong> de <strong>{unidades.length}</strong> unidades</span>
              <span>Dados fornecidos pela API</span>
            </footer>
          </>
        )}
      </Card>
    </div>
  )
}
