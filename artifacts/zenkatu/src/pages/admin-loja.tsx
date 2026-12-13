import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Boxes,
  Check,
  Eye,
  Gift,
  Layers,
  Loader2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { ImageUploadField } from "@/components/image-upload";
import { ProfileAvatar, ProfileBadge, estiloDoNome } from "@/components/profile-avatar";
import {
  ANIMACOES,
  RARIDADES,
  TIPOS,
  cosmeticosDoItem,
  formatarPreco,
  useAdminLoja,
  useAdminLojaMutation,
  type AdminLojaItem,
  type CosmeticoPerfil,
  type LojaAnimacao,
  type LojaFrameLayer,
  type LojaItemConfig,
  type LojaItemExtra,
  type LojaItemTipo,
  type LojaRaridade,
} from "@/lib/loja";

type Aba = "config" | "itens" | "codigos" | "categorias" | "colecoes";

type ExtraRascunho = {
  tipo: LojaItemTipo;
  colors: string[];
  icon: string;
  animation: LojaAnimacao;
};

type Rascunho = {
  id?: number;
  nome: string;
  descricao: string;
  tipo: LojaItemTipo;
  raridade: LojaRaridade;
  precoReais: string;
  desconto: string;
  categoriaId: string;
  colecaoId: string;
  ordem: string;
  ativo: boolean;
  colors: string[];
  icon: string;
  iconUrl: string;
  frameUrl: string;
  frameLayer: LojaFrameLayer;
  animation: LojaAnimacao;
  frameScale: number;
  frameX: number;
  frameY: number;
  extras: ExtraRascunho[];
};

function extraParaRascunho(extra: LojaItemExtra): ExtraRascunho {
  return {
    tipo: extra.tipo,
    colors: extra.colors?.length ? extra.colors : ["#f5b93b", "#a855f7"],
    icon: extra.icon ?? "",
    animation: extra.animation ?? "nenhuma",
  };
}

function itemParaRascunho(item?: AdminLojaItem): Rascunho {
  const config = (item?.config ?? {}) as LojaItemConfig;
  return {
    id: item?.id,
    nome: item?.nome ?? "",
    descricao: item?.descricao ?? "",
    tipo: item?.tipo ?? "moldura",
    raridade: item?.raridade ?? "comum",
    precoReais: item ? (item.preco / 100).toFixed(2) : "9.90",
    desconto: String(item?.desconto ?? 0),
    categoriaId: item?.categoriaId ? String(item.categoriaId) : "",
    colecaoId: item?.colecaoId ? String(item.colecaoId) : "",
    ordem: String(item?.ordem ?? 0),
    ativo: item?.ativo ?? true,
    colors: config.colors?.length ? config.colors : ["#f5b93b", "#a855f7"],
    icon: config.icon ?? "",
    iconUrl: config.iconUrl ?? "",
    frameUrl: config.frameUrl ?? "",
    frameLayer: config.frameLayer ?? "frente",
    animation: config.animation ?? "nenhuma",
    frameScale: config.frameScale ?? 100,
    frameX: config.frameX ?? 0,
    frameY: config.frameY ?? 0,
    extras: (config.extras ?? []).map(extraParaRascunho),
  };
}

