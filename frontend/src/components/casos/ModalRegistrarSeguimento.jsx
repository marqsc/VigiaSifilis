import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import './ModalRegistrarDose.css';

const CLASSIFICACOES = ['ADEQUADO', 'INADEQUADO', 'NAO_REALIZADO'];

export default function ModalRegistrarSeguimento({
  isOpen,
  onClose,
  onSalvarSeguimento,
  numerosRegistrados = [],
  salvando = false,
}) {
  const [classificacaoTratamento, setClassificacaoTratamento] = useState('');
  const [numero, setNumero] = useState('');
  const [data, setData] = useState('');
  const [titulacao, setTitulacao] = useState('');
  const [erroValidacao, setErroValidacao] = useState('');

  function limparFormulario() {
    setClassificacaoTratamento('');
    setNumero('');
    setData('');
    setTitulacao('');
    setErroValidacao('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const numeroNormalizado = numero.trim();
    const dataNormalizada = data.trim();
    const resultadoNormalizado = titulacao.trim();
    const possuiAlgumCampoExame = numeroNormalizado || dataNormalizada || resultadoNormalizado;

    if (!classificacaoTratamento && !possuiAlgumCampoExame) {
      setErroValidacao('Informe uma classificação registrada ou um exame completo.');
      return;
    }

    if (possuiAlgumCampoExame) {
      if (!numeroNormalizado || !dataNormalizada || !resultadoNormalizado) {
        setErroValidacao('Para registrar um exame, informe número, data e resultado.');
        return;
      }

      const numeroExame = Number(numeroNormalizado);
      if (!Number.isInteger(numeroExame) || numeroExame < 1 || numeroExame > 5) {
        setErroValidacao('O número do exame deve ser um inteiro de 1 a 5.');
        return;
      }

      if (numerosRegistrados.includes(numeroExame)) {
        setErroValidacao('Este número de exame já possui um registro.');
        return;
      }
    }

    setErroValidacao('');
    const salvo = await onSalvarSeguimento({
      ...(classificacaoTratamento ? { classificacaoTratamento } : {}),
      ...(possuiAlgumCampoExame
        ? {
            vdrlMensal: [{
              numero: Number(numeroNormalizado),
              data: dataNormalizada,
              titulacao: resultadoNormalizado,
            }],
          }
        : {}),
    });

    if (salvo) {
      limparFormulario();
      onClose();
      return;
    }

    setErroValidacao('Não foi possível salvar o seguimento. Revise os dados e tente novamente.');
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar seguimento" disableClose={salvando}>
      <form onSubmit={handleSubmit} className="modal-dose-form">
        {erroValidacao && <p className="modal-dose-form__error" role="alert">{erroValidacao}</p>}

        <div className="form-group">
          <label htmlFor="seguimento-classificacao" className="form-label">Classificação registrada</label>
          <select
            id="seguimento-classificacao"
            className="form-select"
            value={classificacaoTratamento}
            onChange={(event) => setClassificacaoTratamento(event.target.value)}
            disabled={salvando}
          >
            <option value="">Não informar classificação</option>
            {CLASSIFICACOES.map((classificacao) => (
              <option key={classificacao} value={classificacao}>{classificacao}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="seguimento-numero" className="form-label">Número do exame</label>
          <input
            id="seguimento-numero"
            type="number"
            className="form-input"
            min="1"
            max="5"
            step="1"
            inputMode="numeric"
            value={numero}
            onChange={(event) => setNumero(event.target.value)}
            disabled={salvando}
          />
        </div>

        <div className="form-group">
          <label htmlFor="seguimento-data" className="form-label">Data do exame</label>
          <input
            id="seguimento-data"
            type="date"
            className="form-input"
            value={data}
            onChange={(event) => setData(event.target.value)}
            disabled={salvando}
          />
        </div>

        <div className="form-group">
          <label htmlFor="seguimento-resultado" className="form-label">Resultado informado</label>
          <input
            id="seguimento-resultado"
            type="text"
            className="form-input"
            value={titulacao}
            onChange={(event) => setTitulacao(event.target.value)}
            disabled={salvando}
          />
        </div>

        <div className="modal-actions">
          <Button variant="outline" type="button" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar seguimento'}</Button>
        </div>
      </form>
    </Modal>
  );
}
