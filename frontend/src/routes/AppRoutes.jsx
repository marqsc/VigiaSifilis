import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Pendencias from "../components/pendencias/Pendencias";
import AppLayout from "../components/layout/AppLayout";
import CasosLista from "../pages/CasosLista/CasosLista";
import CasoDetalhes from "../pages/CasoDetalhes/CasoDetalhes";
import NovoCaso from "../pages/NovoCaso/NovoCaso";
import Administracao from "../pages/Administracao/Administracao";
import UsuarioForm from "../pages/Administracao/UsuarioForm";
import Login from "../pages/Login/Login";
import RequireAuth from "./RequireAuth";
import { PERFIS } from "../utils/perfis";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/casos" replace />} />
        <Route
          path="/casos"
          element={
            <RequireAuth>
              <AppLayout>
                <CasosLista />
              </AppLayout>
            </RequireAuth>
          }
        />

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
            <RequireAuth perfis={[PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA]}>
              <AppLayout>
                <NovoCaso />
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
        <Route path="*" element={<Navigate to="/casos" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
