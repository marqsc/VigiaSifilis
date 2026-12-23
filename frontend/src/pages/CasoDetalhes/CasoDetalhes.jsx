import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Pendencias from '../../components/pendencias/Pendencias';
import Tabs from '../../components/common/Tabs';
import AlertBox from '../../components/common/AlertBox';
import ModalRegistrarDose from '../../components/casos/ModalRegistrarDose';
import ModalBuscaAtiva from '../../components/casos/ModalBuscaAtiva';
import ModalRegistrarSeguimento from '../../components/casos/ModalRegistrarSeguimento';
import ModalRegistrarPosParto from '../../components/casos/ModalRegistrarPosParto';
import ModalAlterarSituacaoPosParto from '../../components/casos/ModalAlterarSituacaoPosParto';
import ModalEditarFichaMaterna from '../../components/casos/ModalEditarFichaMaterna';
import { useAuth } from '../../context/AuthContext';
import {
  getCaso,
  listarDoses,
  registrarDose,
  registrarBuscaAtiva,
  salvarSeguimento,
  consultarPosParto,
  registrarPosParto,
  alterarSituacaoPosParto,
  consultarFichaMaterna,
  atualizarFichaMaterna,
} from '../../services/casos';
import { PERFIS } from '../../utils/perfis';
import { RefreshCw } from 'lucide-react';
import './CasoDetalhes.css';

function formatarData(data) {
  if (!data) return 'Não informado';
  if (typeof data !== 'string') return String(data);
  const iso = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : data;
}

