import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import CasoDetalhes from '../pages/CasoDetalhes/CasoDetalhes';
import Administracao from '../pages/Administracao/Administracao';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Redirecionamento da raiz para a tela do caso em desenvolvimento */}
        <Route path="/" element={<Navigate to="/casos/VS-0251" replace />} />
        <Route path="/casos" element={<Navigate to="/casos/VS-0251" replace />} />

        {/* Rota direta com endpoint para acessar o caso */}
        <Route
          path="/casos/:id"
          element={
            <AppLayout>
              <CasoDetalhes />
            </AppLayout>
          }
        />

        {/* Rotas secundárias para navegação da sidebar */}
        <Route
          path="/pendencias"
          element={
            <AppLayout>
              <Navigate to="/casos/VS-0251" replace />
            </AppLayout>
          }
        />
        <Route
          path="/novo-caso"
          element={
            <AppLayout>
              <Navigate to="/casos/VS-0251" replace />
            </AppLayout>
          }
        />
        <Route
          path="/administracao"
          element={
            <AppLayout>
              <Administracao />
            </AppLayout>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/casos/VS-0251" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
