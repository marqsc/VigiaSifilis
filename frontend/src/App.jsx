import { useEffect, useMemo, useState } from 'react'
import './App.css'

const initialData = {
  units: [
    { id: 1, name: 'UBS Jardim das Flores', code: 'UBS-014', municipality: 'São Paulo', neighborhood: 'Jardim das Flores', responsible: 'Dra. Marina Costa', active: true },
    { id: 2, name: 'CTA Centro', code: 'CTA-002', municipality: 'São Paulo', neighborhood: 'República', responsible: 'Enf. Paulo Mendes', active: true },
    { id: 3, name: 'UBS Vila Nova', code: 'UBS-021', municipality: 'Guarulhos', neighborhood: 'Vila Nova', responsible: 'Dra. Renata Alves', active: true },
    { id: 4, name: 'SAE Leste', code: 'SAE-006', municipality: 'São Paulo', neighborhood: 'Itaquera', responsible: 'Enf. Lúcia Ferreira', active: false },
  ],
  teams: [
    { id: 1, name: 'Equipe Girassol', code: 'EQ-08', unit: 'UBS Jardim das Flores', coordinator: 'Enf. Camila Rocha', members: '6 profissionais', active: true },
    { id: 2, name: 'Vigilância Centro', code: 'EQ-03', unit: 'CTA Centro', coordinator: 'Dr. André Lima', members: '4 profissionais', active: true },
    { id: 3, name: 'Equipe Bem-Te-Vi', code: 'EQ-12', unit: 'UBS Vila Nova', coordinator: 'Enf. Joana Reis', members: '5 profissionais', active: true },
  ],
  catalogs: [
    { id: 1, name: 'Sífilis primária', code: 'EST-01', category: 'Estágio clínico', description: 'Lesão ulcerada no local de inoculação', active: true },
    { id: 2, name: 'Sífilis secundária', code: 'EST-02', category: 'Estágio clínico', description: 'Manifestações sistêmicas e cutâneas', active: true },
    { id: 3, name: 'Penicilina benzatina 2,4 milhões UI', code: 'TRT-01', category: 'Esquema terapêutico', description: 'Dose única, via intramuscular', active: true },
    { id: 4, name: 'Transferência para outro município', code: 'ENC-04', category: 'Motivo de encerramento', description: 'Continuidade do acompanhamento em outro serviço', active: true },
  ],
}

const sections = {
  units: { label: 'Unidades', singular: 'unidade', title: 'Unidades de saúde', description: 'Gerencie os serviços que acompanham e notificam casos.', columns: ['Unidade', 'Código', 'Município', 'Responsável'], fields: [['name', 'Nome da unidade'], ['code', 'Código da unidade'], ['municipality', 'Município'], ['neighborhood', 'Bairro'], ['responsible', 'Responsável técnico']] },
  teams: { label: 'Equipes', singular: 'equipe', title: 'Equipes de saúde', description: 'Organize as equipes vinculadas às unidades de atendimento.', columns: ['Equipe', 'Código', 'Unidade vinculada', 'Coordenação'], fields: [['name', 'Nome da equipe'], ['code', 'Código da equipe'], ['unit', 'Unidade vinculada'], ['coordinator', 'Coordenação'], ['members', 'Composição da equipe']] },
  catalogs: { label: 'Cadastros de apoio', singular: 'cadastro', title: 'Cadastros de apoio', description: 'Mantenha as opções padronizadas usadas no acompanhamento dos casos.', columns: ['Descrição', 'Código', 'Categoria', 'Detalhe'], fields: [['name', 'Descrição'], ['code', 'Código'], ['category', 'Categoria'], ['description', 'Detalhe']] },
}

const storageKey = 'vigia-admin-records'

function getSavedRecords() {
  try {
    const saved = window.localStorage.getItem(storageKey)
    if (!saved) return { records: initialData, hasError: false }

    const parsed = JSON.parse(saved)
    if (Object.keys(sections).every((key) => Array.isArray(parsed[key]))) {
      return { records: parsed, hasError: false }
    }
    throw new Error('Formato de dados administrativos inválido.')
  } catch (error) {
    console.error('Não foi possível carregar os cadastros salvos.', error)
    return { records: initialData, hasError: true }
  }
}

