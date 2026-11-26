import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';
import { criarPendencia, listarPendencias, resolverPendencia } from '../../services/pendencias';
import { podeAcessarPendencias } from '../../utils/perfis';
import AlertBox from '../common/AlertBox';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Card from '../common/Card';
import PendenciaForm from './PendenciaForm';
import './Pendencias.css';

const TAMANHO_PAGINA = 50;
const SEM_PERMISSAO = 'Seu perfil não possui permissão para acessar pendências.';
const formatador = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function mensagemErro(error, padrao) {
  if (error instanceof ApiError) {
    if (error.status === 403) return SEM_PERMISSAO;
    if (error.status === 401) return 'Entre novamente para acessar pendências.';
    return error.message;
  }
  return padrao;
}

function Registro({ item, onResolver }) {
  const aberta = item.situacao === 'ABERTA';
  const codigo = item.caso?.codigo;
  return (
    <article className="pendencias-registro">
      <div className="pendencias-registro-header">
        <h3>{item.categoria}</h3>
        <Badge variant={aberta ? 'warning' : 'success'}>{aberta ? 'Aberta' : 'Resolvida'}</Badge>
      </div>
      {codigo && <Link to={`/casos/${encodeURIComponent(codigo)}`}>Caso {codigo}</Link>}
      <p className="pendencias-texto">{item.descricao}</p>
      <dl className="pendencias-meta">
        <div><dt>Registrada em</dt><dd>{formatador.format(new Date(item.criadoEm))}</dd></div>
        <div><dt>Registrada por</dt><dd>{item.criadoPor?.nome || 'Não informado'}</dd></div>
        {item.resolvidoEm && (
          <>
            <div><dt>Resolvida em</dt><dd>{formatador.format(new Date(item.resolvidoEm))}</dd></div>
            <div><dt>Resolvida por</dt><dd>{item.resolvidoPor?.nome || 'Não informado'}</dd></div>
            <div className="pendencias-evidencia">
              <dt>Evidência da resolução</dt><dd className="pendencias-texto">{item.evidenciaResolucao}</dd>
            </div>
          </>
        )}
      </dl>
      {aberta && <Button size="sm" variant="outline" onClick={() => onResolver(item)}>Resolver pendência</Button>}
    </article>
  );
}

export default function Pendencias({ codigo }) {
  const { usuario } = useAuth();
  const titulo = codigo ? 'Pendências do caso' : 'Fila de pendências';
  const Titulo = codigo ? 'h2' : 'h1';

  return (
    <Card padding="lg">
      <section aria-label={titulo} className="pendencias">
        <Titulo>{titulo}</Titulo>
        {podeAcessarPendencias(usuario?.perfil)
          ? <ListaOperacional key={codigo} codigo={codigo} />
          : <AlertBox role="alert">{SEM_PERMISSAO}</AlertBox>}
      </section>
    </Card>
  );
}

function ListaOperacional({ codigo }) {
  const [pendencias, setPendencias] = useState([]);
  const [offset, setOffset] = useState(0);
  const [revisao, setRevisao] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState('');
  const [acao, setAcao] = useState(null);
  const [erroAcao, setErroAcao] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarPendencias(codigo, { limite: TAMANHO_PAGINA + 1, offset })
      .then((registros) => { if (ativo) setPendencias(registros); })
      .catch((error) => { if (ativo) setErro(error); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [codigo, offset, revisao]);

  function atualizar() {
    setCarregando(true);
    setErro(null);
    setRevisao((atual) => atual + 1);
  }

  function paginar(novoOffset) {
    setCarregando(true);
    setErro(null);
    setSucesso('');
    setOffset(novoOffset);
  }

  function abrir(operacao) {
    setErroAcao('');
    setSucesso('');
    setAcao(operacao);
  }

  async function salvar(...valores) {
    setSalvando(true);
    setErroAcao('');
    const item = acao.pendencia;
    try {
      if (item) {
        await resolverPendencia(codigo || item.caso.codigo, item.id, valores[0]);
      } else {
        await criarPendencia(codigo, ...valores);
      }
      setAcao(null);
      setSucesso(item ? 'Pendência resolvida com sucesso.' : 'Pendência registrada com sucesso.');
      atualizar();
    } catch (error) {
      if (error.status === 403 || error.status === 401) {
        setAcao(null);
        setErro(error);
      } else {
        setErroAcao(mensagemErro(error, 'Não foi possível salvar a pendência.'));
        if (error.status === 409 || error.status === 404) atualizar();
      }
    } finally {
      setSalvando(false);
    }
  }

  const proibido = erro?.status === 403 || erro?.status === 401;
  const registros = codigo ? pendencias : pendencias.slice(0, TAMANHO_PAGINA);

  return (
    <>
      {codigo && !proibido && (
        <div className="pendencias-actions">
          <Button disabled={carregando} onClick={() => abrir({})}>Registrar pendência</Button>
        </div>
      )}
      {sucesso && <AlertBox variant="success" role="status">{sucesso}</AlertBox>}
      {carregando && <p role="status">Carregando pendências…</p>}
      {erro && (
        <AlertBox variant={proibido ? 'warning' : 'error'} role="alert">
          {mensagemErro(erro, 'Não foi possível carregar as pendências.')}
          {!proibido && <Button size="sm" variant="ghost" onClick={atualizar}>Tentar novamente</Button>}
        </AlertBox>
      )}
      {!carregando && !erro && (
        <>
          {registros.length === 0 && <p>Nenhuma pendência encontrada.</p>}
          {registros.map((item) => (
            <Registro key={item.id} item={item} onResolver={(pendencia) => abrir({ pendencia })} />
          ))}
          {!codigo && (offset > 0 || pendencias.length > TAMANHO_PAGINA) && (
            <nav className="pendencias-actions" aria-label="Paginação da fila">
              <Button variant="outline" disabled={offset === 0} onClick={() => paginar(offset - TAMANHO_PAGINA)}>Anterior</Button>
              <Button variant="outline" disabled={pendencias.length <= TAMANHO_PAGINA} onClick={() => paginar(offset + TAMANHO_PAGINA)}>Próxima</Button>
            </nav>
          )}
        </>
      )}
      {acao && !proibido && (
        <PendenciaForm
          pendencia={acao.pendencia}
          onClose={() => setAcao(null)}
          onSave={salvar}
          erro={erroAcao}
          salvando={salvando}
        />
      )}
    </>
  );
}
