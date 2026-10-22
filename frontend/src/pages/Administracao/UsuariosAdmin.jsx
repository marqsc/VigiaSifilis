import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { api } from "../../services/api";
import { PERFIL_LABEL } from "../../utils/perfis";
import AdminTabs from "./AdminTabs";

const statusLabels = {
  all: "Todos os status",
  active: "Ativos",
  inactive: "Inativos",
};

export default function UsuariosAdmin({ onSectionChange = () => {} }) {
  const [usuarios, setUsuarios] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [unidadesCarregando, setUnidadesCarregando] = useState(true);
  const [erroUnidades, setErroUnidades] = useState("");
  const [busca, setBusca] = useState("");
  const [perfil, setPerfil] = useState("");
  const [unidadeId, setUnidadeId] = useState("");
  const [status, setStatus] = useState("all");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const buscarUnidades = useCallback(() => api("/unidades?ativas=true"), []);

  const carregar = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (busca.trim()) params.set("busca", busca.trim());
      if (perfil) params.set("perfil", perfil);
      if (unidadeId) params.set("unidadeId", unidadeId);
      if (status !== "all") params.set("ativo", String(status === "active"));
      const data = await api(`/usuarios${params.size ? `?${params}` : ""}`);
      setUsuarios(data.usuarios);
      setErro("");
      setAviso("");
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }, [busca, perfil, status, unidadeId]);

  function handleFilterChange(setter, event) {
    setCarregando(true);
    setErro("");
    setAviso("");
    setter(event.target.value);
  }

  function tentarCarregar() {
    setCarregando(true);
    setErro("");
    carregar();
  }

  function tentarCarregarUnidades() {
    setUnidadesCarregando(true);
    setErroUnidades("");
    buscarUnidades()
      .then((data) => setUnidades(data.unidades))
      .catch((error) => setErroUnidades(error.message))
      .finally(() => setUnidadesCarregando(false));
  }

  useEffect(() => {
    let ativo = true;
    buscarUnidades()
      .then((data) => { if (ativo) setUnidades(data.unidades); })
      .catch((error) => { if (ativo) setErroUnidades(error.message); })
      .finally(() => { if (ativo) setUnidadesCarregando(false); });
    return () => { ativo = false; };
  }, [buscarUnidades]);
  useEffect(() => {
    const timer = window.setTimeout(carregar, 180);
    return () => window.clearTimeout(timer);
  }, [carregar]);

  const ativos = useMemo(
    () => usuarios.filter((usuario) => usuario.ativo).length,
    [usuarios],
  );

  async function alternarStatus(usuario) {
    if (
      usuario.ativo &&
      !window.confirm(
        `Desativar ${usuario.nome}? O acesso será encerrado imediatamente.`,
      )
    )
      return;
    try {
      await api(`/usuarios/${usuario.id}/status`, {
        method: "PATCH",
        body: { ativo: !usuario.ativo },
      });
      setCarregando(true);
      setAviso("");
      await carregar();
      setAviso(`Usuário ${usuario.ativo ? "desativado" : "ativado"} com sucesso.`);
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <span className="admin-header__eyebrow">GESTÃO DO SISTEMA</span>
          <h1 className="admin-header__title">Usuários</h1>
          <p className="admin-header__subtitle">
            Mantenha perfis, acessos e vínculos com unidades atualizados.
          </p>
        </div>
        <Link
          className="btn btn--primary btn--md admin-new-button"
          to="/administracao/usuarios/novo"
        >
          + Novo usuário
        </Link>
      </header>
      <AdminTabs active="users" onChange={onSectionChange} />
      <Card className="admin-card" padding="none">
        <div className="summary-row">
          <div className="summary-number">
            {usuarios.length.toString().padStart(2, "0")}
          </div>
          <div className="summary-copy">
            <strong>usuários encontrados</strong>
            <span>{ativos} ativos nesta busca</span>
          </div>
        </div>
        <div className="table-toolbar user-filters">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              value={busca}
              onChange={(event) => handleFilterChange(setBusca, event)}
              placeholder="Buscar por nome ou email..."
              aria-label="Buscar usuários"
            />
          </label>
          <label className="filter-control">
            <span>Perfil</span>
            <select
              value={perfil}
              onChange={(event) => handleFilterChange(setPerfil, event)}
            >
              <option value="">Todos</option>
              {Object.entries(PERFIL_LABEL).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-control">
            <span>Unidade</span>
            <select
              value={unidadeId}
              onChange={(event) => handleFilterChange(setUnidadeId, event)}
              disabled={unidadesCarregando}
            >
              <option value="">{unidadesCarregando ? "Carregando..." : "Todas"}</option>
              {unidades.map((unidade) => (
                <option value={unidade.id} key={unidade.id}>
                  {unidade.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="filter-control">
            <span>Status</span>
            <select
              value={status}
              onChange={(event) => handleFilterChange(setStatus, event)}
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {erroUnidades && (
          <div className="admin-inline-error" role="alert">
            <p className="form-card__error">Não foi possível carregar as opções de unidade: {erroUnidades}</p>
            <button className="text-action" type="button" onClick={tentarCarregarUnidades}>Tentar novamente</button>
          </div>
        )}
        {erro && (
          <div className="admin-inline-error" role="alert">
            <p className="form-card__error">{erro}</p>
            <button className="text-action" type="button" onClick={tentarCarregar}>Tentar novamente</button>
          </div>
        )}
        {aviso && <p className="admin-inline-success" role="status">{aviso}</p>}
        <div className="table-scroll" role="region" aria-label="Lista de usuários" tabIndex={0} aria-busy={carregando}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Perfil</th>
                <th>Unidades</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {carregando && (
                <tr>
                  <td className="empty-state" colSpan="5">
                    Carregando usuários...
                  </td>
                </tr>
              )}
              {!carregando && !erro &&
                usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>
                      <strong className="row-title">{usuario.nome}</strong>
                      <span className="row-subtitle">{usuario.email}</span>
                    </td>
                    <td>{PERFIL_LABEL[usuario.perfil] || usuario.perfil}</td>
                    <td>
                      {usuario.unidades.length
                        ? usuario.unidades
                            .map((unidade) => unidade.nome)
                            .join(", ")
                        : "Toda a rede"}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${usuario.ativo ? "is-active" : "is-inactive"}`}
                      >
                        <span />
                        {usuario.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link
                          className="text-action"
                          to={`/administracao/usuarios/${usuario.id}`}
                        >
                          Editar
                        </Link>
                        <button
                          className="more-action"
                          title={
                            usuario.ativo
                              ? "Desativar usuário"
                              : "Ativar usuário"
                          }
                          onClick={() => alternarStatus(usuario)}
                        >
                          {usuario.ativo ? "−" : "+"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {!carregando && !erro && usuarios.length === 0 && (
                <tr>
                  <td className="empty-state" colSpan="5">
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="table-footer">
          <span>
            Exibindo <strong>{usuarios.length}</strong> usuários
          </span>
          <span>Acesso administrativo protegido por perfil</span>
        </footer>
      </Card>
    </div>
  );
}
