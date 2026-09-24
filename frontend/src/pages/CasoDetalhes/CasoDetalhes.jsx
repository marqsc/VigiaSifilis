import { useState } from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import AlertBox from '../../components/common/AlertBox';
import ModalRegistrarDose from '../../components/casos/ModalRegistrarDose';
import ModalBuscaAtiva from '../../components/casos/ModalBuscaAtiva';
import { initialCasoData } from '../../data/mockCaso';
import {
  FileText,
  Activity,
  HeartHandshake,
  Clock,
  History,
  AlertTriangle,
} from 'lucide-react';
import './CasoDetalhes.css';

export default function CasoDetalhes() {
  const [caso, setCaso] = useState(initialCasoData);
  const [activeTab, setActiveTab] = useState('tratamento');
  const [isModalDoseOpen, setIsModalDoseOpen] = useState(false);
  const [isModalBuscaOpen, setIsModalBuscaOpen] = useState(false);

  const tabs = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'tratamento', label: 'Tratamento' },
    { id: 'exames', label: 'Exames' },
    { id: 'parceria', label: 'Parceria' },
    { id: 'pendencias', label: 'Pendências e busca ativa' },
    { id: 'desfecho', label: 'Desfecho e RN' },
    { id: 'historico', label: 'Histórico' },
  ];

  // Handler para salvar aplicação de dose via Pop-up Modal
  function handleSalvarDose({ doseId, dataAplicacao, unidade, responsavel, reiniciado, justificativaReinicio }) {
    setCaso((prev) => {
      const updatedDoses = prev.tratamento.doses.map((d) => {
        if (d.id === doseId) {
          return {
            ...d,
            aplicada: dataAplicacao,
            status: 'Aplicada',
            variant: 'success',
            unidade,
            responsavel,
          };
        }
        return d;
      });

      // Verifica se todas as doses do esquema foram aplicadas
      const todasAplicadas = updatedDoses.every((d) => d.status === 'Aplicada');

      return {
        ...prev,
        tratamento: {
          ...prev.tratamento,
          doses: updatedDoses,
          reiniciado,
          justificativaReinicio: reiniciado === 'SIM' ? justificativaReinicio : prev.tratamento.justificativaReinicio,
        },
        buscaAtiva: {
          ...prev.buscaAtiva,
          necessidadeBuscaAtiva: todasAplicadas ? 'NÃO' : prev.buscaAtiva.necessidadeBuscaAtiva,
          prazoPendencia: todasAplicadas ? 'Esquema completo' : prev.buscaAtiva.prazoPendencia,
          pendenciaDescricao: todasAplicadas
            ? 'Todas as doses foram registradas e aplicadas na unidade.'
            : prev.buscaAtiva.pendenciaDescricao,
        },
      };
    });
  }

  // Handler para salvar tentativa de busca ativa via Pop-up Modal
  function handleSalvarBuscaAtiva({ data, tipo, profissional, resultado, necessidadeContinuar }) {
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
  }

  const pendenciasAtivasCount = caso.buscaAtiva.necessidadeBuscaAtiva === 'SIM' ? 1 : 0;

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

              {/* Botão de Registro abrindo o Pop-up Modal */}
              <Button variant="primary" onClick={() => setIsModalDoseOpen(true)}>
                Registrar dose
              </Button>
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

            {/* Tabela de Doses (1ª dose, 2ª dose, 3ª dose) */}
            <div className="doses-table">
              {caso.tratamento.doses.map((dose) => (
                <div key={dose.id} className="dose-row">
                  <div className="dose-row__col dose-row__col--dose">
                    <span className="dose-name">{dose.numero}</span>
                  </div>

                  <div className="dose-row__col">
                    <span className="dose-label">Prevista</span>
                    <span className="dose-value">{dose.prevista}</span>
                  </div>

                  <div className="dose-row__col">
                    <span className="dose-label">Aplicada</span>
                    <span className="dose-value">{dose.aplicada || '—'}</span>
                  </div>

                  <div className="dose-row__col dose-row__col--status">
                    <Badge variant={dose.variant}>{dose.status}</Badge>
                  </div>
                </div>
              ))}
            </div>

            {/* Alerta de intervalo clínico de 9 dias */}
            <AlertBox variant="warning" className="tratamento-alert">
              Se o intervalo ultrapassar 9 dias, sinalize reinício do esquema e registre a justificativa.
            </AlertBox>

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
          </div>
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
                Para seguimento da gestante, o teste não treponêmico deve ser repetido mensalmente até o parto.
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
        doses={caso.tratamento.doses}
        onSalvarDose={handleSalvarDose}
      />

      <ModalBuscaAtiva
        isOpen={isModalBuscaOpen}
        onClose={() => setIsModalBuscaOpen(false)}
        onSalvarBuscaAtiva={handleSalvarBuscaAtiva}
      />
    </div>
  );
}
