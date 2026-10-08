class AppError extends Error {
  constructor(status, message, campos) {
    super(message);
    this.status = status;
    this.campos = campos;
  }
}
class ValidationError extends AppError { constructor(message, campos) { super(400, message, campos); } }
class NotFoundError extends AppError { constructor(message = 'Recurso não encontrado.') { super(404, message); } }
class ConflictError extends AppError { constructor(message) { super(409, message); } }

module.exports = { AppError, ValidationError, NotFoundError, ConflictError };
