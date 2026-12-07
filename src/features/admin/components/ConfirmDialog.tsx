import { AnimatePresence, motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Fenêtre de confirmation (suppression, refus…). Échap ou clic dehors pour annuler. */
export function ConfirmDialog({ open, title, children, confirmLabel, danger, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-void/70 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-card border hairline bg-graphite p-6"
          >
            <p className="text-[22px] leading-tight tracking-[-0.02em]">{title}</p>
            {children && <div className="mt-3 text-[15px] leading-[1.5] text-chalk/60">{children}</div>}
            <div className="mt-8 flex justify-end gap-3">
              <button type="button" onClick={onCancel} autoFocus className="rounded-tag px-4 py-2.5 label-mono text-chalk/60 hover:text-chalk">
                Annuler
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={
                  danger
                    ? 'rounded-tag bg-belt px-4 py-2.5 label-mono text-void hover:bg-belt/90'
                    : 'rounded-tag bg-tatami px-4 py-2.5 label-mono text-void hover:bg-tatami/90'
                }
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
