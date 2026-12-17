import { useState } from 'react';
import AlertBox from '../common/AlertBox';
import Button from '../common/Button';
import Modal from '../common/Modal';
import './ModalRegistrarDose.css';

const PROXIMAS_SITUACOES = {
  EM_ACOMPANHAMENTO: [{ value: 'ENCAMINHADO', label: 'Encaminhado' }, { value: 'ENCERRADO', label: 'Encerrado' }],
  ENCAMINHADO: [{ value: 'EM_ACOMPANHAMENTO', label: 'Em acompanhamento' }, { value: 'ENCERRADO', label: 'Encerrado' }],
  ENCERRADO: [{ value: 'EM_ACOMPANHAMENTO', label: 'Em acompanhamento' }],
};

export default function ModalAlterarSituacaoPosParto({
  isOpen,
  onClose,
  onSalvar,
  situacaoAtual,
  observacaoAtual = '',
  salvando = false,
}) {
  const [situacao, setSituacao] = useState('');
  const [destinoEncaminhamento, setDestinoEncaminhamento] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [observacao, setObservacao] = useState(observacaoAtual);
  const [erro, setErro] = useState('');
  const reabrindo = situacaoAtual === 'ENCERRADO';

  function limparErro() { setErro(''); }

  function limparFormulario() {
    setSituacao('');
    setDestinoEncaminhamento('');
    setJustificativa('');
    setObservacao('');
    setErro('');
  }

  function fecharModal() {
    limparFormulario();
    onClose();
  }

  async function enviar(event) {
    event.preventDefault();
    const destino = destinoEncaminhamento.trim();
    const motivo = justificativa.trim();
    const nota = observacao.trim();
    if (!situacao) { setErro('Selecione a nova situação.'); return; }
    if (situacao === 'ENCAMINHADO' && (destino.length < 3 || destino.length > 150)) { setErro('Informe o destino com 3 a 150 caracteres.'); return; }
    if (motivo.length < 3 || motivo.length > 500) { setErro('Informe a justificativa com 3 a 500 caracteres.'); return; }
    if (nota.length > 500) { setErro('A observação deve ter no máximo 500 caracteres.'); return; }

    const resultado = await onSalvar({
      situacao,
      justificativa: motivo,
      ...(situacao === 'ENCAMINHADO' && destino ? { destinoEncaminhamento: destino } : {}),
      observacao: nota,
    });
    if (resultado?.ok) {
      fecharModal();
    } else {
      setErro(resultado?.erro || 'Não foi possível alterar a situação. Tente novamente.');
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={fecharModal} title={reabrindo ? 'Reabrir acompanhamento' : 'Alterar situação'} disableClose={salvando}>
      <form className="modal-dose-form" onSubmit={enviar}>
        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-nova-situacao">Nova situação *</label>
          <select id="pos-parto-nova-situacao" className="form-select" value={situacao} onChange={(event) => { const proximaSituacao = event.target.value; setSituacao(proximaSituacao); if (proximaSituacao !== 'ENCAMINHADO') setDestinoEncaminhamento(''); limparErro(); }} disabled={salvando} required>
            <option value="">Selecione a situação</option>
            {(PROXIMAS_SITUACOES[situacaoAtual] || []).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-alterar-destino">Destino do encaminhamento{situacao === 'ENCAMINHADO' ? ' *' : ''}</label>
          <input id="pos-parto-alterar-destino" className="form-input" maxLength="150" value={destinoEncaminhamento} onChange={(event) => { setDestinoEncaminhamento(event.target.value); limparErro(); }} disabled={salvando} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-alterar-justificativa">Justificativa *</label>
          <textarea id="pos-parto-alterar-justificativa" className="form-textarea" rows="3" maxLength="500" value={justificativa} onChange={(event) => { setJustificativa(event.target.value); limparErro(); }} disabled={salvando} required />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-alterar-observacao">Observação</label>
          <textarea id="pos-parto-alterar-observacao" className="form-textarea" rows="3" maxLength="500" value={observacao} onChange={(event) => { setObservacao(event.target.value); limparErro(); }} disabled={salvando} />
        </div>
        <div className="modal-actions">
          <Button variant="outline" onClick={fecharModal} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : reabrindo ? 'Reabrir acompanhamento' : 'Salvar alteração'}</Button>
        </div>
      </form>
    </Modal>
  );
}
