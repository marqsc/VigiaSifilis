import { useEffect, useState } from 'react';
import AlertBox from '../common/AlertBox';
import Button from '../common/Button';
import Modal from '../common/Modal';
import { listarUnidadesAtivas } from '../../services/casos';
import './ModalRegistrarDose.css';

const ZONAS = [
  { value: 'URBANA', label: 'Urbana' },
  { value: 'RURAL', label: 'Rural' },
  { value: 'PERIURBANA', label: 'Periurbana' },
];

const IDADES_GESTACIONAIS = [
  { value: '1_TRIMESTRE', label: '1º trimestre' },
  { value: '2_TRIMESTRE', label: '2º trimestre' },
  { value: '3_TRIMESTRE', label: '3º trimestre' },
  { value: 'NO_PARTO', label: 'No parto' },
];

const CLASSIFICACOES = [
  { value: 'PRIMARIA', label: 'Primária' },
  { value: 'SECUNDARIA', label: 'Secundária' },
  { value: 'TERCIARIA', label: 'Terciária' },
  { value: 'LATENTE_RECENTE', label: 'Latente recente' },
  { value: 'LATENTE_TARDIA', label: 'Latente tardia' },
  { value: 'IGNORADO', label: 'Ignorado' },
];

const RESULTADOS_TESTE = [
  { value: 'REAGENTE', label: 'Reagente' },
  { value: 'NAO_REAGENTE', label: 'Não reagente' },
  { value: 'NAO_REALIZADO', label: 'Não realizado' },
];

const ESQUEMAS = [
  { value: 'DOSE_UNICA', label: 'Dose única' },
  { value: '03_DOSES', label: '03 doses' },
];

function texto(valor) {
  return valor ?? '';
}

function booleanoTexto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function criarFormulario(dados) {
  const paciente = dados.paciente || {};
  const endereco = paciente.endereco || {};
  const notificacao = dados.ficha?.notificacao || {};
  const preNatal = dados.ficha?.preNatal || {};
  const diagnostico = dados.ficha?.diagnostico || {};
  const testeTreponemico = diagnostico.testeTreponemico || {};
  const testeNaoTreponemico = diagnostico.testeNaoTreponemico || {};
  const parceiro = dados.ficha?.parceiro || {};
  const tratamento = dados.ficha?.tratamento || {};
  const doseUnica = tratamento.doseUnica || {};

  return {
    nome: texto(paciente.nome),
    dataNascimento: texto(paciente.dataNascimento),
    nomeMae: texto(paciente.nomeMae),
    contato: texto(paciente.contato),
    racaCor: texto(paciente.racaCor),
    escolaridade: texto(paciente.escolaridade),
    bairro: texto(endereco.bairro),
    logradouro: texto(endereco.logradouro),
    numero: texto(endereco.numero),
    complemento: texto(endereco.complemento),
    zona: texto(endereco.zona),
    numeroNotificacao: texto(notificacao.numero),
    dataNotificacao: texto(notificacao.dataNotificacao),
    dataDiagnostico: texto(notificacao.dataDiagnostico),
    unidadeNotificadoraId: texto(notificacao.unidadeNotificadoraId),
    equipeNotificadora: texto(notificacao.equipeNotificadora),
    realizouPreNatal: preNatal.realizouPreNatal === null || preNatal.realizouPreNatal === undefined ? '' : String(preNatal.realizouPreNatal),
    unidadePreNatalId: texto(preNatal.unidadePreNatalId),
    equipePreNatal: texto(preNatal.equipePreNatal),
    idadeGestacionalDiagnostico: texto(preNatal.idadeGestacionalDiagnostico),
    classificacaoClinica: texto(diagnostico.classificacaoClinica),
    testeTreponemicoResultado: texto(testeTreponemico.resultado),
    testeTreponemicoTipo: texto(testeTreponemico.tipo),
    testeTreponemicoData: texto(testeTreponemico.data),
    testeNaoTreponemicoResultado: texto(testeNaoTreponemico.resultado),
    testeNaoTreponemicoTitulacao: texto(testeNaoTreponemico.titulacao),
    testeNaoTreponemicoData: texto(testeNaoTreponemico.data),
    parceiroConvocado: booleanoTexto(parceiro.convocado),
    parceiroTratado: booleanoTexto(parceiro.tratado),
    parceiroTratadoConcomitante: booleanoTexto(parceiro.tratadoConcomitante),
    parceiroEsquemaTratamento: texto(parceiro.esquemaTratamento),
    parceiroMotivoNaoTratar: texto(parceiro.motivoNaoTratar),
    esquemaPrescrito: texto(tratamento.esquemaPrescrito),
    medicamento: texto(tratamento.medicamento),
    justificativaLesaoDoseUnica: booleanoTexto(doseUnica.justificativaLesao),
    tratamentoReiniciado: booleanoTexto(tratamento.reiniciado),
    justificativaReinicio: texto(tratamento.justificativaReinicio),
  };
}

