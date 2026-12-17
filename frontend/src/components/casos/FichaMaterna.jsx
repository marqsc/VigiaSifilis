import { useCallback, useEffect, useState } from 'react';
import Card from '../common/Card';
import Button from '../common/Button';
import AlertBox from '../common/AlertBox';
import { getFichaMaterna, atualizarFichaMaterna } from '../../services/casos';
import { api } from '../../services/api';
import './FichaMaterna.css';

const RACA_COR_OPCOES = [
  { value: 'PRETA', label: 'Preta' },
  { value: 'PARDA', label: 'Parda' },
  { value: 'BRANCA', label: 'Branca' },
  { value: 'AMARELA', label: 'Amarela' },
  { value: 'INDIGENA', label: 'Indígena' },
  { value: 'IGNORADO', label: 'Ignorado' },
];

const ESCOLARIDADE_OPCOES = [
  { value: '1_A_4_SERIE_INCOMPLETA', label: '1ª a 4ª série incompleta do EF' },
  { value: '4_SERIE_COMPLETA', label: '4ª série completa do EF' },
  { value: '5_A_8_SERIE_INCOMPLETA', label: '5ª à 8ª série incompleta do EF' },
  { value: 'ENSINO_FUNDAMENTAL_COMPLETO', label: 'Ensino fundamental completo' },
  { value: 'ENSINO_MEDIO_INCOMPLETO', label: 'Ensino médio incompleto' },
  { value: 'ENSINO_MEDIO_COMPLETO', label: 'Ensino médio completo' },
  { value: 'EDUCACAO_SUPERIOR_INCOMPLETA', label: 'Educação superior incompleta' },
  { value: 'EDUCACAO_SUPERIOR_COMPLETA', label: 'Educação superior completa' },
  { value: 'IGNORADO', label: 'Ignorado' },
  { value: 'NAO_SE_APLICA', label: 'Não se aplica' },
];

const ZONA_OPCOES = [
  { value: 'URBANA', label: 'Urbana' },
  { value: 'RURAL', label: 'Rural' },
  { value: 'PERIURBANA', label: 'Periurbana' },
];

const IDADE_GESTACIONAL_OPCOES = [
  { value: '1_TRIMESTRE', label: '1º Trimestre' },
  { value: '2_TRIMESTRE', label: '2º Trimestre' },
  { value: '3_TRIMESTRE', label: '3º Trimestre' },
  { value: 'NO_PARTO', label: 'No parto' },
];

const RESULTADO_TESTE_OPCOES = [
  { value: 'REAGENTE', label: 'Reagente' },
  { value: 'NAO_REAGENTE', label: 'Não reagente' },
  { value: 'NAO_REALIZADO', label: 'Não realizado' },
];

const CLASSIFICACAO_CLINICA_OPCOES = [
  { value: 'PRIMARIA', label: 'Primária' },
  { value: 'SECUNDARIA', label: 'Secundária' },
  { value: 'TERCIARIA', label: 'Terciária' },
  { value: 'LATENTE_RECENTE', label: 'Latente recente' },
  { value: 'LATENTE_TARDIA', label: 'Latente tardia' },
  { value: 'IGNORADO', label: 'Ignorado' },
];

const ESQUEMA_OPCOES = [
  { value: 'DOSE_UNICA', label: 'Dose única' },
  { value: '03_DOSES', label: '03 doses' },
];

const CLASSIFICACAO_TRATAMENTO_OPCOES = [
  { value: 'ADEQUADO', label: 'Adequado' },
  { value: 'INADEQUADO', label: 'Inadequado' },
  { value: 'NAO_REALIZADO', label: 'Não realizado' },
];

function labelDeOpcao(opcoes, valor) {
  if (!valor) return 'Não informado';
  return opcoes.find((item) => item.value === valor)?.label || valor;
}

function formatarBoolean(valor) {
  if (valor === true) return 'Sim';
  if (valor === false) return 'Não';
  return 'Não informado';
}

function formatarDataIso(data) {
  if (!data) return 'Não informado';
  const match = String(data).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : data;
}

function boolToSelect(val) {
  if (val === true) return 'true';
  if (val === false) return 'false';
  return '';
}

function selectToBool(val) {
  if (val === 'true') return true;
  if (val === 'false') return false;
  return null;
}

function textOrNull(val) {
  const trimmed = String(val ?? '').trim();
  return trimmed || null;
}

function montarOpcoesUnidade(unidades, idAtual, nomeAtual) {
  const opcoes = unidades.map((unidade) => ({ value: String(unidade.id), label: unidade.nome }));
  if (idAtual && !opcoes.some((opcao) => opcao.value === String(idAtual))) {
    opcoes.unshift({
      value: String(idAtual),
      label: `${nomeAtual || `Unidade #${idAtual}`} (vínculo histórico)`,
      disabled: true,
    });
  }
  return opcoes;
}

