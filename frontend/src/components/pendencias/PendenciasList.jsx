import { Link } from 'react-router-dom';
import Badge from '../common/Badge';
import Button from '../common/Button';
import './Pendencias.css';

function formatarDataHora(valor) {
  if (!valor) return 'Não informado';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(data);
}

export default function PendenciasList({ pendencias, mostrarCaso = false, onResolver }) {
  if (pendencias.length === 0) {
    return <p className="pendency-empty">Nenhuma pendência registrada.</p>;
  }

  return (
    <div className="pendency-list">
      {pendencias.map((pendencia) => (
        <article className="pendency-item" key={pendencia.id}>
          <div className="pendency-item__header">
            <div>
              {mostrarCaso && pendencia.caso?.codigo && (
                <Link className="pendency-item__case" to={`/casos/${pendencia.caso.codigo}`}>
                  Caso {pendencia.caso.codigo}
                </Link>
              )}
              <h3>{pendencia.categoria}</h3>
            </div>
            <Badge variant={pendencia.situacao === 'ABERTA' ? 'warning' : 'success'}>
              {pendencia.situacao === 'ABERTA' ? 'Aberta' : 'Resolvida'}
            </Badge>
          </div>

          <p className="pendency-item__description">{pendencia.descricao}</p>

          <dl className="pendency-item__meta">
            <div><dt>Registrada em</dt><dd>{formatarDataHora(pendencia.dataRegistro)}</dd></div>
            <div><dt>Responsável</dt><dd>{pendencia.responsavel?.nome || 'Não informado'}</dd></div>
          </dl>

          {pendencia.resolucao && (
            <div className="pendency-item__resolution">
              <strong>Resolução</strong>
              <p>{pendencia.resolucao.justificativa}</p>
              <span>
                {formatarDataHora(pendencia.resolucao.data)} · {pendencia.resolucao.responsavel?.nome || 'Responsável não informado'}
              </span>
            </div>
          )}

          {pendencia.situacao === 'ABERTA' && onResolver && (
            <div className="pendency-item__actions">
              <Button variant="outline" size="sm" onClick={() => onResolver(pendencia)}>
                Resolver pendência
              </Button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
