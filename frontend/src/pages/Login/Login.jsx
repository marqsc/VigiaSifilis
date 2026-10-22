import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import './Login.css';

const initialValues = { email: '', senha: '' };

function getErrorMessage(error) {
  if (error.status === 400) return error.message || 'Verifique o e-mail e a senha informados.';
  if (error.status === 401) {
    return 'Não foi possível entrar com os dados informados. Verifique usuário e senha.';
  }
  return error.message || 'Não foi possível acessar o serviço agora. Tente novamente em alguns instantes.';
}

function destinoAposLogin(location) {
  const from = location.state?.from;
  if (typeof from === 'string' && from) return from;
  if (from?.pathname) return from.pathname;
  return '/casos/VS-0251';
}

export default function Login() {
  const { usuario, login } = useAuth();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const destino = destinoAposLogin(location);

  if (usuario) return <Navigate to={destino} replace />;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((currentValues) => ({ ...currentValues, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const email = values.email.trim();
    if (!email || !values.senha) {
      setError('Informe seu usuário ou e-mail e sua senha.');
      return;
    }
    setIsSubmitting(true);
    try {
      await login(email, values.senha);
      navigate(destino, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-page__institutional" aria-label="VigiaSifilis">
        <div className="login-page__brand">
          <span className="login-page__brand-icon">
            <ShieldCheck aria-hidden="true" />
          </span>
          VigiaSifilis
        </div>
        <div className="login-page__message">
          <h1>Cuidado coordenado, no tempo certo.</h1>
          <p>
            Acompanhamento operacional de gestantes, tratamento e desfechos em toda a rede de
            cuidado.
          </p>
        </div>
        <p className="login-page__services">VIEP · CAAV · Maternidade · APS</p>
      </section>
      <section className="login-page__form-area" aria-labelledby="login-title">
        <form className="login-card" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
          <h2 id="login-title">Acesse sua conta</h2>
          <p className="login-card__intro">Entre com seu usuário e senha.</p>
          {error && (
            <p className="login-card__error" role="alert">
              {error}
            </p>
          )}
          <div className="login-card__field">
            <label htmlFor="email">Usuário/E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              value={values.email}
              onChange={handleChange}
              placeholder="nome@exemplo.com"
              required
              disabled={isSubmitting}
            />
          </div>
          <div className="login-card__field">
            <label htmlFor="unidade">Unidade</label>
            <input
              id="unidade"
              type="text"
              value="Disponível após a configuração da unidade"
              disabled
              aria-describedby="unidade-help"
            />
            <p id="unidade-help" className="login-card__field-help">
              A seleção de unidade será disponibilizada após a configuração do vínculo.
            </p>
          </div>
          <div className="login-card__field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              value={values.senha}
              onChange={handleChange}
              required
              disabled={isSubmitting}
            />
          </div>
          <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? 'Entrando…' : 'Entrar'}
          </Button>
          {isSubmitting && (
            <p className="login-card__loading" role="status" aria-live="polite">
              Validando seus dados…
            </p>
          )}
          <p className="login-card__support">
            Problemas de acesso? Procure o administrador da unidade.
          </p>
        </form>
      </section>
    </main>
  );
}
