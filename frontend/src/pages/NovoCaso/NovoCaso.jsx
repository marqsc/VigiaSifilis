import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import FormularioNovoCaso from '../../components/casos/FormularioNovoCaso';
import { criarCaso } from '../../services/casos';
import './NovoCaso.css';

export default function NovoCaso() {
  const navigate = useNavigate();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [pacienteExistente, setPacienteExistente] = useState(null);
  const [payloadPendente, setPayloadPendente] = useState(null);

  async function handleCriarCaso(payload, reutilizarPacienteExistente = false) {
    setSalvando(true);
    setErro('');
    try {
      const resultado = await criarCaso({
        ...payload,
        ...(reutilizarPacienteExistente ? { reutilizarPacienteExistente: true } : {}),
      });
      if (resultado.confirmacaoNecessaria) {
        setPacienteExistente(resultado.pacienteExistente);
        setPayloadPendente(payload);
        return;
      }
      const caso = resultado.caso;
      navigate(`/casos/${encodeURIComponent(caso.codigo)}`, { replace: true });
    } catch (error) {
      if (error.codigo === 'CASO_CODIGO_DUPLICADO') {
        setPacienteExistente(null);
        setPayloadPendente(null);
        setErro('Já existe um caso com este código. Informe outro código para continuar.');
      } else if (error.codigo === 'PACIENTE_NAO_ENCONTRADO') {
        setPacienteExistente(null);
        setPayloadPendente(null);
        setErro('O cadastro da paciente mudou. Confira os dados e envie novamente.');
      } else if (error.status === 403) {
        setErro('Seu perfil não tem permissão para cadastrar casos.');
      } else if (error.status === 400) {
        setErro('Não foi possível cadastrar. Confira o código, o CPF e os demais dados.');
      } else {
        setErro('Não foi possível cadastrar o caso agora. Tente novamente.');
      }
    } finally {
      setSalvando(false);
    }
  }

  function confirmarNovoCaso() {
    if (payloadPendente) handleCriarCaso(payloadPendente, true);
  }

  function cancelarConfirmacao() {
    setPacienteExistente(null);
    setPayloadPendente(null);
    setErro('');
  }

  return (
    <main className="novo-caso">
      <header className="novo-caso__header">
        <Link className="novo-caso__back" to="/casos">
          <ArrowLeft size={17} aria-hidden="true" />
          Voltar para casos
        </Link>
        <p className="novo-caso__eyebrow">Acompanhamento</p>
        <h1 className="novo-caso__title">Novo caso</h1>
        <p className="novo-caso__subtitle">
          Cadastre os dados iniciais da gestante para abrir o acompanhamento.
        </p>
      </header>

      <FormularioNovoCaso
        onSubmit={handleCriarCaso}
        salvando={salvando}
        erro={erro}
        pacienteExistente={pacienteExistente}
        onConfirmarReuso={confirmarNovoCaso}
        onCancelarReuso={cancelarConfirmacao}
      />
    </main>
  );
}
