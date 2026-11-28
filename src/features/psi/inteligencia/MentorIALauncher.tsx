import { useState } from 'react';
import { MessageCircleHeart } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { MentorIAChat } from './MentorIAChat';

/** Botão fixo do Mentor IA: disponível em todas as áreas, sem criar novo menu. */
export function MentorIALauncher() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Abrir Mentor IA"
        className="psi-gradient-bg fixed bottom-24 right-5 z-40 inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold text-primary-foreground shadow-lg md:bottom-8">
        <MessageCircleHeart className="h-5 w-5" />Mentor IA
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="theme-psi flex w-full flex-col sm:max-w-lg">
          <SheetHeader><SheetTitle>Mentor IA</SheetTitle></SheetHeader>
          <div className="min-h-0 flex-1 pt-2"><MentorIAChat modo="participante" /></div>
        </SheetContent>
      </Sheet>
    </>
  );
}