function criarFormDeFicha(ficha) {
  const pac = ficha?.paciente || {};
  const end = pac.endereco || {};
  const notif = ficha?.notificacao || {};
  const pre = ficha?.preNatal || {};
  const diag = ficha?.diagnostico || {};
  const tt = diag.testeTreponemico || {};
  const tnt = diag.testeNaoTreponemico || {};
  const parc = ficha?.parceiro || {};
  const trat = ficha?.tratamento || {};
  const seg = ficha?.seguimento || {};
  const vdrlMap = new Map((seg.vdrlMensal || []).map((v) => [Number(v.numero), v]));

  return {
    semanasGestacionais: ficha?.semanasGestacionais ?? '',
    statusAcompanhamento: ficha?.statusAcompanhamento || 'Acompanhamento ativo',
    paciente: {
      nome: pac.nome || '',
      cpf: pac.cpf || '',
      dataNascimento: pac.dataNascimento || '',
      nomeMae: pac.nomeMae || '',
      contato: pac.contato || '',
      racaCor: pac.racaCor || '',
      escolaridade: pac.escolaridade || '',
      endereco: {
        bairro: end.bairro || '',
        logradouro: end.logradouro || '',
        numero: end.numero || '',
        complemento: end.complemento || '',
        zona: end.zona || '',
      },
    },
    notificacao: {
      numero: notif.numero || '',
      unidadeNotificadoraId: notif.unidadeNotificadoraId ? String(notif.unidadeNotificadoraId) : '',
      equipeNotificadora: notif.equipeNotificadora || '',
      dataDiagnostico: notif.dataDiagnostico || '',
      dataNotificacao: notif.dataNotificacao || '',
    },
    preNatal: {
      realizouPreNatal: boolToSelect(pre.realizouPreNatal),
      unidadePreNatalId: pre.unidadePreNatalId ? String(pre.unidadePreNatalId) : '',
      equipePreNatal: pre.equipePreNatal || '',
      idadeGestacionalDiagnostico: pre.idadeGestacionalDiagnostico || '',
    },
    diagnostico: {
      classificacaoClinica: diag.classificacaoClinica || '',
      testeTreponemico: {
        resultado: tt.resultado || '',
        tipo: tt.tipo || '',
        data: tt.data || '',
      },
      testeNaoTreponemico: {
        resultado: tnt.resultado || '',
        titulacao: tnt.titulacao || '',
        data: tnt.data || '',
      },
    },
    parceiro: {
      convocado: boolToSelect(parc.convocado),
      tratado: boolToSelect(parc.tratado),
      tratadoConcomitante: boolToSelect(parc.tratadoConcomitante),
      esquemaTratamento: parc.esquemaTratamento || '',
      motivoNaoTratar: parc.motivoNaoTratar || '',
    },
    tratamento: {
      esquemaPrescrito: trat.esquemaPrescrito || '',
      medicamento: trat.medicamento || '',
      justificativaLesao: boolToSelect(trat.doseUnica?.justificativaLesao),
      reiniciado: boolToSelect(trat.reiniciado),
      justificativaReinicio: trat.justificativaReinicio || '',
    },
    seguimento: {
      classificacaoTratamento: seg.classificacaoTratamento || '',
      vdrlMensal: [1, 2, 3, 4, 5].map((numero) => {
        const item = vdrlMap.get(numero);
        return {
          numero,
          data: item?.data || '',
          titulacao: item?.titulacao || '',
        };
      }),
    },
  };
}

function validarFormularioLocal(form) {
  const erros = {};
  if (!form.paciente.nome.trim()) {
    erros['paciente.nome'] = 'Nome da gestante é obrigatório.';
  }
  if (!form.paciente.cpf.trim()) {
    erros['paciente.cpf'] = 'CPF é obrigatório.';
  }
  if (form.paciente.dataNascimento) {
    const hoje = new Date().toISOString().slice(0, 10);
    if (form.paciente.dataNascimento > hoje) {
      erros['paciente.dataNascimento'] = 'A data de nascimento não pode ser futura.';
    }
  }
  form.seguimento.vdrlMensal.forEach((item, idx) => {
    const temData = Boolean(item.data.trim());
    const temTit = Boolean(item.titulacao.trim());
    if ((temData && !temTit) || (!temData && temTit)) {
      erros[`seguimento.vdrlMensal[${idx}]`] = 'Informe data e titulação juntos para este VDRL.';
    }
  });
  return erros;
}

