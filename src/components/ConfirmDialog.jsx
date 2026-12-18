import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/strings';

// Replaces the browser's confirm(), which shows up as a plain Android box.
export default function ConfirmDialog({ open, title, confirmLabel = t.dialog.remove, onConfirm, onCancel }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-[55] w-[min(20rem,calc(100vw-3rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border bg-popover p-6 text-center text-popover-foreground shadow-2xl">
          <AlertDialog.Title className="text-lg font-semibold break-words">{title}</AlertDialog.Title>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button variant="secondary" className="rounded-2xl" onClick={onCancel}>
              {t.dialog.cancel}
            </Button>
            <Button variant="destructive" className="rounded-2xl" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
