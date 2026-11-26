import { useState } from 'react';
import AlertBox from '../common/AlertBox';
import Button from '../common/Button';
import Modal from '../common/Modal';

const camposCriacao = [
  { nome: 'categoria', label: 'Categoria', min: 1, max: 60 },
  { nome: 'descricao', label: 'Descrição', min: 3, max: 500 },
];
const camposResolucao = [
  { nome: 'evidenciaResolucao', label: 'Justificativa ou evidência da resolução', min: 3, max: 500 },
];

export default function PendenciaForm({ pendencia, onClose, onSave, erro, salvando }) {
  const [erroValidacao, setErroValidacao] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('');
  const outraCategoria = categoriaSelecionada === 'outra';
  const campos = pendencia ? camposResolucao : camposCriacao;
  const titulo = pendencia ? 'Resolver pendência' : 'Registrar pendência';

  function enviar(event) {
    event.preventDefault();
    if (salvando) return;

    const formData = new FormData(event.currentTarget);
    const valores = campos.map(({ nome }) => formData.get(nome).trim());
    const invalido = campos.find(({ min, max }, index) =>
      valores[index].length < min || valores[index].length > max,
    );
    if (invalido) {
      setErroValidacao(`${invalido.label} deve ter de ${invalido.min} a ${invalido.max} caracteres.`);
      event.currentTarget.elements.namedItem(invalido.nome).focus();
      return;
    }
    setErroValidacao('');
    onSave(...valores);
  }

  return (
    <Modal isOpen title={titulo} onClose={() => { if (!salvando) onClose(); }}>
      <form className="pendencias-form" onSubmit={enviar} onChange={() => setErroValidacao('')}>
        {pendencia && <p>{pendencia.categoria}{pendencia.caso && ` · ${pendencia.caso.codigo}`}</p>}
        {(erroValidacao || erro) && <AlertBox variant="error" role="alert">{erroValidacao || erro}</AlertBox>}
        {campos.map(({ nome, label, min, max }) => nome === 'categoria' ? (
          <div className="pendencias-form-categoria" key={nome}>
            <label>
              {label}
              <select
                name={outraCategoria ? undefined : nome}
                value={categoriaSelecionada}
                onChange={(event) => setCategoriaSelecionada(event.target.value)}
                required
                disabled={salvando}
              >
                <option value="" disabled>Selecione uma categoria</option>
                <option value="Documentação">Documentação</option>
                <option value="outra">Outra categoria</option>
              </select>
            </label>
            {outraCategoria && (
              <label>
                Informe a categoria
                <input name={nome} required maxLength={max} disabled={salvando} />
              </label>
            )}
          </div>
        ) : (
          <label key={nome}>
            {label}
            <textarea name={nome} required minLength={min} maxLength={max} rows={4} disabled={salvando} />
          </label>
        ))}
        <div className="pendencias-actions">
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button type="submit" disabled={salvando}>{salvando ? 'Salvando…' : titulo}</Button>
        </div>
      </form>
    </Modal>
  );
}
