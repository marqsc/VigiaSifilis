import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import './Modal.css';

const FOCUSABLE_SELECTOR = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = '540px',
  disableClose = false,
}) {
  const dialogRef = useRef(null);
  const elementoAnteriorRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const disableCloseRef = useRef(disableClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
    disableCloseRef.current = disableClose;
  }, [disableClose, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const dialog = dialogRef.current;
    elementoAnteriorRef.current = document.activeElement;
    document.body.style.overflow = 'hidden';

    const focusInitial = () => {
      const closeButton = dialog?.querySelector('[data-modal-close]');
      const items = dialog?.querySelectorAll(FOCUSABLE_SELECTOR);
      (closeButton || items?.[0] || dialog)?.focus();
    };

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        if (!disableCloseRef.current) onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const items = [...(dialog?.querySelectorAll(FOCUSABLE_SELECTOR) || [])];
      if (!items.length) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    const frameId = window.requestAnimationFrame(focusInitial);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
      elementoAnteriorRef.current?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onMouseDown={() => { if (!disableClose) onClose(); }}>
      <div
        ref={dialogRef}
        className="modal-content"
        style={{ maxWidth }}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex="-1"
      >
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">{title}</h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => { if (!disableClose) onClose(); }}
            aria-label="Fechar modal"
            data-modal-close
            disabled={disableClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
