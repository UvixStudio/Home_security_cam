import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/strings';

// Centered window over a blurred screen. The X, a tap on the blur and Back/Escape all close it.
export default function Modal({ open, onClose, title, children }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[55] bg-black/55 backdrop-blur-md" />
        <Dialog.Popup className="surface fixed left-1/2 top-1/2 z-[55] w-[min(22rem,calc(100vw-2.5rem))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border bg-popover p-5 text-popover-foreground shadow-2xl">
          <Dialog.Title className="mb-4 px-10 text-center text-lg font-semibold">{title}</Dialog.Title>
          {children}
          {/* Last in the DOM so the text field, not the X, gets focus on open. */}
          <Dialog.Close render={<Button variant="ghost" size="icon" className="absolute right-3 top-3" aria-label={t.camera.close} />}>
            <X />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
