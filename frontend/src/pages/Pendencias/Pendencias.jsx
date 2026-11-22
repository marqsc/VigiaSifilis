import { useCallback, useEffect, useState } from 'react';
import Card from '../../components/common/Card';
import AlertBox from '../../components/common/AlertBox';
import Button from '../../components/common/Button';
import PendenciasList from '../../components/pendencias/PendenciasList';
import { ResolverPendenciaModal } from '../../components/pendencias/PendenciaModals';
import { listarFilaPendencias, resolverPendencia } from '../../services/pendencias';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PERFIS } from '../../utils/perfis';
import './Pendencias.css';

const PERFIS_AUTORIZADOS = [PERFIS.ADMINISTRADOR, PERFIS.VIGILANCIA];

function mensagemErro(error, fallback) {
  if (error instanceof ApiError && error.status === 403) return 'Seu perfil não possui permissão para acessar pendências.';
  return error instanceof ApiError ? error.message : fallback;
}

export default function Pendencias() {
  const { usuario } = useAuth();
  const autorizado = PERFIS_AUTORIZADOS.includes(usuario?.perfil);
  const [pendencias, setPendencias] = useState([]);
  const [carregando, setCarregando] = useState(autorizado);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [selecionada, setSelecionada] = useState(null);
  const [erroModal, setErroModal] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!autorizado) return;
    setCarregando(true);
    setErro('');
    try {
      setPendencias(await listarFilaPendencias());
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível carregar a fila de pendências.'));
    } finally {
      setCarregando(false);
    }
  }, [autorizado]);

  useEffect(() => {
    const timerId = window.setTimeout(carregar, 0);
    return () => window.clearTimeout(timerId);
  }, [carregar]);

  async function handleResolver(justificativa) {
    setSalvando(true);
    setErroModal('');
    try {
      await resolverPendencia(selecionada.id, justificativa);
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
    <div className="pendency-page">
      <header className="pendency-page__header">
        <span>ACOMPANHAMENTO OPERACIONAL</span>
        <h1>Fila de pendências</h1>
        <p>Pendências registradas manualmente para acompanhamento da rede.</p>
      </header>

      {!autorizado ? (
        <AlertBox variant="warning" role="alert">Seu perfil não possui permissão para acessar pendências.</AlertBox>
      ) : (
        <Card padding="lg">
          {sucesso && <AlertBox className="pendency-page__feedback" variant="success" role="status">{sucesso}</AlertBox>}
          {erro && (
            <AlertBox className="pendency-page__feedback" variant="error" role="alert">
              {erro} <Button variant="ghost" size="sm" onClick={carregar}>Tentar novamente</Button>
            </AlertBox>
          )}
          {carregando ? <p className="pendency-loading" role="status">Carregando fila de pendências…</p> : !erro && (
            <PendenciasList pendencias={pendencias} mostrarCaso onResolver={(item) => { setErroModal(''); setSelecionada(item); }} />
          )}
        </Card>
      )}

      {selecionada && <ResolverPendenciaModal pendencia={selecionada} onClose={() => setSelecionada(null)} onSubmit={handleResolver} salvando={salvando} erro={erroModal} />}
    </div>
  );
}
