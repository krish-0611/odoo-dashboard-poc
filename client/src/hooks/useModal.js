import { useLayoutEffect, useRef } from 'react';

/**
 * Opens a native <dialog> as a modal while mounted and restores focus afterwards.
 * The dialog's content must fill it, so only backdrop clicks target the dialog itself.
 */
export function useModal(onClose) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  return {
    ref,
    onCancel: (event) => {
      event.preventDefault();
      onClose();
    },
    // Also covers Escape events that do not trigger the native cancel.
    onKeyDown: (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    },
    onClose: () => {
      // Ignore the delayed event from a StrictMode remount.
      if (ref.current && !ref.current.open) onClose();
    },
    onClick: (event) => {
      if (event.target === ref.current) onClose();
    },
  };
}
