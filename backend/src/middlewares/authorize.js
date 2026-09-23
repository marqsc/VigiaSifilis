function authorize(...allowedProfiles) {
  return (request, response, next) => {
    if (!request.auth || !allowedProfiles.includes(request.auth.perfil)) return response.status(403).json({ erro: 'Acesso não autorizado.' });
    return next();
  };
}
module.exports = { authorize };
