import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Check, Loader2, Lock, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { ProfileAvatar } from "@/components/profile-avatar";
import { formatarPreco, useCarrinhoIds, useCosmeticosPorUid, useLojaCatalogo } from "@/lib/loja";

declare global {
  interface Window {
    Stripe?: (key: string) => any;
  }
}

const STRIPE_SCRIPT = "https://js.stripe.com/dahlia/stripe.js";

function carregarStripe(): Promise<void> {
  if (window.Stripe) return Promise.resolve();
  const existente = document.querySelector<HTMLScriptElement>(`script[src="${STRIPE_SCRIPT}"]`);
  if (existente) {
    return new Promise((resolve, reject) => {
      existente.addEventListener("load", () => resolve());
      existente.addEventListener("error", () => reject(new Error("Falha ao carregar a Stripe.")));
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = STRIPE_SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Falha ao carregar a Stripe."));
    document.head.appendChild(script);
  });
}

const appearance = {
  theme: "night" as const,
  labels: "auto" as const,
  inputs: "spaced" as const,
  variables: {
    borderRadius: "10px",
    colorBackground: "#0b1220",
    colorDanger: "#f87171",
    colorPrimary: "#f5b93b",
    colorSuccess: "#34d399",
    colorText: "#e8eefc",
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "15px",
    spacingUnit: "4px",
  },
};

export default function LojaCheckout() {
  const { currentUser, userProfile } = useAuth();
  const [, setLocation] = useLocation();
  const { data: catalogo } = useLojaCatalogo();
  const carrinho = useCarrinhoIds();
  const cosmeticosMap = useCosmeticosPorUid();
  const [estado, setEstado] = useState<"carregando" | "pronto" | "pago" | "erro">("carregando");
  const [erro, setErro] = useState("");
  const montado = useRef(false);

  const itens = useMemo(
    () => (catalogo?.itens ?? []).filter((item) => carrinho.ids.includes(item.id)),
    [catalogo, carrinho.ids],
  );
  const total = itens.reduce((soma, item) => soma + item.precoFinal, 0);
  const foto = userProfile?.photoUrl ?? currentUser?.photoURL ?? null;
  const nome = userProfile?.username ?? "Você";

  useEffect(() => {
    if (montado.current || itens.length === 0 || !currentUser) return;
    montado.current = true;

    (async () => {
      try {
        const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
        if (!publishableKey) {
          throw new Error("A chave pública da Stripe (VITE_STRIPE_PUBLISHABLE_KEY) não está configurada.");
        }
        await carregarStripe();
        if (!window.Stripe) throw new Error("Stripe.js não carregou.");

        const resposta = await fetch("/api/loja/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid: currentUser.uid, itemIds: itens.map((item) => item.id) }),
        });
        const dados = await resposta.json();
        if (!resposta.ok || !dados.clientSecret) {
          throw new Error(dados?.error || "Não foi possível abrir o pagamento.");
        }

        const stripe = window.Stripe(publishableKey);
        const checkout = stripe.initCheckoutFormSdk({ clientSecret: dados.clientSecret, appearance });
        const form = checkout.createForm({ layout: "expanded" });
        form.mount("#checkout-form");

        const actions = await checkout.loadActions();
        if (actions.type === "success") {
          form.on("confirm", async (event: unknown) => {
            try {
              const result = await actions.actions.confirm({ formConfirmEvent: event });
              if (result?.type === "error") {
                setErro(result.error?.message || "Não foi possível confirmar o pagamento.");
                return;
              }
              await fetch(`/api/loja/checkout/${dados.sessionId}/sincronizar`, { method: "POST" }).catch(() => {});
              carrinho.limpar();
              setEstado("pago");
              setTimeout(() => setLocation("/loja?pago=1"), 1200);
            } catch (e) {
              setErro(String(e));
            }
          });
        }
        setEstado("pronto");
      } catch (e) {
        setErro(e instanceof Error ? e.message : String(e));
        setEstado("erro");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, catalogo]);

  if (!currentUser) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-16 text-center">
        <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-amber-300/60" />
        <h1 className="font-display text-2xl font-bold">Entre para finalizar a compra</h1>
        <p className="mt-2 text-sm text-muted-foreground">Seus itens ficam no carrinho depois do login.</p>
        <Button asChild className="mt-6">
          <Link href="/login">Entrar na conta</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-screen-lg px-4 py-8 sm:py-10">
      <Link href="/loja" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar para a lojinha
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Finalizar compra</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pagamento seguro processado pela Stripe.</p>

          <div className="mt-6 rounded-2xl border border-border bg-card/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <Lock className="h-3.5 w-3.5 text-emerald-300" /> Dados do pagamento
            </div>
            <div id="checkout-form" />
            {estado === "carregando" && (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Preparando o formulário...
              </div>
            )}
            {estado === "pago" && (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-emerald-300">
                <Check className="h-4 w-4" /> Pagamento concluído!
              </div>
            )}
            {erro && (
              <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {erro}
              </p>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-amber-300/20 bg-card/70 p-4">
          <h2 className="font-display text-lg font-bold text-foreground">Seu pedido</h2>
          <div className="mt-4 space-y-3">
            {itens.length === 0 ? (
              <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>
            ) : (
              itens.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <ProfileAvatar
                    photoUrl={foto}
                    username={nome}
                    size={44}
                    cosmeticos={{
                      uid: currentUser.uid,
                      insignia: item.tipo === "insignia" ? { nome: item.nome, config: item.config } : null,
                      moldura: item.tipo === "moldura" ? { nome: item.nome, config: item.config } : null,
                      cor: item.tipo === "cor" ? { nome: item.nome, config: item.config } : null,
                      efeito: item.tipo === "efeito" ? { nome: item.nome, config: item.config } : null,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{item.nome}</p>
                    <p className="text-[11px] text-muted-foreground">{item.descricao}</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-amber-200">{formatarPreco(item.precoFinal)}</span>
                </div>
              ))
            )}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="font-display text-xl font-bold text-foreground">{formatarPreco(total)}</span>
          </div>
          {currentUser && (
            <p className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <ProfileAvatar
                photoUrl={foto}
                username={nome}
                size={24}
                cosmeticos={cosmeticosMap.get(currentUser.uid) ?? null}
              />
              Itens aplicados na conta @{nome}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
