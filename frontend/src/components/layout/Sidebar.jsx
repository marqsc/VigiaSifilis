import { NavLink } from 'react-router-dom';
import { LayoutGrid, Users, PlusCircle, UserCog, Shield } from 'lucide-react';
import './Sidebar.css';

export default function Sidebar() {
  const navItems = [
    { to: '/pendencias', label: 'Pendências', icon: LayoutGrid },
    { to: '/casos/VS-0251', label: 'Casos', icon: Users, matchPrefix: '/casos' },
    { to: '/novo-caso', label: 'Novo caso', icon: PlusCircle },
    { to: '/administracao', label: 'Administração', icon: UserCog },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__logo-box">
          <Shield className="sidebar__logo-icon" size={22} strokeWidth={2.4} />
        </div>
        <div className="sidebar__brand-text">
          <span className="sidebar__brand-title">Vigia</span>
          <span className="sidebar__brand-subtitle">Sífilis</span>
        </div>
      </div>

      <nav className="sidebar__nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`
              }
            >
              <Icon size={19} className="sidebar__nav-icon" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user-name">Mariana Costa</div>
        <div className="sidebar__user-role">VIEP Central · Administradora</div>
      </div>
    </aside>
  );
}
