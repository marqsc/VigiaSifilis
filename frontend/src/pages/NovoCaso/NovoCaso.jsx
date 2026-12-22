import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBox from '../../components/common/AlertBox';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import { criarCaso } from '../../services/casos';
import './NovoCaso.css';

const FORMULARIO_INICIAL = {
  codigo: '',
  nome: '',
  cpf: '',
  contato: '',
  semanasGestacionais: '',
};

const CAMPOS_API = {
  codigo: 'codigo',
  nome: 'nome',
  'paciente.nome': 'nome',
  cpf: 'cpf',
  'paciente.cpf': 'cpf',
  contato: 'contato',
  'paciente.contato': 'contato',
  semanasGestacionais: 'semanasGestacionais',
};

function somenteDigitos(valor) {
  return valor.replace(/\D/g, '');
}

function formatarCpf(valor) {
  const digitos = somenteDigitos(valor).slice(0, 11);
  return digitos
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function mascararCpf(valor) {
  const digitos = somenteDigitos(valor);
  return digitos.length === 11 ? `***.***.***-${digitos.slice(-2)}` : 'Não informado';
}

function validarCpf(valor) {
  const cpf = somenteDigitos(valor);
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digitos = [...cpf].map(Number);
  const calcularDigito = (tamanho) => {
    const soma = digitos.slice(0, tamanho).reduce(
      (total, digito, indice) => total + digito * (tamanho + 1 - indice),
      0,
    );
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calcularDigito(9) === digitos[9] && calcularDigito(10) === digitos[10];
}

function validarFormulario(formulario) {
  const erros = {};
  const codigo = formulario.codigo.trim().toUpperCase();
  const nome = formulario.nome.trim();
  const contato = formulario.contato.trim();

  if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(codigo)) {
    erros.codigo = 'Informe um código com até 20 letras, números ou hífens.';
  }
  if (!nome || nome.length > 150) erros.nome = 'Informe o nome completo da gestante.';
  if (!validarCpf(formulario.cpf)) erros.cpf = 'Informe um CPF válido.';
  if (contato.length > 30) erros.contato = 'O contato deve ter no máximo 30 caracteres.';

  if (formulario.semanasGestacionais !== '') {
    const semanas = Number(formulario.semanasGestacionais);
    if (!Number.isInteger(semanas) || semanas < 0 || semanas > 42) {
      erros.semanasGestacionais = 'Informe um número inteiro de 0 a 42.';
    }
  }

  return erros;
}

export default function NovoCaso() {
  const navigate = useNavigate();
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [erros, setErros] = useState({});
  const [modalAberto, setModalAberto] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');
  const [erroFormulario, setErroFormulario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState('');

  function atualizarCampo(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    setErros((atual) => ({ ...atual, [campo]: '' }));
    setErroEnvio('');
    setErroFormulario('');
  }

  function abrirConfirmacao(event) {
    event.preventDefault();
    const novosErros = validarFormulario(formulario);
    setErros(novosErros);
    setErroFormulario('');
    if (Object.keys(novosErros).length === 0) {
      setErroEnvio('');
      setModalAberto(true);
    }
  }

  function fecharModal() {
    if (!enviando) setModalAberto(false);
  }

  async function confirmarCadastro() {
    if (enviando) return;
    setEnviando(true);
    setErroEnvio('');

    const payload = {
      codigo: formulario.codigo.trim().toUpperCase(),
      paciente: {
        nome: formulario.nome.trim(),
        cpf: formatarCpf(formulario.cpf),
        ...(formulario.contato.trim() ? { contato: formulario.contato.trim() } : {}),
      },
      ...(formulario.semanasGestacionais !== ''
        ? { semanasGestacionais: Number(formulario.semanasGestacionais) }
        : {}),
    };

    try {
      const caso = await criarCaso(payload);
      const codigo = caso?.codigo || payload.codigo;
      setModalAberto(false);
      setSucesso('Caso cadastrado com sucesso. Abrindo os detalhes…');
      setFormulario(FORMULARIO_INICIAL);
      window.setTimeout(() => navigate(`/casos/${encodeURIComponent(codigo)}`, { replace: true }), 700);
    } catch (erro) {
      if (erro?.status === 400) {
        const errosDaApi = Object.entries(erro.campos || {}).reduce((acumulado, [campo]) => {
          const campoFormulario = CAMPOS_API[campo];
          if (campoFormulario) acumulado[campoFormulario] = 'Valor inválido.';
          return acumulado;
        }, {});
        if (Object.keys(errosDaApi).length) {
          setErros(errosDaApi);
          setModalAberto(false);
          setErroFormulario('Revise os campos destacados antes de continuar.');
        } else {
          setErroEnvio('Há dados inválidos. Verifique código, nome, CPF e semanas gestacionais.');
        }
      } else if (erro?.status === 403) {
        setErroEnvio('Seu perfil não tem permissão para cadastrar casos.');
      } else if (erro?.status === 409) {
        setErroEnvio('O código do caso ou CPF informado já está em uso.');
      } else if (erro?.status === 401) {
        setErroEnvio('Sua sessão expirou. Entre novamente para continuar.');
      } else {
        setErroEnvio('Não foi possível cadastrar o caso. Verifique a conexão e tente novamente.');
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="novo-caso">
      <Link className="novo-caso__back" to="/casos">← Voltar para casos</Link>
      <header className="novo-caso__header">
        <p className="novo-caso__eyebrow">Cadastro</p>
        <h1>Novo caso</h1>
        <p>Informe os dados administrativos necessários para iniciar o acompanhamento.</p>
      </header>

      {sucesso && <AlertBox variant="success" role="status">{sucesso}</AlertBox>}

      <Card className="novo-caso__card" padding="lg">
        <form onSubmit={abrirConfirmacao} noValidate>
          {erroFormulario && <AlertBox variant="error" role="alert">{erroFormulario}</AlertBox>}
          <div className="novo-caso__grid">
            <label className="novo-caso__field" htmlFor="novo-caso-codigo">
              Código do caso <span aria-hidden="true">*</span>
              <input id="novo-caso-codigo" value={formulario.codigo} onChange={(event) => atualizarCampo('codigo', event.target.value.toUpperCase())} maxLength="20" autoComplete="off" required aria-invalid={Boolean(erros.codigo)} aria-describedby={erros.codigo ? 'erro-codigo' : undefined} />
              {erros.codigo && <span id="erro-codigo" className="novo-caso__error">{erros.codigo}</span>}
            </label>

            <label className="novo-caso__field novo-caso__field--wide" htmlFor="novo-caso-nome">
              Nome completo da gestante <span aria-hidden="true">*</span>
              <input id="novo-caso-nome" value={formulario.nome} onChange={(event) => atualizarCampo('nome', event.target.value)} maxLength="150" autoComplete="name" required aria-invalid={Boolean(erros.nome)} aria-describedby={erros.nome ? 'erro-nome' : undefined} />
              {erros.nome && <span id="erro-nome" className="novo-caso__error">{erros.nome}</span>}
            </label>

            <label className="novo-caso__field" htmlFor="novo-caso-cpf">
              CPF <span aria-hidden="true">*</span>
              <input id="novo-caso-cpf" value={formulario.cpf} onChange={(event) => atualizarCampo('cpf', formatarCpf(event.target.value))} inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" required aria-invalid={Boolean(erros.cpf)} aria-describedby={erros.cpf ? 'erro-cpf' : undefined} />
              {erros.cpf && <span id="erro-cpf" className="novo-caso__error">{erros.cpf}</span>}
            </label>

            <label className="novo-caso__field" htmlFor="novo-caso-contato">
              Contato
              <input id="novo-caso-contato" value={formulario.contato} onChange={(event) => atualizarCampo('contato', event.target.value)} maxLength="30" autoComplete="tel" aria-invalid={Boolean(erros.contato)} aria-describedby={erros.contato ? 'erro-contato' : undefined} />
              {erros.contato && <span id="erro-contato" className="novo-caso__error">{erros.contato}</span>}
            </label>

            <label className="novo-caso__field" htmlFor="novo-caso-semanas">
              Semanas gestacionais
              <input id="novo-caso-semanas" type="number" min="0" max="42" step="1" value={formulario.semanasGestacionais} onChange={(event) => atualizarCampo('semanasGestacionais', event.target.value)} inputMode="numeric" aria-invalid={Boolean(erros.semanasGestacionais)} aria-describedby={erros.semanasGestacionais ? 'erro-semanas' : undefined} />
              {erros.semanasGestacionais && <span id="erro-semanas" className="novo-caso__error">{erros.semanasGestacionais}</span>}
            </label>
          </div>
          <div className="novo-caso__actions">
            <Button variant="outline" type="button" onClick={() => navigate('/casos')}>Cancelar</Button>
            <Button variant="primary" type="submit">Cadastrar caso</Button>
          </div>
        </form>
      </Card>

      <Modal isOpen={modalAberto} onClose={fecharModal} title="Confirmar cadastro do caso" disableClose={enviando}>
        <div className="novo-caso__confirmation">
          <p>Confira os dados antes de concluir o cadastro.</p>
          {erroEnvio && <AlertBox variant="error" role="alert">{erroEnvio}</AlertBox>}
          <dl>
            <div><dt>Código do caso</dt><dd>{formulario.codigo.trim().toUpperCase()}</dd></div>
            <div><dt>Gestante</dt><dd>{formulario.nome.trim()}</dd></div>
            <div><dt>CPF</dt><dd>{mascararCpf(formulario.cpf)}</dd></div>
            {formulario.contato.trim() && <div><dt>Contato</dt><dd>{formulario.contato.trim()}</dd></div>}
            {formulario.semanasGestacionais !== '' && <div><dt>Semanas gestacionais</dt><dd>{formulario.semanasGestacionais}</dd></div>}
          </dl>
          <div className="novo-caso__modal-actions">
            <Button variant="outline" onClick={fecharModal} disabled={enviando}>Cancelar</Button>
            <Button variant="primary" onClick={confirmarCadastro} disabled={enviando}>{enviando ? 'Cadastrando...' : erroEnvio ? 'Tentar novamente' : 'Confirmar cadastro'}</Button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
