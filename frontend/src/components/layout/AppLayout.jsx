import Sidebar from './Sidebar';
import './AppLayout.css';

export default function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-layout__content">
        <div className="app-layout__container">
          {children}
        </div>
      </main>
    </div>
  );
}
