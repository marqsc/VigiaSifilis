import { useEffect, useMemo, useState } from "react";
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
  const [busca, setBusca] = useState("");
  const [perfil, setPerfil] = useState("");
  const [unidadeId, setUnidadeId] = useState("");
  const [status, setStatus] = useState("all");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const params = new URLSearchParams();
      if (busca.trim()) params.set("busca", busca.trim());
      if (perfil) params.set("perfil", perfil);
      if (unidadeId) params.set("unidadeId", unidadeId);
      if (status !== "all") params.set("ativo", String(status === "active"));
      const data = await api(`/usuarios${params.size ? `?${params}` : ""}`);
      setUsuarios(data.usuarios);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    api("/unidades?ativas=true")
      .then((data) => setUnidades(data.unidades))
      .catch(() => {});
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(carregar, 180);
    return () => window.clearTimeout(timer);
  }, [busca, perfil, unidadeId, status]);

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
      await carregar();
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
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar por nome ou email..."
              aria-label="Buscar usuários"
            />
          </label>
          <label className="filter-control">
            <span>Perfil</span>
            <select
              value={perfil}
              onChange={(event) => setPerfil(event.target.value)}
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
              onChange={(event) => setUnidadeId(event.target.value)}
            >
              <option value="">Todas</option>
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
              onChange={(event) => setStatus(event.target.value)}
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {erro && (
          <p className="form-card__error admin-inline-error" role="alert">
            {erro}
          </p>
        )}
        <div className="table-scroll">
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
              {!carregando &&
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
              {!carregando && usuarios.length === 0 && (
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
