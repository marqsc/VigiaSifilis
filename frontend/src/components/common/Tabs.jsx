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
            aria-selected={isActive}
            role="tab"
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
