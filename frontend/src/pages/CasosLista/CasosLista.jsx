import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Search, Users } from 'lucide-react';
import { listarCasos } from '../../services/casos';
import './CasosLista.css';

function normalizarBusca(valor) {
  return valor
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function CasosLista() {
  const [casos, setCasos] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregarCasos = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setCasos(await listarCasos());
    } catch (error) {
      setErro(error);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    listarCasos()
      .then((dados) => {
        if (ativo) setCasos(dados);
      })
      .catch((error) => {
        if (ativo) setErro(error);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const casosFiltrados = useMemo(() => {
    const termo = normalizarBusca(busca);
    if (!termo) return casos;

    return casos.filter((caso) => (
      normalizarBusca(caso.codigo || '').includes(termo)
      || normalizarBusca(caso.paciente?.nome || '').includes(termo)
    ));
  }, [busca, casos]);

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
      </header>

      <div className="casos-lista__search">
        <Search size={19} aria-hidden="true" />
        <label className="casos-lista__visually-hidden" htmlFor="busca-casos">
          Buscar por código do caso ou nome da paciente
        </label>
        <input
          id="busca-casos"
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Código do caso ou nome da paciente"
          autoComplete="off"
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
        ) : casosFiltrados.length === 0 ? (
          <div className="casos-lista__state">
            <Users size={26} aria-hidden="true" />
            <p>{busca ? 'Nenhum caso corresponde à pesquisa.' : 'Nenhum caso cadastrado.'}</p>
          </div>
        ) : (
          <>
            <div className="casos-lista__count" aria-live="polite">
              {casosFiltrados.length} {casosFiltrados.length === 1 ? 'caso encontrado' : 'casos encontrados'}
            </div>
            <ul className="casos-lista__items">
              {casosFiltrados.map((caso) => (
                <li className="casos-lista__item" key={caso.id}>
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
          </>
        )}
      </section>
    </main>
  );
}
