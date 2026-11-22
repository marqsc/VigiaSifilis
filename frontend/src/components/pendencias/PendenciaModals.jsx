import { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import AlertBox from '../common/AlertBox';
import './Pendencias.css';

export function NovaPendenciaModal({ isOpen, onClose, onSubmit, salvando, erro }) {
  const [categoria, setCategoria] = useState('');
  const [descricao, setDescricao] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const concluido = await onSubmit({ categoria: categoria.trim(), descricao: descricao.trim() });
    if (concluido) onClose();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar pendência">
      <form className="pendency-form" onSubmit={handleSubmit}>
        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}
        <label>
          Categoria
          <input required maxLength={60} value={categoria} onChange={(event) => setCategoria(event.target.value)} />
          <span>{categoria.length}/60</span>
        </label>
        <label>
          Descrição
          <textarea required maxLength={2000} rows={5} value={descricao} onChange={(event) => setDescricao(event.target.value)} />
          <span>{descricao.length}/2000</span>
        </label>
        <div className="pendency-form__actions">
          <Button variant="ghost" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button type="submit" disabled={salvando}>{salvando ? 'Registrando…' : 'Registrar'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function ResolverPendenciaModal({ pendencia, onClose, onSubmit, salvando, erro }) {
  const [justificativa, setJustificativa] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const concluido = await onSubmit(justificativa.trim());
    if (concluido) onClose();
  }

  return (
    <Modal isOpen={Boolean(pendencia)} onClose={onClose} title="Resolver pendência">
      <form className="pendency-form" onSubmit={handleSubmit}>
        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}
        <p className="pendency-form__context">{pendencia?.categoria}: {pendencia?.descricao}</p>
        <label>
          Justificativa ou evidência textual
          <textarea required maxLength={2000} rows={5} value={justificativa} onChange={(event) => setJustificativa(event.target.value)} />
          <span>{justificativa.length}/2000</span>
        </label>
        <div className="pendency-form__actions">
          <Button variant="ghost" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button type="submit" disabled={salvando}>{salvando ? 'Resolvendo…' : 'Confirmar resolução'}</Button>
        </div>
      </form>
    </Modal>
  );
}
