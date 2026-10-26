import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import AlertBox from '../../components/common/AlertBox';
import ModalRegistrarDose from '../../components/casos/ModalRegistrarDose';
import ModalBuscaAtiva from '../../components/casos/ModalBuscaAtiva';
import { initialCasoData } from '../../data/mockCaso';
import { useAuth } from '../../context/AuthContext';
import {
  getCaso,
  listarDoses,
  registrarDose,
  registrarBuscaAtiva,
  salvarSeguimento,
} from '../../services/casos';
import {
  FileText,
  Activity,
  HeartHandshake,
  Clock,
  History,
  AlertTriangle,
  FlaskConical,
  Save,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import './CasoDetalhes.css';

const SITUACAO_DOSE_LABEL = {
  PREVISTA: 'Prevista',
  APLICADA: 'Aplicada',
  INTERROMPIDA: 'Interrompida',
};

const ORIGEM_DOSE_LABEL = {
  ATENDIMENTO_UNIDADE: 'Atendimento na unidade',
  PEC: 'PEC',
  PLANILHA_VIEP: 'Planilha VIEP',
  OUTRA_FONTE: 'Outra fonte',
};

function formatarDataDose(data) {
  if (!data) return '—';
  if (data instanceof Date && !Number.isNaN(data.getTime())) {
    return `${String(data.getUTCDate()).padStart(2, '0')}/${String(data.getUTCMonth() + 1).padStart(2, '0')}/${data.getUTCFullYear()}`;
  }
  if (typeof data !== 'string') return '—';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(data)) return data;
  const iso = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : data;
}

