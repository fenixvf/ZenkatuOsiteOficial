import { useState } from "react";
import { Gift, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { useResgatarCodigo } from "@/lib/loja";

/** Botão do cabeçalho com o campo para resgatar um código de personalização. */
export function CodigoResgate() {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const resgatar = useResgatarCodigo();
  const [open, setOpen] = useState(false);
  const [codigo, setCodigo] = useState("");

  if (!currentUser) return null;

  const enviar = async () => {
    const valor = codigo.trim();
    if (!valor) return;
    try {
      const resultado = await resgatar.mutateAsync({ uid: currentUser.uid, codigo: valor });
      toast({
        title: "Código resgatado!",
        description: `${resultado.item.nome} agora está no seu inventário do perfil.`,
      });
      setCodigo("");
      setOpen(false);
    } catch (e) {
      toast({
        title: "Não foi possível resgatar",
        description: e instanceof Error ? e.message : String(e),
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Resgatar código de personalização"
        className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Gift className="h-5 w-5" />
        <span className="hidden text-xs font-semibold sm:inline">Código</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-amber-300" /> Resgatar código
            </DialogTitle>
            <DialogDescription>
              Digite o código que você recebeu. Cada código tem um limite de resgates.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
          >
            <Input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="ZEN-XXXXXXXX"
              aria-label="Código de personalização"
              autoFocus
              maxLength={40}
              className="font-mono tracking-wider uppercase"
            />
            <DialogFooter className="flex-row justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={resgatar.isPending || !codigo.trim()}
                className="gap-2"
              >
                {resgatar.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Gift className="h-4 w-4" />
                )}
                Resgatar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