function formatarDataHora(data) {
  if (!data) return 'Não informado';
  const date = new Date(data);
  return Number.isNaN(date.getTime()) ? formatarData(data) : new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function dadosSeguimentoRegistrados(caso) {
  return (caso?.seguimento?.vdrlMensal || []).filter((item) => item.data || item.titulacao);
}

const ROTULOS_SITUACAO_POS_PARTO = {
  EM_ACOMPANHAMENTO: 'Em acompanhamento',
  ENCAMINHADO: 'Encaminhado',
  ENCERRADO: 'Encerrado',
};

function rotuloSituacaoPosParto(situacao) {
  return ROTULOS_SITUACAO_POS_PARTO[situacao] || 'Não informado';
}

function rotuloAcaoPosParto(acao) {
  if (acao === 'POS_PARTO_CRIADO') return 'Acompanhamento registrado';
  if (acao === 'POS_PARTO_REABERTO') return 'Reabrir acompanhamento';
  return 'Situação alterada';
}

function mensagemErroPosParto(erro, operacao) {
  if (erro?.status === 403) return 'Seu perfil possui acesso somente para consulta.';
  if (erro?.status === 404) return 'O caso ou acompanhamento pós-parto não está disponível.';
  if (erro?.status === 401) return 'Sua sessão expirou. Entre novamente para continuar.';
  if (erro?.status === 400) return 'Revise os campos obrigatórios ou inválidos e tente novamente.';
  if (erro?.status === 409) return operacao === 'criar'
    ? 'Já existe um acompanhamento pós-parto para este caso.'
    : 'A transição de situação não é permitida.';
  return 'Não foi possível concluir a operação. Tente novamente.';
}

function mensagemErroFichaMaterna(erro) {
  if (erro?.status === 403) return 'Você não possui permissão para acessar a ficha materna.';
  if (erro?.status === 401) return 'Sua sessão expirou. Entre novamente para continuar.';
  if (erro?.status === 404) return 'O caso não está disponível.';
  if (erro?.status === 400) return 'Revise os campos informados e tente novamente.';
  if (erro?.status === 409) return 'Não foi possível salvar a ficha materna neste momento. Tente novamente.';
  return 'Não foi possível consultar ou salvar a ficha materna. Tente novamente.';
}

function valorFicha(valor) {
  return valor || 'Não informado';
}

function valorBooleanoFicha(valor) {
  if (valor === true) return 'Sim';
  if (valor === false) return 'Não';
  return 'Não informado';
}

function valorIdadeGestacionalFicha(valor) {
  const rotulos = {
    '1_TRIMESTRE': '1º trimestre',
    '2_TRIMESTRE': '2º trimestre',
    '3_TRIMESTRE': '3º trimestre',
    NO_PARTO: 'No parto',
  };
  return rotulos[valor] || 'Não informado';
}

function rotuloFicha(valor, rotulos) {
  return rotulos[valor] || 'Não informado';
}

const ROTULOS_CLASSIFICACAO_FICHA = {
  PRIMARIA: 'Primária',
  SECUNDARIA: 'Secundária',
  TERCIARIA: 'Terciária',
  LATENTE_RECENTE: 'Latente recente',
  LATENTE_TARDIA: 'Latente tardia',
  IGNORADO: 'Ignorado',
};

const ROTULOS_RESULTADO_FICHA = {
  REAGENTE: 'Reagente',
  NAO_REAGENTE: 'Não reagente',
  NAO_REALIZADO: 'Não realizado',
};

const ROTULOS_ESQUEMA_FICHA = {
  DOSE_UNICA: 'Dose única',
  '03_DOSES': '03 doses',
};

function fichaSemInformacoesAdicionais(fichaMaterna) {
  const paciente = fichaMaterna?.paciente || {};
  const notificacao = fichaMaterna?.ficha?.notificacao || {};
  const preNatal = fichaMaterna?.ficha?.preNatal || {};
  const endereco = paciente.endereco || {};
  return ![
    paciente.dataNascimento,
    paciente.nomeMae,
    paciente.contato,
    paciente.racaCor,
    paciente.escolaridade,
    endereco.bairro,
    endereco.logradouro,
    endereco.numero,
    endereco.complemento,
    endereco.zona,
    notificacao.numero,
    notificacao.dataNotificacao,
    notificacao.dataDiagnostico,
    notificacao.unidadeNotificadoraId,
    notificacao.equipeNotificadora,
    preNatal.realizouPreNatal,
    preNatal.unidadePreNatalId,
    preNatal.equipePreNatal,
    preNatal.idadeGestacionalDiagnostico,
    fichaMaterna?.ficha?.diagnostico?.classificacaoClinica,
    fichaMaterna?.ficha?.diagnostico?.testeTreponemico?.resultado,
    fichaMaterna?.ficha?.diagnostico?.testeTreponemico?.tipo,
    fichaMaterna?.ficha?.diagnostico?.testeTreponemico?.data,
    fichaMaterna?.ficha?.diagnostico?.testeNaoTreponemico?.resultado,
    fichaMaterna?.ficha?.diagnostico?.testeNaoTreponemico?.titulacao,
    fichaMaterna?.ficha?.diagnostico?.testeNaoTreponemico?.data,
    fichaMaterna?.ficha?.parceiro?.convocado,
    fichaMaterna?.ficha?.parceiro?.tratado,
    fichaMaterna?.ficha?.parceiro?.tratadoConcomitante,
    fichaMaterna?.ficha?.parceiro?.esquemaTratamento,
    fichaMaterna?.ficha?.parceiro?.motivoNaoTratar,
    fichaMaterna?.ficha?.tratamento?.esquemaPrescrito,
    fichaMaterna?.ficha?.tratamento?.medicamento,
    fichaMaterna?.ficha?.tratamento?.doseUnica?.justificativaLesao,
    fichaMaterna?.ficha?.tratamento?.reiniciado,
    fichaMaterna?.ficha?.tratamento?.justificativaReinicio,
  ].some((valor) => valor !== null && valor !== undefined && valor !== '');
}

export default function CasoDetalhes() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const codigoCaso = id ? id.toUpperCase() : '';
  const podeRegistrarDose = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA].includes(usuario?.perfil);
  const podeEscreverPosParto = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA].includes(usuario?.perfil);
  const podeAcessarFichaMaterna = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA].includes(usuario?.perfil);
  const [caso, setCaso] = useState(null);
  const [doses, setDoses] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [erroDoses, setErroDoses] = useState('');
  const [erroOperacao, setErroOperacao] = useState('');
  const [sucessoDose, setSucessoDose] = useState('');
  const [sucessoBusca, setSucessoBusca] = useState('');
  const [sucessoSeguimento, setSucessoSeguimento] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [activeTab, setActiveTab] = useState('resumo');
  const [isModalDoseOpen, setIsModalDoseOpen] = useState(false);
  const [isModalBuscaOpen, setIsModalBuscaOpen] = useState(false);
  const [isModalSeguimentoOpen, setIsModalSeguimentoOpen] = useState(false);
  const [atualizandoSeguimento, setAtualizandoSeguimento] = useState(false);
  const [posParto, setPosParto] = useState({ acompanhamento: null, historico: [] });
  const [posPartoConsultado, setPosPartoConsultado] = useState(false);
  const [carregandoPosParto, setCarregandoPosParto] = useState(false);
  const [erroPosParto, setErroPosParto] = useState('');
  const [sucessoPosParto, setSucessoPosParto] = useState('');
  const [modalRegistroPosPartoAberto, setModalRegistroPosPartoAberto] = useState(false);
  const [modalAlteracaoPosPartoAberto, setModalAlteracaoPosPartoAberto] = useState(false);
  const [salvandoPosParto, setSalvandoPosParto] = useState(false);
  const [fichaMaterna, setFichaMaterna] = useState(null);
  const [fichaMaternaConsultada, setFichaMaternaConsultada] = useState(false);
  const [carregandoFichaMaterna, setCarregandoFichaMaterna] = useState(false);
  const [erroFichaMaterna, setErroFichaMaterna] = useState('');
  const [sucessoFichaMaterna, setSucessoFichaMaterna] = useState('');
  const [modalFichaMaternaAberto, setModalFichaMaternaAberto] = useState(false);
  const [salvandoFichaMaterna, setSalvandoFichaMaterna] = useState(false);

  const carregarDoses = useCallback(async () => {
    try {
      setErroDoses('');
      const novasDoses = await listarDoses(codigoCaso);
      setDoses(novasDoses);
      return novasDoses;
    } catch {
      setErroDoses('Não foi possível carregar as doses registradas.');
      return null;
    }
  }, [codigoCaso]);

  const carregarCaso = useCallback(async () => {
    try {
      const casoConsultado = await getCaso(codigoCaso);
      setCaso(casoConsultado);
      await carregarDoses();
    } catch {
      setCaso(null);
      setDoses([]);
      setErroCarregamento('Não foi possível carregar os dados deste caso. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  }, [carregarDoses, codigoCaso]);

  function tentarNovamente() {
    setCarregando(true);
    setErroCarregamento('');
    setErroOperacao('');
    carregarCaso();
  }

  useEffect(() => {
    const timerId = window.setTimeout(carregarCaso, 0);
    return () => window.clearTimeout(timerId);
  }, [carregarCaso]);

  const contatos = caso?.buscaAtiva?.historicoContatos || [];
  const seguimentos = useMemo(() => dadosSeguimentoRegistrados(caso), [caso]);

  async function handleSalvarDose(payload) {
    setSalvando(true);
    setErroOperacao('');
    setSucessoDose('');
    try {
      const casoAtualizado = await registrarDose(codigoCaso, payload);
      setCaso(casoAtualizado);
      if (Array.isArray(casoAtualizado?.tratamento?.doses)) {
        setDoses(casoAtualizado.tratamento.doses);
      } else {
        await carregarDoses();
      }
      setSucessoDose('Evento de dose registrado com sucesso.');
      return true;
    } catch {
      setErroOperacao('Não foi possível registrar o evento de dose. Nenhuma alteração foi salva.');
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvarBuscaAtiva(payload) {
    setSalvando(true);
    setErroOperacao('');
    setSucessoBusca('');
    try {
      const casoAtualizado = await registrarBuscaAtiva(codigoCaso, payload);
      setCaso(casoAtualizado);
      setSucessoBusca('Tentativa de busca ativa registrada com sucesso.');
      return true;
    } catch {
      setErroOperacao('Não foi possível registrar a busca ativa. Nenhuma alteração foi salva.');
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvarSeguimento(payload) {
    setSalvando(true);
    setErroOperacao('');
    setSucessoSeguimento('');

    try {
      const casoAtualizado = await salvarSeguimento(codigoCaso, payload);
      setCaso(casoAtualizado);
      setSucessoSeguimento('Dados de seguimento salvos com sucesso.');
      return true;
    } catch {
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function atualizarSeguimento() {
    setAtualizandoSeguimento(true);
    setErroOperacao('');
    try {
      setCaso(await getCaso(codigoCaso));
    } catch {
      setErroOperacao('Não foi possível atualizar o seguimento. Tente novamente.');
    } finally {
      setAtualizandoSeguimento(false);
    }
  }

  const carregarPosParto = useCallback(async () => {
    setCarregandoPosParto(true);
    setErroPosParto('');
    try {
      const resultado = await consultarPosParto(codigoCaso);
      setPosParto(resultado);
      setPosPartoConsultado(true);
      return resultado;
    } catch (erro) {
      setErroPosParto(mensagemErroPosParto(erro));
      return null;
    } finally {
      setCarregandoPosParto(false);
    }
  }, [codigoCaso]);

  function atualizarPosPartoNoEstado(resultado) {
    setPosParto((atual) => ({
      acompanhamento: resultado.acompanhamento,
      historico: [...(atual.historico || []), ...(resultado.historico || [])],
    }));
    setPosPartoConsultado(true);
  }

  async function handleRegistrarPosParto(payload) {
    setSalvandoPosParto(true);
    setErroPosParto('');
    setSucessoPosParto('');
    try {
      const resultado = await registrarPosParto(codigoCaso, payload);
      atualizarPosPartoNoEstado(resultado);
      setSucessoPosParto('Acompanhamento pós-parto registrado com sucesso.');
      return { ok: true };
    } catch (erro) {
      const mensagem = mensagemErroPosParto(erro, 'criar');
      if (erro?.status === 409) {
        await carregarPosParto();
        setErroPosParto(mensagem);
        setModalRegistroPosPartoAberto(false);
      }
      return { ok: false, erro: mensagem };
    } finally {
      setSalvandoPosParto(false);
    }
  }

  async function handleAlterarSituacaoPosParto(payload) {
    setSalvandoPosParto(true);
    setErroPosParto('');
    setSucessoPosParto('');
    try {
      const resultado = await alterarSituacaoPosParto(codigoCaso, payload);
      atualizarPosPartoNoEstado(resultado);
      setSucessoPosParto(payload.situacao === 'EM_ACOMPANHAMENTO' && posParto.acompanhamento?.situacao === 'ENCERRADO'
        ? 'Acompanhamento pós-parto reaberto com sucesso.'
        : 'Situação pós-parto atualizada com sucesso.');
      return { ok: true };
    } catch (erro) {
      const mensagem = mensagemErroPosParto(erro, 'alterar');
      if (erro?.status === 409) {
        await carregarPosParto();
        setErroPosParto(mensagem);
        setModalAlteracaoPosPartoAberto(false);
      }
      return { ok: false, erro: mensagem };
    } finally {
      setSalvandoPosParto(false);
    }
  }

  const carregarFichaMaterna = useCallback(async () => {
    setCarregandoFichaMaterna(true);
    setErroFichaMaterna('');
    try {
      const resultado = await consultarFichaMaterna(codigoCaso);
      setFichaMaterna(resultado);
      setFichaMaternaConsultada(true);
      return resultado;
    } catch (erro) {
      setErroFichaMaterna(mensagemErroFichaMaterna(erro));
      return null;
    } finally {
      setCarregandoFichaMaterna(false);
    }
  }, [codigoCaso]);

  async function handleSalvarFichaMaterna(payload) {
    setSalvandoFichaMaterna(true);
    setErroFichaMaterna('');
    setSucessoFichaMaterna('');
    try {
      const resultado = await atualizarFichaMaterna(codigoCaso, payload);
      setFichaMaterna(resultado);
      setFichaMaternaConsultada(true);
      setSucessoFichaMaterna('Ficha materna atualizada com sucesso.');
      setModalFichaMaternaAberto(false);
      return { ok: true };
    } catch (erro) {
      return { ok: false, erro: mensagemErroFichaMaterna(erro) };
    } finally {
      setSalvandoFichaMaterna(false);
    }
  }

  function alterarAba(proximaAba) {
    setActiveTab(proximaAba);
    if (proximaAba === 'pos-parto' && !posPartoConsultado) carregarPosParto();
    if (proximaAba === 'ficha-materna' && !fichaMaternaConsultada) carregarFichaMaterna();
  }

  if (carregando) {
    return <p className="case-loading" role="status">Carregando dados do caso…</p>;
  }

  if (erroCarregamento || !caso) {
    return (
      <section className="case-error-state" role="alert">
        <h1>Dados do caso indisponíveis</h1>
        <p>{erroCarregamento || 'Não foi possível carregar os dados deste caso.'}</p>
        <Button type="button" onClick={tentarNovamente}>Tentar novamente</Button>
      </section>
    );
  }

  const tabs = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'doses', label: 'Doses' },
    { id: 'busca', label: 'Busca ativa' },
    { id: 'pendencias', label: 'Pendências' },
    { id: 'seguimento', label: 'Seguimento' },
    { id: 'pos-parto', label: 'Pós-parto' },
    ...(podeAcessarFichaMaterna ? [{ id: 'ficha-materna', label: 'Ficha materna' }] : []),
  ];

  return (
    <div className="case-details-page">
      <header className="case-header">
        <div>
          <Link className="case-header__back" to="/casos">← Voltar para casos</Link>
          <span className="case-header__eyebrow">CASO</span>
          <h1>{caso.codigo || codigoCaso}</h1>
          <p>{caso.paciente?.nome || 'Paciente não informado'}</p>
        </div>
        <span className="case-header__status">{caso.statusAcompanhamento || 'Status não informado'}</span>
      </header>

      {erroOperacao && <AlertBox variant="error" role="alert">{erroOperacao}</AlertBox>}

      <Tabs tabs={tabs} activeTab={activeTab} onChange={alterarAba} />

      {activeTab === 'resumo' && (
        <div className="case-details-grid">
          <Card padding="lg">
            <h2 className="section-title">Dados do caso</h2>
            <div className="info-two-col">
              <div className="info-field">
                <span className="info-label">Código</span>
                <span className="info-value">{caso.codigo || 'Não informado'}</span>
              </div>
              <div className="info-field">
                <span className="info-label">Contato</span>
                <span className="info-value">{caso.paciente?.contato || 'Não informado'}</span>
              </div>
              <div className="info-field">
                <span className="info-label">Semanas gestacionais</span>
                <span className="info-value">{caso.paciente?.semanasGestacionais || 'Não informado'}</span>
              </div>
              <div className="info-field">
                <span className="info-label">Acompanhamento</span>
                <span className="info-value">{caso.statusAcompanhamento || 'Não informado'}</span>
              </div>
            </div>
          </Card>
          <Card padding="lg">
            <h2 className="section-title">Registros disponíveis</h2>
            <div className="info-two-col">
              <div className="info-field"><span className="info-label">Doses registradas</span><span className="info-value">{doses.length}</span></div>
              <div className="info-field"><span className="info-label">Contatos registrados</span><span className="info-value">{contatos.length}</span></div>
              <div className="info-field"><span className="info-label">Exames informados</span><span className="info-value">{seguimentos.length}</span></div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'doses' && (
        <Card padding="lg">
          <div className="card-header-with-action">
            <div><h2 className="section-title">Eventos de dose</h2><p className="section-subtitle">Registros apresentados conforme retornados pela API.</p></div>
            <div className="card-header-actions">
              <Button variant="outline" size="sm" onClick={carregarDoses} aria-label="Atualizar doses"><RefreshCw size={15} /></Button>
              {podeRegistrarDose && <Button variant="primary" onClick={() => setIsModalDoseOpen(true)}>Registrar dose</Button>}
            </div>
          </div>
          {sucessoDose && <AlertBox variant="success" role="status">{sucessoDose}</AlertBox>}
          {erroDoses ? <AlertBox variant="error" role="alert">{erroDoses}</AlertBox> : doses.length === 0 ? (
            <p className="empty-tab-state">Nenhuma dose registrada.</p>
          ) : (
            <div className="dose-event-list">
              {doses.map((dose) => (
                <article className="dose-event" key={dose.id}>
                  <div className="dose-event__header"><span className="dose-event__id">Evento #{dose.id}</span><Badge variant="neutral">{dose.situacao || 'Não informado'}</Badge></div>
                  <dl className="dose-event__details">
                    <div><dt>Data</dt><dd>{formatarData(dose.dataPrevista || dose.dataAplicada || dose.dataInterrupcao)}</dd></div>
                    <div><dt>Origem</dt><dd>{dose.origemInformacao || 'Não informado'}</dd></div>
                    <div><dt>Registrado em</dt><dd>{formatarDataHora(dose.criadoEm)}</dd></div>
                  </dl>
                  {dose.observacao && <p className="dose-event__observation">{dose.observacao}</p>}
                </article>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'busca' && (
        <Card padding="lg">
          <div className="card-header-with-action">
            <div><h2 className="section-title">Busca ativa</h2><p className="section-subtitle">Contatos registrados para este caso.</p></div>
            <Button variant="primary" onClick={() => setIsModalBuscaOpen(true)}>Registrar contato</Button>
          </div>
          {sucessoBusca && <AlertBox variant="success" role="status">{sucessoBusca}</AlertBox>}
          {contatos.length === 0 ? <p className="empty-tab-state">Nenhum acompanhamento registrado.</p> : (
            <div className="timeline-list">
              {contatos.map((contato) => (
                <div key={contato.id} className="timeline-item">
                  <div className="timeline-marker" />
                  <div className="timeline-content">
                    <div className="timeline-header"><span className="timeline-type">{contato.tipo || 'Não informado'}</span><span className="timeline-date">{formatarData(contato.data)}</span></div>
                    <p className="timeline-desc">{contato.resultado || 'Não informado'}</p>
                    <span className="timeline-resp">Responsável: {contato.profissional || 'Não informado'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'pendencias' && <Pendencias codigo={codigoCaso} />}

      {activeTab === 'seguimento' && (
        <Card padding="lg">
          <div className="card-header-with-action">
            <div><h2 className="section-title">Seguimento</h2></div>
            <div className="card-header-actions">
              <Button variant="outline" size="sm" onClick={atualizarSeguimento} disabled={atualizandoSeguimento} aria-label="Atualizar seguimento"><RefreshCw size={15} /></Button>
              <Button variant="primary" onClick={() => setIsModalSeguimentoOpen(true)}>Registrar seguimento</Button>
            </div>
          </div>
          {sucessoSeguimento && <AlertBox variant="success" role="status">{sucessoSeguimento}</AlertBox>}
          {seguimentos.length === 0 ? <p className="empty-tab-state">Nenhum exame informado.</p> : (
            <div className="vdrl-table-container"><table className="vdrl-table"><thead><tr><th>Registro</th><th>Data</th><th>Resultado informado</th></tr></thead><tbody>{seguimentos.map((item) => <tr key={item.id}><td>{item.numero || '—'}</td><td>{item.data || 'Não informado'}</td><td>{item.titulacao || 'Não informado'}</td></tr>)}</tbody></table></div>
          )}
        </Card>
      )}

      {activeTab === 'pos-parto' && (
        <Card padding="lg">
          <div className="card-header-with-action">
            <div><h2 className="section-title">Acompanhamento pós-parto</h2></div>
            <div className="card-header-actions">
              <Button variant="outline" size="sm" onClick={carregarPosParto} disabled={carregandoPosParto} aria-label="Atualizar pós-parto"><RefreshCw size={15} /></Button>
              {!carregandoPosParto && !posParto.acompanhamento && podeEscreverPosParto && <Button variant="primary" onClick={() => setModalRegistroPosPartoAberto(true)}>Registrar pós-parto</Button>}
              {!carregandoPosParto && posParto.acompanhamento && podeEscreverPosParto && <Button variant="primary" onClick={() => setModalAlteracaoPosPartoAberto(true)}>{posParto.acompanhamento.situacao === 'ENCERRADO' ? 'Reabrir acompanhamento' : 'Alterar situação'}</Button>}
            </div>
          </div>

          {sucessoPosParto && <AlertBox variant="success" role="status">{sucessoPosParto}</AlertBox>}
          {erroPosParto && <AlertBox variant="error" role="alert">{erroPosParto} <Button variant="ghost" size="sm" onClick={carregarPosParto}>Tentar novamente</Button></AlertBox>}

          {carregandoPosParto ? <p className="empty-tab-state" role="status">Carregando acompanhamento pós-parto…</p> : !erroPosParto && !posParto.acompanhamento ? (
            <p className="empty-tab-state">Nenhum acompanhamento pós-parto registrado para este caso.</p>
          ) : !erroPosParto && (
            <>
              <div className="pos-parto-details">
                <div className="pos-parto-details__item"><span>Situação</span><Badge variant="neutral">{rotuloSituacaoPosParto(posParto.acompanhamento.situacao)}</Badge></div>
                <div className="pos-parto-details__item"><span>Data do evento</span><strong>{formatarData(posParto.acompanhamento.dataEvento)}</strong></div>
                {posParto.acompanhamento.destinoEncaminhamento && <div className="pos-parto-details__item"><span>Destino do encaminhamento</span><strong>{posParto.acompanhamento.destinoEncaminhamento}</strong></div>}
                {posParto.acompanhamento.observacao && <div className="pos-parto-details__item pos-parto-details__item--wide"><span>Observação</span><strong>{posParto.acompanhamento.observacao}</strong></div>}
                {(posParto.acompanhamento.criadoPor?.nome || posParto.acompanhamento.criadoEm) && <div className="pos-parto-details__item pos-parto-details__item--wide"><span>Registrado por</span><strong>{posParto.acompanhamento.criadoPor?.nome || 'Não informado'}{posParto.acompanhamento.criadoEm ? ` em ${formatarDataHora(posParto.acompanhamento.criadoEm)}` : ''}</strong></div>}
              </div>

              <h3 className="pos-parto-history__title">Histórico</h3>
              {posParto.historico.length === 0 ? <p className="empty-tab-state">Nenhum evento registrado.</p> : (
                <ol className="pos-parto-history">
                  {posParto.historico.map((evento) => (
                    <li key={evento.id} className="pos-parto-history__item">
                      <div><strong>{rotuloAcaoPosParto(evento.acao)}</strong><span>{evento.situacaoAnterior ? `${rotuloSituacaoPosParto(evento.situacaoAnterior)} → ` : ''}{rotuloSituacaoPosParto(evento.situacaoNova)}</span></div>
                      {evento.destinoEncaminhamento && <p>Destino: {evento.destinoEncaminhamento}</p>}
                      {evento.justificativa && <p>Justificativa: {evento.justificativa}</p>}
                      <small>{evento.executadoPor?.nome || 'Não informado'}{evento.ocorridoEm ? ` · ${formatarDataHora(evento.ocorridoEm)}` : ''}</small>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </Card>
      )}

      {activeTab === 'ficha-materna' && podeAcessarFichaMaterna && (
        <Card padding="lg">
          <div className="card-header-with-action">
            <div><h2 className="section-title">Ficha materna</h2><p className="section-subtitle">Informações declaradas e referências operacionais do caso.</p></div>
            <div className="card-header-actions">
              <Button variant="outline" size="sm" onClick={carregarFichaMaterna} disabled={carregandoFichaMaterna} aria-label="Atualizar ficha materna"><RefreshCw size={15} /></Button>
              {!carregandoFichaMaterna && fichaMaterna && <Button variant="primary" onClick={() => setModalFichaMaternaAberto(true)}>Editar ficha materna</Button>}
            </div>
          </div>

          {sucessoFichaMaterna && <AlertBox variant="success" role="status">{sucessoFichaMaterna}</AlertBox>}
          {erroFichaMaterna && <AlertBox variant="error" role="alert">{erroFichaMaterna} <Button variant="ghost" size="sm" onClick={carregarFichaMaterna}>Tentar novamente</Button></AlertBox>}

          {carregandoFichaMaterna ? <p className="empty-tab-state" role="status">Carregando ficha materna…</p> : !erroFichaMaterna && fichaMaterna && (
            <div className="ficha-materna-content">
              {fichaSemInformacoesAdicionais(fichaMaterna) && <p className="empty-tab-state">Nenhuma informação adicional registrada nesta ficha.</p>}
              <div className="ficha-materna-grid">
                <section className="ficha-materna-section">
                  <h3>Identificação e dados sociodemográficos</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Nome</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.nome)}</span></div>
                    <div className="info-field"><span className="info-label">Data de nascimento</span><span className="info-value">{formatarData(fichaMaterna.paciente?.dataNascimento)}</span></div>
                    <div className="info-field"><span className="info-label">Contato</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.contato)}</span></div>
                    <div className="info-field"><span className="info-label">Nome da mãe</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.nomeMae)}</span></div>
                    <div className="info-field"><span className="info-label">Raça/cor informada</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.racaCor)}</span></div>
                    <div className="info-field"><span className="info-label">Escolaridade</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.escolaridade)}</span></div>
                    <div className="info-field"><span className="info-label">Zona/localidade</span><span className="info-value">{valorFicha(fichaMaterna.paciente?.endereco?.zona)}</span></div>
                    <div className="info-field ficha-materna-field--wide"><span className="info-label">Endereço</span><span className="info-value">{[fichaMaterna.paciente?.endereco?.logradouro, fichaMaterna.paciente?.endereco?.numero, fichaMaterna.paciente?.endereco?.complemento, fichaMaterna.paciente?.endereco?.bairro].filter(Boolean).join(', ') || 'Não informado'}</span></div>
                  </div>
                </section>

                <section className="ficha-materna-section">
                  <h3>Informações de notificação</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Número</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.notificacao?.numero)}</span></div>
                    <div className="info-field"><span className="info-label">Data da notificação</span><span className="info-value">{formatarData(fichaMaterna.ficha?.notificacao?.dataNotificacao)}</span></div>
                    <div className="info-field"><span className="info-label">Data do diagnóstico informada</span><span className="info-value">{formatarData(fichaMaterna.ficha?.notificacao?.dataDiagnostico)}</span></div>
                    <div className="info-field"><span className="info-label">Unidade notificadora</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.notificacao?.unidadeNotificadoraNome)}</span></div>
                    <div className="info-field ficha-materna-field--wide"><span className="info-label">Equipe notificadora</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.notificacao?.equipeNotificadora)}</span></div>
                  </div>
                </section>

                <section className="ficha-materna-section">
                  <h3>Informações de pré-natal</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Pré-natal informado</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.preNatal?.realizouPreNatal)}</span></div>
                    <div className="info-field"><span className="info-label">Unidade de pré-natal</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.preNatal?.unidadePreNatalNome)}</span></div>
                    <div className="info-field"><span className="info-label">Equipe de pré-natal</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.preNatal?.equipePreNatal)}</span></div>
                    <div className="info-field"><span className="info-label">Idade gestacional informada</span><span className="info-value">{valorIdadeGestacionalFicha(fichaMaterna.ficha?.preNatal?.idadeGestacionalDiagnostico)}</span></div>
                  </div>
                </section>

                <section className="ficha-materna-section">
                  <h3>Diagnóstico</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Classificação registrada</span><span className="info-value">{rotuloFicha(fichaMaterna.ficha?.diagnostico?.classificacaoClinica, ROTULOS_CLASSIFICACAO_FICHA)}</span></div>
                    <div className="info-field"><span className="info-label">Resultado do teste treponêmico</span><span className="info-value">{rotuloFicha(fichaMaterna.ficha?.diagnostico?.testeTreponemico?.resultado, ROTULOS_RESULTADO_FICHA)}</span></div>
                    <div className="info-field"><span className="info-label">Tipo do teste treponêmico</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.diagnostico?.testeTreponemico?.tipo)}</span></div>
                    <div className="info-field"><span className="info-label">Data do teste treponêmico</span><span className="info-value">{formatarData(fichaMaterna.ficha?.diagnostico?.testeTreponemico?.data)}</span></div>
                    <div className="info-field"><span className="info-label">Resultado do teste não treponêmico</span><span className="info-value">{rotuloFicha(fichaMaterna.ficha?.diagnostico?.testeNaoTreponemico?.resultado, ROTULOS_RESULTADO_FICHA)}</span></div>
                    <div className="info-field"><span className="info-label">Titulação informada</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.diagnostico?.testeNaoTreponemico?.titulacao)}</span></div>
                    <div className="info-field"><span className="info-label">Data do teste não treponêmico</span><span className="info-value">{formatarData(fichaMaterna.ficha?.diagnostico?.testeNaoTreponemico?.data)}</span></div>
                  </div>
                </section>

                <section className="ficha-materna-section">
                  <h3>Parceiro</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Convocado</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.parceiro?.convocado)}</span></div>
                    <div className="info-field"><span className="info-label">Tratado</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.parceiro?.tratado)}</span></div>
                    <div className="info-field"><span className="info-label">Tratado concomitantemente</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.parceiro?.tratadoConcomitante)}</span></div>
                    <div className="info-field"><span className="info-label">Esquema registrado</span><span className="info-value">{rotuloFicha(fichaMaterna.ficha?.parceiro?.esquemaTratamento, ROTULOS_ESQUEMA_FICHA)}</span></div>
                    <div className="info-field ficha-materna-field--wide"><span className="info-label">Motivo informado para não tratar</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.parceiro?.motivoNaoTratar)}</span></div>
                  </div>
                </section>

                <section className="ficha-materna-section">
                  <h3>Tratamento operacional</h3>
                  <div className="info-two-col">
                    <div className="info-field"><span className="info-label">Esquema registrado</span><span className="info-value">{rotuloFicha(fichaMaterna.ficha?.tratamento?.esquemaPrescrito, ROTULOS_ESQUEMA_FICHA)}</span></div>
                    <div className="info-field"><span className="info-label">Medicamento informado</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.tratamento?.medicamento)}</span></div>
                    <div className="info-field"><span className="info-label">Justificativa de dose única informada</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.tratamento?.doseUnica?.justificativaLesao)}</span></div>
                    <div className="info-field"><span className="info-label">Tratamento reiniciado</span><span className="info-value">{valorBooleanoFicha(fichaMaterna.ficha?.tratamento?.reiniciado)}</span></div>
                    <div className="info-field ficha-materna-field--wide"><span className="info-label">Justificativa de reinício informada</span><span className="info-value">{valorFicha(fichaMaterna.ficha?.tratamento?.justificativaReinicio)}</span></div>
                  </div>
                </section>
              </div>

              <section className="ficha-materna-section ficha-materna-section--references">
                <h3>Módulos relacionados</h3>
                <p>Os registros são mantidos nos módulos próprios.</p>
                <div className="ficha-materna-references">
                  <Button variant="outline" size="sm" onClick={() => alterarAba('doses')}>Doses</Button>
                  <Button variant="outline" size="sm" onClick={() => alterarAba('seguimento')}>VDRL/seguimento</Button>
                  <Button variant="outline" size="sm" onClick={() => alterarAba('busca')}>Busca ativa</Button>
                  <Button variant="outline" size="sm" onClick={() => alterarAba('pos-parto')}>Pós-parto</Button>
                </div>
              </section>
            </div>
          )}
        </Card>
      )}

      {podeRegistrarDose && <ModalRegistrarDose isOpen={isModalDoseOpen} onClose={() => setIsModalDoseOpen(false)} onSalvarDose={handleSalvarDose} salvando={salvando} />}
      <ModalBuscaAtiva isOpen={isModalBuscaOpen} onClose={() => setIsModalBuscaOpen(false)} onSalvarBuscaAtiva={handleSalvarBuscaAtiva} salvando={salvando} />
      <ModalRegistrarSeguimento
        isOpen={isModalSeguimentoOpen}
        onClose={() => setIsModalSeguimentoOpen(false)}
        onSalvarSeguimento={handleSalvarSeguimento}
        numerosRegistrados={seguimentos.map((item) => Number(item.numero))}
        salvando={salvando}
      />
      <ModalRegistrarPosParto isOpen={modalRegistroPosPartoAberto} onClose={() => setModalRegistroPosPartoAberto(false)} onSalvar={handleRegistrarPosParto} salvando={salvandoPosParto} />
      {modalAlteracaoPosPartoAberto && (
        <ModalAlterarSituacaoPosParto
          isOpen
          onClose={() => setModalAlteracaoPosPartoAberto(false)}
          onSalvar={handleAlterarSituacaoPosParto}
          situacaoAtual={posParto.acompanhamento?.situacao}
          observacaoAtual={posParto.acompanhamento?.observacao || ''}
          salvando={salvandoPosParto}
        />
      )}
      {modalFichaMaternaAberto && fichaMaterna && (
        <ModalEditarFichaMaterna
          isOpen
          onClose={() => setModalFichaMaternaAberto(false)}
          onSalvar={handleSalvarFichaMaterna}
          dados={fichaMaterna}
          salvando={salvandoFichaMaterna}
        />
      )}
    </div>
  );
}
