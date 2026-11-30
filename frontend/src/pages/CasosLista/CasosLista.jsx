import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Search, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { listarCasos } from '../../services/casos';
import { podeCadastrarCasos } from '../../utils/perfis';
import './CasosLista.css';

const PAGE_SIZE = 20;

export default function CasosLista() {
  const { usuario } = useAuth();
  const [casos, setCasos] = useState([]);
  const [busca, setBusca] = useState('');
  const [tipoBusca, setTipoBusca] = useState('nome');
  const [offset, setOffset] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const requisicaoAtual = useRef(0);

  const carregarCasos = useCallback(async () => {
    const requisicao = ++requisicaoAtual.current;
    setCarregando(true);
    setErro('');
    try {
      const filtros = {
        limite: PAGE_SIZE,
        offset,
        ...(busca.trim() ? { [tipoBusca]: busca.trim() } : {}),
      };
      const dados = await listarCasos(filtros);
      if (requisicao === requisicaoAtual.current) setCasos(dados);
    } catch (error) {
      if (requisicao === requisicaoAtual.current) setErro(error);
    } finally {
      if (requisicao === requisicaoAtual.current) setCarregando(false);
    }
  }, [busca, offset, tipoBusca]);

  useEffect(() => {
    const timer = window.setTimeout(carregarCasos, 0);
    return () => window.clearTimeout(timer);
  }, [carregarCasos]);

  function invalidarConsultaEmAndamento() {
    requisicaoAtual.current += 1;
    setCarregando(true);
    setErro('');
  }

  const temProximaPagina = casos.length === PAGE_SIZE;
  const paginaAtual = Math.floor(offset / PAGE_SIZE) + 1;

  const mensagemErro = erro?.status === 403
    ? 'Seu perfil não tem permissão para consultar os casos.'
    : erro?.message || 'Não foi possível carregar os casos.';

  return (
    <main className="casos-lista">
      <header className="casos-lista__header">
        <div>
          <p className="casos-lista__eyebrow">Acompanhamento</p>
          <h1 className="casos-lista__title">Casos</h1>
          <p className="casos-lista__subtitle">
            Pesquise pelo código do caso ou pelo nome da paciente.
          </p>
        </div>
        <div className="casos-lista__actions">
          {podeCadastrarCasos(usuario?.perfil) && (
            <Link className="btn btn--primary btn--md" to="/novo-caso">Novo caso</Link>
          )}
          <button
            className="casos-lista__refresh"
            type="button"
            onClick={carregarCasos}
            disabled={carregando}
            aria-label="Atualizar lista de casos"
          >
            <RefreshCw size={17} aria-hidden="true" />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      <div className="casos-lista__search">
        <Search size={19} aria-hidden="true" />
        <label className="casos-lista__filter-label" htmlFor="tipo-busca-casos">
          Buscar por
        </label>
        <select
          id="tipo-busca-casos"
          value={tipoBusca}
          onChange={(event) => {
            invalidarConsultaEmAndamento();
            setTipoBusca(event.target.value);
            setBusca('');
            setOffset(0);
          }}
        >
          <option value="nome">Nome</option>
          <option value="codigo">Código</option>
        </select>
        <label className="casos-lista__visually-hidden" htmlFor="busca-casos">
          {tipoBusca === 'codigo' ? 'Buscar por código do caso' : 'Buscar por nome da paciente'}
        </label>
        <input
          id="busca-casos"
          type="search"
          value={busca}
          onChange={(event) => {
            invalidarConsultaEmAndamento();
            setBusca(event.target.value);
            setOffset(0);
          }}
          placeholder={tipoBusca === 'codigo' ? 'Ex.: VS-0251' : 'Nome da paciente'}
          autoComplete="off"
          maxLength={tipoBusca === 'codigo' ? 20 : 150}
        />
      </div>

      <section className="casos-lista__results" aria-label="Lista de casos" aria-busy={carregando}>
        {carregando ? (
          <div className="casos-lista__state" role="status" aria-live="polite">
            <span className="casos-lista__spinner" aria-hidden="true" />
            <p>Carregando casos…</p>
          </div>
        ) : erro ? (
          <div className="casos-lista__state casos-lista__state--error" role="alert">
            <p>{mensagemErro}</p>
            {erro.status !== 403 && (
              <button type="button" onClick={carregarCasos}>Tentar novamente</button>
            )}
          </div>
        ) : casos.length === 0 ? (
          <>
            <div className="casos-lista__state">
              <Users size={26} aria-hidden="true" />
              <p>{busca ? 'Nenhum caso corresponde à pesquisa.' : 'Nenhum caso cadastrado.'}</p>
            </div>
            {offset > 0 && (
              <nav className="casos-lista__pagination" aria-label="Paginação de casos">
                <button
                  type="button"
                  onClick={() => {
                    invalidarConsultaEmAndamento();
                    setOffset((valorAtual) => Math.max(0, valorAtual - PAGE_SIZE));
                  }}
                >
                  Anterior
                </button>
                <span aria-live="polite">Página {paginaAtual}</span>
              </nav>
            )}
          </>
        ) : (
          <>
            <div className="casos-lista__count" aria-live="polite">
              {casos.length} {casos.length === 1 ? 'caso encontrado nesta página' : 'casos encontrados nesta página'}
            </div>
            <ul className="casos-lista__items">
              {casos.map((caso) => (
                <li className="casos-lista__item" key={caso.codigo}>
                  <Link className="casos-lista__link" to={`/casos/${encodeURIComponent(caso.codigo)}`}>
                    <span className="casos-lista__item-content">
                      <span className="casos-lista__code">{caso.codigo}</span>
                      <span className="casos-lista__patient">{caso.paciente?.nome || 'Paciente não informada'}</span>
                      <span className="casos-lista__status">{caso.statusAcompanhamento || 'Status não informado'}</span>
                    </span>
                    <span className="casos-lista__open">
                      Abrir caso <ArrowRight size={17} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <nav className="casos-lista__pagination" aria-label="Paginação de casos">
              <button
                type="button"
                onClick={() => {
                  invalidarConsultaEmAndamento();
                  setOffset((valorAtual) => Math.max(0, valorAtual - PAGE_SIZE));
                }}
                disabled={offset === 0 || carregando}
              >
                Anterior
              </button>
              <span aria-live="polite">Página {paginaAtual}</span>
              {temProximaPagina && (
                <button
                  type="button"
                  onClick={() => {
                    invalidarConsultaEmAndamento();
                    setOffset((valorAtual) => valorAtual + PAGE_SIZE);
                  }}
                  disabled={carregando}
                >
                  Próxima
                </button>
              )}
            </nav>
          </>
        )}
      </section>
    </main>
  );
}
