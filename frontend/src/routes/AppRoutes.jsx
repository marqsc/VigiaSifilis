import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import CasoDetalhes from '../pages/CasoDetalhes/CasoDetalhes';
import Administracao from '../pages/Administracao/Administracao';
import Login from '../pages/Login/Login';
import ProtectedRoute from '../components/auth/ProtectedRoute';

function PrivateLayout({ children }) {
  return <ProtectedRoute><AppLayout>{children}</AppLayout></ProtectedRoute>;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* Redirecionamento da raiz para a tela do caso em desenvolvimento */}
        <Route path="/" element={<Navigate to="/casos/VS-0251" replace />} />
        <Route path="/casos" element={<Navigate to="/casos/VS-0251" replace />} />

        {/* Rota direta com endpoint para acessar o caso */}
        <Route
          path="/casos/:id"
          element={
            <PrivateLayout>
              <CasoDetalhes />
            </PrivateLayout>
          }
        />

        {/* Rotas secundárias para navegação da sidebar */}
        <Route
          path="/pendencias"
          element={
            <PrivateLayout>
              <Navigate to="/casos/VS-0251" replace />
            </PrivateLayout>
          }
        />
        <Route
          path="/novo-caso"
          element={
            <PrivateLayout>
              <Navigate to="/casos/VS-0251" replace />
            </PrivateLayout>
          }
        />
        <Route
          path="/administracao"
          element={
            <PrivateLayout>
              <Administracao />
            </PrivateLayout>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/casos/VS-0251" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