function valorOuNulo(valor) {
  const limpo = valor.trim();
  return limpo || null;
}

function booleanoOuNulo(valor) {
  return valor === '' ? null : valor === 'true';
}

function incluirUnidadeAtual(unidades, id, nome) {
  if (!id || unidades.some((unidade) => String(unidade.id) === String(id))) return unidades;
  return [{ id, nome: `${nome || 'Unidade atual'} (inativa)`, ativa: false }, ...unidades];
}

function criarPayload(formulario, inicial) {
  const paciente = {};
  const endereco = {};
  const notificacao = {};
  const preNatal = {};
  const mudou = (campo) => formulario[campo] !== inicial[campo];

  ['nome', 'dataNascimento', 'nomeMae', 'contato', 'racaCor', 'escolaridade'].forEach((campo) => {
    if (mudou(campo)) paciente[campo] = valorOuNulo(formulario[campo]);
  });
  ['bairro', 'logradouro', 'numero', 'complemento', 'zona'].forEach((campo) => {
    if (mudou(campo)) endereco[campo] = valorOuNulo(formulario[campo]);
  });
  if (Object.keys(endereco).length) paciente.endereco = endereco;

  if (mudou('numeroNotificacao')) notificacao.numero = valorOuNulo(formulario.numeroNotificacao);
  if (mudou('dataNotificacao')) notificacao.dataNotificacao = valorOuNulo(formulario.dataNotificacao);
  if (mudou('dataDiagnostico')) notificacao.dataDiagnostico = valorOuNulo(formulario.dataDiagnostico);
  if (mudou('unidadeNotificadoraId')) notificacao.unidadeNotificadoraId = formulario.unidadeNotificadoraId ? Number(formulario.unidadeNotificadoraId) : null;
  if (mudou('equipeNotificadora')) notificacao.equipeNotificadora = valorOuNulo(formulario.equipeNotificadora);

  if (mudou('realizouPreNatal')) preNatal.realizouPreNatal = formulario.realizouPreNatal === '' ? null : formulario.realizouPreNatal === 'true';
  if (mudou('unidadePreNatalId')) preNatal.unidadePreNatalId = formulario.unidadePreNatalId ? Number(formulario.unidadePreNatalId) : null;
  if (mudou('equipePreNatal')) preNatal.equipePreNatal = valorOuNulo(formulario.equipePreNatal);
  if (mudou('idadeGestacionalDiagnostico')) preNatal.idadeGestacionalDiagnostico = valorOuNulo(formulario.idadeGestacionalDiagnostico);

  const diagnostico = {};
  const testeTreponemico = {};
  const testeNaoTreponemico = {};
  if (mudou('classificacaoClinica')) diagnostico.classificacaoClinica = valorOuNulo(formulario.classificacaoClinica);
  if (mudou('testeTreponemicoResultado')) testeTreponemico.resultado = valorOuNulo(formulario.testeTreponemicoResultado);
  if (mudou('testeTreponemicoTipo')) testeTreponemico.tipo = valorOuNulo(formulario.testeTreponemicoTipo);
  if (mudou('testeTreponemicoData')) testeTreponemico.data = valorOuNulo(formulario.testeTreponemicoData);
  if (mudou('testeNaoTreponemicoResultado')) testeNaoTreponemico.resultado = valorOuNulo(formulario.testeNaoTreponemicoResultado);
  if (mudou('testeNaoTreponemicoTitulacao')) testeNaoTreponemico.titulacao = valorOuNulo(formulario.testeNaoTreponemicoTitulacao);
  if (mudou('testeNaoTreponemicoData')) testeNaoTreponemico.data = valorOuNulo(formulario.testeNaoTreponemicoData);
  if (Object.keys(testeTreponemico).length) diagnostico.testeTreponemico = testeTreponemico;
  if (Object.keys(testeNaoTreponemico).length) diagnostico.testeNaoTreponemico = testeNaoTreponemico;

  const parceiro = {};
  if (mudou('parceiroConvocado')) parceiro.convocado = booleanoOuNulo(formulario.parceiroConvocado);
  if (mudou('parceiroTratado')) parceiro.tratado = booleanoOuNulo(formulario.parceiroTratado);
  if (mudou('parceiroTratadoConcomitante')) parceiro.tratadoConcomitante = booleanoOuNulo(formulario.parceiroTratadoConcomitante);
  if (mudou('parceiroEsquemaTratamento')) parceiro.esquemaTratamento = valorOuNulo(formulario.parceiroEsquemaTratamento);
  if (mudou('parceiroMotivoNaoTratar')) parceiro.motivoNaoTratar = valorOuNulo(formulario.parceiroMotivoNaoTratar);

  const tratamento = {};
  const doseUnica = {};
  if (mudou('esquemaPrescrito')) tratamento.esquemaPrescrito = valorOuNulo(formulario.esquemaPrescrito);
  if (mudou('medicamento')) tratamento.medicamento = valorOuNulo(formulario.medicamento);
  if (mudou('justificativaLesaoDoseUnica')) doseUnica.justificativaLesao = booleanoOuNulo(formulario.justificativaLesaoDoseUnica);
  if (mudou('tratamentoReiniciado')) tratamento.reiniciado = booleanoOuNulo(formulario.tratamentoReiniciado);
  if (mudou('justificativaReinicio')) tratamento.justificativaReinicio = valorOuNulo(formulario.justificativaReinicio);
  if (Object.keys(doseUnica).length) tratamento.doseUnica = doseUnica;

  return {
    ...(Object.keys(paciente).length ? { paciente } : {}),
    ...(Object.keys(notificacao).length ? { notificacao } : {}),
    ...(Object.keys(preNatal).length ? { preNatal } : {}),
    ...(Object.keys(diagnostico).length ? { diagnostico } : {}),
    ...(Object.keys(parceiro).length ? { parceiro } : {}),
    ...(Object.keys(tratamento).length ? { tratamento } : {}),
  };
}