function montarPayload(form) {
  const vdrlPreenchidos = form.seguimento.vdrlMensal
    .filter((item) => item.data.trim() && item.titulacao.trim())
    .map((item) => ({
      numero: item.numero,
      data: item.data.trim(),
      titulacao: item.titulacao.trim(),
    }));

  return {
    paciente: {
      nome: form.paciente.nome.trim(),
      cpf: form.paciente.cpf.trim(),
      dataNascimento: textOrNull(form.paciente.dataNascimento),
      nomeMae: textOrNull(form.paciente.nomeMae),
      contato: textOrNull(form.paciente.contato),
      racaCor: textOrNull(form.paciente.racaCor),
      escolaridade: textOrNull(form.paciente.escolaridade),
      endereco: {
        bairro: textOrNull(form.paciente.endereco.bairro),
        logradouro: textOrNull(form.paciente.endereco.logradouro),
        numero: textOrNull(form.paciente.endereco.numero),
        complemento: textOrNull(form.paciente.endereco.complemento),
        zona: textOrNull(form.paciente.endereco.zona),
      },
    },
    notificacao: {
      numero: textOrNull(form.notificacao.numero),
      unidadeNotificadoraId: form.notificacao.unidadeNotificadoraId ? Number(form.notificacao.unidadeNotificadoraId) : null,
      equipeNotificadora: textOrNull(form.notificacao.equipeNotificadora),
      dataDiagnostico: textOrNull(form.notificacao.dataDiagnostico),
      dataNotificacao: textOrNull(form.notificacao.dataNotificacao),
    },
    preNatal: {
      realizouPreNatal: selectToBool(form.preNatal.realizouPreNatal),
      unidadePreNatalId: form.preNatal.unidadePreNatalId ? Number(form.preNatal.unidadePreNatalId) : null,
      equipePreNatal: textOrNull(form.preNatal.equipePreNatal),
      idadeGestacionalDiagnostico: textOrNull(form.preNatal.idadeGestacionalDiagnostico),
    },
    diagnostico: {
      classificacaoClinica: textOrNull(form.diagnostico.classificacaoClinica),
      testeTreponemico: {
        resultado: textOrNull(form.diagnostico.testeTreponemico.resultado),
        tipo: textOrNull(form.diagnostico.testeTreponemico.tipo),
        data: textOrNull(form.diagnostico.testeTreponemico.data),
      },
      testeNaoTreponemico: {
        resultado: textOrNull(form.diagnostico.testeNaoTreponemico.resultado),
        titulacao: textOrNull(form.diagnostico.testeNaoTreponemico.titulacao),
        data: textOrNull(form.diagnostico.testeNaoTreponemico.data),
      },
    },
    parceiro: {
      convocado: selectToBool(form.parceiro.convocado),
      tratado: selectToBool(form.parceiro.tratado),
      tratadoConcomitante: selectToBool(form.parceiro.tratadoConcomitante),
      esquemaTratamento: textOrNull(form.parceiro.esquemaTratamento),
      motivoNaoTratar: textOrNull(form.parceiro.motivoNaoTratar),
    },
    tratamento: {
      esquemaPrescrito: textOrNull(form.tratamento.esquemaPrescrito),
      medicamento: textOrNull(form.tratamento.medicamento),
      doseUnica: {
        justificativaLesao: selectToBool(form.tratamento.justificativaLesao),
      },
      reiniciado: selectToBool(form.tratamento.reiniciado),
      justificativaReinicio: textOrNull(form.tratamento.justificativaReinicio),
    },
    seguimento: {
      classificacaoTratamento: textOrNull(form.seguimento.classificacaoTratamento),
      ...(vdrlPreenchidos.length > 0 ? { vdrlMensal: vdrlPreenchidos } : {}),
    },
  };
}

function CampoLeitura({ label, valor, full = false }) {
  return (
    <div className={`ficha-materna__field${full ? ' ficha-materna__field--full' : ''}`}>
      <span className="ficha-materna__label">{label}</span>
      <span className="ficha-materna__value">{valor || 'Não informado'}</span>
    </div>
  );
}

function CampoTexto({ label, id, value, onChange, erro, type = 'text', maxLength, full = false }) {
  return (
    <div className={`ficha-materna__field${full ? ' ficha-materna__field--full' : ''}`}>
      <label className="ficha-materna__label" htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        className={`ficha-materna__input${erro ? ' ficha-materna__input--error' : ''}`}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
      {erro && <span className="ficha-materna__error">{erro}</span>}
    </div>
  );
}

