import { useState } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';
import AlertBox from '../common/AlertBox';
import './FormularioNovoCaso.css';

function formatarCpf(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

function cpfValido(valor) {
  const cpf = valor.replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digitos = [...cpf].map(Number);
  const calcularDigito = (tamanho) => {
    const soma = digitos.slice(0, tamanho)
      .reduce((total, digito, indice) => total + digito * (tamanho + 1 - indice), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calcularDigito(9) === digitos[9] && calcularDigito(10) === digitos[10];
}

function formatarData(data) {
  if (!data) return null;
  const correspondencia = String(data).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return correspondencia ? `${correspondencia[3]}/${correspondencia[2]}/${correspondencia[1]}` : data;
}

function detalhesPaciente(paciente) {
  const endereco = paciente.endereco || {};
  return [
    ['Nome', paciente.nome],
    ['CPF', paciente.cpf ? formatarCpf(paciente.cpf) : null],
    ['Contato', paciente.contato],
    ['Data de nascimento', formatarData(paciente.dataNascimento)],
    ['Nome da mãe', paciente.nomeMae],
    ['Raça/cor', paciente.racaCor],
    ['Escolaridade', paciente.escolaridade],
    ['Endereço', [endereco.logradouro, endereco.numero, endereco.complemento, endereco.bairro].filter(Boolean).join(', ') || null],
    ['Zona', endereco.zona],
  ].filter(([, valor]) => valor);
}

export default function FormularioNovoCaso({
  onSubmit,
  salvando,
  erro,
  pacienteExistente,
  onConfirmarReuso,
  onCancelarReuso,
}) {
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [contato, setContato] = useState('');
  const [semanasGestacionais, setSemanasGestacionais] = useState('');
  const [erros, setErros] = useState({});
  const nomeExibido = pacienteExistente?.nome ?? nome;
  const cpfExibido = pacienteExistente?.cpf?.replace(/\D/g, '') ?? cpf;
  const contatoExibido = pacienteExistente?.contato ?? contato;

  function limparErro(campo) {
    setErros((atuais) => {
      if (!atuais[campo]) return atuais;
      const atualizados = { ...atuais };
      delete atualizados[campo];
      return atualizados;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (salvando) return;

    const codigoNormalizado = codigo.trim().toUpperCase();
    const nomeNormalizado = nome.trim();
    const cpfNormalizado = cpf.replace(/\D/g, '');
    const contatoNormalizado = contato.trim();
    const semanas = semanasGestacionais === '' ? null : Number(semanasGestacionais);
    const novosErros = {};

    if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(codigoNormalizado)) {
      novosErros.codigo = 'Use até 20 letras, números ou hífens; comece com letra ou número.';
    }
    if (!nomeNormalizado || nomeNormalizado.length > 150) {
      novosErros.nome = 'Informe o nome da gestante, com até 150 caracteres.';
    }
    if (!/^\d{11}$/.test(cpfNormalizado)) {
      novosErros.cpf = 'Informe os 11 dígitos do CPF.';
    } else if (!cpfValido(cpfNormalizado)) {
      novosErros.cpf = 'Os dígitos verificadores não conferem. Confira o CPF informado.';
    }
    if (contatoNormalizado.length > 30) {
      novosErros.contato = 'O contato deve ter até 30 caracteres.';
    }
    if (semanas !== null && (!Number.isInteger(semanas) || semanas < 1 || semanas > 42)) {
      novosErros.semanasGestacionais = 'Informe um número inteiro entre 1 e 42.';
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length) {
      event.currentTarget.elements.namedItem(Object.keys(novosErros)[0])?.focus();
      return;
    }

    onSubmit({
      codigo: codigoNormalizado,
      paciente: {
        nome: nomeNormalizado,
        cpf: formatarCpf(cpfNormalizado),
        contato: contatoNormalizado || null,
      },
      semanasGestacionais: semanas,
    });
  }

  return (
    <Card padding="lg" className="formulario-novo-caso">
      <form className="formulario-novo-caso__form" onSubmit={handleSubmit} noValidate>
        <div className="formulario-novo-caso__section-heading">
          <h2>Dados iniciais</h2>
          <p>Preencha os dados necessários para criar o caso. Os demais dados poderão ser registrados depois.</p>
        </div>

        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}

        {pacienteExistente && (
          <section className="formulario-novo-caso__existing-patient" aria-labelledby="paciente-existente-titulo" role="alert">
            <div>
              <h3 id="paciente-existente-titulo">Já existe um cadastro para este CPF</h3>
              <p>Quer abrir um novo caso para esta paciente? O novo caso usará os dados cadastrais abaixo e as informações próprias preenchidas neste formulário.</p>
            </div>
            <dl className="formulario-novo-caso__patient-details">
              {detalhesPaciente(pacienteExistente).map(([rotulo, valor]) => (
                <div key={rotulo}>
                  <dt>{rotulo}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
            <div className="formulario-novo-caso__confirmation-actions">
              <Button variant="outline" onClick={onCancelarReuso} disabled={salvando}>Cancelar</Button>
              <Button onClick={onConfirmarReuso} disabled={salvando}>
                {salvando ? 'Salvando…' : 'Confirmar novo caso'}
              </Button>
            </div>
          </section>
        )}

        <div className="formulario-novo-caso__grid">
          <label className="formulario-novo-caso__field">
            <span>Código do caso <span aria-hidden="true">*</span></span>
            <input
              name="codigo"
              value={codigo}
              onChange={(event) => {
                setCodigo(event.target.value.toUpperCase());
                limparErro('codigo');
              }}
              maxLength={20}
              autoComplete="off"
              aria-invalid={Boolean(erros.codigo)}
              aria-describedby={erros.codigo ? 'novo-caso-erro-codigo' : undefined}
              disabled={salvando || Boolean(pacienteExistente)}
              required
            />
            {erros.codigo && <span id="novo-caso-erro-codigo" className="formulario-novo-caso__error">{erros.codigo}</span>}
          </label>

          <label className="formulario-novo-caso__field">
            <span>Nome completo da gestante <span aria-hidden="true">*</span></span>
            <input
              name="nome"
              value={nomeExibido}
              onChange={(event) => {
                setNome(event.target.value);
                limparErro('nome');
              }}
              maxLength={150}
              autoComplete="name"
              aria-invalid={Boolean(erros.nome)}
              aria-describedby={erros.nome ? 'novo-caso-erro-nome' : undefined}
              disabled={salvando || Boolean(pacienteExistente)}
              required
            />
            {erros.nome && <span id="novo-caso-erro-nome" className="formulario-novo-caso__error">{erros.nome}</span>}
          </label>

          <label className="formulario-novo-caso__field">
            <span>CPF <span aria-hidden="true">*</span></span>
            <input
              name="cpf"
              value={cpfExibido}
              onChange={(event) => {
                setCpf(event.target.value.replace(/\D/g, '').slice(0, 11));
                limparErro('cpf');
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="00000000000"
              aria-invalid={Boolean(erros.cpf)}
              aria-describedby={erros.cpf ? 'novo-caso-erro-cpf' : undefined}
              disabled={salvando || Boolean(pacienteExistente)}
              required
            />
            <span className="formulario-novo-caso__hint">Digite os 11 números; a pontuação será aplicada ao salvar.</span>
            {erros.cpf && <span id="novo-caso-erro-cpf" className="formulario-novo-caso__error">{erros.cpf}</span>}
          </label>

          <label className="formulario-novo-caso__field">
            <span>Contato</span>
            <input
              name="contato"
              value={contatoExibido}
              onChange={(event) => {
                setContato(event.target.value);
                limparErro('contato');
              }}
              maxLength={30}
              autoComplete="tel"
              aria-invalid={Boolean(erros.contato)}
              aria-describedby={erros.contato ? 'novo-caso-erro-contato' : undefined}
              disabled={salvando || Boolean(pacienteExistente)}
            />
            {erros.contato && <span id="novo-caso-erro-contato" className="formulario-novo-caso__error">{erros.contato}</span>}
          </label>

          <label className="formulario-novo-caso__field">
            <span>Semanas gestacionais</span>
            <input
              name="semanasGestacionais"
              type="number"
              min="1"
              max="42"
              step="1"
              value={semanasGestacionais}
              onChange={(event) => {
                setSemanasGestacionais(event.target.value);
                limparErro('semanasGestacionais');
              }}
              aria-invalid={Boolean(erros.semanasGestacionais)}
              aria-describedby={erros.semanasGestacionais ? 'novo-caso-erro-semanas' : undefined}
              disabled={salvando || Boolean(pacienteExistente)}
            />
            {erros.semanasGestacionais && <span id="novo-caso-erro-semanas" className="formulario-novo-caso__error">{erros.semanasGestacionais}</span>}
          </label>
        </div>

        <p className="formulario-novo-caso__note"><span aria-hidden="true">*</span> Campos obrigatórios.</p>

        {!pacienteExistente && <div className="formulario-novo-caso__actions">
          <Button type="submit" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Criar caso'}
          </Button>
        </div>}
      </form>
    </Card>
  );
}
