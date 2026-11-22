import './AlertBox.css';

export default function AlertBox({ children, variant = 'warning', className = '', ...props }) {
  return (
    <div className={`alert-box alert-box--${variant} ${className}`} {...props}>
      {children}
    </div>
  );
}
