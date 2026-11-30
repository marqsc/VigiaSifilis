import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import './ModalRegistrarDose.css';

export default function ModalBuscaAtiva({
  isOpen,
  onClose,
  onSalvarBuscaAtiva,
  salvando = false,
}) {
  const [dataContato, setDataContato] = useState('');
  const [tipo, setTipo] = useState('');
  const [profissional, setProfissional] = useState('');
  const [resultado, setResultado] = useState('');
  const [necessidadeContinuar, setNecessidadeContinuar] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const salvo = await onSalvarBuscaAtiva({
      data: dataContato ? dataContato.split('-').reverse().join('/') : '',
      tipo,
      profissional,
      resultado,
      necessidadeContinuar,
    });

    if (salvo) {
      setDataContato('');
      setTipo('');
      setProfissional('');
      setResultado('');
      setNecessidadeContinuar('');
      onClose();
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar busca ativa" disableClose={salvando}>
      <form onSubmit={handleSubmit} className="modal-dose-form">
        <div className="form-row">
          <div className="form-group form-col">
            <label htmlFor="data-contato" className="form-label">Data da ação / contato *</label>
            <input id="data-contato" type="date" className="form-input" value={dataContato} onChange={(event) => setDataContato(event.target.value)} required disabled={salvando} />
          </div>

          <div className="form-group form-col">
            <label htmlFor="tipo-contato" className="form-label">Tipo de ação *</label>
            <select id="tipo-contato" className="form-select" value={tipo} onChange={(event) => setTipo(event.target.value)} required disabled={salvando}>
              <option value="">Selecione o tipo</option>
              <option value="Visita domiciliar">Visita domiciliar</option>
              <option value="Ligação telefônica">Ligação telefônica</option>
              <option value="Mensagem WhatsApp">Mensagem WhatsApp</option>
              <option value="Busca via Agente de Saúde (ACS)">Busca via Agente de Saúde (ACS)</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="prof-responsavel" className="form-label">Profissional responsável *</label>
          <input id="prof-responsavel" type="text" className="form-input" value={profissional} onChange={(event) => setProfissional(event.target.value)} required disabled={salvando} />
        </div>

        <div className="form-group">
          <label htmlFor="resultado-contato" className="form-label">Resultado / relato do contato *</label>
          <textarea id="resultado-contato" className="form-textarea" rows={3} placeholder="Descreva o resultado do contato" value={resultado} onChange={(event) => setResultado(event.target.value)} required disabled={salvando} />
        </div>

        <fieldset className="form-group form-group--border">
          <legend className="form-label">Manter necessidade de busca ativa? *</legend>
          <div className="radio-options">
            <label className="radio-label"><input type="radio" name="necessidadeContinuar" value="SIM" checked={necessidadeContinuar === 'SIM'} onChange={() => setNecessidadeContinuar('SIM')} disabled={salvando} /> <span>Sim</span></label>
            <label className="radio-label"><input type="radio" name="necessidadeContinuar" value="NÃO" checked={necessidadeContinuar === 'NÃO'} onChange={() => setNecessidadeContinuar('NÃO')} disabled={salvando} /> <span>Não</span></label>
          </div>
        </fieldset>

        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar busca ativa'}</Button>
        </div>
      </form>
    </Modal>
  );
}
