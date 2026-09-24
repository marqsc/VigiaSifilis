import './AlertBox.css';

export default function AlertBox({ children, variant = 'warning', className = '' }) {
  return (
    <div className={`alert-box alert-box--${variant} ${className}`}>
      {children}
    </div>
  );
}
