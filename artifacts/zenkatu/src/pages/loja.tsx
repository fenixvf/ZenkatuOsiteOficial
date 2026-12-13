import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Gem,
  Loader2,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { ProfileAvatar, ProfileBadge, estiloDoNome } from "@/components/profile-avatar";
import {
  ANIMACOES,
  RARIDADES,
  TIPOS,
  cosmeticosDoItem,
  formatarPreco,
  useCarrinhoIds,
  useCosmeticosPorUid,
  useEquiparItem,
  useLojaCatalogo,
  useMeusItens,
  type CosmeticoPerfil,
  type LojaItem,
  type LojaRaridade,
} from "@/lib/loja";

type FiltroTipo = "todos" | LojaItem["tipo"];

function previewDoItem(
  item: LojaItem,
  base: CosmeticoPerfil | null | undefined,
  uid: string,
): CosmeticoPerfil {
  // O helper aplica o item principal e também as combinações dele.
  return cosmeticosDoItem(item, base, uid);
}

function ItemPreview({
  item,
  base,
  uid,
  nome,
  foto,
}: {
  item: LojaItem;
  base: CosmeticoPerfil | null | undefined;
  uid: string;
  nome: string;
  foto: string | null;
}) {
  const cosmeticos = previewDoItem(item, base, uid);
  return (
    <div className="relative flex flex-col items-center gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-4">
      <ProfileAvatar photoUrl={foto} username={nome} size={84} cosmeticos={cosmeticos} />
      <span className="flex max-w-full items-center gap-1">
        <span className="truncate text-sm font-semibold" style={estiloDoNome(cosmeticos)}>
          {nome || "Seu nome"}
        </span>
        <ProfileBadge cosmeticos={cosmeticos} />
        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
      </span>
      {(item.config.extras?.length ?? 0) > 0 && (
        <span className="flex flex-wrap justify-center gap-1">
          {item.config.extras?.map((extra) => (
            <span
              key={extra.tipo}
              className="rounded-full border border-violet-300/40 bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-200"
            >
              + {TIPOS[extra.tipo].label}
            </span>
          ))}
        </span>
      )}
      <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Prévia no perfil</span>
    </div>
  );
}