function formatarDataHoraDose(data) {
  if (!data) return '—';
  const date = new Date(data);
  if (Number.isNaN(date.getTime())) return formatarDataDose(data);
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function obterDataOperacional(dose) {
  const campos = [
    ['dataPrevista', 'Data prevista'],
    ['dataAplicada', 'Data da aplicação'],
    ['dataInterrupcao', 'Data da interrupção'],
  ];
  const campo = campos.find(([nome]) => dose[nome]);
  return campo
    ? { label: campo[1], valor: formatarDataDose(dose[campo[0]]) }
    : { label: 'Data do evento', valor: '—' };
}

export default function CasoDetalhes() {
  const { id } = useParams();
  const codigoCaso = id ? id.toUpperCase() : 'VS-0251';
  const { usuario } = useAuth();

  const [caso, setCaso] = useState(initialCasoData);
  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(null);
  const [doses, setDoses] = useState([]);
  const [loadingDoses, setLoadingDoses] = useState(true);
  const [erroDoses, setErroDoses] = useState(null);
  const [erroOperacao, setErroOperacao] = useState(null);
  const [sucessoDose, setSucessoDose] = useState(null);
  const [sucessoBusca, setSucessoBusca] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const [activeTab, setActiveTab] = useState('tratamento');
  const [isModalDoseOpen, setIsModalDoseOpen] = useState(false);
  const [isModalBuscaOpen, setIsModalBuscaOpen] = useState(false);
  const [seguimentoForm, setSeguimentoForm] = useState(initialCasoData.seguimento);
  const [feedbackSeguimento, setFeedbackSeguimento] = useState(false);

  const carregarDoses = useCallback(async () => {
    setLoadingDoses(true);
    setErroDoses(null);
    try {
      setDoses(await listarDoses(codigoCaso));
    } catch (err) {
      console.error('Erro ao carregar histórico de doses:', err);
      setErroDoses(err.message || 'Não foi possível carregar o histórico de doses.');
    } finally {
      setLoadingDoses(false);
    }
  }, [codigoCaso]);

  const carregarCaso = useCallback(async () => {
    setLoading(true);
    setErroCarregamento(null);
    try {
      const data = await getCaso(codigoCaso);
      setCaso(data);
      if (data.seguimento) {
        setSeguimentoForm(data.seguimento);
      }
    } catch (err) {
      console.warn('Não foi possível obter dados da API, utilizando mock como fallback:', err.message);
      setErroCarregamento(err.message || 'Falha na conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  }, [codigoCaso]);

  useEffect(() => {
    carregarCaso();
    carregarDoses();
  }, [carregarCaso, carregarDoses]);

  const tabs = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'tratamento', label: 'Tratamento' },
    { id: 'seguimento', label: 'Seguimento' },
    { id: 'exames', label: 'Exames' },
    { id: 'parceria', label: 'Parceria' },
    { id: 'pendencias', label: 'Pendências e busca ativa' },
    { id: 'desfecho', label: 'Desfecho e RN' },
    { id: 'historico', label: 'Histórico' },
  ];

  // Handlers para o Seguimento (VDRL mensal e Classificação do Tratamento)
  function handleVdrlChange(index, campo, valor) {
    setSeguimentoForm((prev) => {
      const novosVdrls = prev.vdrlMensal.map((v, i) => {
        if (i === index) {
          const atualizado = { ...v, [campo]: valor };
          const temData = (campo === 'data' ? valor : atualizado.data).trim() !== '';
          const temTitulacao = (campo === 'titulacao' ? valor : atualizado.titulacao).trim() !== '';
          atualizado.status = temData && temTitulacao ? 'Realizado' : 'Pendente';
          return atualizado;
        }
        return v;
      });
      return { ...prev, vdrlMensal: novosVdrls };
    });
  }

  function handleClassificacaoChange(classificacao) {
    setSeguimentoForm((prev) => ({
      ...prev,
      classificacaoTratamento: classificacao,
    }));
  }

  async function handleSalvarSeguimento(e) {
    if (e) e.preventDefault();
    setSalvando(true);
    setErroOperacao(null);
    try {
      const casoAtualizado = await salvarSeguimento(codigoCaso, {
        classificacaoTratamento: seguimentoForm.classificacaoTratamento,
        vdrlMensal: seguimentoForm.vdrlMensal,
      });
      setCaso(casoAtualizado);
      if (casoAtualizado.seguimento) {
        setSeguimentoForm(casoAtualizado.seguimento);
      }
      setFeedbackSeguimento(true);
      setTimeout(() => {
        setFeedbackSeguimento(false);
      }, 4000);
    } catch (err) {
      console.error('Erro ao salvar seguimento:', err);
      // Fallback local caso backend esteja offline
      setCaso((prev) => ({
        ...prev,
        seguimento: seguimentoForm,
      }));
      setErroOperacao(`Aviso: salvo apenas em memória (${err.message}).`);
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvarDose(payload) {
    setSalvando(true);
    setErroOperacao(null);
    setSucessoDose(null);
    setSucessoBusca(null);
    try {
      const casoAtualizado = await registrarDose(codigoCaso, payload);
      setCaso(casoAtualizado);
      if (Array.isArray(casoAtualizado.tratamento?.doses)) {
        setDoses(casoAtualizado.tratamento.doses);
      }
      setSucessoDose('Evento de dose registrado com sucesso.');
      await carregarDoses();
      return true;
    } catch (err) {
      console.error('Erro ao salvar dose na API:', err);
      setErroOperacao(`Não foi possível registrar o evento de dose: ${err.message}`);
      return false;
    } finally {
      setSalvando(false);
    }
  }

  // Handler para salvar tentativa de busca ativa via Pop-up Modal e API
  async function handleSalvarBuscaAtiva({ data, tipo, profissional, resultado, necessidadeContinuar }) {
    setSalvando(true);
    setErroOperacao(null);
    setSucessoBusca(null);
    try {
      const casoAtualizado = await registrarBuscaAtiva(codigoCaso, {
        data,
        tipo,
        profissional,
        resultado,
        necessidadeContinuar,
      });
      setCaso(casoAtualizado);
      if (casoAtualizado.seguimento) {
        setSeguimentoForm(casoAtualizado.seguimento);
      }
      setSucessoBusca('Tentativa de busca ativa registrada com sucesso.');
    } catch (err) {
      console.error('Erro ao salvar busca ativa na API:', err);
      // Fallback local
      setCaso((prev) => ({
        ...prev,
        buscaAtiva: {
          ...prev.buscaAtiva,
          necessidadeBuscaAtiva: necessidadeContinuar,
          historicoContatos: [
            {
              id: Date.now(),
              data,
              tipo,
              profissional,
              resultado,
            },
            ...prev.buscaAtiva.historicoContatos,
          ],
        },
      }));
      setErroOperacao(`Aviso: busca ativa salva apenas em memória (${err.message}).`);
    } finally {
      setSalvando(false);
    }
  }

  const pendenciasAtivasCount = caso?.buscaAtiva?.necessidadeBuscaAtiva === 'SIM' ? 1 : 0;

  if (loading) {
    return (
      <div className="caso-state-box" role="status" aria-live="polite">
        <Activity size={36} color="var(--color-primary-pink)" />
        <p className="caso-state-box__text">Carregando dados do caso {codigoCaso}...</p>
      </div>
    );
  }

  return (
    <div className="caso-detalhes">
      {/* Cabeçalho do Caso */}
      <header className="caso-header">
        <span className="caso-header__code">CASO {caso.codigo}</span>
        <h1 className="caso-header__title">{caso.paciente.nome}</h1>
        <p className="caso-header__subtitle">
          {caso.paciente.statusAcompanhamento} · {caso.paciente.semanasGestacionais} semanas gestacionais
        </p>
      </header>

      {erroOperacao && (
        <AlertBox variant="warning" className="caso-global-error" role="alert">
          {erroOperacao}
        </AlertBox>
      )}
      {sucessoBusca && (
        <div className="dose-success-message" role="status">
          <CheckCircle2 size={18} />
          {sucessoBusca}
        </div>
      )}
      {erroCarregamento && (
        <AlertBox variant="warning" className="caso-global-error" role="alert">
          <p>Não foi possível carregar os dados atuais do caso. Os dados de demonstração estão sendo exibidos: {erroCarregamento}</p>
          <Button variant="outline" size="sm" onClick={carregarCaso}>Tentar novamente</Button>
        </AlertBox>
      )}

      {/* Cards de Resumo Superior com os requisitos clínicos */}
      <section className="caso-summary-grid">
        <Card className="summary-card">
          <div className="summary-card__item">
            <span className="summary-card__label">Documento</span>
            <span className="summary-card__value">{caso.paciente.cpf}</span>
          </div>
          <div className="summary-card__item">
            <span className="summary-card__label">Contato</span>
            <span className="summary-card__value">{caso.paciente.contato}</span>
          </div>
          <div className="summary-card__item">
            <span className="summary-card__label">Realizou Pré-natal</span>
            <span className="summary-card__value">{caso.preNatal.realizouPreNatal}</span>
          </div>
        </Card>

        <Card className="summary-card">
          <div className="summary-card__item">
            <span className="summary-card__label">Unidade / Equipe</span>
            <span className="summary-card__value">{caso.preNatal.unidadeEquipe}</span>
          </div>
          <div className="summary-card__item">
            <span className="summary-card__label">Classificação clínica</span>
            <span className="summary-card__value">Sífilis {caso.diagnostico.classificacaoClinica.toLowerCase()}</span>
          </div>
          <div className="summary-card__item">
            <span className="summary-card__label">Idade Gestacional no Diagnóstico</span>
            <span className="summary-card__value">{caso.preNatal.idadeGestacionalDiagnostico}</span>
          </div>
        </Card>

        <Card className="summary-card summary-card--badges">
          <div className="summary-badges-wrapper">
            <Badge variant="success">Acompanhamento</Badge>
            {pendenciasAtivasCount > 0 ? (
              <Badge variant="warning">{pendenciasAtivasCount} pendência ativa</Badge>
            ) : (
              <Badge variant="success">Sem pendências ativas</Badge>
            )}
            <Badge variant="neutral">Esquema: {caso.tratamento.esquemaPrescrito}</Badge>
            <Badge
              variant={
                caso.seguimento?.classificacaoTratamento === 'ADEQUADO'
                  ? 'success'
                  : caso.seguimento?.classificacaoTratamento === 'INADEQUADO'
                  ? 'warning'
                  : 'neutral'
              }
            >
              Tratamento: {caso.seguimento?.classificacaoTratamento || 'Não classificado'}
            </Badge>
          </div>
        </Card>
      </section>

      {/* Barra de Abas */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* ============================================================== */}
      {/* ABA: TRATAMENTO (Tela principal do Figma com pop-up de registro)*/}
      {/* ============================================================== */}
      {activeTab === 'tratamento' && (
        <div className="caso-content-grid">
          {/* Card Principal: Tratamento Materno */}
          <Card className="tratamento-card" padding="lg">
            <div className="tratamento-card__header">
              <div>
                <div className="tratamento-card__title-row">
                  <h2 className="tratamento-card__title">Tratamento materno</h2>
                  <span className="badge-tag">{caso.tratamento.esquemaPrescrito}</span>
                </div>
                <p className="tratamento-card__subtitle">{caso.tratamento.medicamento}</p>
              </div>

              {['ADMINISTRADOR', 'VIGILANCIA_EPIDEMIOLOGICA'].includes(usuario?.perfil) && (
                <Button
                  variant="primary"
                  onClick={() => {
                    setErroOperacao(null);
                    setSucessoDose(null);
                    setIsModalDoseOpen(true);
                  }}
                >
                  Registrar dose
                </Button>
              )}
            </div>

            {/* Informações detalhadas do esquema prescrito */}
            <div className="tratamento-requisitos-bar">
              <div className="req-item">
                <span className="req-label">Esquema prescrito:</span>
                <span className="req-value">{caso.tratamento.esquemaPrescrito}</span>
              </div>
              <div className="req-item">
                <span className="req-label">Tratamento reiniciado?</span>
                <span className={`req-value ${caso.tratamento.reiniciado === 'SIM' ? 'req-value--alert' : ''}`}>
                  {caso.tratamento.reiniciado}
                </span>
              </div>
              {caso.tratamento.esquemaPrescrito === 'DOSE ÚNICA' && (
                <div className="req-item">
                  <span className="req-label">Viu lesão de sífilis primária/secundária?</span>
                  <span className="req-value">{caso.tratamento.doseUnica.justificativaLesao}</span>
                </div>
              )}
            </div>

            <section className="doses-history" aria-labelledby="doses-history-title">
              <div className="doses-history__header">
                <div>
                  <h3 id="doses-history-title" className="doses-history__title">Histórico operacional de doses</h3>
                  <p className="doses-history__subtitle">Registros apresentados conforme retornados pela API.</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={carregarDoses}
                  disabled={loadingDoses}
                  aria-label="Atualizar histórico de doses"
                >
                  <RefreshCw size={15} className={loadingDoses ? 'dose-refresh--loading' : ''} />
                  Atualizar
                </Button>
              </div>

              {sucessoDose && (
                <div className="dose-success-message" role="status">
                  <CheckCircle2 size={18} />
                  {sucessoDose}
                </div>
              )}

              {loadingDoses ? (
                <div className="dose-list-state" role="status">
                  <Activity size={22} />
                  Carregando histórico de doses...
                </div>
              ) : erroDoses ? (
                <div className="dose-list-error">
                  <AlertBox variant="warning" role="alert">
                    Não foi possível carregar o histórico de doses: {erroDoses}
                  </AlertBox>
                  <Button variant="outline" size="sm" onClick={carregarDoses}>
                    Tentar novamente
                  </Button>
                </div>
              ) : doses.length === 0 ? (
                <div className="dose-list-state dose-list-state--empty">
                  Nenhum evento de dose registrado.
                </div>
              ) : (
                <div className="dose-event-list">
                  {doses.map((dose) => {
                    const dataOperacional = obterDataOperacional(dose);
                    const situacao = dose.situacao;
                    const variant = situacao === 'APLICADA'
                      ? 'success'
                      : situacao === 'INTERROMPIDA'
                      ? 'warning'
                      : 'neutral';
                    return (
                      <article className="dose-event" key={dose.id}>
                        <div className="dose-event__header">
                          <span className="dose-event__id">Evento #{dose.id}</span>
                          <Badge variant={variant}>
                            {SITUACAO_DOSE_LABEL[situacao] || situacao || 'Situação não informada'}
                          </Badge>
                        </div>
                        <dl className="dose-event__details">
                          <div>
                            <dt>{dataOperacional.label}</dt>
                            <dd>{dataOperacional.valor}</dd>
                          </div>
                          <div>
                            <dt>Origem da informação</dt>
                            <dd>{ORIGEM_DOSE_LABEL[dose.origemInformacao] || dose.origemInformacao || '—'}</dd>
                          </div>
                          <div>
                            <dt>Registrado em</dt>
                            <dd>{formatarDataHoraDose(dose.criadoEm)}</dd>
                          </div>
                        </dl>
                        {dose.observacao && (
                          <p className="dose-event__observation">{dose.observacao}</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {caso.tratamento.reiniciado === 'SIM' && caso.tratamento.justificativaReinicio && (
              <div className="reinicio-aviso-box">
                <AlertTriangle size={18} className="reinicio-icon" />
                <div>
                  <strong>Esquema reiniciado:</strong> {caso.tratamento.justificativaReinicio}
                </div>
              </div>
            )}
          </Card>

          {/* Card Lateral: Pendência Ativa & Busca Ativa */}
          <aside className="pendencia-sidebar">
            <Card className="pendencia-card" padding="md">
              <h3 className="pendencia-card__title">Pendência ativa</h3>

              <div className="pendencia-card__badge-wrapper">
                <Badge variant={pendenciasAtivasCount > 0 ? 'warning' : 'success'}>
                  {caso.buscaAtiva.prazoPendencia}
                </Badge>
              </div>

              <p className="pendencia-card__description">
                {caso.buscaAtiva.pendenciaDescricao}
              </p>

              <div className="pendencia-meta-box">
                <span className="meta-label">Necessidade de busca ativa:</span>
                <span className="meta-value">{caso.buscaAtiva.necessidadeBuscaAtiva}</span>
              </div>

              <div className="pendencia-card__actions">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => setIsModalBuscaOpen(true)}
                >
                  Registrar busca ativa
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setActiveTab('pendencias')}
                >
                  Ver histórico
                </Button>
              </div>
            </Card>
          </aside>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA: RESUMO (Todos os requisitos cadastrais consolidados)      */}
      {/* ============================================================== */}
      {activeTab === 'resumo' && (
        <div className="tab-pane">
          <div className="resumo-grid">
            <Card padding="lg">
              <h3 className="section-title">
                <FileText size={18} /> Dados do Pré-Natal e Diagnóstico
              </h3>
              <div className="info-two-col">
                <div className="info-field">
                  <span className="info-label">Realizou Pré-natal</span>
                  <span className="info-value">{caso.preNatal.realizouPreNatal}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Unidade / Equipe de Saúde do Pré-natal</span>
                  <span className="info-value">{caso.preNatal.unidadeEquipe}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Idade Gestacional no Diagnóstico</span>
                  <span className="info-value">{caso.preNatal.idadeGestacionalDiagnostico}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Classificação Clínica da Sífilis</span>
                  <span className="info-value">{caso.diagnostico.classificacaoClinica}</span>
                </div>
              </div>
            </Card>

            <Card padding="lg">
              <h3 className="section-title">
                <Activity size={18} /> Resumo dos Exames Laboratoriais
              </h3>
              <div className="info-two-col">
                <div className="info-field">
                  <span className="info-label">Resultado Teste Treponêmico</span>
                  <span className="info-value">
                    <Badge variant="success">{caso.diagnostico.testeTreponemico.resultado}</Badge>
                  </span>
                </div>
                <div className="info-field">
                  <span className="info-label">Resultado Teste Não Treponêmico</span>
                  <span className="info-value">
                    <Badge variant="warning">{caso.diagnostico.testeNaoTreponemico.resultado}</Badge>
                  </span>
                </div>
                <div className="info-field">
                  <span className="info-label">Titulação Teste Não Treponêmico</span>
                  <span className="info-value info-value--highlight">
                    {caso.diagnostico.testeNaoTreponemico.titulacao}
                  </span>
                </div>
                <div className="info-field">
                  <span className="info-label">Data do Teste Não Treponêmico</span>
                  <span className="info-value">{caso.diagnostico.testeNaoTreponemico.data}</span>
                </div>
              </div>
            </Card>

            <Card padding="lg">
              <h3 className="section-title">
                <HeartHandshake size={18} /> Manejo da Parceria Sexual
              </h3>
              <div className="info-two-col">
                <div className="info-field">
                  <span className="info-label">Parceiro Convocado?</span>
                  <span className="info-value">{caso.parceiro.convocado}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Parceiro Tratado?</span>
                  <span className="info-value">{caso.parceiro.tratado}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Tratado Concomitante à Gestante?</span>
                  <span className="info-value">{caso.parceiro.tratadoConcomitante}</span>
                </div>
                <div className="info-field">
                  <span className="info-label">Tratamento do Parceiro</span>
                  <span className="info-value">{caso.parceiro.esquemaTratamento || 'Não iniciado'}</span>
                </div>
              </div>
            </Card>

            <Card padding="lg">
              <h3 className="section-title">
                <Clock size={18} /> Vigilância e Busca Ativa
              </h3>
              <div className="info-two-col">
                <div className="info-field">
                  <span className="info-label">Necessidade de Busca Ativa</span>
                  <span className="info-value">
                    <Badge variant={caso.buscaAtiva.necessidadeBuscaAtiva === 'SIM' ? 'warning' : 'success'}>
                      {caso.buscaAtiva.necessidadeBuscaAtiva}
                    </Badge>
                  </span>
                </div>
                <div className="info-field">
                  <span className="info-label">Tratamento da Gestante Reiniciado?</span>
                  <span className="info-value">{caso.tratamento.reiniciado}</span>
                </div>
                <div className="info-field" style={{ gridColumn: 'span 2' }}>
                  <span className="info-label">Último Contato Realizado</span>
                  <span className="info-value">
                    {caso.buscaAtiva.historicoContatos[0]?.data} - {caso.buscaAtiva.historicoContatos[0]?.resultado}
                  </span>
                </div>
              </div>
            </Card>

            <Card padding="lg">
              <div className="card-header-with-action">
                <h3 className="section-title">
                  <FlaskConical size={18} /> Seguimento e Controle de Cura (VDRL)
                </h3>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('seguimento')}>
                  Abrir Seguimento →
                </Button>
              </div>
              <div className="info-two-col">
                <div className="info-field">
                  <span className="info-label">Classificação do Tratamento</span>
                  <span className="info-value">
                    <Badge
                      variant={
                        caso.seguimento?.classificacaoTratamento === 'ADEQUADO'
                          ? 'success'
                          : caso.seguimento?.classificacaoTratamento === 'INADEQUADO'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {caso.seguimento?.classificacaoTratamento || 'Não classificado'}
                    </Badge>
                  </span>
                </div>
                <div className="info-field">
                  <span className="info-label">Controles Realizados</span>
                  <span className="info-value">
                    {caso.seguimento?.vdrlMensal?.filter((v) => v.status === 'Realizado').length || 0} de 5 VDRLs
                  </span>
                </div>
                <div className="info-field" style={{ gridColumn: 'span 2' }}>
                  <span className="info-label">Último VDRL de Controle</span>
                  <span className="info-value">
                    {(() => {
                      const realizados = (caso.seguimento?.vdrlMensal || []).filter((v) => v.status === 'Realizado');
                      if (realizados.length > 0) {
                        const ult = realizados[realizados.length - 1];
                        return `${ult.rotulo}: ${ult.titulacao} (${ult.data})`;
                      }
                      return 'Nenhum controle mensal registrado até o momento';
                    })()}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA: SEGUIMENTO (VDRL mensal de controle e Classificação)     */}
      {/* ============================================================== */}
      {activeTab === 'seguimento' && (
        <div className="tab-pane">
          {feedbackSeguimento && (
            <AlertBox variant="success" className="seguimento-success-alert" role="status">
              Dados do seguimento e classificação do tratamento salvos com sucesso!
            </AlertBox>
          )}

          {/* Card 1: Classificação do Tratamento informada pelo usuário */}
          <Card padding="lg">
            <div className="card-header-block">
              <h3 className="section-title">
                <CheckCircle2 size={20} /> Classificação do Tratamento Materno
              </h3>
              <p className="section-subtitle">
                Informe a classificação do tratamento da gestante conforme critérios do Ministério da Saúde:
              </p>
            </div>

            <div className="classificacao-options-grid">
              {[
                {
                  id: 'ADEQUADO',
                  label: 'ADEQUADO',
                  badgeVariant: 'success',
                  desc: 'Completo com Penicilina Benzatina na dosagem correta para a fase clínica, finalizado pelo menos 30 dias antes do parto e respeitando os intervalos recomendados (7 a 9 dias).',
                },
                {
                  id: 'INADEQUADO',
                  label: 'INADEQUADO',
                  badgeVariant: 'warning',
                  desc: 'Tratamento com outro antibiótico, doses incompletas, intervalo extrapolado sem reinício, ou iniciado há menos de 30 dias do parto.',
                },
                {
                  id: 'NÃO REALIZADO',
                  label: 'NÃO REALIZADO',
                  badgeVariant: 'neutral',
                  desc: 'Gestante não realizou tratamento medicamentoso para a infecção por sífilis.',
                },
              ].map((opt) => {
                const isSelected = seguimentoForm.classificacaoTratamento === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`classificacao-option-card ${
                      isSelected ? 'classificacao-option-card--selected' : ''
                    }`}
                    onClick={() => handleClassificacaoChange(opt.id)}
                  >
                    <div className="classificacao-option-header">
                      <Badge variant={opt.badgeVariant}>{opt.label}</Badge>
                      {isSelected && <span className="option-check-indicator">✓ Selecionado</span>}
                    </div>
                    <p className="classificacao-option-desc">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Card 2: Lançamento de VDRL Mensal de Controle na Gestação */}
          <Card padding="lg">
            <div className="card-header-block">
              <div className="seguimento-title-wrapper">
                <h3 className="section-title">
                  <FlaskConical size={20} /> Seguimento: VDRL Mensal de Controle na Gestação
                </h3>
                <span className="vdrl-referencia-pill">
                  Diagnóstico inicial: {caso.diagnostico.testeNaoTreponemico.titulacao} ({caso.diagnostico.testeNaoTreponemico.data})
                </span>
              </div>
              <p className="section-subtitle">
                Lance os testes não treponêmicos (VDRL/RPR) mensais para avaliar o controle de cura e a queda da titulação até o parto.
              </p>
            </div>

            <form onSubmit={handleSalvarSeguimento} className="vdrl-form">
              <div className="vdrl-table-container">
                <table className="vdrl-table">
                  <thead>
                    <tr>
                      <th style={{ width: '130px' }}>Exame</th>
                      <th style={{ width: '220px' }}>Data do Teste</th>
                      <th>Titulação</th>
                      <th style={{ width: '130px', textAlign: 'right' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seguimentoForm.vdrlMensal.map((item, index) => (
                      <tr key={item.id} className="vdrl-table-row">
                        <td className="vdrl-col-rotulo">
                          <span className="vdrl-rotulo-badge">{item.rotulo}</span>
                        </td>
                        <td className="vdrl-col-data">
                          <input
                            type="text"
                            placeholder="DD/MM/AAAA"
                            className="form-input vdrl-input-date"
                            value={item.data}
                            onChange={(e) => handleVdrlChange(index, 'data', e.target.value)}
                          />
                        </td>
                        <td className="vdrl-col-titulacao">
                          <input
                            type="text"
                            placeholder="Ex: 1:16 ou Não reagente"
                            list={`titulacao-options-${index}`}
                            className="form-input vdrl-input-titulacao"
                            value={item.titulacao}
                            onChange={(e) => handleVdrlChange(index, 'titulacao', e.target.value)}
                          />
                          <datalist id={`titulacao-options-${index}`}>
                            <option value="Não reagente" />
                            <option value="1:1" />
                            <option value="1:2" />
                            <option value="1:4" />
                            <option value="1:8" />
                            <option value="1:16" />
                            <option value="1:32" />
                            <option value="1:64" />
                            <option value="1:128" />
                          </datalist>
                        </td>
                        <td className="vdrl-col-status">
                          <Badge variant={item.status === 'Realizado' ? 'success' : 'neutral'}>
                            {item.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <AlertBox variant="info" className="vdrl-alert-info">
                Critério de resposta imunológica adequada: queda de no mínimo 2 diluições na titulação em até 3 meses após o término do tratamento (ex: de 1:32 para 1:8).
              </AlertBox>

              <div className="seguimento-actions-bar">
                <Button variant="primary" type="submit">
                  <Save size={16} /> Salvar dados do seguimento
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA: EXAMES (Testes treponêmicos e não treponêmicos)          */}
      {/* ============================================================== */}
      {activeTab === 'exames' && (
        <div className="tab-pane">
          <div className="exames-grid">
            <Card padding="lg" className="exame-card">
              <div className="exame-card__header">
                <h3 className="exame-title">Teste Treponêmico</h3>
                <Badge variant="success">{caso.diagnostico.testeTreponemico.resultado}</Badge>
              </div>
              <p className="exame-subtitle">{caso.diagnostico.testeTreponemico.tipo}</p>
              
              <div className="exame-details">
                <div className="exame-row">
                  <span className="exame-label">Resultado:</span>
                  <span className="exame-val">{caso.diagnostico.testeTreponemico.resultado}</span>
                </div>
                <div className="exame-row">
                  <span className="exame-label">Data de Realização:</span>
                  <span className="exame-val">{caso.diagnostico.testeTreponemico.data}</span>
                </div>
                <div className="exame-row">
                  <span className="exame-label">Opções do Protocolo:</span>
                  <span className="exame-val text-muted">REAGENTE, NÃO REAGENTE, NÃO REALIZADO</span>
                </div>
              </div>
            </Card>

            <Card padding="lg" className="exame-card">
              <div className="exame-card__header">
                <h3 className="exame-title">Teste Não Treponêmico (VDRL / RPR)</h3>
                <Badge variant="warning">{caso.diagnostico.testeNaoTreponemico.resultado}</Badge>
              </div>
              <p className="exame-subtitle">Exame quantitativo de controle de cura</p>
              
              <div className="exame-details">
                <div className="exame-row">
                  <span className="exame-label">Resultado:</span>
                  <span className="exame-val">{caso.diagnostico.testeNaoTreponemico.resultado}</span>
                </div>
                <div className="exame-row">
                  <span className="exame-label">Titulação:</span>
                  <span className="exame-val exame-val--titulacao">{caso.diagnostico.testeNaoTreponemico.titulacao}</span>
                </div>
                <div className="exame-row">
                  <span className="exame-label">Data do Teste:</span>
                  <span className="exame-val">{caso.diagnostico.testeNaoTreponemico.data}</span>
                </div>
              </div>

              <AlertBox variant="info" className="exame-alert">
                <div className="alert-content-row">
                  <span>Para seguimento da gestante, o teste não treponêmico deve ser repetido mensalmente até o parto.</span>
                  <button
                    type="button"
                    className="alert-link-btn"
                    onClick={() => setActiveTab('seguimento')}
                  >
                    Lançar controles na aba Seguimento →
                  </button>
                </div>
              </AlertBox>
            </Card>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA: PARCERIA (Manejo, Tratamento e Motivo de não tratamento)  */}
      {/* ============================================================== */}
      {activeTab === 'parceria' && (
        <div className="tab-pane">
          <Card padding="lg" className="parceria-card">
            <h3 className="section-title">
              <HeartHandshake size={20} /> Acompanhamento e Tratamento do Parceiro Sexual
            </h3>
            <p className="parceria-description">
              O tratamento adequado da parceria sexual é critério imprescindível para prevenir a reinfecção da gestante.
            </p>

            <div className="parceria-grid">
              <div className="parceria-item">
                <span className="parceria-label">Parceiro convocado?</span>
                <span className="parceria-value">
                  <Badge variant={caso.parceiro.convocado === 'SIM' ? 'success' : 'neutral'}>
                    {caso.parceiro.convocado}
                  </Badge>
                </span>
              </div>

              <div className="parceria-item">
                <span className="parceria-label">Parceiro tratado?</span>
                <span className="parceria-value">
                  <Badge variant={caso.parceiro.tratado === 'SIM' ? 'success' : 'warning'}>
                    {caso.parceiro.tratado}
                  </Badge>
                </span>
              </div>

              <div className="parceria-item">
                <span className="parceria-label">Parceiro tratado concomitante à gestante?</span>
                <span className="parceria-value">{caso.parceiro.tratadoConcomitante}</span>
              </div>

              <div className="parceria-item">
                <span className="parceria-label">Tratamento do parceiro</span>
                <span className="parceria-value">{caso.parceiro.esquemaTratamento || 'Não aplicado (Dose única ou 03 doses)'}</span>
              </div>
            </div>

            {caso.parceiro.tratado === 'NÃO' && (
              <div className="motivo-nao-tratar-box">
                <span className="motivo-title">Motivo de não tratar o parceiro:</span>
                <p className="motivo-text">{caso.parceiro.motivoNaoTratar}</p>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA: PENDÊNCIAS E BUSCA ATIVA                                  */}
      {/* ============================================================== */}
      {activeTab === 'pendencias' && (
        <div className="tab-pane">
          <div className="pendencias-layout">
            <Card padding="lg">
              <div className="pendencias-header">
                <div>
                  <h3 className="section-title">
                    <Clock size={18} /> Registro e Histórico de Busca Ativa
                  </h3>
                  <p className="section-subtitle">
                    Necessidade de busca ativa da gestante:{' '}
                    <strong>{caso.buscaAtiva.necessidadeBuscaAtiva}</strong>
                  </p>
                </div>
                <Button variant="primary" onClick={() => setIsModalBuscaOpen(true)}>
                  Nova ação de busca
                </Button>
              </div>

              <div className="timeline-list">
                {caso.buscaAtiva.historicoContatos.map((contato) => (
                  <div key={contato.id} className="timeline-item">
                    <div className="timeline-marker" />
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="timeline-type">{contato.tipo}</span>
                        <span className="timeline-date">{contato.data}</span>
                      </div>
                      <p className="timeline-desc">{contato.resultado}</p>
                      <span className="timeline-resp">Responsável: {contato.profissional}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABAS ADICIONAIS: HISTÓRICO & DESFECHO RN                       */}
      {/* ============================================================== */}
      {(activeTab === 'desfecho' || activeTab === 'historico') && (
        <Card padding="lg">
          <div className="empty-tab-state">
            <History size={32} color="var(--color-primary-pink)" />
            <h3>Aba em monitoramento</h3>
            <p>Os registros detalhados de desfecho e histórico do caso VS-0251 estão sincronizados com a vigilância.</p>
          </div>
        </Card>
      )}

      {/* ============================================================== */}
      {/* POP-UPS / MODAIS                                               */}
      {/* ============================================================== */}
      <ModalRegistrarDose
        isOpen={isModalDoseOpen}
        onClose={() => setIsModalDoseOpen(false)}
        onSalvarDose={handleSalvarDose}
        salvando={salvando}
      />

      <ModalBuscaAtiva
        isOpen={isModalBuscaOpen}
        onClose={() => setIsModalBuscaOpen(false)}
        onSalvarBuscaAtiva={handleSalvarBuscaAtiva}
      />
    </div>
  );
}
