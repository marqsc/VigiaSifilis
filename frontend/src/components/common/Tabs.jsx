import './Tabs.css';

export default function Tabs({ tabs, activeTab, onChange }) {
  return (
    <nav className="tabs-container" aria-label="Navegação de abas">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`tab-item ${isActive ? 'tab-item--active' : ''}`}
            onClick={() => onChange && onChange(tab.id)}
            aria-current={isActive ? 'page' : undefined}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
