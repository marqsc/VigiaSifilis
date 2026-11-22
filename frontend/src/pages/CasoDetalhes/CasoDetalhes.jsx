import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import AlertBox from '../../components/common/AlertBox';
import ModalRegistrarDose from '../../components/casos/ModalRegistrarDose';
import ModalBuscaAtiva from '../../components/casos/ModalBuscaAtiva';
import PendenciasDoCaso from '../../components/pendencias/PendenciasDoCaso';
import { useAuth } from '../../context/AuthContext';
import { PERFIS } from '../../utils/perfis';
import {
  getCaso,
  listarDoses,
  registrarDose,
  registrarBuscaAtiva,
  salvarSeguimento,
} from '../../services/casos';
import { RefreshCw, Save } from 'lucide-react';
import './CasoDetalhes.css';

const emptySeguimento = {
  classificacaoTratamento: '',
  numero: '',
  data: '',
  titulacao: '',
};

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

export default function CasoDetalhes() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const codigoCaso = id ? id.toUpperCase() : '';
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
  const [seguimentoForm, setSeguimentoForm] = useState(emptySeguimento);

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

  async function handleSalvarSeguimento(event) {
    event.preventDefault();
    setSalvando(true);
    setErroOperacao('');
    setSucessoSeguimento('');

    const vdrlMensal = seguimentoForm.numero && seguimentoForm.data && seguimentoForm.titulacao
      ? [{
        numero: Number(seguimentoForm.numero),
        data: seguimentoForm.data,
        titulacao: seguimentoForm.titulacao,
      }]
      : [];

    try {
      const casoAtualizado = await salvarSeguimento(codigoCaso, {
        ...(seguimentoForm.classificacaoTratamento
          ? { classificacaoTratamento: seguimentoForm.classificacaoTratamento }
          : {}),
        vdrlMensal,
      });
      setCaso(casoAtualizado);
      setSeguimentoForm(emptySeguimento);
      setSucessoSeguimento('Dados de seguimento salvos com sucesso.');
    } catch {
      setErroOperacao('Não foi possível salvar o seguimento. Nenhuma alteração foi salva.');
    } finally {
      setSalvando(false);
    }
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
    { id: 'seguimento', label: 'Seguimento' },
    { id: 'pendencias', label: 'Pendências' },
  ];

  return (
    <div className="case-details-page">
      <header className="case-header">
        <div>
          <span className="case-header__eyebrow">CASO</span>
          <h1>{caso.codigo || codigoCaso}</h1>
          <p>{caso.paciente?.nome || 'Paciente não informado'}</p>
        </div>
        <span className="case-header__status">{caso.statusAcompanhamento || 'Status não informado'}</span>
      </header>

      {erroOperacao && <AlertBox variant="error" role="alert">{erroOperacao}</AlertBox>}

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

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
              <Button variant="primary" onClick={() => setIsModalDoseOpen(true)}>Registrar dose</Button>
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

      {activeTab === 'seguimento' && (
        <Card padding="lg">
          <h2 className="section-title">Seguimento</h2>
          <p className="section-subtitle">Preencha manualmente somente as informações a serem registradas.</p>
          {sucessoSeguimento && <AlertBox variant="success" role="status">{sucessoSeguimento}</AlertBox>}
          {seguimentos.length === 0 ? <p className="empty-tab-state">Nenhum exame informado.</p> : (
            <div className="vdrl-table-container"><table className="vdrl-table"><thead><tr><th>Registro</th><th>Data</th><th>Resultado informado</th></tr></thead><tbody>{seguimentos.map((item) => <tr key={item.id}><td>{item.numero || '—'}</td><td>{item.data || 'Não informado'}</td><td>{item.titulacao || 'Não informado'}</td></tr>)}</tbody></table></div>
          )}
          <form onSubmit={handleSalvarSeguimento} className="vdrl-form">
            <div className="form-grid">
              <label>Classificação registrada<input value={seguimentoForm.classificacaoTratamento} onChange={(event) => setSeguimentoForm((atual) => ({ ...atual, classificacaoTratamento: event.target.value }))} /></label>
              <label>Número do exame<input type="number" min="1" value={seguimentoForm.numero} onChange={(event) => setSeguimentoForm((atual) => ({ ...atual, numero: event.target.value }))} /></label>
              <label>Data do exame<input type="date" value={seguimentoForm.data} onChange={(event) => setSeguimentoForm((atual) => ({ ...atual, data: event.target.value }))} /></label>
              <label>Resultado informado<input value={seguimentoForm.titulacao} onChange={(event) => setSeguimentoForm((atual) => ({ ...atual, titulacao: event.target.value }))} /></label>
            </div>
            <div className="seguimento-actions-bar"><Button variant="primary" type="submit" disabled={salvando}><Save size={16} />{salvando ? 'Salvando...' : 'Salvar seguimento'}</Button></div>
          </form>
        </Card>
      )}

      {activeTab === 'pendencias' && (
        <Card padding="lg">
          <PendenciasDoCaso
            codigo={codigoCaso}
            autorizado={[PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA].includes(usuario?.perfil)}
          />
        </Card>
      )}

      <ModalRegistrarDose isOpen={isModalDoseOpen} onClose={() => setIsModalDoseOpen(false)} onSalvarDose={handleSalvarDose} salvando={salvando} />
      <ModalBuscaAtiva isOpen={isModalBuscaOpen} onClose={() => setIsModalBuscaOpen(false)} onSalvarBuscaAtiva={handleSalvarBuscaAtiva} salvando={salvando} />
    </div>
  );
}
