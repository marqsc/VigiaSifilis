import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import AlertBox from '../common/AlertBox';
import './ModalRegistrarDose.css';

export default function ModalRegistrarDose({
  isOpen,
  onClose,
  doses = [],
  onSalvarDose,
}) {
  const primeiraPendente = doses.find((d) => d.status === 'Pendente') || doses[0];

  const [doseId, setDoseId] = useState(() => primeiraPendente?.id || 1);
  const [dataAplicacao, setDataAplicacao] = useState('2026-08-25');
  const [unidade, setUnidade] = useState('APS Norte · Equipe 04');
  const [responsavel, setResponsavel] = useState('Enfª. Carla Santos');
  const [reiniciado, setReiniciado] = useState('NÃO');
  const [justificativaReinicio, setJustificativaReinicio] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    onSalvarDose({
      doseId: Number(doseId),
      dataAplicacao: dataAplicacao ? dataAplicacao.split('-').reverse().join('/') : '',
      unidade,
      responsavel,
      reiniciado,
      justificativaReinicio,
    });
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Aplicação de Dose">
      <form onSubmit={handleSubmit} className="modal-dose-form">
        <div className="form-group">
          <label htmlFor="dose-select" className="form-label">
            Dose a registrar *
          </label>
          <select
            id="dose-select"
            className="form-select"
            value={doseId}
            onChange={(e) => setDoseId(e.target.value)}
            required
          >
            {doses.map((dose) => (
              <option key={dose.id} value={dose.id}>
                {dose.numero} (Prevista: {dose.prevista}) - Status atual: {dose.status}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group form-col">
            <label htmlFor="data-aplicacao" className="form-label">
              Data da aplicação *
            </label>
            <input
              id="data-aplicacao"
              type="date"
              className="form-input"
              value={dataAplicacao}
              onChange={(e) => setDataAplicacao(e.target.value)}
              required
            />
          </div>

          <div className="form-group form-col">
            <label htmlFor="unidade" className="form-label">
              Unidade / Equipe de Saúde *
            </label>
            <input
              id="unidade"
              type="text"
              className="form-input"
              value={unidade}
              onChange={(e) => setUnidade(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="responsavel" className="form-label">
            Profissional aplicador(a) / COREN
          </label>
          <input
            id="responsavel"
            type="text"
            className="form-input"
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
          />
        </div>

        {/* Regra Clínica: Reinício do esquema de tratamento */}
        <div className="form-group form-group--border">
          <label className="form-label">
            Tratamento da gestante reiniciado? (Intervalo &gt; 9 dias) *
          </label>
          <div className="radio-options">
            <label className="radio-label">
              <input
                type="radio"
                name="reiniciado"
                value="NÃO"
                checked={reiniciado === 'NÃO'}
                onChange={() => setReiniciado('NÃO')}
              />
              <span>Não</span>
            </label>
            <label className="radio-label">
              <input
                type="radio"
                name="reiniciado"
                value="SIM"
                checked={reiniciado === 'SIM'}
                onChange={() => setReiniciado('SIM')}
              />
              <span>Sim (Ultrapassou prazo de 9 dias)</span>
            </label>
          </div>

          {reiniciado === 'SIM' && (
            <div className="reinicio-justificativa">
              <label htmlFor="justificativa" className="form-label form-label--warning">
                Justificativa do reinício do esquema *
              </label>
              <textarea
                id="justificativa"
                className="form-textarea"
                rows={2}
                placeholder="Informe o motivo da interrupção e da necessidade de reinício..."
                value={justificativaReinicio}
                onChange={(e) => setJustificativaReinicio(e.target.value)}
                required
              />
            </div>
          )}
        </div>

        <AlertBox variant="warning" className="modal-dose-alert">
          Atenção: Para considerar o tratamento adequado na gestante, o intervalo entre as doses deve ser de no máximo 7 a 9 dias.
        </AlertBox>

        <div className="modal-actions">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit">
            Confirmar Registro
          </Button>
        </div>
      </form>
    </Modal>
  );
}
