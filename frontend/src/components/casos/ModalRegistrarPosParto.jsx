import { useState } from 'react';
import AlertBox from '../common/AlertBox';
import Button from '../common/Button';
import Modal from '../common/Modal';
import './ModalRegistrarDose.css';

const SITUACOES = [
  { value: 'EM_ACOMPANHAMENTO', label: 'Em acompanhamento' },
  { value: 'ENCAMINHADO', label: 'Encaminhado' },
  { value: 'ENCERRADO', label: 'Encerrado' },
];

function validarTexto(value, min, max, campo, erros, obrigatorio = false) {
  const texto = value.trim();
  if (!texto && !obrigatorio) return;
  if (texto.length < min || texto.length > max) erros[campo] = `Informe de ${min} a ${max} caracteres.`;
}

export default function ModalRegistrarPosParto({ isOpen, onClose, onSalvar, salvando = false }) {
  const [formulario, setFormulario] = useState({ dataEvento: '', situacao: '', destinoEncaminhamento: '', justificativa: '', observacao: '' });
  const [erro, setErro] = useState('');

  function atualizar(campo, valor) {
    setFormulario((atual) => (
      campo === 'situacao'
        ? {
          ...atual,
          situacao: valor,
          destinoEncaminhamento: valor === 'ENCAMINHADO' ? atual.destinoEncaminhamento : '',
        }
        : { ...atual, [campo]: valor }
    ));
    setErro('');
  }

  async function enviar(event) {
    event.preventDefault();
    const erros = {};
    if (!formulario.dataEvento) erros.dataEvento = 'Informe a data do evento.';
    if (!SITUACOES.some((item) => item.value === formulario.situacao)) erros.situacao = 'Selecione uma situação.';
    if (formulario.situacao === 'ENCAMINHADO') {
      validarTexto(formulario.destinoEncaminhamento, 3, 150, 'destinoEncaminhamento', erros, true);
    }
    validarTexto(formulario.justificativa, 3, 500, 'justificativa', erros, ['ENCAMINHADO', 'ENCERRADO'].includes(formulario.situacao));
    validarTexto(formulario.observacao, 0, 500, 'observacao', erros);
    if (Object.keys(erros).length) {
      setErro(Object.values(erros)[0]);
      return;
    }

    const resultado = await onSalvar({
      dataEvento: formulario.dataEvento,
      situacao: formulario.situacao,
      ...(formulario.situacao === 'ENCAMINHADO' && formulario.destinoEncaminhamento.trim()
        ? { destinoEncaminhamento: formulario.destinoEncaminhamento.trim() }
        : {}),
      ...(formulario.justificativa.trim() ? { justificativa: formulario.justificativa.trim() } : {}),
      ...(formulario.observacao.trim() ? { observacao: formulario.observacao.trim() } : {}),
    });
    if (resultado?.ok) {
      setFormulario({ dataEvento: '', situacao: '', destinoEncaminhamento: '', justificativa: '', observacao: '' });
      setErro('');
      onClose();
    } else {
      setErro(resultado?.erro || 'Não foi possível registrar o pós-parto. Tente novamente.');
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar pós-parto" disableClose={salvando}>
      <form className="modal-dose-form" onSubmit={enviar}>
        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-data">Data do evento *</label>
          <input id="pos-parto-data" className="form-input" type="date" value={formulario.dataEvento} onChange={(event) => atualizar('dataEvento', event.target.value)} disabled={salvando} required />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-situacao">Situação *</label>
          <select id="pos-parto-situacao" className="form-select" value={formulario.situacao} onChange={(event) => atualizar('situacao', event.target.value)} disabled={salvando} required>
            <option value="">Selecione a situação</option>
            {SITUACOES.map((situacao) => <option key={situacao.value} value={situacao.value}>{situacao.label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-destino">Destino do encaminhamento{formulario.situacao === 'ENCAMINHADO' ? ' *' : ''}</label>
          <input id="pos-parto-destino" className="form-input" maxLength="150" value={formulario.destinoEncaminhamento} onChange={(event) => atualizar('destinoEncaminhamento', event.target.value)} disabled={salvando} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-justificativa">Justificativa{['ENCAMINHADO', 'ENCERRADO'].includes(formulario.situacao) ? ' *' : ''}</label>
          <textarea id="pos-parto-justificativa" className="form-textarea" rows="3" maxLength="500" value={formulario.justificativa} onChange={(event) => atualizar('justificativa', event.target.value)} disabled={salvando} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="pos-parto-observacao">Observação</label>
          <textarea id="pos-parto-observacao" className="form-textarea" rows="3" maxLength="500" value={formulario.observacao} onChange={(event) => atualizar('observacao', event.target.value)} disabled={salvando} />
        </div>
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Registrar pós-parto'}</Button>
        </div>
      </form>
    </Modal>
  );
}
