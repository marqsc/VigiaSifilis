import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Campo com ícone à esquerda e, para senha, botão de mostrar/ocultar.
export default function IconInput({ label, icon: Icon, type = 'text', error, hint, ...props }) {
  const [visivel, setVisivel] = useState(false)
  const ehSenha = type === 'password'
  return (
    <label className="icon-field">
      <span className="icon-field__label">{label}</span>
      <span className={`icon-field__box ${error ? 'icon-field__box--error' : ''}`}>
        {Icon && <Icon size={16} className="icon-field__icon" aria-hidden="true" />}
        <input type={ehSenha && visivel ? 'text' : type} {...props} />
        {ehSenha && (
          <button type="button" className="icon-field__toggle" onClick={() => setVisivel((v) => !v)} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}>
            {visivel ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </span>
      {hint && !error && <span className="icon-field__hint">{hint}</span>}
      {error && <span className="icon-field__error">{error}</span>}
    </label>
  )
}