export default function Loja() {
  const { currentUser, userProfile, isAdmin } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const { data: catalogo, isLoading, isError, refetch } = useLojaCatalogo();
  const cosmeticosMap = useCosmeticosPorUid();
  const { data: meusItens } = useMeusItens(currentUser?.uid);
  const equipar = useEquiparItem();
  const carrinho = useCarrinhoIds();

  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<FiltroTipo>("todos");
  const [raridade, setRaridade] = useState<"todas" | LojaRaridade>("todas");
  const [categoria, setCategoria] = useState<number | "todas">("todas");
  const [colecao, setColecao] = useState<number | "todas">("todas");

  const config = catalogo?.config ?? {};
  const itens = useMemo(() => (catalogo?.itens ?? []).filter((item) => item.ativo), [catalogo]);
  const meusIds = useMemo(() => new Set((meusItens ?? []).map((entrada) => entrada.itemId)), [meusItens]);
  const meusCosmeticos = cosmeticosMap.get(currentUser?.uid ?? "") ?? null;
  const foto = userProfile?.photoUrl ?? currentUser?.photoURL ?? null;
  const nome = userProfile?.username ?? currentUser?.displayName ?? "Você";

  const termo = busca.trim().toLowerCase();
  const filtrados = itens.filter(
    (item) =>
      (tipo === "todos" || item.tipo === tipo) &&
      (raridade === "todas" || item.raridade === raridade) &&
      (categoria === "todas" || item.categoriaId === categoria) &&
      (colecao === "todas" || item.colecaoId === colecao) &&
      (!termo || item.nome.toLowerCase().includes(termo) || item.descricao.toLowerCase().includes(termo)),
  );

  const noCarrinho = itens.filter((item) => carrinho.ids.includes(item.id));
  const total = noCarrinho.reduce((soma, item) => soma + item.precoFinal, 0);
  const destaque = itens.find((item) => item.tipo === "moldura") ?? itens[0];

  const adicionar = (item: LojaItem) => {
    if (!currentUser) {
      toast({ title: "Entre na sua conta", description: "Você precisa de uma conta para comprar." });
      return;
    }
    if (meusIds.has(item.id)) return;
    if (carrinho.ids.includes(item.id)) {
      carrinho.remover(item.id);
      return;
    }
    carrinho.adicionar(item.id);
    toast({ title: "Adicionado ao carrinho", description: item.nome });
  };

  const alternarEquipado = async (item: LojaItem, equipado: boolean) => {
    if (!currentUser) return;
    try {
      await equipar.mutateAsync({ uid: currentUser.uid, itemId: item.id });
      toast({
        title: equipado ? "Item removido do perfil" : "Item aplicado no perfil",
        description: item.nome,
      });
    } catch (e) {
      toast({ title: "Não foi possível aplicar", description: String(e), variant: "destructive" });
    }
  };

  const colecoesAtivas = catalogo?.colecoes ?? [];

  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="pb-28">
      <div className="relative overflow-hidden border-b border-border/60 bg-[radial-gradient(ellipse_at_top,rgba(245,185,59,0.16),transparent_60%)]">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="container relative mx-auto max-w-screen-xl px-4 py-10 sm:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">
                <ShoppingBag className="h-3.5 w-3.5" /> Vitrine da comunidade
              </span>
              <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                {config.titulo || "Lojinha da Zenkatu"}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {config.subtitulo || "Personalize seu perfil e apareça com estilo em toda a comunidade."}
              </p>

              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {[
                  { icon: Gem, texto: "Compra única, sua para sempre" },
                  { icon: BadgeCheck, texto: "Pagamento seguro pela Stripe" },
                  { icon: Sparkles, texto: "Aparece no Descobrir e nos comentários" },
                ].map(({ icon: Icon, texto }) => (
                  <span
                    key={texto}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/70 px-2.5 py-1.5 text-muted-foreground"
                  >
                    <Icon className="h-3.5 w-3.5 text-amber-300" /> {texto}
                  </span>
                ))}
              </div>

              {config.aviso ? (
                <p className="mt-4 text-xs text-muted-foreground/80">{config.aviso}</p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="gap-2 font-display font-semibold">
                  <a href="#prateleira">
                    Ver itens <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
                {isAdmin && (
                  <Button asChild variant="outline" className="gap-2" data-testid="link-admin-loja">
                    <Link href="/admin/loja">
                      <Wand2 className="h-4 w-4" /> Configurar loja
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {destaque ? (
              <div className="relative mx-auto w-full max-w-xs rounded-2xl border border-amber-300/25 bg-card/90 p-5 shadow-[0_18px_60px_-24px_rgba(245,185,59,0.55)]">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200">
                  <span>Prévia ao vivo</span>
                  <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-amber-200">
                    {RARIDADES[destaque.raridade].label}
                  </span>
                </div>
                <div className="mt-4">
                  <ItemPreview
                    item={destaque}
                    base={meusCosmeticos}
                    uid={currentUser?.uid ?? "preview"}
                    nome={nome}
                    foto={foto}
                  />
                </div>
                <p className="mt-3 text-center font-display text-lg font-bold text-foreground">{destaque.nome}</p>
                <p className="mt-1 text-center text-xs text-muted-foreground">{destaque.descricao}</p>
                <Button
                  onClick={() => adicionar(destaque)}
                  disabled={meusIds.has(destaque.id)}
                  className="mt-4 w-full gap-2"
                >
                  {meusIds.has(destaque.id) ? (
                    <>
                      <Check className="h-4 w-4" /> Já é seu
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" /> {formatarPreco(destaque.precoFinal)}
                    </>
                  )}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-screen-xl px-4">
        {location.includes("pago=1") && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <Check className="h-4 w-4" /> Pagamento concluído. Seu item aparece em "Meus itens".
          </div>
        )}

        {/* Coleções */}
        {colecoesAtivas.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">Coleções</h2>
                <p className="text-xs text-muted-foreground">Conjuntos com desconto para montar o visual completo.</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {colecoesAtivas.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setColecao(colecao === item.id ? "todas" : item.id)}
                  aria-pressed={colecao === item.id}
                  className={`group flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                    colecao === item.id
                      ? "border-amber-300/60 bg-amber-300/10"
                      : "border-border bg-card/70 hover:border-amber-300/40"
                  }`}
                >
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-300/25 bg-background">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <Sparkles className="h-6 w-6 text-amber-300" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-display text-lg font-bold text-foreground">{item.nome}</span>
                      {item.desconto > 0 && (
                        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          -{item.desconto}%
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">{item.descricao}</span>
                    <span className="mt-1 block text-[11px] text-muted-foreground/70">
                      {item.totalItens ?? 0} {(item.totalItens ?? 0) === 1 ? "item" : "itens"}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Filtros */}
        <section id="prateleira" className="mt-10">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card/60 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                  placeholder="Buscar moldura, insígnia, cor..."
                  aria-label="Buscar itens na loja"
                  className="h-10 bg-background pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "todos", label: "Tudo" },
                    { key: "moldura", label: "Molduras" },
                    { key: "insignia", label: "Insígnias" },
                    { key: "cor", label: "Cores" },
                    { key: "efeito", label: "Efeitos" },
                  ] as Array<{ key: FiltroTipo; label: string }>
                ).map((opcao) => (
                  <button
                    key={opcao.key}
                    type="button"
                    onClick={() => setTipo(opcao.key)}
                    aria-pressed={tipo === opcao.key}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tipo === opcao.key
                        ? "border-amber-300/60 bg-amber-300/15 text-amber-200"
                        : "border-border text-muted-foreground hover:border-amber-300/30 hover:text-foreground"
                    }`}
                  >
                    {opcao.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Raridade</span>
              {(["todas", "comum", "raro", "epico", "lendario"] as const).map((opcao) => (
                <button
                  key={opcao}
                  type="button"
                  onClick={() => setRaridade(opcao)}
                  aria-pressed={raridade === opcao}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    raridade === opcao
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opcao === "todas" ? "Todas" : RARIDADES[opcao].label}
                </button>
              ))}

              <span className="ml-auto text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Categoria</span>
              <select
                value={categoria}
                onChange={(event) => setCategoria(event.target.value === "todas" ? "todas" : Number(event.target.value))}
                aria-label="Filtrar por categoria"
                className="h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground"
              >
                <option value="todas">Todas</option>
                {(catalogo?.categorias ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((key) => (
                <Skeleton key={key} className="h-72 rounded-2xl" />
              ))}
            </div>
          ) : isError ? (
            <div role="alert" className="mt-6 rounded-2xl border border-destructive/25 bg-card px-6 py-10 text-center">
              <p className="font-semibold text-foreground">Não foi possível carregar a loja.</p>
              <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : filtrados.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
              Nenhum item encontrado com esses filtros.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtrados.map((item, index) => {
                const raridadeInfo = RARIDADES[item.raridade];
                const comprado = meusIds.has(item.id);
                const noCarrinhoItem = carrinho.ids.includes(item.id);
                const equipado = (meusItens ?? []).some((entrada) => entrada.itemId === item.id && entrada.equipped);
                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.03, 0.3) }}
                    data-testid={`card-item-${item.id}`}
                    className={`relative flex flex-col overflow-hidden rounded-2xl border bg-card/80 ${raridadeInfo.borda} ${raridadeInfo.brilho}`}
                  >
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                    <div className="flex items-center justify-between gap-2 px-4 pt-3 text-[10px] font-bold uppercase tracking-[0.18em]">
                      <span className={raridadeInfo.cor}>{raridadeInfo.label}</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                        {TIPOS[item.tipo].label}
                      </span>
                    </div>

                    <div className="p-3">
                      <ItemPreview
                        item={item}
                        base={meusCosmeticos}
                        uid={currentUser?.uid ?? "preview"}
                        nome={nome}
                        foto={foto}
                      />
                    </div>

                    <div className="flex flex-1 flex-col px-4 pb-4">
                      <h3 className="font-display text-lg font-bold leading-tight text-foreground">{item.nome}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.descricao}</p>
                      {item.config.animation && item.config.animation !== "nenhuma" && (
                        <p className="mt-1 text-[11px] text-muted-foreground/70">
                          Animação: {ANIMACOES[item.config.animation]}
                        </p>
                      )}
                      {item.colecao && (
                        <p className="mt-1 text-[11px] text-violet-300">
                          Coleção {item.colecao.nome}
                          {item.colecao.desconto > 0 ? ` · -${item.colecao.desconto}%` : ""}
                        </p>
                      )}

                      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                        <div>
                          {item.desconto > 0 && (
                            <p className="text-[11px] text-muted-foreground line-through">{formatarPreco(item.preco)}</p>
                          )}
                          <p className="font-display text-xl font-bold text-amber-200">{formatarPreco(item.precoFinal)}</p>
                        </div>
                        {comprado ? (
                          <Button
                            size="sm"
                            variant={equipado ? "secondary" : "outline"}
                            disabled={equipar.isPending}
                            onClick={() => alternarEquipado(item, equipado)}
                            className="gap-1.5"
                          >
                            {equipar.isPending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : equipado ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : null}
                            {equipado ? "Em uso" : "Usar"}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant={noCarrinhoItem ? "secondary" : "default"}
                            onClick={() => adicionar(item)}
                            className="gap-1.5"
                          >
                            {noCarrinhoItem ? <Trash2 className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {noCarrinhoItem ? "No carrinho" : "Adicionar"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Meus itens */}
        {currentUser && (
          <section className="mt-12">
            <div className="mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-amber-300" />
              <h2 className="font-display text-2xl font-bold text-foreground">Meus itens</h2>
            </div>
            {(meusItens ?? []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
                Você ainda não comprou nada. Escolha um item acima para começar.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(meusItens ?? []).map((entrada) => (
                  <div
                    key={entrada.itemId}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card/70 p-3"
                  >
                    <ProfileAvatar
                      photoUrl={foto}
                      username={nome}
                      size={48}
                      cosmeticos={previewDoItem(entrada.item, meusCosmeticos, currentUser.uid)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{entrada.item.nome}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {TIPOS[entrada.item.tipo].label} · {entrada.equipped ? "Em uso" : "Guardado"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={entrada.equipped ? "secondary" : "outline"}
                      onClick={() => alternarEquipado(entrada.item, entrada.equipped)}
                      disabled={equipar.isPending}
                      className="shrink-0 gap-1"
                    >
                      {entrada.equipped ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {entrada.equipped ? "Em uso" : "Usar"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Carrinho fixo */}
      {carrinho.ids.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 px-3 lg:bottom-4">
          <div className="mx-auto flex max-w-screen-lg items-center gap-3 rounded-2xl border border-amber-300/35 bg-background/95 p-3 shadow-[0_-10px_40px_-16px_rgba(0,0,0,0.8)] backdrop-blur">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-200">
              <ShoppingBag className="h-5 w-5" />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-black">
                {noCarrinho.length}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted-foreground">
                {noCarrinho.length} {noCarrinho.length === 1 ? "item" : "itens"} no carrinho
              </p>
              <p className="font-display text-lg font-bold text-foreground">{formatarPreco(total)}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={carrinho.limpar} className="shrink-0 text-muted-foreground">
              Limpar
            </Button>
            <Button asChild className="shrink-0 gap-1.5 font-display">
              <Link href="/loja/checkout">
                Pagar <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
