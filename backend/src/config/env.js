function required(name, environment) {
  const value = environment[name];
  if (!value) throw new Error(`Variável obrigatória ausente: ${name}`);
  return value;
}

function loadConfig(environment = process.env) {
  const jwtSecret = required('JWT_SECRET', environment);
  if (jwtSecret.length < 32) throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres.');
  const corsOrigin = environment.CORS_ORIGIN || 'http://localhost:3000';
  if (environment.NODE_ENV === 'production' && corsOrigin === '*') {
    throw new Error('CORS_ORIGIN não pode usar curinga em produção.');
  }
  return {
    port: Number(environment.PORT || 3001),
    corsOrigin,
    jwtSecret,
    jwtExpiresIn: environment.JWT_EXPIRES_IN || '8h',
    db: { host: required('DB_HOST', environment), port: Number(required('DB_PORT', environment)), database: required('DB_NAME', environment), user: required('DB_USER', environment), password: required('DB_PASSWORD', environment) },
  };
}

module.exports = { loadConfig };
