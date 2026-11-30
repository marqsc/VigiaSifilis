import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import './ModalRegistrarDose.css';

const SITUACOES = [
  { value: 'PREVISTA', label: 'Prevista', dataField: 'dataPrevista', dateLabel: 'Data prevista' },
  { value: 'APLICADA', label: 'Aplicada', dataField: 'dataAplicada', dateLabel: 'Data da aplicação' },
  { value: 'INTERROMPIDA', label: 'Interrompida', dataField: 'dataInterrupcao', dateLabel: 'Data da interrupção' },
];

const ORIGENS = [
  { value: 'ATENDIMENTO_UNIDADE', label: 'Atendimento na unidade' },
  { value: 'PEC', label: 'PEC' },
  { value: 'PLANILHA_VIEP', label: 'Planilha VIEP' },
  { value: 'OUTRA_FONTE', label: 'Outra fonte' },
];

export default function ModalRegistrarDose({
  isOpen,
  onClose,
  onSalvarDose,
  salvando = false,
}) {
  const [situacao, setSituacao] = useState('');
  const [dataEvento, setDataEvento] = useState('');
  const [origemInformacao, setOrigemInformacao] = useState('');
  const [observacao, setObservacao] = useState('');
  const situacaoSelecionada = SITUACOES.find((item) => item.value === situacao);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!situacaoSelecionada) return;

    const payload = {
      situacao,
      [situacaoSelecionada.dataField]: dataEvento,
      origemInformacao,
      ...(observacao.trim() ? { observacao: observacao.trim() } : {}),
    };

    if (await onSalvarDose(payload)) {
      setSituacao('');
      setDataEvento('');
      setOrigemInformacao('');
      setObservacao('');
      onClose();
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar evento de dose" disableClose={salvando}>
      <form onSubmit={handleSubmit} className="modal-dose-form">
        <div className="form-group">
          <label htmlFor="dose-situacao" className="form-label">
            Situação operacional *
          </label>
          <select
            id="dose-situacao"
            className="form-select"
            value={situacao}
            onChange={(e) => {
              setSituacao(e.target.value);
              setDataEvento('');
            }}
            required
            disabled={salvando}
          >
            <option value="">Selecione a situação</option>
            {SITUACOES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>

        {situacaoSelecionada && (
          <div className="form-group">
            <label htmlFor="data-evento" className="form-label">
              {situacaoSelecionada.dateLabel} *
            </label>
            <input
              id="data-evento"
              type="date"
              className="form-input"
              value={dataEvento}
              onChange={(e) => setDataEvento(e.target.value)}
              required
              disabled={salvando}
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="dose-origem" className="form-label">
            Origem da informação *
          </label>
          <select
            id="dose-origem"
            className="form-select"
            value={origemInformacao}
            onChange={(e) => setOrigemInformacao(e.target.value)}
            required
            disabled={salvando}
          >
            <option value="">Selecione a origem</option>
            {ORIGENS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="dose-observacao" className="form-label">
            Observação
          </label>
          <textarea
            id="dose-observacao"
            className="form-textarea"
            rows={3}
            maxLength={500}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            disabled={salvando}
          />
        </div>

        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Registrar evento'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