function CampoSelect({ label, id, value, onChange, opcoes, erro, placeholder = 'Não informado' }) {
  return (
    <div className="ficha-materna__field">
      <label className="ficha-materna__label" htmlFor={id}>{label}</label>
      <select
        id={id}
        className={`ficha-materna__select${erro ? ' ficha-materna__input--error' : ''}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {opcoes.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>{opt.label}</option>
        ))}
      </select>
      {erro && <span className="ficha-materna__error">{erro}</span>}
    </div>
  );
}

const OPCOES_SIM_NAO = [
  { value: 'true', label: 'Sim' },
  { value: 'false', label: 'Não' },
];

export default function FichaMaterna({ codigo, onFichaAtualizada }) {
  const [ficha, setFicha] = useState(null);
  const [form, setForm] = useState(null);
  const [editando, setEditando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [erroSalvar, setErroSalvar] = useState('');
  const [errosCampos, setErrosCampos] = useState({});
  const [sucesso, setSucesso] = useState('');
  const [unidades, setUnidades] = useState([]);
  const [erroUnidades, setErroUnidades] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento('');
    try {
      const dados = await getFichaMaterna(codigo);
      setFicha(dados);
      setForm(criarFormDeFicha(dados));
    } catch (err) {
      setErroCarregamento(err?.message || 'Não foi possível carregar a ficha materna.');
    } finally {
      setCarregando(false);
    }
  }, [codigo]);

  useEffect(() => {
    const timerId = window.setTimeout(carregar, 0);
    return () => window.clearTimeout(timerId);
  }, [carregar]);

  useEffect(() => {
    let ativa = true;
    api('/unidades?ativas=true')
      .then((data) => { if (ativa) setUnidades(Array.isArray(data?.unidades) ? data.unidades : []); })
      .catch(() => { if (ativa) setErroUnidades('Não foi possível carregar as unidades ativas.'); });
    return () => { ativa = false; };
  }, []);

  function iniciarEdicao() {
    setForm(criarFormDeFicha(ficha));
    setErrosCampos({});
    setErroSalvar('');
    setSucesso('');
    setEditando(true);
  }

  function cancelarEdicao() {
    setForm(criarFormDeFicha(ficha));
    setErrosCampos({});
    setErroSalvar('');
    setEditando(false);
  }

  function atualizarCampo(caminho, valor) {
    setForm((prev) => {
      const next = structuredClone(prev);
      const partes = caminho.split('.');
      let ref = next;
      for (let i = 0; i < partes.length - 1; i += 1) {
        ref = ref[partes[i]];
      }
      ref[partes[partes.length - 1]] = valor;
      return next;
    });
  }

  function atualizarVdrl(index, campo, valor) {
    setForm((prev) => {
      const next = structuredClone(prev);
      next.seguimento.vdrlMensal[index][campo] = valor;
      return next;
    });
  }

  async function handleSalvar(event) {
    event.preventDefault();
    setErroSalvar('');
    setSucesso('');

    const errosLocais = validarFormularioLocal(form);
    if (Object.keys(errosLocais).length > 0) {
      setErrosCampos(errosLocais);
      setErroSalvar('Verifique os campos destacados antes de salvar.');
      return;
    }

    setErrosCampos({});
    setSalvando(true);
    try {
      const atualizada = await atualizarFichaMaterna(codigo, montarPayload(form));
      setFicha(atualizada);
      setForm(criarFormDeFicha(atualizada));
      setEditando(false);
      setSucesso('Ficha materna atualizada com sucesso.');
      if (onFichaAtualizada) await onFichaAtualizada();
    } catch (err) {
      setErroSalvar(err?.message || 'Não foi possível salvar a ficha materna.');
      if (err?.campos && typeof err.campos === 'object') {
        setErrosCampos(err.campos);
      }
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <p className="case-loading" role="status">Carregando ficha materna…</p>;
  }

  if (erroCarregamento || !ficha) {
    return (
      <Card padding="lg">
        <AlertBox variant="error" role="alert">{erroCarregamento || 'Ficha materna indisponível.'}</AlertBox>
        <div style={{ marginTop: 12 }}>
          <Button type="button" onClick={carregar}>Tentar novamente</Button>
        </div>
      </Card>
    );
  }

  const pac = ficha.paciente || {};
  const end = pac.endereco || {};
  const notif = ficha.notificacao || {};
  const pre = ficha.preNatal || {};
  const diag = ficha.diagnostico || {};
  const tt = diag.testeTreponemico || {};
  const tnt = diag.testeNaoTreponemico || {};
  const parc = ficha.parceiro || {};
  const trat = ficha.tratamento || {};
  const seg = ficha.seguimento || {};
  const unidadesNotificacao = montarOpcoesUnidade(unidades, notif.unidadeNotificadoraId, notif.unidadeNotificadoraNome);
  const unidadesPreNatal = montarOpcoesUnidade(unidades, pre.unidadePreNatalId, pre.unidadePreNatalNome);

  return (
    <form className="ficha-materna" onSubmit={handleSalvar} noValidate>
      <Card padding="lg">
        <div className="ficha-materna__toolbar">
          <div className="ficha-materna__toolbar-info">
            <h2>Ficha materna e acompanhamento gestacional</h2>
            <p>Dados cadastrais, notificação, pré-natal, exames, parceria, tratamento e VDRL gestacional.</p>
          </div>
          <div className="ficha-materna__actions">
            {!editando ? (
              <Button type="button" variant="primary" onClick={iniciarEdicao}>Editar ficha materna</Button>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={cancelarEdicao} disabled={salvando}>Cancelar</Button>
                <Button type="submit" variant="primary" disabled={salvando || Boolean(erroUnidades)}>
                  {salvando ? 'Salvando…' : 'Salvar alterações'}
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {sucesso && <AlertBox variant="success" role="status">{sucesso}</AlertBox>}
      {erroSalvar && <AlertBox variant="error" role="alert">{erroSalvar}</AlertBox>}
      {erroUnidades && editando && <AlertBox variant="error" role="alert">{erroUnidades} Atualize a tela para tentar novamente.</AlertBox>}

      {/* 1. Identificação */}
      <Card padding="lg">
        <h3 className="section-title">1. Identificação</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Nome da gestante" valor={pac.nome} />
            <CampoLeitura label="CPF" valor={pac.cpf} />
            <CampoLeitura label="Data de nascimento" valor={formatarDataIso(pac.dataNascimento)} />
            <CampoLeitura label="Nome da mãe" valor={pac.nomeMae} />
            <CampoLeitura label="Telefone" valor={pac.contato} />
            <CampoLeitura label="Raça/cor" valor={labelDeOpcao(RACA_COR_OPCOES, pac.racaCor)} />
            <CampoLeitura label="Escolaridade" valor={labelDeOpcao(ESCOLARIDADE_OPCOES, pac.escolaridade)} />
            <CampoLeitura label="Semanas gestacionais" valor={ficha.semanasGestacionais ?? 'Não informado'} />
            <CampoLeitura label="Status do acompanhamento" valor={ficha.statusAcompanhamento} />
            <CampoLeitura label="Bairro" valor={end.bairro} />
            <CampoLeitura label="Logradouro" valor={end.logradouro} />
            <CampoLeitura label="Número" valor={end.numero} />
            <CampoLeitura label="Complemento" valor={end.complemento} />
            <CampoLeitura label="Zona" valor={labelDeOpcao(ZONA_OPCOES, end.zona)} />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoTexto id="pac-nome" label="Nome da gestante *" value={form.paciente.nome} onChange={(v) => atualizarCampo('paciente.nome', v)} erro={errosCampos['paciente.nome']} maxLength={150} />
            <CampoTexto id="pac-cpf" label="CPF *" value={form.paciente.cpf} onChange={(v) => atualizarCampo('paciente.cpf', v)} erro={errosCampos['paciente.cpf']} maxLength={14} />
            <CampoTexto id="pac-nasc" label="Data de nascimento" type="date" value={form.paciente.dataNascimento} onChange={(v) => atualizarCampo('paciente.dataNascimento', v)} erro={errosCampos['paciente.dataNascimento']} />
            <CampoTexto id="pac-mae" label="Nome da mãe" value={form.paciente.nomeMae} onChange={(v) => atualizarCampo('paciente.nomeMae', v)} erro={errosCampos['paciente.nomeMae']} maxLength={150} />
            <CampoTexto id="pac-tel" label="Telefone" value={form.paciente.contato} onChange={(v) => atualizarCampo('paciente.contato', v)} erro={errosCampos['paciente.contato']} maxLength={30} />
            <CampoSelect id="pac-raca" label="Raça/cor" value={form.paciente.racaCor} onChange={(v) => atualizarCampo('paciente.racaCor', v)} opcoes={RACA_COR_OPCOES} erro={errosCampos['paciente.racaCor']} />
            <CampoSelect id="pac-esc" label="Escolaridade" value={form.paciente.escolaridade} onChange={(v) => atualizarCampo('paciente.escolaridade', v)} opcoes={ESCOLARIDADE_OPCOES} erro={errosCampos['paciente.escolaridade']} />
            <CampoLeitura label="Semanas gestacionais" valor={ficha.semanasGestacionais} />
            <CampoLeitura label="Status do acompanhamento" valor={ficha.statusAcompanhamento} />
            <CampoTexto id="end-bairro" label="Bairro" value={form.paciente.endereco.bairro} onChange={(v) => atualizarCampo('paciente.endereco.bairro', v)} erro={errosCampos['paciente.endereco.bairro']} maxLength={120} />
            <CampoTexto id="end-logr" label="Logradouro" value={form.paciente.endereco.logradouro} onChange={(v) => atualizarCampo('paciente.endereco.logradouro', v)} erro={errosCampos['paciente.endereco.logradouro']} maxLength={150} />
            <CampoTexto id="end-num" label="Número" value={form.paciente.endereco.numero} onChange={(v) => atualizarCampo('paciente.endereco.numero', v)} erro={errosCampos['paciente.endereco.numero']} maxLength={20} />
            <CampoTexto id="end-comp" label="Complemento" value={form.paciente.endereco.complemento} onChange={(v) => atualizarCampo('paciente.endereco.complemento', v)} erro={errosCampos['paciente.endereco.complemento']} maxLength={100} />
            <CampoSelect id="end-zona" label="Zona" value={form.paciente.endereco.zona} onChange={(v) => atualizarCampo('paciente.endereco.zona', v)} opcoes={ZONA_OPCOES} erro={errosCampos['paciente.endereco.zona']} />
          </div>
        )}
      </Card>

      {/* 2. Notificação */}
      <Card padding="lg">
        <h3 className="section-title">2. Notificação</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Número da notificação" valor={notif.numero} />
            <CampoLeitura label="Unidade notificadora" valor={notif.unidadeNotificadoraNome || (notif.unidadeNotificadoraId ? `Unidade #${notif.unidadeNotificadoraId}` : '')} />
            <CampoLeitura label="Equipe notificadora" valor={notif.equipeNotificadora} />
            <CampoLeitura label="Data do diagnóstico" valor={formatarDataIso(notif.dataDiagnostico)} />
            <CampoLeitura label="Data da notificação" valor={formatarDataIso(notif.dataNotificacao)} />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoTexto id="notif-num" label="Número da notificação" value={form.notificacao.numero} onChange={(v) => atualizarCampo('notificacao.numero', v)} erro={errosCampos['notificacao.numero']} maxLength={40} />
            <CampoSelect id="notif-unid" label="Unidade notificadora" value={form.notificacao.unidadeNotificadoraId} onChange={(v) => atualizarCampo('notificacao.unidadeNotificadoraId', v)} opcoes={unidadesNotificacao} erro={errosCampos['notificacao.unidadeNotificadoraId']} />
            <CampoTexto id="notif-eq" label="Equipe notificadora" value={form.notificacao.equipeNotificadora} onChange={(v) => atualizarCampo('notificacao.equipeNotificadora', v)} erro={errosCampos['notificacao.equipeNotificadora']} maxLength={150} />
            <CampoTexto id="notif-diag" label="Data do diagnóstico" type="date" value={form.notificacao.dataDiagnostico} onChange={(v) => atualizarCampo('notificacao.dataDiagnostico', v)} erro={errosCampos['notificacao.dataDiagnostico']} />
            <CampoTexto id="notif-data" label="Data da notificação" type="date" value={form.notificacao.dataNotificacao} onChange={(v) => atualizarCampo('notificacao.dataNotificacao', v)} erro={errosCampos['notificacao.dataNotificacao']} />
          </div>
        )}
      </Card>

      {/* 3. Pré-natal */}
      <Card padding="lg">
        <h3 className="section-title">3. Pré-natal</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Realizou pré-natal?" valor={formatarBoolean(pre.realizouPreNatal)} />
            <CampoLeitura label="Unidade do pré-natal" valor={pre.unidadePreNatalNome || (pre.unidadePreNatalId ? `Unidade #${pre.unidadePreNatalId}` : '')} />
            <CampoLeitura label="Equipe do pré-natal" valor={pre.equipePreNatal} />
            <CampoLeitura label="Idade gestacional no diagnóstico" valor={labelDeOpcao(IDADE_GESTACIONAL_OPCOES, pre.idadeGestacionalDiagnostico)} />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoSelect id="pre-realizou" label="Realizou pré-natal?" value={form.preNatal.realizouPreNatal} onChange={(v) => atualizarCampo('preNatal.realizouPreNatal', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['preNatal.realizouPreNatal']} />
            <CampoSelect id="pre-unid" label="Unidade do pré-natal" value={form.preNatal.unidadePreNatalId} onChange={(v) => atualizarCampo('preNatal.unidadePreNatalId', v)} opcoes={unidadesPreNatal} erro={errosCampos['preNatal.unidadePreNatalId']} />
            <CampoTexto id="pre-eq" label="Equipe do pré-natal" value={form.preNatal.equipePreNatal} onChange={(v) => atualizarCampo('preNatal.equipePreNatal', v)} erro={errosCampos['preNatal.equipePreNatal']} maxLength={150} />
            <CampoSelect id="pre-ig" label="Idade gestacional no diagnóstico" value={form.preNatal.idadeGestacionalDiagnostico} onChange={(v) => atualizarCampo('preNatal.idadeGestacionalDiagnostico', v)} opcoes={IDADE_GESTACIONAL_OPCOES} erro={errosCampos['preNatal.idadeGestacionalDiagnostico']} />
          </div>
        )}
      </Card>

      {/* 4. Exames e Classificação */}
      <Card padding="lg">
        <h3 className="section-title">4. Exames e classificação registrada</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Classificação clínica" valor={labelDeOpcao(CLASSIFICACAO_CLINICA_OPCOES, diag.classificacaoClinica)} />
            <CampoLeitura label="Teste treponêmico — resultado" valor={labelDeOpcao(RESULTADO_TESTE_OPCOES, tt.resultado)} />
            <CampoLeitura label="Teste treponêmico — tipo" valor={tt.tipo} />
            <CampoLeitura label="Teste treponêmico — data" valor={formatarDataIso(tt.data)} />
            <CampoLeitura label="Teste não treponêmico — resultado" valor={labelDeOpcao(RESULTADO_TESTE_OPCOES, tnt.resultado)} />
            <CampoLeitura label="Teste não treponêmico — titulação" valor={tnt.titulacao} />
            <CampoLeitura label="Teste não treponêmico — data" valor={formatarDataIso(tnt.data)} />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoSelect id="diag-class" label="Classificação clínica" value={form.diagnostico.classificacaoClinica} onChange={(v) => atualizarCampo('diagnostico.classificacaoClinica', v)} opcoes={CLASSIFICACAO_CLINICA_OPCOES} erro={errosCampos['diagnostico.classificacaoClinica']} />
            <CampoSelect id="tt-res" label="Teste treponêmico — resultado" value={form.diagnostico.testeTreponemico.resultado} onChange={(v) => atualizarCampo('diagnostico.testeTreponemico.resultado', v)} opcoes={RESULTADO_TESTE_OPCOES} erro={errosCampos['diagnostico.testeTreponemico.resultado']} />
            <CampoTexto id="tt-tipo" label="Teste treponêmico — tipo" value={form.diagnostico.testeTreponemico.tipo} onChange={(v) => atualizarCampo('diagnostico.testeTreponemico.tipo', v)} erro={errosCampos['diagnostico.testeTreponemico.tipo']} maxLength={100} />
            <CampoTexto id="tt-data" label="Teste treponêmico — data" type="date" value={form.diagnostico.testeTreponemico.data} onChange={(v) => atualizarCampo('diagnostico.testeTreponemico.data', v)} erro={errosCampos['diagnostico.testeTreponemico.data']} />
            <CampoSelect id="tnt-res" label="Teste não treponêmico — resultado" value={form.diagnostico.testeNaoTreponemico.resultado} onChange={(v) => atualizarCampo('diagnostico.testeNaoTreponemico.resultado', v)} opcoes={RESULTADO_TESTE_OPCOES} erro={errosCampos['diagnostico.testeNaoTreponemico.resultado']} />
            <CampoTexto id="tnt-tit" label="Teste não treponêmico — titulação" value={form.diagnostico.testeNaoTreponemico.titulacao} onChange={(v) => atualizarCampo('diagnostico.testeNaoTreponemico.titulacao', v)} erro={errosCampos['diagnostico.testeNaoTreponemico.titulacao']} maxLength={20} />
            <CampoTexto id="tnt-data" label="Teste não treponêmico — data" type="date" value={form.diagnostico.testeNaoTreponemico.data} onChange={(v) => atualizarCampo('diagnostico.testeNaoTreponemico.data', v)} erro={errosCampos['diagnostico.testeNaoTreponemico.data']} />
          </div>
        )}
      </Card>

      {/* 5. Parceria */}
      <Card padding="lg">
        <h3 className="section-title">5. Parceria</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Parceiro convocado?" valor={formatarBoolean(parc.convocado)} />
            <CampoLeitura label="Parceiro tratado?" valor={formatarBoolean(parc.tratado)} />
            <CampoLeitura label="Tratado concomitante à gestante?" valor={formatarBoolean(parc.tratadoConcomitante)} />
            <CampoLeitura label="Esquema do parceiro" valor={labelDeOpcao(ESQUEMA_OPCOES, parc.esquemaTratamento)} />
            <CampoLeitura label="Motivo de não tratar o parceiro" valor={parc.motivoNaoTratar} full />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoSelect id="parc-conv" label="Parceiro convocado?" value={form.parceiro.convocado} onChange={(v) => atualizarCampo('parceiro.convocado', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['parceiro.convocado']} />
            <CampoSelect id="parc-trat" label="Parceiro tratado?" value={form.parceiro.tratado} onChange={(v) => atualizarCampo('parceiro.tratado', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['parceiro.tratado']} />
            <CampoSelect id="parc-conc" label="Tratado concomitante à gestante?" value={form.parceiro.tratadoConcomitante} onChange={(v) => atualizarCampo('parceiro.tratadoConcomitante', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['parceiro.tratadoConcomitante']} />
            <CampoSelect id="parc-esq" label="Esquema do parceiro" value={form.parceiro.esquemaTratamento} onChange={(v) => atualizarCampo('parceiro.esquemaTratamento', v)} opcoes={ESQUEMA_OPCOES} erro={errosCampos['parceiro.esquemaTratamento']} />
            <CampoTexto id="parc-motivo" label="Motivo de não tratar o parceiro" value={form.parceiro.motivoNaoTratar} onChange={(v) => atualizarCampo('parceiro.motivoNaoTratar', v)} erro={errosCampos['parceiro.motivoNaoTratar']} maxLength={500} full />
          </div>
        )}
      </Card>

      {/* 6. Tratamento informado */}
      <Card padding="lg">
        <h3 className="section-title">6. Tratamento informado</h3>
        {!editando ? (
          <div className="ficha-materna__grid">
            <CampoLeitura label="Esquema prescrito" valor={labelDeOpcao(ESQUEMA_OPCOES, trat.esquemaPrescrito)} />
            <CampoLeitura label="Medicamento" valor={trat.medicamento} />
            <CampoLeitura label="Justificativa dose única (lesão primária/secundária)" valor={formatarBoolean(trat.doseUnica?.justificativaLesao)} />
            <CampoLeitura label="Tratamento reiniciado?" valor={formatarBoolean(trat.reiniciado)} />
            <CampoLeitura label="Classificação informada do tratamento" valor={labelDeOpcao(CLASSIFICACAO_TRATAMENTO_OPCOES, seg.classificacaoTratamento)} />
            <CampoLeitura label="Justificativa de reinício" valor={trat.justificativaReinicio} full />
          </div>
        ) : (
          <div className="ficha-materna__grid">
            <CampoSelect id="trat-esq" label="Esquema prescrito" value={form.tratamento.esquemaPrescrito} onChange={(v) => atualizarCampo('tratamento.esquemaPrescrito', v)} opcoes={ESQUEMA_OPCOES} erro={errosCampos['tratamento.esquemaPrescrito']} />
            <CampoTexto id="trat-med" label="Medicamento" value={form.tratamento.medicamento} onChange={(v) => atualizarCampo('tratamento.medicamento', v)} erro={errosCampos['tratamento.medicamento']} maxLength={150} />
            <CampoSelect id="trat-lesao" label="Justificativa dose única (lesão primária/secundária)" value={form.tratamento.justificativaLesao} onChange={(v) => atualizarCampo('tratamento.justificativaLesao', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['tratamento.doseUnica.justificativaLesao']} />
            <CampoSelect id="trat-rein" label="Tratamento reiniciado?" value={form.tratamento.reiniciado} onChange={(v) => atualizarCampo('tratamento.reiniciado', v)} opcoes={OPCOES_SIM_NAO} erro={errosCampos['tratamento.reiniciado']} />
            <CampoSelect id="trat-class" label="Classificação informada do tratamento" value={form.seguimento.classificacaoTratamento} onChange={(v) => atualizarCampo('seguimento.classificacaoTratamento', v)} opcoes={CLASSIFICACAO_TRATAMENTO_OPCOES} erro={errosCampos['seguimento.classificacaoTratamento']} />
            <CampoTexto id="trat-just-rein" label="Justificativa de reinício" value={form.tratamento.justificativaReinicio} onChange={(v) => atualizarCampo('tratamento.justificativaReinicio', v)} erro={errosCampos['tratamento.justificativaReinicio']} maxLength={500} full />
          </div>
        )}
        <p className="ficha-materna__note">
          Eventos de doses aplicadas, previstas ou interrompidas são registrados na aba <strong>Doses</strong>.
        </p>
      </Card>

      {/* 7. VDRL gestacional */}
      <Card padding="lg">
        <h3 className="section-title">7. VDRL gestacional</h3>
        {!editando ? (
          <div className="vdrl-table-container">
            <table className="vdrl-table">
              <thead>
                <tr>
                  <th>VDRL</th>
                  <th>Data</th>
                  <th>Titulação</th>
                </tr>
              </thead>
              <tbody>
                {(seg.vdrlMensal || []).map((item) => (
                  <tr key={item.numero}>
                    <td>{item.numero}º VDRL</td>
                    <td>{formatarDataIso(item.data)}</td>
                    <td>{item.titulacao || 'Não informado'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ficha-materna__vdrl-list">
            {form.seguimento.vdrlMensal.map((item, idx) => {
              const rowErr = errosCampos[`seguimento.vdrlMensal[${idx}]`];
              return (
                <div className="ficha-materna__vdrl-row" key={item.numero}>
                  <span className="ficha-materna__vdrl-title">{item.numero}º VDRL</span>
                  <CampoTexto
                    id={`vdrl-data-${item.numero}`}
                    label="Data do exame"
                    type="date"
                    value={item.data}
                    onChange={(v) => atualizarVdrl(idx, 'data', v)}
                    erro={errosCampos[`seguimento.vdrlMensal[${idx}].data`] || rowErr}
                  />
                  <CampoTexto
                    id={`vdrl-tit-${item.numero}`}
                    label="Titulação"
                    value={item.titulacao}
                    onChange={(v) => atualizarVdrl(idx, 'titulacao', v)}
                    erro={errosCampos[`seguimento.vdrlMensal[${idx}].titulacao`]}
                    maxLength={20}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </form>
  );
}
