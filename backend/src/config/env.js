function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Variável obrigatória ausente: ${name}`);
  return value;
}

function loadConfig() {
  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < 32) throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres.');

  const isProduction = process.env.NODE_ENV === 'production';
  const corsOrigin = process.env.CORS_ORIGIN;

  if (isProduction) {
    if (!corsOrigin) throw new Error('CORS_ORIGIN é obrigatório em produção.');
    if (corsOrigin === '*') throw new Error('CORS_ORIGIN curinga (*) não é permitido em produção.');
  }

  return {
    port: Number(process.env.PORT || 3001),
    corsOrigin: corsOrigin || 'http://localhost:3000',
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    db: { host: required('DB_HOST'), port: Number(required('DB_PORT')), database: required('DB_NAME'), user: required('DB_USER'), password: required('DB_PASSWORD') },
  };
}

module.exports = { loadConfig };
