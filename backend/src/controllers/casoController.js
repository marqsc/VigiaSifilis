function parsePagination(query) {
  const limite = query.limite === undefined ? 50 : Number(query.limite);
  const offset = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(limite) || limite < 1 || limite > 100
    || !Number.isInteger(offset) || offset < 0) return null;
  return { limite, offset };
}

function parseListQuery(query) {
  const allowed = new Set(['codigo', 'nome', 'limite', 'offset']);
  if (Object.keys(query).some((key) => !allowed.has(key))) return null;

  const pagination = parsePagination(query);
  if (!pagination) return null;

  let codigo;
  if (query.codigo !== undefined) {
    if (typeof query.codigo !== 'string') return null;
    codigo = query.codigo.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(codigo)) return null;
  }

  let nome;
  if (query.nome !== undefined) {
    if (typeof query.nome !== 'string') return null;
    nome = query.nome.trim();
    if (!nome || nome.length > 150) return null;
  }

  return { ...pagination, codigo, nome };
}

function createCasoController(casoService) {
  function enveloparFicha(ficha) {
    const { codigo, semanasGestacionais, statusAcompanhamento, paciente, atualizadoEm, ...grupos } = ficha;
    return {
      caso: { codigo, semanasGestacionais, statusAcompanhamento },
      paciente,
      ficha: {
        casoCodigo: codigo,
        ...grupos,
        referencias: {
          doses: `/api/casos/${encodeURIComponent(codigo)}/doses`,
          vdrl: `/api/casos/${encodeURIComponent(codigo)}/ficha-materna`,
          buscaAtiva: `/api/casos/${encodeURIComponent(codigo)}`,
        },
        atualizadoEm: atualizadoEm ?? null,
      },
    };
  }
  return {
    async listar(request, response, next) {
      const query = parseListQuery(request.query);
      if (!query) return response.status(400).json({ erro: 'Parâmetros de consulta inválidos.' });
      try {
        return response.status(200).json({ casos: await casoService.listar(query) });
      } catch (error) {
        return next(error);
      }
    },
    async consultar(request, response, next) {
      try {
        const caso = await casoService.consultar(request.params.codigo.toUpperCase());
        if (!caso) return response.status(404).json({ erro: 'Caso não encontrado.' });
        return response.status(200).json({ caso });
      } catch (error) {
        return next(error);
      }
    },
    async consultarFichaMaterna(request, response, next) {
      try {
        const caso = await casoService.consultarFichaMaterna(request.params.codigo.toUpperCase());
        if (!caso) return response.status(404).json({ erro: 'Caso não encontrado.' });
        return response.status(200).json(enveloparFicha(caso));
      } catch (error) {
        return next(error);
      }
    },
    async atualizarFichaMaterna(request, response, next) {
      try {
        const codigo = request.params.codigo.toUpperCase();
        const usuarioId = request.auth?.userId || null;
        const caso = await casoService.atualizarFichaMaterna(codigo, request.body, usuarioId);
        return response.status(200).json(enveloparFicha(caso));
      } catch (error) {
        return next(error);
      }
    },
    async cadastrar(request, response, next) {
      try {
        const resultado = await casoService.cadastrar(request.body);
        if (resultado.confirmacaoNecessaria) {
          return response.status(200).json({
            confirmacaoNecessaria: true,
            pacienteExistente: resultado.pacienteExistente,
          });
        }
        return response.status(201).json({ caso: resultado });
      } catch (error) {
        if (error.status === 409 && error.codigo) {
          return response.status(409).json({
            erro: error.message,
            codigo: error.codigo,
          });
        }
        return next(error);
      }
    },
    async atualizar(request, response, next) {
      try {
        const caso = await casoService.atualizar(request.params.codigo.toUpperCase(), request.body);
        return response.status(200).json({ caso });
      } catch (error) {
        return next(error);
      }
    },
    async registrarDose(request, response, next) {
      try {
        const codigo = request.params.codigo.toUpperCase();
        const usuarioId = request.auth?.userId || null;
        const caso = await casoService.registrarDose(codigo, request.body, usuarioId);
        return response.status(200).json({ caso });
      } catch (error) {
        return next(error);
      }
    },
    async listarDoses(request, response, next) {
      try {
        const codigo = request.params.codigo.toUpperCase();
        const doses = await casoService.listarDoses(codigo);
        if (doses === null) return response.status(404).json({ erro: 'Caso não encontrado.' });
        return response.status(200).json({ doses });
      } catch (error) {
        return next(error);
      }
    },
    async registrarBuscaAtiva(request, response, next) {
      try {
        const codigo = request.params.codigo.toUpperCase();
        const usuarioId = request.auth?.userId || null;
        const caso = await casoService.registrarBuscaAtiva(codigo, request.body, usuarioId);
        return response.status(200).json({ caso });
      } catch (error) {
        return next(error);
      }
    },
    async salvarSeguimento(request, response, next) {
      try {
        const codigo = request.params.codigo.toUpperCase();
        const caso = await casoService.salvarSeguimento(codigo, request.body);
        return response.status(200).json({ caso });
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = { createCasoController };
