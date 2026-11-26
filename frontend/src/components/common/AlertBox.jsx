import './AlertBox.css';

export default function AlertBox({ children, variant = 'warning', className = '', role }) {
  return (
    <div role={role} className={`alert-box alert-box--${variant} ${className}`}>
      {children}
    </div>
  );
}
