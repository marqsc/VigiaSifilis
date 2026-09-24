import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import './ModalRegistrarDose.css'; // reutiliza estilos base de formulário

export default function ModalBuscaAtiva({
  isOpen,
  onClose,
  onSalvarBuscaAtiva,
}) {
  const [dataContato, setDataContato] = useState('2026-08-25');
  const [tipo, setTipo] = useState('Visita domiciliar');
  const [profissional, setProfissional] = useState('Equipe e-Multi / ACS');
  const [resultado, setResultado] = useState('');
  const [necessidadeContinuar, setNecessidadeContinuar] = useState('SIM');

  function handleSubmit(e) {
    e.preventDefault();
    onSalvarBuscaAtiva({
      data: dataContato ? dataContato.split('-').reverse().join('/') : '',
      tipo,
      profissional,
      resultado,
      necessidadeContinuar,
    });
    onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Busca Ativa da Gestante">
      <form onSubmit={handleSubmit} className="modal-dose-form">
        <div className="form-row">
          <div className="form-group form-col">
            <label htmlFor="data-contato" className="form-label">
              Data da ação / contato *
            </label>
            <input
              id="data-contato"
              type="date"
              className="form-input"
              value={dataContato}
              onChange={(e) => setDataContato(e.target.value)}
              required
            />
          </div>

          <div className="form-group form-col">
            <label htmlFor="tipo-contato" className="form-label">
              Tipo de ação *
            </label>
            <select
              id="tipo-contato"
              className="form-select"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              required
            >
              <option value="Visita domiciliar">Visita domiciliar</option>
              <option value="Ligação telefônica">Ligação telefônica</option>
              <option value="Mensagem WhatsApp">Mensagem WhatsApp</option>
              <option value="Busca via Agente de Saúde (ACS)">Busca via Agente de Saúde (ACS)</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="prof-responsavel" className="form-label">
            Profissional responsável *
          </label>
          <input
            id="prof-responsavel"
            type="text"
            className="form-input"
            value={profissional}
            onChange={(e) => setProfissional(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="resultado-contato" className="form-label">
            Resultado / Relato do contato *
          </label>
          <textarea
            id="resultado-contato"
            className="form-textarea"
            rows={3}
            placeholder="Descreva o que foi acordado com a gestante ou familiares..."
            value={resultado}
            onChange={(e) => setResultado(e.target.value)}
            required
          />
        </div>

        <div className="form-group form-group--border">
          <label className="form-label">
            Necessidade de busca ativa da gestante permanece ativa? *
          </label>
          <div className="radio-options">
            <label className="radio-label">
              <input
                type="radio"
                name="necessidadeContinuar"
                value="SIM"
                checked={necessidadeContinuar === 'SIM'}
                onChange={() => setNecessidadeContinuar('SIM')}
              />
              <span>Sim, manter pendência de busca ativa</span>
            </label>
            <label className="radio-label">
              <input
                type="radio"
                name="necessidadeContinuar"
                value="NÃO"
                checked={necessidadeContinuar === 'NÃO'}
                onChange={() => setNecessidadeContinuar('NÃO')}
              />
              <span>Não, gestante localizada / pendência concluída</span>
            </label>
          </div>
        </div>

        <div className="modal-actions">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit">
            Salvar Busca Ativa
          </Button>
        </div>
      </form>
    </Modal>
  );
}