export default function ModalEditarFichaMaterna({ isOpen, onClose, onSalvar, dados, salvando = false }) {
  const [inicial] = useState(() => criarFormulario(dados));
  const [formulario, setFormulario] = useState(() => criarFormulario(dados));
  const [unidades, setUnidades] = useState([]);
  const [carregandoUnidades, setCarregandoUnidades] = useState(true);
  const [erroUnidades, setErroUnidades] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativa = true;
    listarUnidadesAtivas()
      .then((resultado) => { if (ativa) setUnidades(resultado); })
      .catch(() => { if (ativa) setErroUnidades('Não foi possível carregar as unidades. Tente novamente.'); })
      .finally(() => { if (ativa) setCarregandoUnidades(false); });
    return () => { ativa = false; };
  }, []);

  function atualizar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    setErro('');
  }

  async function enviar(event) {
    event.preventDefault();
    const payload = criarPayload(formulario, inicial);
    if (!Object.keys(payload).length) {
      setErro('Altere ao menos um campo para salvar.');
      return;
    }
    if (Object.hasOwn(payload.paciente || {}, 'nome') && !payload.paciente.nome) {
      setErro('Informe o nome completo da gestante.');
      return;
    }
    const resultado = await onSalvar(payload);
    if (!resultado?.ok) setErro(resultado?.erro || 'Não foi possível salvar a ficha materna. Tente novamente.');
  }

  const notificacao = dados.ficha?.notificacao || {};
  const preNatal = dados.ficha?.preNatal || {};
  const unidadesNotificadoras = incluirUnidadeAtual(unidades, notificacao.unidadeNotificadoraId, notificacao.unidadeNotificadoraNome);
  const unidadesPreNatal = incluirUnidadeAtual(unidades, preNatal.unidadePreNatalId, preNatal.unidadePreNatalNome);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar ficha materna" maxWidth="760px" disableClose={salvando}>
      <form className="modal-dose-form" onSubmit={enviar}>
        {erro && <AlertBox variant="error" role="alert">{erro}</AlertBox>}
        {erroUnidades && <AlertBox variant="warning" role="status">{erroUnidades}</AlertBox>}

        <fieldset className="ficha-form-group">
          <legend>Identificação e dados sociodemográficos</legend>
          <div className="ficha-form-grid">
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-nome">Nome completo</label><input id="ficha-nome" className="form-input" value={formulario.nome} onChange={(event) => atualizar('nome', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-nascimento">Data de nascimento</label><input id="ficha-nascimento" className="form-input" type="date" value={formulario.dataNascimento} onChange={(event) => atualizar('dataNascimento', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-contato">Contato</label><input id="ficha-contato" className="form-input" maxLength="30" value={formulario.contato} onChange={(event) => atualizar('contato', event.target.value)} disabled={salvando} /></div>
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-mae">Nome da mãe</label><input id="ficha-mae" className="form-input" maxLength="150" value={formulario.nomeMae} onChange={(event) => atualizar('nomeMae', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-raca">Raça/cor informada</label><input id="ficha-raca" className="form-input" maxLength="30" value={formulario.racaCor} onChange={(event) => atualizar('racaCor', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-escolaridade">Escolaridade</label><input id="ficha-escolaridade" className="form-input" maxLength="60" value={formulario.escolaridade} onChange={(event) => atualizar('escolaridade', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-bairro">Bairro</label><input id="ficha-bairro" className="form-input" maxLength="120" value={formulario.bairro} onChange={(event) => atualizar('bairro', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-zona">Zona/localidade</label><select id="ficha-zona" className="form-select" value={formulario.zona} onChange={(event) => atualizar('zona', event.target.value)} disabled={salvando}><option value="">Não informado</option>{ZONAS.map((zona) => <option key={zona.value} value={zona.value}>{zona.label}</option>)}</select></div>
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-logradouro">Logradouro</label><input id="ficha-logradouro" className="form-input" maxLength="150" value={formulario.logradouro} onChange={(event) => atualizar('logradouro', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-numero">Número</label><input id="ficha-numero" className="form-input" maxLength="20" value={formulario.numero} onChange={(event) => atualizar('numero', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-complemento">Complemento</label><input id="ficha-complemento" className="form-input" maxLength="100" value={formulario.complemento} onChange={(event) => atualizar('complemento', event.target.value)} disabled={salvando} /></div>
          </div>
        </fieldset>

        <fieldset className="ficha-form-group">
          <legend>Diagnóstico</legend>
          <div className="ficha-form-grid">
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-classificacao">Classificação registrada</label><select id="ficha-classificacao" className="form-select" value={formulario.classificacaoClinica} onChange={(event) => atualizar('classificacaoClinica', event.target.value)} disabled={salvando}><option value="">Não informada</option>{CLASSIFICACOES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-treponemico-resultado">Resultado do teste treponêmico</label><select id="ficha-teste-treponemico-resultado" className="form-select" value={formulario.testeTreponemicoResultado} onChange={(event) => atualizar('testeTreponemicoResultado', event.target.value)} disabled={salvando}><option value="">Não informado</option>{RESULTADOS_TESTE.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-treponemico-tipo">Tipo do teste treponêmico</label><input id="ficha-teste-treponemico-tipo" className="form-input" maxLength="100" value={formulario.testeTreponemicoTipo} onChange={(event) => atualizar('testeTreponemicoTipo', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-treponemico-data">Data do teste treponêmico</label><input id="ficha-teste-treponemico-data" className="form-input" type="date" value={formulario.testeTreponemicoData} onChange={(event) => atualizar('testeTreponemicoData', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-nao-treponemico-resultado">Resultado do teste não treponêmico</label><select id="ficha-teste-nao-treponemico-resultado" className="form-select" value={formulario.testeNaoTreponemicoResultado} onChange={(event) => atualizar('testeNaoTreponemicoResultado', event.target.value)} disabled={salvando}><option value="">Não informado</option>{RESULTADOS_TESTE.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-nao-treponemico-titulacao">Titulação informada</label><input id="ficha-teste-nao-treponemico-titulacao" className="form-input" maxLength="20" value={formulario.testeNaoTreponemicoTitulacao} onChange={(event) => atualizar('testeNaoTreponemicoTitulacao', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-teste-nao-treponemico-data">Data do teste não treponêmico</label><input id="ficha-teste-nao-treponemico-data" className="form-input" type="date" value={formulario.testeNaoTreponemicoData} onChange={(event) => atualizar('testeNaoTreponemicoData', event.target.value)} disabled={salvando} /></div>
          </div>
        </fieldset>

        <fieldset className="ficha-form-group">
          <legend>Parceiro</legend>
          <div className="ficha-form-grid">
            <div className="form-group"><label className="form-label" htmlFor="ficha-parceiro-convocado">Convocado</label><select id="ficha-parceiro-convocado" className="form-select" value={formulario.parceiroConvocado} onChange={(event) => atualizar('parceiroConvocado', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-parceiro-tratado">Tratado</label><select id="ficha-parceiro-tratado" className="form-select" value={formulario.parceiroTratado} onChange={(event) => atualizar('parceiroTratado', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-parceiro-concomitante">Tratado concomitantemente</label><select id="ficha-parceiro-concomitante" className="form-select" value={formulario.parceiroTratadoConcomitante} onChange={(event) => atualizar('parceiroTratadoConcomitante', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-parceiro-esquema">Esquema registrado</label><select id="ficha-parceiro-esquema" className="form-select" value={formulario.parceiroEsquemaTratamento} onChange={(event) => atualizar('parceiroEsquemaTratamento', event.target.value)} disabled={salvando}><option value="">Não informado</option>{ESQUEMAS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-parceiro-motivo">Motivo informado para não tratar</label><textarea id="ficha-parceiro-motivo" className="form-textarea" rows="3" maxLength="500" value={formulario.parceiroMotivoNaoTratar} onChange={(event) => atualizar('parceiroMotivoNaoTratar', event.target.value)} disabled={salvando} /></div>
          </div>
        </fieldset>

        <fieldset className="ficha-form-group">
          <legend>Tratamento operacional</legend>
          <div className="ficha-form-grid">
            <div className="form-group"><label className="form-label" htmlFor="ficha-esquema-prescrito">Esquema registrado</label><select id="ficha-esquema-prescrito" className="form-select" value={formulario.esquemaPrescrito} onChange={(event) => atualizar('esquemaPrescrito', event.target.value)} disabled={salvando}><option value="">Não informado</option>{ESQUEMAS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-medicamento">Medicamento informado</label><input id="ficha-medicamento" className="form-input" maxLength="150" value={formulario.medicamento} onChange={(event) => atualizar('medicamento', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-dose-unica">Justificativa de dose única informada</label><select id="ficha-dose-unica" className="form-select" value={formulario.justificativaLesaoDoseUnica} onChange={(event) => atualizar('justificativaLesaoDoseUnica', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-tratamento-reiniciado">Tratamento reiniciado</label><select id="ficha-tratamento-reiniciado" className="form-select" value={formulario.tratamentoReiniciado} onChange={(event) => atualizar('tratamentoReiniciado', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-justificativa-reinicio">Justificativa de reinício informada</label><textarea id="ficha-justificativa-reinicio" className="form-textarea" rows="3" maxLength="500" value={formulario.justificativaReinicio} onChange={(event) => atualizar('justificativaReinicio', event.target.value)} disabled={salvando} /></div>
          </div>
        </fieldset>

        <fieldset className="ficha-form-group">
          <legend>Informações de notificação</legend>
          <div className="ficha-form-grid">
            <div className="form-group"><label className="form-label" htmlFor="ficha-notificacao">Número da notificação</label><input id="ficha-notificacao" className="form-input" maxLength="40" value={formulario.numeroNotificacao} onChange={(event) => atualizar('numeroNotificacao', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-data-notificacao">Data da notificação</label><input id="ficha-data-notificacao" className="form-input" type="date" value={formulario.dataNotificacao} onChange={(event) => atualizar('dataNotificacao', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-data-diagnostico">Data do diagnóstico informada</label><input id="ficha-data-diagnostico" className="form-input" type="date" value={formulario.dataDiagnostico} onChange={(event) => atualizar('dataDiagnostico', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-unidade-notificadora">Unidade notificadora</label><select id="ficha-unidade-notificadora" className="form-select" value={formulario.unidadeNotificadoraId} onChange={(event) => atualizar('unidadeNotificadoraId', event.target.value)} disabled={salvando || carregandoUnidades}><option value="">Não informada</option>{unidadesNotificadoras.map((unidade) => <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>)}</select></div>
            <div className="form-group ficha-form-grid__wide"><label className="form-label" htmlFor="ficha-equipe-notificadora">Equipe notificadora</label><input id="ficha-equipe-notificadora" className="form-input" maxLength="150" value={formulario.equipeNotificadora} onChange={(event) => atualizar('equipeNotificadora', event.target.value)} disabled={salvando} /></div>
          </div>
        </fieldset>

        <fieldset className="ficha-form-group">
          <legend>Informações de pré-natal</legend>
          <div className="ficha-form-grid">
            <div className="form-group"><label className="form-label" htmlFor="ficha-pre-natal">Pré-natal informado</label><select id="ficha-pre-natal" className="form-select" value={formulario.realizouPreNatal} onChange={(event) => atualizar('realizouPreNatal', event.target.value)} disabled={salvando}><option value="">Não informado</option><option value="true">Sim</option><option value="false">Não</option></select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-unidade-pre-natal">Unidade de pré-natal</label><select id="ficha-unidade-pre-natal" className="form-select" value={formulario.unidadePreNatalId} onChange={(event) => atualizar('unidadePreNatalId', event.target.value)} disabled={salvando || carregandoUnidades}><option value="">Não informada</option>{unidadesPreNatal.map((unidade) => <option key={unidade.id} value={unidade.id}>{unidade.nome}</option>)}</select></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-equipe-pre-natal">Equipe de pré-natal</label><input id="ficha-equipe-pre-natal" className="form-input" maxLength="150" value={formulario.equipePreNatal} onChange={(event) => atualizar('equipePreNatal', event.target.value)} disabled={salvando} /></div>
            <div className="form-group"><label className="form-label" htmlFor="ficha-idade-gestacional">Idade gestacional informada</label><select id="ficha-idade-gestacional" className="form-select" value={formulario.idadeGestacionalDiagnostico} onChange={(event) => atualizar('idadeGestacionalDiagnostico', event.target.value)} disabled={salvando}><option value="">Não informada</option>{IDADES_GESTACIONAIS.map((idade) => <option key={idade.value} value={idade.value}>{idade.label}</option>)}</select></div>
          </div>
        </fieldset>

        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar ficha materna'}</Button>
        </div>
      </form>
    </Modal>
  );
}
