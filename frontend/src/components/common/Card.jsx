import './Card.css';

export default function Card({ children, className = '', padding = 'md' }) {
  return (
    <div className={`card card--padding-${padding} ${className}`}>
      {children}
    </div>
  );
}