function ChipFiltro({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
        ativo
          ? "border-amber-300/60 bg-amber-300/15 text-amber-200"
          : "border-border text-muted-foreground hover:bg-secondary/60"
      }`}
    >
      {children}
    </button>
  );
}

function ControleAjuste({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid grid-cols-[74px_1fr_44px] items-center gap-2">
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="h-1.5 w-full accent-amber-400"
      />
      <span className="text-right font-mono text-[11px] text-foreground">{value}</span>
    </div>
  );
}

const ABAS: Array<{ key: Aba; label: string; icon: typeof Layers }> = [
  { key: "config", label: "Configuração", icon: Settings },
  { key: "itens", label: "Itens", icon: Boxes },
  { key: "codigos", label: "Códigos", icon: Gift },
  { key: "colecoes", label: "Coleções", icon: Layers },
  { key: "categorias", label: "Categorias", icon: Palette },
];

export default function AdminLoja() {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const adminUid = currentUser?.uid ?? "";
  const { data, isLoading, refetch } = useAdminLoja(adminUid);
  const mutation = useAdminLojaMutation(adminUid);

  const [aba, setAba] = useState<Aba>("config");
  const [rascunho, setRascunho] = useState<Rascunho>(itemParaRascunho());
  const [formAberto, setFormAberto] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | LojaItemTipo>("todos");
  const [filtroRaridade, setFiltroRaridade] = useState<"todas" | LojaRaridade>("todas");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "visiveis" | "ocultos">("todos");

  const [config, setConfig] = useState<Record<string, string>>({});
  const [novaCategoria, setNovaCategoria] = useState("");
  const [novaColecao, setNovaColecao] = useState("");
  const [descontoColecao, setDescontoColecao] = useState("0");
  const [codigoCustom, setCodigoCustom] = useState("");
  const [codigoItemId, setCodigoItemId] = useState("");
  const [codigoLimite, setCodigoLimite] = useState("10");

  useEffect(() => {
    if (data?.config) setConfig(data.config);
  }, [data?.config]);

  const categorias = data?.categorias ?? [];
  const colecoes = data?.colecoes ?? [];

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const categoriaPorId = new Map(categorias.map((item) => [item.id, item.nome]));
    const colecaoPorId = new Map(colecoes.map((item) => [item.id, item.nome]));
    return (data?.itens ?? []).filter((item) => {
      if (filtroTipo !== "todos" && item.tipo !== filtroTipo) return false;
      if (filtroRaridade !== "todas" && item.raridade !== filtroRaridade) return false;
      if (filtroStatus === "visiveis" && !item.ativo) return false;
      if (filtroStatus === "ocultos" && item.ativo) return false;
      if (!termo) return true;
      const alvo = [
        item.nome,
        item.descricao,
        TIPOS[item.tipo].label,
        RARIDADES[item.raridade].label,
        item.categoriaId ? categoriaPorId.get(item.categoriaId) ?? "" : "",
        item.colecaoId ? colecaoPorId.get(item.colecaoId) ?? "" : "",
      ]
        .join(" ")
        .toLowerCase();
      return alvo.includes(termo);
    });
  }, [data?.itens, busca, filtroTipo, filtroRaridade, filtroStatus, categorias, colecoes]);

  const filtrosAtivos = busca || filtroTipo !== "todos" || filtroRaridade !== "todas" || filtroStatus !== "todos";

  const limparFiltros = () => {
    setBusca("");
    setFiltroTipo("todos");
    setFiltroRaridade("todas");
    setFiltroStatus("todos");
  };

  const abrirFormulario = (item?: AdminLojaItem) => {
    setRascunho(itemParaRascunho(item));
    setFormAberto(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const alternarExtra = (tipo: LojaItemTipo) => {
    const existe = rascunho.extras.some((extra) => extra.tipo === tipo);
    setRascunho({
      ...rascunho,
      extras: existe
        ? rascunho.extras.filter((extra) => extra.tipo !== tipo)
        : [
            ...rascunho.extras,
            {
              tipo,
              colors: [...rascunho.colors],
              icon: tipo === "insignia" ? rascunho.icon : "",
              animation: rascunho.animation,
            },
          ],
    });
  };

  const totalReceita = useMemo(
    () => (data?.itens ?? []).reduce((soma, item) => soma + (item.receita ?? 0), 0),
    [data?.itens],
  );
  const totalVendas = useMemo(
    () => (data?.itens ?? []).reduce((soma, item) => soma + (item.vendas ?? 0), 0),
    [data?.itens],
  );

  const cosmeticoPreview = useMemo<CosmeticoPerfil>(() => {
    const preview: CosmeticoPerfil = { uid: adminUid, insignia: null, moldura: null, cor: null, efeito: null };
    const nome = rascunho.nome || "Seu item";
    const aplicar = (tipo: LojaItemTipo, config: LojaItemConfig) => {
      if (tipo === "moldura") preview.moldura = { nome, config };
      if (tipo === "insignia") preview.insignia = { nome, config };
      if (tipo === "cor") preview.cor = { nome, config };
      if (tipo === "efeito") preview.efeito = { nome, config };
    };
    aplicar(rascunho.tipo, {
      colors: rascunho.colors,
      icon: rascunho.icon,
      iconUrl: rascunho.iconUrl || null,
      frameUrl: rascunho.frameUrl || null,
      frameLayer: rascunho.frameLayer,
      animation: rascunho.animation,
      frameScale: rascunho.frameScale,
      frameX: rascunho.frameX,
      frameY: rascunho.frameY,
    });
    for (const extra of rascunho.extras) {
      aplicar(extra.tipo, { colors: extra.colors, icon: extra.icon, animation: extra.animation });
    }
    return preview;
  }, [adminUid, rascunho]);

  const salvarConfig = async () => {
    try {
      await mutation.mutateAsync({ url: "/api/loja/admin/config", method: "PATCH", body: { config } });
      toast({ title: "Configuração da loja salva" });
    } catch (e) {
      toast({ title: "Não foi possível salvar", description: String(e), variant: "destructive" });
    }
  };

  const salvarItem = async () => {
    const preco = Math.round(Number(rascunho.precoReais.replace(",", ".")) * 100);
    if (!rascunho.nome.trim()) {
      toast({ title: "Informe o nome do item", variant: "destructive" });
      return;
    }
    const body = {
      nome: rascunho.nome,
      descricao: rascunho.descricao,
      tipo: rascunho.tipo,
      raridade: rascunho.raridade,
      preco: Number.isFinite(preco) ? preco : 0,
      desconto: Number(rascunho.desconto) || 0,
      categoriaId: rascunho.categoriaId ? Number(rascunho.categoriaId) : null,
      colecaoId: rascunho.colecaoId ? Number(rascunho.colecaoId) : null,
      ordem: Number(rascunho.ordem) || 0,
      ativo: rascunho.ativo,
      config: {
        colors: rascunho.colors.filter(Boolean),
        icon: rascunho.icon,
        iconUrl: rascunho.iconUrl || null,
        frameUrl: rascunho.frameUrl || null,
        frameLayer: rascunho.frameLayer,
        animation: rascunho.animation,
        frameScale: rascunho.frameScale,
        frameX: rascunho.frameX,
        frameY: rascunho.frameY,
        extras: rascunho.extras.map((extra) => ({
          tipo: extra.tipo,
          colors: extra.colors.filter(Boolean),
          icon: extra.icon,
          animation: extra.animation,
        })),
      },
    };
    try {
      await mutation.mutateAsync({
        url: rascunho.id ? `/api/loja/admin/itens/${rascunho.id}` : "/api/loja/admin/itens",
        method: rascunho.id ? "PATCH" : "POST",
        body,
      });
      toast({ title: rascunho.id ? "Item atualizado" : "Item criado" });
      setFormAberto(false);
      setRascunho(itemParaRascunho());
    } catch (e) {
      toast({ title: "Não foi possível salvar o item", description: String(e), variant: "destructive" });
    }
  };

  const excluirItem = async (item: AdminLojaItem) => {
    if (!window.confirm(`Excluir "${item.nome}"? Quem comprou também perde o item.`)) return;
    try {
      await mutation.mutateAsync({ url: `/api/loja/admin/itens/${item.id}`, method: "DELETE" });
      toast({ title: "Item excluído" });
    } catch (e) {
      toast({ title: "Não foi possível excluir", description: String(e), variant: "destructive" });
    }
  };

  const criarCategoria = async () => {
    if (!novaCategoria.trim()) return;
    try {
      await mutation.mutateAsync({
        url: "/api/loja/admin/categorias",
        method: "POST",
        body: { nome: novaCategoria, ordem: categorias.length + 1 },
      });
      setNovaCategoria("");
      toast({ title: "Categoria criada" });
    } catch (e) {
      toast({ title: "Não foi possível criar", description: String(e), variant: "destructive" });
    }
  };

  const criarColecao = async () => {
    if (!novaColecao.trim()) return;
    try {
      await mutation.mutateAsync({
        url: "/api/loja/admin/colecoes",
        method: "POST",
        body: { nome: novaColecao, desconto: Number(descontoColecao) || 0, ordem: colecoes.length + 1 },
      });
      setNovaColecao("");
      setDescontoColecao("0");
      toast({ title: "Coleção criada" });
    } catch (e) {
      toast({ title: "Não foi possível criar", description: String(e), variant: "destructive" });
    }
  };

  const criarCodigo = async () => {
    if (!codigoItemId) {
      toast({ title: "Escolha o item do código", variant: "destructive" });
      return;
    }
    try {
      const criado = await mutation.mutateAsync({
        url: "/api/loja/admin/codigos",
        method: "POST",
        body: {
          codigo: codigoCustom.trim() || undefined,
          itemId: Number(codigoItemId),
          limiteUsos: Number(codigoLimite) || 1,
        },
      });
      const codigo = (criado as { codigo?: string })?.codigo;
      setCodigoCustom("");
      toast({ title: "Código criado", description: codigo ? `Código: ${codigo}` : undefined });
    } catch (e) {
      toast({ title: "Não foi possível criar o código", description: String(e), variant: "destructive" });
    }
  };

  const excluirCodigo = async (codigo: string, id: number) => {
    if (!window.confirm(`Excluir o código ${codigo}? Quem já resgatou mantém o item.`)) return;
    try {
      await mutation.mutateAsync({ url: `/api/loja/admin/codigos/${id}`, method: "DELETE" });
      toast({ title: "Código excluído" });
    } catch (e) {
      toast({ title: "Não foi possível excluir", description: String(e), variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-screen-lg space-y-4 px-4 py-8">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-screen-lg px-4 py-8">
      <div className="mb-6 flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link href="/admin">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Loja — Admin</h1>
          <p className="text-sm text-muted-foreground">Configure preços, descontos, raridades, coleções e aparência dos itens.</p>
        </div>
        <Button asChild variant="outline" className="ml-auto shrink-0 gap-2">
          <Link href="/loja">
            <Eye className="h-4 w-4" /> Ver loja
          </Link>
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: "Itens", valor: data?.itens.length ?? 0 },
          { label: "Vendas", valor: totalVendas },
          { label: "Receita", valor: formatarPreco(totalReceita) },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card/70 p-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{card.label}</p>
            <p className="mt-1 font-display text-lg font-bold text-foreground">{card.valor}</p>
          </div>
        ))}
      </div>

      <div className="sticky top-2 z-30 mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card/95 p-1 shadow-lg shadow-background/40 backdrop-blur">
        {ABAS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setAba(item.key)}
            aria-pressed={aba === item.key}
            className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
              aba === item.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary/60"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" /> {item.label}
          </button>
        ))}
      </div>

      {aba === "config" && (
        <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="config-titulo">Título da loja</Label>
              <Input
                id="config-titulo"
                value={config.titulo ?? ""}
                onChange={(e) => setConfig({ ...config, titulo: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="config-aviso">Aviso do topo</Label>
              <Input
                id="config-aviso"
                value={config.aviso ?? ""}
                onChange={(e) => setConfig({ ...config, aviso: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="config-subtitulo">Subtítulo</Label>
              <Input
                id="config-subtitulo"
                value={config.subtitulo ?? ""}
                onChange={(e) => setConfig({ ...config, subtitulo: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="config-desconto">Desconto geral (%)</Label>
              <Input
                id="config-desconto"
                type="number"
                min={0}
                max={90}
                value={config.descontoGlobal ?? "0"}
                onChange={(e) => setConfig({ ...config, descontoGlobal: e.target.value })}
              />
              <p className="text-[11px] text-muted-foreground">
                Vale para todos os itens. O maior desconto entre item, coleção e loja é aplicado.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Loja aberta</p>
                <p className="text-[11px] text-muted-foreground">Desligue para esconder as compras.</p>
              </div>
              <Switch
                checked={config.lojaAtiva !== "false"}
                onCheckedChange={(checked) => setConfig({ ...config, lojaAtiva: String(checked) })}
                aria-label="Loja aberta"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="config-cor">Cor de destaque</Label>
              <div className="flex items-center gap-2">
                <input
                  id="config-cor"
                  type="color"
                  value={config.corDestaque ?? "#f5b93b"}
                  onChange={(e) => setConfig({ ...config, corDestaque: e.target.value })}
                  className="h-9 w-12 rounded border border-border bg-background"
                />
                <Input
                  value={config.corDestaque ?? "#f5b93b"}
                  onChange={(e) => setConfig({ ...config, corDestaque: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="config-cor2">Cor secundária</Label>
              <div className="flex items-center gap-2">
                <input
                  id="config-cor2"
                  type="color"
                  value={config.corSecundaria ?? "#a855f7"}
                  onChange={(e) => setConfig({ ...config, corSecundaria: e.target.value })}
                  className="h-9 w-12 rounded border border-border bg-background"
                />
                <Input
                  value={config.corSecundaria ?? "#a855f7"}
                  onChange={(e) => setConfig({ ...config, corSecundaria: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={salvarConfig} disabled={mutation.isPending} className="gap-2">
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar configuração
            </Button>
          </div>
        </div>
      )}

      {aba === "itens" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {itensFiltrados.length} de {data?.itens.length ?? 0}{" "}
              {(data?.itens.length ?? 0) === 1 ? "item" : "itens"}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()}>
                Atualizar
              </Button>
              <Button onClick={() => abrirFormulario()} className="gap-1.5">
                <Plus className="h-4 w-4" /> Novo item
              </Button>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-card/60 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Pesquisar por nome, descrição, categoria ou coleção"
                aria-label="Pesquisar item da loja"
                className="pl-9 pr-9"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <ChipFiltro ativo={filtroTipo === "todos"} onClick={() => setFiltroTipo("todos")}>
                Todos os tipos
              </ChipFiltro>
              {(Object.keys(TIPOS) as LojaItemTipo[]).map((tipo) => (
                <ChipFiltro key={tipo} ativo={filtroTipo === tipo} onClick={() => setFiltroTipo(tipo)}>
                  {TIPOS[tipo].plural}
                </ChipFiltro>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <ChipFiltro ativo={filtroRaridade === "todas"} onClick={() => setFiltroRaridade("todas")}>
                Todas as raridades
              </ChipFiltro>
              {(Object.keys(RARIDADES) as LojaRaridade[]).map((raridade) => (
                <ChipFiltro
                  key={raridade}
                  ativo={filtroRaridade === raridade}
                  onClick={() => setFiltroRaridade(raridade)}
                >
                  {RARIDADES[raridade].label}
                </ChipFiltro>
              ))}
              <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
              <ChipFiltro ativo={filtroStatus === "todos"} onClick={() => setFiltroStatus("todos")}>
                Todos
              </ChipFiltro>
              <ChipFiltro ativo={filtroStatus === "visiveis"} onClick={() => setFiltroStatus("visiveis")}>
                Na loja
              </ChipFiltro>
              <ChipFiltro ativo={filtroStatus === "ocultos"} onClick={() => setFiltroStatus("ocultos")}>
                Ocultos
              </ChipFiltro>
              {filtrosAtivos && (
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" /> Limpar filtros
                </button>
              )}
            </div>
          </div>

          {formAberto && (
            <div ref={formRef} className="space-y-4 rounded-2xl border border-amber-300/30 bg-card/80 p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-foreground">
                  {rascunho.id ? "Editar item" : "Novo item"}
                </h2>
                <Button variant="ghost" size="sm" onClick={() => setFormAberto(false)}>
                  Fechar
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="item-nome">Nome</Label>
                    <Input
                      id="item-nome"
                      value={rascunho.nome}
                      onChange={(e) => setRascunho({ ...rascunho, nome: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="item-descricao">Descrição</Label>
                    <Input
                      id="item-descricao"
                      value={rascunho.descricao}
                      onChange={(e) => setRascunho({ ...rascunho, descricao: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-tipo">Tipo</Label>
                    <select
                      id="item-tipo"
                      value={rascunho.tipo}
                      onChange={(e) => setRascunho({ ...rascunho, tipo: e.target.value as LojaItemTipo })}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {Object.entries(TIPOS).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-raridade">Raridade</Label>
                    <select
                      id="item-raridade"
                      value={rascunho.raridade}
                      onChange={(e) => setRascunho({ ...rascunho, raridade: e.target.value as LojaRaridade })}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {Object.entries(RARIDADES).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-preco">Preço (R$)</Label>
                    <Input
                      id="item-preco"
                      inputMode="decimal"
                      value={rascunho.precoReais}
                      onChange={(e) => setRascunho({ ...rascunho, precoReais: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-desconto">Desconto do item (%)</Label>
                    <Input
                      id="item-desconto"
                      type="number"
                      min={0}
                      max={90}
                      value={rascunho.desconto}
                      onChange={(e) => setRascunho({ ...rascunho, desconto: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-categoria">Categoria</Label>
                    <select
                      id="item-categoria"
                      value={rascunho.categoriaId}
                      onChange={(e) => setRascunho({ ...rascunho, categoriaId: e.target.value })}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Sem categoria</option>
                      {categorias.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-colecao">Coleção</Label>
                    <select
                      id="item-colecao"
                      value={rascunho.colecaoId}
                      onChange={(e) => setRascunho({ ...rascunho, colecaoId: e.target.value })}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Sem coleção</option>
                      {colecoes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nome} ({item.desconto}%)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="item-ordem">Ordem</Label>
                    <Input
                      id="item-ordem"
                      type="number"
                      value={rascunho.ordem}
                      onChange={(e) => setRascunho({ ...rascunho, ordem: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                    <span className="text-xs font-semibold">Visível na loja</span>
                    <Switch
                      checked={rascunho.ativo}
                      onCheckedChange={(checked) => setRascunho({ ...rascunho, ativo: checked })}
                      aria-label="Item visível na loja"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label>Cores do item</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {[0, 1, 2].map((index) => (
                        <input
                          key={index}
                          type="color"
                          aria-label={`Cor ${index + 1}`}
                          value={rascunho.colors[index] ?? "#f5b93b"}
                          onChange={(e) => {
                            const colors = [...rascunho.colors];
                            colors[index] = e.target.value;
                            setRascunho({ ...rascunho, colors });
                          }}
                          className="h-9 w-12 rounded border border-border bg-background"
                        />
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRascunho({ ...rascunho, colors: [...rascunho.colors, "#38bdf8"] })}
                        disabled={rascunho.colors.length >= 3}
                      >
                        + cor
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="item-animacao">Animação</Label>
                    <select
                      id="item-animacao"
                      value={rascunho.animation}
                      onChange={(e) => setRascunho({ ...rascunho, animation: e.target.value as LojaAnimacao })}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {Object.entries(ANIMACOES).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-icone">Insígnia: emoji</Label>
                    <Input
                      id="item-icone"
                      value={rascunho.icon}
                      placeholder="🐱"
                      onChange={(e) => setRascunho({ ...rascunho, icon: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5" /> Insígnia: imagem
                    </Label>
                    <ImageUploadField
                      value={rascunho.iconUrl || null}
                      onChange={(url) => setRascunho({ ...rascunho, iconUrl: url ?? "" })}
                      previewClassName="h-16 w-16"
                      fit="contain"
                      hint="PNG quadrado com fundo transparente. A imagem substitui o emoji."
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label className="flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5" /> Moldura PNG (fundo transparente)
                    </Label>
                    <ImageUploadField
                      value={rascunho.frameUrl || null}
                      onChange={(url) => setRascunho({ ...rascunho, frameUrl: url ?? "" })}
                      previewClassName="h-24 w-24"
                      fit="contain"
                      hint="Use um PNG quadrado (ex.: 512×512). A moldura se encaixa na foto de perfil."
                    />
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { key: "frente", label: "Na frente da foto" },
                          { key: "volta", label: "Só em volta da foto" },
                        ] as Array<{ key: LojaFrameLayer; label: string }>
                      ).map((opcao) => (
                        <button
                          key={opcao.key}
                          type="button"
                          onClick={() => setRascunho({ ...rascunho, frameLayer: opcao.key })}
                          aria-pressed={rascunho.frameLayer === opcao.key}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            rascunho.frameLayer === opcao.key
                              ? "border-amber-300/60 bg-amber-300/15 text-amber-200"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {opcao.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-foreground">Ajustar o PNG na foto</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setRascunho({ ...rascunho, frameScale: 100, frameX: 0, frameY: 0 })}
                          className="h-7 gap-1 px-2 text-[11px]"
                        >
                          <RotateCcw className="h-3 w-3" /> Centralizar
                        </Button>
                      </div>
                      <ControleAjuste
                        label="Tamanho"
                        min={30}
                        max={200}
                        value={rascunho.frameScale}
                        onChange={(value) => setRascunho({ ...rascunho, frameScale: value })}
                      />
                      <ControleAjuste
                        label="Horizontal"
                        min={-80}
                        max={80}
                        value={rascunho.frameX}
                        onChange={(value) => setRascunho({ ...rascunho, frameX: value })}
                      />
                      <ControleAjuste
                        label="Vertical"
                        min={-80}
                        max={80}
                        value={rascunho.frameY}
                        onChange={(value) => setRascunho({ ...rascunho, frameY: value })}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        A prévia ao lado mostra o resultado na foto do perfil.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg border border-violet-300/30 bg-violet-500/5 p-3 sm:col-span-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                      <p className="text-xs font-semibold text-foreground">Combinações do item</p>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Entregue outras personalizações junto com este item. Ex.: uma moldura que também dá insígnia
                      e cor de nome.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(TIPOS) as LojaItemTipo[])
                        .filter((tipo) => tipo !== rascunho.tipo)
                        .map((tipo) => {
                          const ativo = rascunho.extras.some((extra) => extra.tipo === tipo);
                          return (
                            <ChipFiltro key={tipo} ativo={ativo} onClick={() => alternarExtra(tipo)}>
                              {ativo ? `✓ ${TIPOS[tipo].label}` : `+ ${TIPOS[tipo].label}`}
                            </ChipFiltro>
                          );
                        })}
                    </div>
                    {rascunho.extras.map((extra) => (
                      <div
                        key={extra.tipo}
                        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background/50 p-2.5"
                      >
                        <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-200">
                          {TIPOS[extra.tipo].label}
                        </span>
                        {extra.tipo === "insignia" && (
                          <Input
                            value={extra.icon}
                            onChange={(event) =>
                              setRascunho({
                                ...rascunho,
                                extras: rascunho.extras.map((entrada) =>
                                  entrada.tipo === extra.tipo ? { ...entrada, icon: event.target.value } : entrada,
                                ),
                              })
                            }
                            placeholder="Emoji"
                            aria-label="Ícone da insígnia combinada"
                            className="h-8 w-24"
                          />
                        )}
                        {[0, 1].map((indice) => (
                          <input
                            key={indice}
                            type="color"
                            aria-label={`Cor ${indice + 1} da combinação ${TIPOS[extra.tipo].label}`}
                            value={extra.colors[indice] ?? "#f5b93b"}
                            onChange={(event) => {
                              const colors = [...extra.colors];
                              colors[indice] = event.target.value;
                              setRascunho({
                                ...rascunho,
                                extras: rascunho.extras.map((entrada) =>
                                  entrada.tipo === extra.tipo ? { ...entrada, colors } : entrada,
                                ),
                              });
                            }}
                            className="h-8 w-9 rounded border border-border bg-background"
                          />
                        ))}
                        <select
                          value={extra.animation}
                          aria-label={`Animação da combinação ${TIPOS[extra.tipo].label}`}
                          onChange={(event) =>
                            setRascunho({
                              ...rascunho,
                              extras: rascunho.extras.map((entrada) =>
                                entrada.tipo === extra.tipo
                                  ? { ...entrada, animation: event.target.value as LojaAnimacao }
                                  : entrada,
                              ),
                            })
                          }
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                        >
                          {Object.entries(ANIMACOES).map(([key, value]) => (
                            <option key={key} value={key}>
                              {value}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remover ${TIPOS[extra.tipo].label} da combinação`}
                          onClick={() => alternarExtra(extra.tipo)}
                          className="ml-auto h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Prévia do perfil
                  </p>
                  <div className="flex flex-col items-center gap-2 py-3">
                    <ProfileAvatar
                      photoUrl={null}
                      username="zenkatuber"
                      size={104}
                      cosmeticos={cosmeticoPreview}
                    />
                    <span className="flex items-center gap-1.5">
                      <span className="font-display text-lg font-bold" style={estiloDoNome(cosmeticoPreview)}>
                        zenkatuber
                      </span>
                      <ProfileBadge cosmeticos={cosmeticoPreview} />
                    </span>
                    <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                      Zenkatuber
                    </span>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    {rascunho.nome || "Nome do item"} · {RARIDADES[rascunho.raridade].label} ·{" "}
                    {formatarPreco(Math.round(Number(rascunho.precoReais.replace(",", ".")) * 100) || 0)}
                  </p>
                  {rascunho.extras.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1">
                      {rascunho.extras.map((extra) => (
                        <span
                          key={extra.tipo}
                          className="rounded-full border border-violet-300/40 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-200"
                        >
                          + {TIPOS[extra.tipo].label}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-center text-[11px] text-muted-foreground/70">
                    A moldura PNG usa {rascunho.frameLayer === "frente" ? "frente da foto" : "volta da foto"}.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <Button variant="ghost" onClick={() => setFormAberto(false)}>
                  Cancelar
                </Button>
                <Button onClick={salvarItem} disabled={mutation.isPending} className="gap-2">
                  {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Salvar item
                </Button>
              </div>
            </div>
          )}

          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card/60">
            {itensFiltrados.map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-3">
                <ProfileAvatar photoUrl={null} username={item.nome} size={44} cosmeticos={cosmeticosDoItem(item)} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold text-foreground">
                    {item.nome}
                    {!item.ativo && (
                      <span className="rounded-full border border-border px-1.5 text-[10px] text-muted-foreground">
                        oculto
                      </span>
                    )}
                    {(item.config.extras?.length ?? 0) > 0 && (
                      <span className="shrink-0 rounded-full border border-violet-300/40 bg-violet-500/10 px-1.5 text-[10px] text-violet-200">
                        combo +{item.config.extras?.length}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {TIPOS[item.tipo].label} · {RARIDADES[item.raridade].label} · {formatarPreco(item.precoFinal)}
                    {item.desconto > 0 ? ` (-${item.desconto}%)` : ""} · {item.vendas} vendas
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => abrirFormulario(item)}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir ${item.nome}`}
                  onClick={() => excluirItem(item)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {(data?.itens.length ?? 0) === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">Nenhum item ainda. Crie o primeiro.</p>
            )}
            {(data?.itens.length ?? 0) > 0 && itensFiltrados.length === 0 && (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <p>Nenhum item encontrado com esses filtros.</p>
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="mt-2 text-xs font-semibold text-amber-300 hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {aba === "codigos" && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-border bg-card/70 p-5">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">Novo código</h2>
              <p className="text-sm text-muted-foreground">
                O item fica só com quem resgatar antes do limite acabar.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="codigo-item">Item liberado</Label>
                <select
                  id="codigo-item"
                  value={codigoItemId}
                  onChange={(e) => setCodigoItemId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="">Escolha um item</option>
                  {(data?.itens ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} ({TIPOS[item.tipo].label})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="codigo-limite">Quantos podem resgatar</Label>
                <Input
                  id="codigo-limite"
                  type="number"
                  min={1}
                  value={codigoLimite}
                  onChange={(e) => setCodigoLimite(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="codigo-texto">Código (opcional)</Label>
                <Input
                  id="codigo-texto"
                  value={codigoCustom}
                  onChange={(e) => setCodigoCustom(e.target.value.toUpperCase())}
                  placeholder="Deixe vazio para gerar"
                  maxLength={40}
                  className="font-mono uppercase tracking-wider"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={criarCodigo} disabled={mutation.isPending} className="gap-2">
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Criar código
              </Button>
            </div>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card/60">
            {(data?.codigos ?? []).map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-bold tracking-wider text-foreground">{item.codigo}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.itemNome} · {item.usos}/{item.limiteUsos} resgates
                    {item.esgotado ? " · esgotado" : ""}
                    {!item.ativo ? " · desativado" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Ativo</span>
                  <Switch
                    checked={item.ativo}
                    aria-label={`Código ${item.codigo} ativo`}
                    onCheckedChange={(checked) =>
                      mutation.mutate({
                        url: `/api/loja/admin/codigos/${item.id}`,
                        method: "PATCH",
                        body: { ativo: checked },
                      })
                    }
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir código ${item.codigo}`}
                  onClick={() => excluirCodigo(item.codigo, item.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {(data?.codigos ?? []).length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Nenhum código ainda. Crie o primeiro.
              </p>
            )}
          </div>
        </div>
      )}

      {aba === "categorias" && (
        <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-5">
          <div className="flex gap-2">
            <Input
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
              placeholder="Nome da nova categoria"
              aria-label="Nome da nova categoria"
            />
            <Button onClick={criarCategoria} disabled={mutation.isPending} className="shrink-0 gap-1.5">
              <Plus className="h-4 w-4" /> Criar
            </Button>
          </div>
          <div className="divide-y divide-border">
            {categorias.map((item) => (
              <div key={item.id} className="flex items-center gap-3 py-2">
                <Input
                  defaultValue={item.nome}
                  aria-label={`Nome da categoria ${item.nome}`}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== item.nome) {
                      mutation.mutate({
                        url: `/api/loja/admin/categorias/${item.id}`,
                        method: "PATCH",
                        body: { nome: e.target.value },
                      });
                    }
                  }}
                  className="max-w-xs"
                />
                <Input
                  defaultValue={item.descricao ?? ""}
                  aria-label={`Descrição da categoria ${item.nome}`}
                  onBlur={(e) => {
                    if (e.target.value !== (item.descricao ?? "")) {
                      mutation.mutate({
                        url: `/api/loja/admin/categorias/${item.id}`,
                        method: "PATCH",
                        body: { descricao: e.target.value },
                      });
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir categoria ${item.nome}`}
                  onClick={() =>
                    mutation.mutate({ url: `/api/loja/admin/categorias/${item.id}`, method: "DELETE" })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {aba === "colecoes" && (
        <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={novaColecao}
              onChange={(e) => setNovaColecao(e.target.value)}
              placeholder="Nome da nova coleção"
              aria-label="Nome da nova coleção"
            />
            <Input
              value={descontoColecao}
              onChange={(e) => setDescontoColecao(e.target.value)}
              type="number"
              min={0}
              max={90}
              aria-label="Desconto da nova coleção"
              className="sm:w-32"
            />
            <Button onClick={criarColecao} disabled={mutation.isPending} className="shrink-0 gap-1.5">
              <Plus className="h-4 w-4" /> Criar
            </Button>
          </div>
          <div className="divide-y divide-border">
            {colecoes.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 py-2">
                <Input
                  defaultValue={item.nome}
                  aria-label={`Nome da coleção ${item.nome}`}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== item.nome) {
                      mutation.mutate({
                        url: `/api/loja/admin/colecoes/${item.id}`,
                        method: "PATCH",
                        body: { nome: e.target.value },
                      });
                    }
                  }}
                  className="max-w-xs"
                />
                <div className="flex items-center gap-2">
                  <Input
                    defaultValue={String(item.desconto)}
                    type="number"
                    min={0}
                    max={90}
                    aria-label={`Desconto da coleção ${item.nome}`}
                    onBlur={(e) => {
                      if (Number(e.target.value) !== item.desconto) {
                        mutation.mutate({
                          url: `/api/loja/admin/colecoes/${item.id}`,
                          method: "PATCH",
                          body: { desconto: Number(e.target.value) },
                        });
                      }
                    }}
                    className="w-24"
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {data?.itens.filter((entrada) => entrada.colecaoId === item.id).length ?? 0} itens
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir coleção ${item.nome}`}
                  onClick={() =>
                    mutation.mutate({ url: `/api/loja/admin/colecoes/${item.id}`, method: "DELETE" })
                  }
                  className="ml-auto text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
