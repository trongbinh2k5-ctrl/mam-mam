import React, { useEffect, useRef } from 'react';

/**
 * Native <dialog> modal wrapper supporting showModal(), light-dismiss (with Safari fallback),
 * Esc handling, returnValue cleanup, and mobile bottom-sheet / centered card styling.
 */
export default function ModalDialog({
  isOpen,
  onClose,
  labelledBy,
  ariaLabel,
  preventLightDismiss = false,
  className = '',
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss cho trình duyệt chưa hỗ trợ thuộc tính closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen || preventLightDismiss || 'closedBy' in HTMLDialogElement.prototype) {
      return undefined;
    }

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isOpen, preventLightDismiss]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby={preventLightDismiss ? 'none' : 'any'}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      onClose={handleClose}
      className={`text-slate-100 open:flex open:flex-col ${className}`}
    >
      {isOpen ? children : null}
    </dialog>
  );
}
