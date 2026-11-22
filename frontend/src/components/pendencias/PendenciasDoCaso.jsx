import { useCallback, useEffect, useState } from 'react';
import AlertBox from '../common/AlertBox';
import Button from '../common/Button';
import PendenciasList from './PendenciasList';
import { NovaPendenciaModal, ResolverPendenciaModal } from './PendenciaModals';
import { criarPendencia, listarPendenciasDoCaso, resolverPendencia } from '../../services/pendencias';
import { ApiError } from '../../services/api';

function mensagemErro(error, fallback) {
  if (error instanceof ApiError && error.status === 403) return 'Seu perfil não possui permissão para acessar pendências.';
  return error instanceof ApiError ? error.message : fallback;
}

export default function PendenciasDoCaso({ codigo, autorizado }) {
  const [pendencias, setPendencias] = useState([]);
  const [carregando, setCarregando] = useState(autorizado);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [modalNova, setModalNova] = useState(false);
  const [pendenciaResolucao, setPendenciaResolucao] = useState(null);
  const [erroModal, setErroModal] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!autorizado) return;
    setCarregando(true);
    setErro('');
    try {
      setPendencias(await listarPendenciasDoCaso(codigo));
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível carregar as pendências deste caso.'));
    } finally {
      setCarregando(false);
    }
  }, [autorizado, codigo]);

  useEffect(() => {
    const timerId = window.setTimeout(carregar, 0);
    return () => window.clearTimeout(timerId);
  }, [carregar]);

  if (!autorizado) {
    return <AlertBox variant="warning" role="alert">Seu perfil não possui permissão para acessar pendências.</AlertBox>;
  }

  async function handleCriar(payload) {
    setSalvando(true);
    setErroModal('');
    try {
      await criarPendencia(codigo, payload);
      await carregar();
      setSucesso('Pendência registrada com sucesso.');
      return true;
    } catch (error) {
      setErroModal(mensagemErro(error, 'Não foi possível registrar a pendência.'));
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function handleResolver(justificativa) {
    setSalvando(true);
    setErroModal('');
    try {
      await resolverPendencia(pendenciaResolucao.id, justificativa);
      await carregar();
      setSucesso('Pendência resolvida com sucesso.');
      return true;
    } catch (error) {
      setErroModal(mensagemErro(error, 'Não foi possível resolver a pendência.'));
      return false;
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <div className="pendency-section__header">
        <div>
          <h2 className="section-title">Pendências do caso</h2>
          <p className="section-subtitle">Registros operacionais informados manualmente.</p>
        </div>
        <Button onClick={() => { setErroModal(''); setModalNova(true); }}>Registrar pendência</Button>
      </div>
      {sucesso && <AlertBox className="pendency-section__feedback" variant="success" role="status">{sucesso}</AlertBox>}
      {erro && (
        <AlertBox className="pendency-section__feedback" variant="error" role="alert">
          {erro} <Button variant="ghost" size="sm" onClick={carregar}>Tentar novamente</Button>
        </AlertBox>
      )}
      {carregando ? <p className="pendency-loading" role="status">Carregando pendências…</p> : !erro && (
        <PendenciasList pendencias={pendencias} onResolver={(item) => { setErroModal(''); setPendenciaResolucao(item); }} />
      )}
      {modalNova && <NovaPendenciaModal isOpen onClose={() => setModalNova(false)} onSubmit={handleCriar} salvando={salvando} erro={erroModal} />}
      {pendenciaResolucao && <ResolverPendenciaModal pendencia={pendenciaResolucao} onClose={() => setPendenciaResolucao(null)} onSubmit={handleResolver} salvando={salvando} erro={erroModal} />}
    </>
  );
}
