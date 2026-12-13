import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type LojaItemTipo = "insignia" | "moldura" | "cor" | "efeito";
export type LojaRaridade = "comum" | "raro" | "epico" | "lendario";
export type LojaAnimacao = "nenhuma" | "neon" | "brilho" | "pulsar" | "girar" | "flutuar";
export type LojaFrameLayer = "frente" | "volta";

export type LojaItemExtra = {
  tipo: LojaItemTipo;
  colors?: string[];
  icon?: string;
  iconUrl?: string | null;
  frameUrl?: string | null;
  frameLayer?: LojaFrameLayer;
  animation?: LojaAnimacao;
  frameScale?: number;
  frameX?: number;
  frameY?: number;
};

export type LojaItemConfig = {
  colors?: string[];
  icon?: string;
  /** PNG da insígnia. Substitui o emoji quando preenchido. */
  iconUrl?: string | null;
  frameUrl?: string | null;
  frameLayer?: LojaFrameLayer;
  animation?: LojaAnimacao;
  frameScale?: number;
  frameX?: number;
  frameY?: number;
  extras?: LojaItemExtra[];
};

export type LojaCategoria = {
  id: number;
  slug: string;
  nome: string;
  descricao: string | null;
  ordem: number;
  ativo: boolean;
};

export type LojaColecao = {
  id: number;
  slug: string;
  nome: string;
  descricao: string | null;
  imageUrl: string | null;
  desconto: number;
  ordem: number;
  ativo: boolean;
  totalItens?: number;
};

export type LojaItem = {
  id: number;
  slug: string;
  nome: string;
  descricao: string;
  tipo: LojaItemTipo;
  raridade: LojaRaridade;
  preco: number;
  desconto: number;
  precoFinal: number;
  categoriaId: number | null;
  colecaoId: number | null;
  imageUrl: string | null;
  config: LojaItemConfig;
  ativo: boolean;
  ordem: number;
  colecao: { id: number; nome: string; slug: string; desconto: number } | null;
};

export type LojaCatalogo = {
  config: Record<string, string>;
  categorias: LojaCategoria[];
  colecoes: LojaColecao[];
  itens: LojaItem[];
};

export type Cosmetico = {
  nome: string;
  config: LojaItemConfig;
  imageUrl?: string | null;
};

export type CosmeticoPerfil = {
  uid: string;
  insignia: Cosmetico | null;
  moldura: Cosmetico | null;
  cor: Cosmetico | null;
  efeito: Cosmetico | null;
};

export type MeuItem = {
  itemId: number;
  equipped: boolean;
  precoPago: number;
  compradoEm: string;
  item: LojaItem;
};

export type AdminLojaItem = LojaItem & { vendas: number; receita: number };
export type AdminLojaCodigo = {
  id: number;
  codigo: string;
  itemId: number;
  itemNome: string;
  limiteUsos: number;
  usos: number;
  ativo: boolean;
  esgotado: boolean;
  criadoEm: string;
};

export type AdminLojaDados = {
  config: Record<string, string>;
  categorias: LojaCategoria[];
  colecoes: LojaColecao[];
  itens: AdminLojaItem[];
  codigos: AdminLojaCodigo[];
};

export const RARIDADES: Record<LojaRaridade, { label: string; cor: string; borda: string; brilho: string }> = {
  comum: { label: "Comum", cor: "text-slate-200", borda: "border-slate-400/40", brilho: "shadow-[0_0_18px_-8px_rgba(148,163,184,0.8)]" },
  raro: { label: "Raro", cor: "text-sky-300", borda: "border-sky-400/45", brilho: "shadow-[0_0_22px_-8px_rgba(56,189,248,0.8)]" },
  epico: { label: "Épico", cor: "text-violet-300", borda: "border-violet-400/45", brilho: "shadow-[0_0_24px_-8px_rgba(168,85,247,0.85)]" },
  lendario: { label: "Lendário", cor: "text-amber-300", borda: "border-amber-400/50", brilho: "shadow-[0_0_28px_-8px_rgba(245,185,59,0.9)]" },
};

export const TIPOS: Record<LojaItemTipo, { label: string; plural: string }> = {
  insignia: { label: "Insígnia", plural: "Insígnias" },
  moldura: { label: "Moldura", plural: "Molduras" },
  cor: { label: "Cor de nome", plural: "Cores de nome" },
  efeito: { label: "Efeito", plural: "Efeitos" },
};

export const ANIMACOES: Record<LojaAnimacao, string> = {
  nenhuma: "Sem animação",
  neon: "Neon",
  brilho: "Brilho",
  pulsar: "Pulsar",
  girar: "Girar",
  flutuar: "Flutuar",
};

/**
 * Monta as personalizações que um item entrega, contando as combinações.
 * As combinações entram por cima das personalizações que a conta já usa.
 */
