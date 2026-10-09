function notFoundHandler(_request, response) {
  return response.status(404).json({ erro: 'Recurso não encontrado.' });
}

function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;
  if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) return response.status(400).json({ erro: 'JSON inválido.' });
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    const corpo = { erro: error.message };
    if (
      error.status === 400
      && error.campos
      && typeof error.campos === 'object'
      && !Array.isArray(error.campos)
    ) {
      corpo.campos = error.campos;
    }
    return response.status(error.status).json(corpo);
  }
  return response.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { notFoundHandler, errorHandler };
