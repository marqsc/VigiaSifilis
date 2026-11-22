import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import CasoDetalhes from "../pages/CasoDetalhes/CasoDetalhes";
import Administracao from "../pages/Administracao/Administracao";
import UsuarioForm from "../pages/Administracao/UsuarioForm";
import Login from "../pages/Login/Login";
import Pendencias from "../pages/Pendencias/Pendencias";
import RequireAuth from "./RequireAuth";
import { PERFIS } from "../utils/perfis";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        {/* Redirecionamento da raiz para a tela do caso em desenvolvimento */}
        <Route path="/" element={<Navigate to="/casos/VS-0251" replace />} />
        <Route
          path="/casos"
          element={<Navigate to="/casos/VS-0251" replace />}
        />

        {/* Rota direta com endpoint para acessar o caso */}
        <Route
          path="/casos/:id"
          element={
            <RequireAuth>
              <AppLayout>
                <CasoDetalhes />
              </AppLayout>
            </RequireAuth>
          }
        />

        {/* Rotas secundárias para navegação da sidebar */}
        <Route
          path="/pendencias"
          element={
            <RequireAuth>
              <AppLayout>
                <Pendencias />
              </AppLayout>
            </RequireAuth>
          }
        />
        <Route
          path="/novo-caso"
          element={
            <RequireAuth>
              <AppLayout>
                <Navigate to="/casos/VS-0251" replace />
              </AppLayout>
            </RequireAuth>
          }
        />
        <Route
          path="/administracao"
          element={
            <RequireAuth perfis={[PERFIS.ADMINISTRADOR]}>
              <AppLayout>
                <Administracao />
              </AppLayout>
            </RequireAuth>
          }
        />
        <Route path="/administracao/usuarios" element={<Navigate to="/administracao" replace />} />
        <Route
          path="/administracao/usuarios/novo"
          element={
            <RequireAuth perfis={[PERFIS.ADMINISTRADOR]}>
              <AppLayout>
                <UsuarioForm />
              </AppLayout>
            </RequireAuth>
          }
        />
        <Route
          path="/administracao/usuarios/:id"
          element={
            <RequireAuth perfis={[PERFIS.ADMINISTRADOR]}>
              <AppLayout>
                <UsuarioForm />
              </AppLayout>
            </RequireAuth>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/casos/VS-0251" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