export function cosmeticosDoItem(
  item: { nome: string; tipo: LojaItemTipo; config: LojaItemConfig; imageUrl?: string | null },
  base?: CosmeticoPerfil | null,
  uid = "",
): CosmeticoPerfil {
  const visual: CosmeticoPerfil = {
    uid,
    insignia: base?.insignia ?? null,
    moldura: base?.moldura ?? null,
    cor: base?.cor ?? null,
    efeito: base?.efeito ?? null,
  };
  const aplicar = (tipo: LojaItemTipo, config: LojaItemConfig) => {
    const cosmetico: Cosmetico = { nome: item.nome, config, imageUrl: item.imageUrl ?? null };
    if (tipo === "moldura") visual.moldura = cosmetico;
    if (tipo === "insignia") visual.insignia = cosmetico;
    if (tipo === "cor") visual.cor = cosmetico;
    if (tipo === "efeito") visual.efeito = cosmetico;
  };
  aplicar(item.tipo, item.config);
  for (const extra of item.config.extras ?? []) aplicar(extra.tipo, extra);
  return visual;
}

export function formatarPreco(centavos: number) {
  return (Math.max(0, centavos) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let mensagem = "Não foi possível concluir a ação.";
    try {
      const json = await res.json();
      if (json?.error) mensagem = String(json.error);
    } catch {
      // resposta sem corpo
    }
    throw new Error(mensagem);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export function useLojaCatalogo() {
  return useQuery({
    queryKey: ["loja-catalogo"],
    queryFn: () => getJson<LojaCatalogo>("/api/loja/catalogo"),
  });
}

export function useCosmeticos() {
  return useQuery({
    queryKey: ["loja-cosmeticos"],
    queryFn: () => getJson<CosmeticoPerfil[]>("/api/loja/cosmeticos"),
    staleTime: 60_000,
  });
}

/** Mapa uid → personalizações equipadas, para mostrar em qualquer lista. */
export function useCosmeticosPorUid() {
  const query = useCosmeticos();
  const mapa = useMemo(() => {
    const result = new Map<string, CosmeticoPerfil>();
    for (const cosmetico of Array.isArray(query.data) ? query.data : []) {
      result.set(cosmetico.uid, cosmetico);
    }
    return result;
  }, [query.data]);
  return mapa;
}

export function useMeusItens(uid?: string | null) {
  return useQuery({
    queryKey: ["loja-meus", uid],
    queryFn: () => getJson<MeuItem[]>(`/api/loja/meus?uid=${encodeURIComponent(uid || "")}`),
    enabled: !!uid,
  });
}

export function useEquiparItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { uid: string; itemId: number }) =>
      send<{ ok: boolean; equipped: boolean }>("/api/loja/equipar", "POST", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loja-meus"] });
      queryClient.invalidateQueries({ queryKey: ["loja-cosmeticos"] });
    },
  });
}

export function useResgatarCodigo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { uid: string; codigo: string }) =>
      send<{ ok: boolean; item: LojaItem }>("/api/loja/codigos/resgatar", "POST", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loja-meus"] });
      queryClient.invalidateQueries({ queryKey: ["loja-cosmeticos"] });
    },
  });
}

export function useAdminLoja(adminUid?: string | null) {
  return useQuery({
    queryKey: ["loja-admin", adminUid],
    queryFn: () => getJson<AdminLojaDados>(`/api/loja/admin/dados?adminUid=${encodeURIComponent(adminUid || "")}`),
    enabled: !!adminUid,
  });
}

export function useAdminLojaMutation(adminUid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      url: string;
      method: "POST" | "PATCH" | "DELETE";
      body?: Record<string, unknown>;
    }) =>
      send<unknown>(input.url, input.method, {
        ...(input.body ?? {}),
        adminUid,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["loja-admin"] });
      queryClient.invalidateQueries({ queryKey: ["loja-catalogo"] });
      queryClient.invalidateQueries({ queryKey: ["loja-cosmeticos"] });
    },
  });
}

// ── carrinho ─────────────────────────────────────────────────────────────────

const CART_KEY = "zenkatu-loja-carrinho";

export function lerCarrinho(): number[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map(Number).filter((id) => Number.isFinite(id)) : [];
  } catch {
    return [];
  }
}

export function salvarCarrinho(ids: number[]) {
  localStorage.setItem(CART_KEY, JSON.stringify([...new Set(ids)]));
  window.dispatchEvent(new Event("zenkatu-cart"));
}

export function useCarrinhoIds() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["loja-carrinho"],
    queryFn: async () => lerCarrinho(),
    staleTime: Infinity,
  });

  const set = (ids: number[]) => {
    salvarCarrinho(ids);
    queryClient.setQueryData(["loja-carrinho"], [...new Set(ids)]);
  };

  return {
    ids: query.data ?? [],
    adicionar: (id: number) => set([...(query.data ?? []), id]),
    remover: (id: number) => set((query.data ?? []).filter((value) => value !== id)),
    limpar: () => set([]),
  };
}
