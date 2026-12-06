import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';
import './Sheet.css';

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Rodapé com botões de ação. */
  footer?: ReactNode;
  /** Se informado, o conteúdo vira um <form> (Enter no teclado envia). */
  onSubmit?: () => void;
  /** Foca o primeiro campo ao abrir (abre o teclado). Padrão: true. */
  autoFocus?: boolean;
}

/**
 * Painel que sobe da parte de baixo da tela — perto do polegar.
 * Fecha ao tocar fora, no X ou com Esc.
 */
export function Sheet({ open, title, onClose, children, footer, onSubmit, autoFocus = true }: SheetProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Guarda a função mais recente sem reexecutar o efeito a cada render.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Foca o primeiro campo (abre o teclado) ou o próprio painel.
    const first = autoFocus ? panel.current?.querySelector<HTMLElement>('input, textarea') : null;
    (first ?? panel.current)?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const body = (
    <>
      <div className="sheet__body">{children}</div>
      {footer && <div className="sheet__footer">{footer}</div>}
    </>
  );

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={panel}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet__head">
          <h2 id={titleId} className="sheet__title">{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>
            <X size={22} />
          </IconButton>
        </div>
        {onSubmit ? (
          <form
            noValidate
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            {body}
          </form>
        ) : (
          body
        )}
      </div>
    </div>
  );
}