function App() {
  const [savedData] = useState(getSavedRecords)
  const [records, setRecords] = useState(savedData.records)
  const [section, setSection] = useState('units')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [modalRecord, setModalRecord] = useState(null)
  const [notice, setNotice] = useState(savedData.hasError ? 'Não foi possível carregar os cadastros salvos; os dados de demonstração estão sendo exibidos.' : '')
  const [noticeType, setNoticeType] = useState(savedData.hasError ? 'error' : 'success')
  const config = sections[section]

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const rows = useMemo(() => records[section].filter((record) => {
    const matchesQuery = Object.values(record).some((value) => String(value).toLowerCase().includes(query.toLowerCase()))
    return matchesQuery && (status === 'all' || record.active === (status === 'active'))
  }), [records, section, query, status])
  const activeCount = records[section].filter((record) => record.active).length

  function persistRecords(nextRecords) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextRecords))
      return true
    } catch (error) {
      console.error('Não foi possível salvar os cadastros no navegador.', error)
      setNoticeType('error')
      setNotice('Não foi possível salvar as alterações neste navegador.')
      return false
    }
  }

  function saveRecord(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const values = Object.fromEntries([...formData.entries()].map(([key, value]) => [key, value.trim()]))
    const duplicateCode = records[section].some((record) =>
      record.id !== modalRecord?.id && record.code.trim().toLowerCase() === values.code.toLowerCase(),
    )
    if (duplicateCode) {
      setNoticeType('error')
      setNotice(`O código ${values.code} já está sendo usado neste cadastro.`)
      return
    }

    const nextRecords = {
      ...records,
      [section]: modalRecord?.id
        ? records[section].map((record) => record.id === modalRecord.id ? { ...record, ...values } : record)
        : [...records[section], { ...values, id: Date.now(), active: true }],
      ...(section === 'units' && modalRecord?.id
        ? { teams: records.teams.map((team) => team.unit === modalRecord.name ? { ...team, unit: values.name } : team) }
        : {}),
    }
    setRecords(nextRecords)
    const saved = persistRecords(nextRecords)
    setModalRecord(null)
    if (saved) {
      setNoticeType('success')
      setNotice(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} ${modalRecord?.id ? 'atualizado' : 'adicionado'} com sucesso.`)
    }
  }

  function toggleRecord(id) {
    const nextRecords = {
      ...records,
      [section]: records[section].map((record) => record.id === id ? { ...record, active: !record.active } : record),
    }
    setRecords(nextRecords)
    persistRecords(nextRecords)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" aria-label="Vigia, início">
          <span className="brand-mark">V</span>
          <span><strong>vigia</strong><small>saúde pública</small></span>
        </a>
        <div className="side-caption">ADMINISTRAÇÃO</div>
        <nav className="side-nav" aria-label="Administração">
          {Object.entries(sections).map(([key, item]) => (
            <button className={`side-link ${section === key ? 'selected' : ''}`} key={key} onClick={() => { setSection(key); setQuery(''); setStatus('all') }}>
              <span>{item.label}</span>
              {section === key && <span className="nav-current" aria-hidden="true">›</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer"><span className="connection-dot" /> Ambiente de demonstração</div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumb">Vigia <span>/</span> Administração <span>/</span> <strong>{config.label}</strong></div><div className="user-menu"><span className="user-avatar">AD</span><span><strong>Administrador</strong><small>Gestão do sistema</small></span></div></header>
        <div className="page-wrap">
          <div className="page-heading">
            <div><div className="eyebrow">GESTÃO DE DADOS</div><h1>{config.title}</h1><p>{config.description}</p></div>
            <button className="primary-button" onClick={() => setModalRecord({})}><span aria-hidden="true">+</span> Novo cadastro</button>
          </div>

          <section className="data-section" aria-label={config.title}>
            <div className="summary-row"><div className="summary-number">{records[section].length.toString().padStart(2, '0')}</div><div className="summary-copy"><strong>cadastros registrados</strong><span>{activeCount} ativos neste momento</span></div><div className="summary-divider"/><div className="status-key"><span className="status-dot"/> Ativo <span className="status-dot muted"/> Inativo</div></div>
            <div className="table-toolbar"><label className="search-box"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Buscar ${config.label.toLowerCase()}...`} aria-label={`Buscar ${config.label.toLowerCase()}`} /></label><div className="filter-control"><label htmlFor="status-filter">Exibir</label><select id="status-filter" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Todos os status</option><option value="active">Ativos</option><option value="inactive">Inativos</option></select></div></div>
            <div className="table-scroll"><table><thead><tr>{config.columns.map((column) => <th key={column}>{column}</th>)}<th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>
              {rows.map((record) => <tr key={record.id}>
                {section === 'units' && <><td><strong className="row-title">{record.name}</strong><span className="row-subtitle">{record.neighborhood}</span></td><td><span className="code-tag">{record.code}</span></td><td>{record.municipality}</td><td>{record.responsible}</td></>}
                {section === 'teams' && <><td><strong className="row-title">{record.name}</strong><span className="row-subtitle">{record.members}</span></td><td><span className="code-tag">{record.code}</span></td><td>{record.unit}</td><td>{record.coordinator}</td></>}
                {section === 'catalogs' && <><td><strong className="row-title">{record.name}</strong></td><td><span className="code-tag">{record.code}</span></td><td><span className="category-label">{record.category}</span></td><td className="detail-cell">{record.description}</td></>}
                <td><span className={`status-pill ${record.active ? 'is-active' : 'is-inactive'}`}><span/> {record.active ? 'Ativo' : 'Inativo'}</span></td><td><div className="row-actions"><button className="text-action" onClick={() => setModalRecord(record)}>Editar</button><button className="more-action" title={record.active ? 'Desativar cadastro' : 'Ativar cadastro'} aria-label={record.active ? 'Desativar cadastro' : 'Ativar cadastro'} onClick={() => toggleRecord(record.id)}>{record.active ? '−' : '+'}</button></div></td>
              </tr>)}
              {rows.length === 0 && <tr><td className="empty-state" colSpan={config.columns.length + 2}>Nenhum cadastro encontrado para esta busca.</td></tr>}
            </tbody></table></div>
            <footer className="table-footer"><span>Exibindo <strong>{rows.length}</strong> de <strong>{records[section].length}</strong> cadastros</span><span>Dados padronizados para acompanhamento de casos</span></footer>
          </section>
          <div className="page-note"><span className="note-mark">i</span><p>Cadastros inativos deixam de aparecer em novos registros, mas permanecem disponíveis no histórico dos casos.</p></div>
        </div>
      </main>

      {notice && <div className={`toast ${noticeType === 'error' ? 'toast-error' : ''}`} role={noticeType === 'error' ? 'alert' : 'status'}>{notice}</div>}
      {modalRecord && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalRecord(null) }}><section className="edit-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><div className="eyebrow">{modalRecord.id ? 'ATUALIZAÇÃO' : 'NOVO REGISTRO'}</div><h2 id="modal-title">{modalRecord.id ? 'Editar' : 'Adicionar'} {config.singular}</h2></div><button className="close-button" onClick={() => setModalRecord(null)} aria-label="Fechar">×</button></div><form onSubmit={saveRecord}><div className="form-grid">{config.fields.map(([field, label]) => <label className={field === 'description' || field === 'unit' ? 'wide-field' : ''} key={field}>{label}{field === 'unit' && section === 'teams' ? <select name={field} defaultValue={modalRecord[field] || ''} required><option value="" disabled>Selecione uma unidade</option>{records.units.filter((unit) => unit.active).map((unit) => <option key={unit.id} value={unit.name}>{unit.name}</option>)}{modalRecord.unit && !records.units.some((unit) => unit.active && unit.name === modalRecord.unit) && <option value={modalRecord.unit}>{modalRecord.unit} (inativa)</option>}</select> : field === 'category' && section === 'catalogs' ? <select name={field} defaultValue={modalRecord[field] || ''} required><option value="" disabled>Selecione uma categoria</option>{['Estágio clínico', 'Esquema terapêutico', 'Motivo de encerramento'].map((category) => <option key={category}>{category}</option>)}</select> : <input name={field} defaultValue={modalRecord[field] || ''} placeholder={`Informe ${label.toLowerCase()}`} required />}</label>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalRecord(null)}>Cancelar</button><button type="submit" className="primary-button">Salvar cadastro</button></div></form></section></div>}
    </div>
  )
}

export default App
