function notFoundHandler(_request, response) {
  return response.status(404).json({ erro: 'Recurso não encontrado.' });
}

function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;
  if (error instanceof SyntaxError && Object.hasOwn(error, 'body')) return response.status(400).json({ erro: 'JSON inválido.' });
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ erro: error.message });
  }
  return response.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { notFoundHandler, errorHandler };
