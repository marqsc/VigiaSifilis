const tabs = [
  ['users', 'Usuários'],
  ['units', 'Unidades'],
  ['teams', 'Equipes'],
  ['catalogs', 'Cadastros de apoio'],
]

export default function AdminTabs({ active, onChange }) {
  return (
    <nav className="admin-tabs" aria-label="Administração">
      {tabs.map(([key, label]) => (
        <button className={`admin-tabs__item ${active === key ? 'admin-tabs__item--active' : ''}`} key={key} type="button" onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </nav>
  )
}
