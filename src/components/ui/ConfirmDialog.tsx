import { useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Sheet } from './Sheet';

interface Props {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<unknown> | void;
  onClose: () => void;
}

/** Confirmação explícita — usada só em ações destrutivas. */
export function ConfirmDialog({ open, title, message, confirmLabel, danger, onConfirm, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="lg"
            block
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
          <Button variant="ghost" block onClick={onClose}>
            Cancelar
          </Button>
        </>
      }
    >
      <div className="sheet__text">{message}</div>
    </Sheet>
  );
}
