import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
// A loja guarda itens e compras junto dos dados de usuário (2º banco).
import { db2 as db } from "@workspace/db";
import {
  lojaItensTable,
  lojaCategoriasTable,
  lojaColecoesTable,
  lojaComprasTable,
  lojaCodigosTable,
  lojaCodigoResgatesTable,
  usersTable,
  type LojaAnimacao,
  type LojaFrameLayer,
  type LojaItem,
  type LojaItemConfig,
  type LojaItemExtra,
  type LojaItemTipo,
  type LojaRaridade,
} from "@workspace/db";
import { and, asc, eq, inArray, sql } from "drizzle-orm";


const router = Router();

const ADMIN_EMAIL = "souzawalisonlopes52@gmail.com";
const TIPOS: LojaItemTipo[] = ["insignia", "moldura", "cor", "efeito"];
const RARIDADES: LojaRaridade[] = ["comum", "raro", "epico", "lendario"];
const ANIMACOES: LojaAnimacao[] = ["nenhuma", "neon", "brilho", "pulsar", "girar", "flutuar"];
const CAMADAS: LojaFrameLayer[] = ["frente", "volta"];

const DEFAULT_CONFIG: Record<string, string> = {
  lojaAtiva: "true",
  titulo: "Lojinha da Zenkatu",
  subtitulo: "Mostre quem você é em cada comentário, perfil e projeto da comunidade.",
  aviso: "Compra única, sua para sempre. Pagamento seguro pela Stripe.",
  categoriaDestaque: "Molduras",
  descontoGlobal: "0",
  corDestaque: "#f5b93b",
  corSecundaria: "#a855f7",
  moeda: "BRL",
};

const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret
  ? new Stripe(stripeSecret, { apiVersion: "2026-11-18.endive" })
  : null;

let tableReady: Promise<void> | null = null;

/** Cria as tabelas sob demanda, como site_config, para o deploy não precisar de migration. */
function ensureTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_config (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_categorias (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(80) UNIQUE NOT NULL,
          nome VARCHAR(80) NOT NULL,
          descricao TEXT,
          ordem INTEGER DEFAULT 0 NOT NULL,
          ativo BOOLEAN DEFAULT TRUE NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_colecoes (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(80) UNIQUE NOT NULL,
          nome VARCHAR(80) NOT NULL,
          descricao TEXT,
          image_url TEXT,
          desconto INTEGER DEFAULT 0 NOT NULL,
          ordem INTEGER DEFAULT 0 NOT NULL,
          ativo BOOLEAN DEFAULT TRUE NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_itens (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(120) UNIQUE NOT NULL,
          nome VARCHAR(80) NOT NULL,
          descricao TEXT,
          tipo VARCHAR(20) NOT NULL,
          raridade VARCHAR(20) NOT NULL,
          preco INTEGER DEFAULT 0 NOT NULL,
          desconto INTEGER DEFAULT 0 NOT NULL,
          categoria_id INTEGER,
          colecao_id INTEGER,
          image_url TEXT,
          config JSONB DEFAULT '{}'::jsonb,
          ativo BOOLEAN DEFAULT TRUE NOT NULL,
          ordem INTEGER DEFAULT 0 NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW() NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_compras (
          id SERIAL PRIMARY KEY,
          uid VARCHAR(128) NOT NULL,
          item_id INTEGER NOT NULL,
          equipped BOOLEAN DEFAULT FALSE NOT NULL,
          preco_pago INTEGER DEFAULT 0 NOT NULL,
          session_id VARCHAR(200),
          created_at TIMESTAMP DEFAULT NOW() NOT NULL,
          UNIQUE (uid, item_id)
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS loja_compras_uid_idx ON loja_compras (uid)`);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_codigos (
          id SERIAL PRIMARY KEY,
          codigo VARCHAR(40) UNIQUE NOT NULL,
          item_id INTEGER NOT NULL,
          limite_usos INTEGER DEFAULT 1 NOT NULL,
          usos INTEGER DEFAULT 0 NOT NULL,
          ativo BOOLEAN DEFAULT TRUE NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS loja_codigo_resgates (
          id SERIAL PRIMARY KEY,
          codigo_id INTEGER NOT NULL,
          uid VARCHAR(128) NOT NULL,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL,
          UNIQUE (codigo_id, uid)
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS loja_codigo_resgates_uid_idx ON loja_codigo_resgates (uid)`);
      await seed();
    })().catch((e) => {
      tableReady = null;
      throw e;
    });
  }
  return tableReady;
}

/** Semeia categorias e alguns itens de exemplo na primeira execução. */
async function seed() {
  const [categoria] = await db.select({ id: lojaCategoriasTable.id }).from(lojaCategoriasTable).limit(1);
  if (categoria) return;

  const categorias = await db
    .insert(lojaCategoriasTable)
    .values([
      { slug: "molduras", nome: "Molduras", descricao: "Aros, neon e PNGs para a foto de perfil.", ordem: 1 },
      { slug: "insignias", nome: "Insígnias", descricao: "Selos que aparecem ao lado do seu nome.", ordem: 2 },
      { slug: "cores", nome: "Cores", descricao: "Mude a cor do seu nome e do seu brilho.", ordem: 3 },
      { slug: "efeitos", nome: "Efeitos", descricao: "Animações e brilhos extras no perfil.", ordem: 4 },
    ])
    .returning();

  const colecoes = await db
    .insert(lojaColecoesTable)
    .values([
      {
        slug: "noite-neon",
        nome: "Noite Neon",
        descricao: "Molduras escuras com brilho de neon para quem vive online.",
        desconto: 15,
        ordem: 1,
      },
      {
        slug: "primeiros-passos",
        nome: "Primeiros Passos",
        descricao: "Combinações simples para começar a personalizar o perfil.",
        desconto: 25,
        ordem: 2,
      },
    ])
    .returning();

  const idCategoria = (slug: string) => categorias.find((item) => item.slug === slug)?.id ?? null;

  await db.insert(lojaItensTable).values([
    {
      slug: "moldura-neon-violeta",
      nome: "Moldura Neon Violeta",
      descricao: "Aro em degradê violeta com brilho pulsante. Fica em volta da foto.",
      tipo: "moldura",
      raridade: "raro",
      preco: 990,
      categoriaId: idCategoria("molduras"),
      colecaoId: colecoes[0].id,
      config: { colors: ["#a855f7", "#e879f9", "#6366f1"], animation: "pulsar", frameLayer: "volta" },
      ordem: 1,
    },
    {
      slug: "moldura-aurora",
      nome: "Moldura Aurora",
      descricao: "Degradê que gira devagar em volta do seu avatar.",
      tipo: "moldura",
      raridade: "epico",
      preco: 1290,
      categoriaId: idCategoria("molduras"),
      colecaoId: colecoes[0].id,
      config: { colors: ["#22d3ee", "#a855f7", "#f5b93b"], animation: "girar", frameLayer: "volta" },
      ordem: 2,
    },
    {
      slug: "moldura-fogo",
      nome: "Moldura Fogo",
      descricao: "Brilho alaranjado com neon suave e animação de chama.",
      tipo: "moldura",
      raridade: "comum",
      preco: 690,
      categoriaId: idCategoria("molduras"),
      colecaoId: colecoes[1].id,
      config: { colors: ["#fb7185", "#f97316", "#facc15"], animation: "neon", frameLayer: "volta" },
      ordem: 3,
    },
    {
      slug: "insignia-gatinho",
      nome: "Insígnia Gatinho",
      descricao: "Um gatinho curioso para acompanhar o seu nome.",
      tipo: "insignia",
      raridade: "comum",
      preco: 490,
      categoriaId: idCategoria("insignias"),
      colecaoId: colecoes[1].id,
      config: { icon: "🐱", colors: ["#f5b93b", "#fbbf24"] },
      ordem: 1,
    },
    {
      slug: "insignia-mestre-voz",
      nome: "Insígnia Mestre da Voz",
      descricao: "Para quem dubla, dirige e ainda acha tempo de editar.",
      tipo: "insignia",
      raridade: "epico",
      preco: 890,
      categoriaId: idCategoria("insignias"),
      config: { icon: "🎙️", colors: ["#a855f7", "#f5b93b"] },
      ordem: 2,
    },
    {
      slug: "cor-ambar",
      nome: "Nome Âmbar",
      descricao: "Seu nome em âmbar brilhante em todo lugar do site.",
      tipo: "cor",
      raridade: "comum",
      preco: 390,
      categoriaId: idCategoria("cores"),
      config: { colors: ["#f5b93b", "#fbbf24"] },
      ordem: 1,
    },
    {
      slug: "cor-oceano",
      nome: "Nome Oceano",
      descricao: "Um azul profundo com brilho de água.",
      tipo: "cor",
      raridade: "raro",
      preco: 490,
      categoriaId: idCategoria("cores"),
      config: { colors: ["#38bdf8", "#0284c7"] },
      ordem: 2,
    },
    {
      slug: "efeito-brilho",
      nome: "Brilho Suave",
      descricao: "Um halo de luz atrás da sua foto de perfil.",
      tipo: "efeito",
      raridade: "lendario",
      preco: 1590,
      categoriaId: idCategoria("efeitos"),
      config: { colors: ["#f5b93b", "#fff7d6"], animation: "brilho" },
      ordem: 1,
    },
  ]);
}

// ── utilidades ────────────────────────────────────────────────────────────────

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "item"
  );
}

function cleanColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const color = value.trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : null;
}

/** Limites do ajuste do PNG da moldura. */
function cleanFrameFit(config: LojaItemConfig, source: Record<string, unknown>) {
  const scale = Number(source.frameScale);
  if (Number.isFinite(scale) && scale > 0) {
    config.frameScale = Math.min(200, Math.max(30, Math.round(scale)));
  }
  for (const key of ["frameX", "frameY"] as const) {
    const value = Number(source[key]);
    if (Number.isFinite(value)) {
      config[key] = Math.min(80, Math.max(-80, Math.round(value)));
    }
  }
}

/** Lê apenas os campos de aparência de um item, sem as combinações. */
function cleanBaseConfig(source: Record<string, unknown>): LojaItemConfig {
  const colors = Array.isArray(source.colors)
    ? source.colors.map(cleanColor).filter((color): color is string => !!color).slice(0, 3)
    : [];
  const config: LojaItemConfig = {};
  if (colors.length) config.colors = colors;
  if (typeof source.icon === "string" && source.icon.trim()) {
    config.icon = source.icon.trim().slice(0, 8);
  }
  if (typeof source.iconUrl === "string" && source.iconUrl.trim()) {
    config.iconUrl = source.iconUrl.trim();
  }
  if (typeof source.frameUrl === "string" && source.frameUrl.trim()) {
    config.frameUrl = source.frameUrl.trim();
  }
  const layer = CAMADAS.find((option) => option === source.frameLayer);
  if (layer) config.frameLayer = layer;
  const animation = ANIMACOES.find((option) => option === source.animation);
  if (animation) config.animation = animation;
  cleanFrameFit(config, source);
  return config;
}

function cleanConfig(raw: unknown): LojaItemConfig {
  if (!raw || typeof raw !== "object") return {};
  const source = raw as Record<string, unknown>;
  const config = cleanBaseConfig(source);

  const extrasRaw = Array.isArray(source.extras) ? source.extras : [];
  const extras: LojaItemExtra[] = [];
  for (const entry of extrasRaw) {
    if (!entry || typeof entry !== "object") continue;
    const tipo = TIPOS.find((option) => option === (entry as Record<string, unknown>).tipo);
    if (!tipo) continue;
    if (extras.some((extra) => extra.tipo === tipo)) continue;
    extras.push({ ...cleanBaseConfig(entry as Record<string, unknown>), tipo });
    if (extras.length >= 3) break;
  }
  if (extras.length) config.extras = extras;

  return config;
}

function clampPercent(value: unknown) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(90, Math.max(0, Math.round(number)));
}

function toPrice(value: unknown) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(1_000_000, Math.max(0, Math.round(number)));
}

async function getConfigMap(): Promise<Record<string, string>> {
  const result = await db
    .execute<{ key: string; value: string }>(sql`SELECT key, value FROM loja_config`)
    .catch(() => ({ rows: [] as Array<{ key: string; value: string }> }));
  const config: Record<string, string> = { ...DEFAULT_CONFIG };
  for (const row of result.rows ?? []) {
    config[row.key] = row.value;
  }
  return config;
}

async function findUser(uid: string) {
  if (!uid) return undefined;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.uid, uid));
  return user;
}

async function isAdminUid(uid: string) {
  const user = await findUser(uid);
  return !!user && (user.email === ADMIN_EMAIL || user.role === "admin");
}

async function requireAdmin(req: Request, res: Response) {
  const uid = String(req.query.adminUid ?? req.body?.adminUid ?? "");
  if (!(await isAdminUid(uid))) {
    res.status(403).json({ error: "Apenas administradores podem editar a loja." });
    return false;
  }
  return true;
}

function finalPrice(item: LojaItem, colecao?: { desconto: number } | null, descontoGlobal = 0) {
  const desconto = Math.min(90, Math.max(item.desconto ?? 0, colecao?.desconto ?? 0, descontoGlobal));
  return Math.max(0, Math.round(item.preco * (1 - desconto / 100)));
}

function serializeItem(
  item: LojaItem,
  colecao: { id: number; desconto: number; nome: string; slug: string } | null,
  descontoGlobal: number,
) {
  return {
    id: item.id,
    slug: item.slug,
    nome: item.nome,
    descricao: item.descricao ?? "",
    tipo: item.tipo as LojaItemTipo,
    raridade: item.raridade as LojaRaridade,
    preco: item.preco,
    desconto: item.desconto,
    precoFinal: finalPrice(item, colecao, descontoGlobal),
    categoriaId: item.categoriaId,
    colecaoId: item.colecaoId,
    imageUrl: item.imageUrl,
    config: item.config ?? {},
    ativo: item.ativo,
    ordem: item.ordem,
    colecao: colecao ? { id: colecao.id, nome: colecao.nome, slug: colecao.slug, desconto: colecao.desconto } : null,
  };
}

async function catalogo() {
  await ensureTable();
  const [config, categorias, colecoes, itens] = await Promise.all([
    getConfigMap(),
    db.select().from(lojaCategoriasTable).orderBy(asc(lojaCategoriasTable.ordem), asc(lojaCategoriasTable.id)),
    db.select().from(lojaColecoesTable).orderBy(asc(lojaColecoesTable.ordem), asc(lojaColecoesTable.id)),
    db.select().from(lojaItensTable).orderBy(asc(lojaItensTable.ordem), asc(lojaItensTable.id)),
  ]);
  const descontoGlobal = clampPercent(config.descontoGlobal);
  const colecaoMap = new Map(colecoes.map((colecao) => [colecao.id, colecao]));

  return {
    config,
    categorias: categorias.filter((categoria) => categoria.ativo),
    colecoes: colecoes
      .filter((colecao) => colecao.ativo)
      .map((colecao) => ({
        ...colecao,
        totalItens: itens.filter((item) => item.ativo && item.colecaoId === colecao.id).length,
      })),
    itens: itens
      .filter((item) => item.ativo)
      .map((item) => serializeItem(item, colecaoMap.get(item.colecaoId ?? -1) ?? null, descontoGlobal)),
  };
}

/** Aparência equipada por conta, usada em qualquer lugar que mostra o perfil. */
async function cosmeticos() {
  await ensureTable();
  const rows = await db
    .select({ uid: lojaComprasTable.uid, item: lojaItensTable })
    .from(lojaComprasTable)
    .innerJoin(lojaItensTable, eq(lojaComprasTable.itemId, lojaItensTable.id))
    .where(eq(lojaComprasTable.equipped, true));

  const mapa = new Map<string, Array<{ tipo: LojaItemTipo; item: LojaItem }>>();
  for (const row of rows) {
    const list = mapa.get(row.uid) ?? [];
    list.push({ tipo: row.item.tipo as LojaItemTipo, item: row.item });
    mapa.set(row.uid, list);
  }

  return [...mapa.entries()].map(([uid, list]) => {
    type Aplicado = { nome: string; config: LojaItemConfig; imageUrl?: string | null };
    const aplicado = new Map<LojaItemTipo, Aplicado>();

    for (const tipo of TIPOS) {
      const item = list.find((entry) => entry.tipo === tipo)?.item;
      if (item) {
        aplicado.set(tipo, { nome: item.nome, config: item.config ?? {}, imageUrl: item.imageUrl });
      }
    }

    // Item combinado: as personalizações extras entram por cima das equipadas.
    for (const entry of list) {
      for (const extra of entry.item.config?.extras ?? []) {
        if (!TIPOS.includes(extra.tipo)) continue;
        aplicado.set(extra.tipo, { nome: entry.item.nome, config: extra });
      }
    }

    const insignia = aplicado.get("insignia") ?? null;
    const moldura = aplicado.get("moldura") ?? null;
    const cor = aplicado.get("cor") ?? null;
    const efeito = aplicado.get("efeito") ?? null;

    return {
      uid,
      insignia: insignia
        ? { nome: insignia.nome, config: insignia.config, imageUrl: insignia.imageUrl ?? null }
        : null,
      moldura,
      cor,
      efeito,
    };
  });
}

// ── rotas públicas ────────────────────────────────────────────────────────────

router.get("/loja/catalogo", async (req, res) => {
  try {
    res.json(await catalogo());
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível carregar a loja." });
  }
});

router.get("/loja/cosmeticos", async (req, res) => {
  try {
    res.json(await cosmeticos());
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível carregar as personalizações." });
  }
});

router.get("/loja/meus", async (req, res) => {
  try {
    await ensureTable();
    const uid = typeof req.query.uid === "string" ? req.query.uid : "";
    if (!uid) {
      res.status(400).json({ error: "uid é obrigatório" });
      return;
    }
    const rows = await db
      .select({ compra: lojaComprasTable, item: lojaItensTable })
      .from(lojaComprasTable)
      .innerJoin(lojaItensTable, eq(lojaComprasTable.itemId, lojaItensTable.id))
      .where(eq(lojaComprasTable.uid, uid))
      .orderBy(asc(lojaComprasTable.id));
    res.json(
      rows.map(({ compra, item }) => ({
        itemId: item.id,
        equipped: compra.equipped,
        precoPago: compra.precoPago,
        compradoEm: compra.createdAt.toISOString(),
        item: serializeItem(item, null, 0),
      })),
    );
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível carregar seus itens." });
  }
});

router.post("/loja/equipar", async (req, res) => {
  try {
    await ensureTable();
    const { uid, itemId } = req.body ?? {};
    if (typeof uid !== "string" || !uid.trim()) {
      res.status(400).json({ error: "uid é obrigatório" });
      return;
    }
    const id = Number(itemId);
    const [item] = Number.isFinite(id)
      ? await db.select().from(lojaItensTable).where(eq(lojaItensTable.id, id))
      : [];
    if (!item) {
      res.status(404).json({ error: "Item não encontrado" });
      return;
    }
    const [compra] = await db
      .select()
      .from(lojaComprasTable)
      .where(and(eq(lojaComprasTable.uid, uid), eq(lojaComprasTable.itemId, item.id)));
    if (!compra) {
      res.status(403).json({ error: "Você ainda não tem este item." });
      return;
    }

    const sameType = await db
      .select({ id: lojaItensTable.id })
      .from(lojaComprasTable)
      .innerJoin(lojaItensTable, eq(lojaComprasTable.itemId, lojaItensTable.id))
      .where(and(eq(lojaComprasTable.uid, uid), eq(lojaItensTable.tipo, item.tipo)));

    if (sameType.length) {
      await db
        .update(lojaComprasTable)
        .set({ equipped: false })
        .where(and(eq(lojaComprasTable.uid, uid), inArray(lojaComprasTable.itemId, sameType.map((row) => row.id))));
    }

    await db
      .update(lojaComprasTable)
      .set({ equipped: compra.equipped ? false : true })
      .where(eq(lojaComprasTable.id, compra.id));

    res.json({ ok: true, equipped: !compra.equipped, tipo: item.tipo });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível equipar o item." });
  }
});

/** Código de resgate: entrega o item para quem chegar antes do limite acabar. */
router.post("/loja/codigos/resgatar", async (req, res) => {
  try {
    await ensureTable();
    const uid = typeof req.body?.uid === "string" ? req.body.uid.trim() : "";
    const codigo =
      typeof req.body?.codigo === "string" ? req.body.codigo.trim().toUpperCase() : "";
    if (!uid || !codigo) {
      res.status(400).json({ error: "Informe o código." });
      return;
    }
    if (!(await findUser(uid))) {
      res.status(404).json({ error: "Conta não encontrada." });
      return;
    }

    const [registro] = await db
      .select()
      .from(lojaCodigosTable)
      .where(eq(lojaCodigosTable.codigo, codigo));
    if (!registro) {
      res.status(404).json({ error: "Código inválido." });
      return;
    }
    if (!registro.ativo) {
      res.status(409).json({ error: "Este código está desativado." });
      return;
    }

    const [jaResgatou] = await db
      .select({ id: lojaCodigoResgatesTable.id })
      .from(lojaCodigoResgatesTable)
      .where(
        and(
          eq(lojaCodigoResgatesTable.codigoId, registro.id),
          eq(lojaCodigoResgatesTable.uid, uid),
        ),
      );
    if (jaResgatou) {
      res.status(409).json({ error: "Você já resgatou este código." });
      return;
    }

    const [item] = await db
      .select()
      .from(lojaItensTable)
      .where(eq(lojaItensTable.id, registro.itemId));
    if (!item) {
      res.status(404).json({ error: "O item deste código não existe mais." });
      return;
    }

    // Só conta o uso se ainda houver vaga, para não passar do limite.
    const reserva = await db.execute<{ id: number }>(sql`
      UPDATE loja_codigos
      SET usos = usos + 1
      WHERE id = ${registro.id} AND ativo = TRUE AND usos < limite_usos
      RETURNING id
    `);
    if (!reserva.rows?.length) {
      res.status(409).json({ error: "Este código já foi usado por todos." });
      return;
    }

    const resgate = await db
      .insert(lojaCodigoResgatesTable)
      .values({ codigoId: registro.id, uid })
      .onConflictDoNothing()
      .returning({ id: lojaCodigoResgatesTable.id });
    if (!resgate.length) {
      await db.execute(sql`
        UPDATE loja_codigos SET usos = GREATEST(usos - 1, 0) WHERE id = ${registro.id}
      `);
      res.status(409).json({ error: "Você já resgatou este código." });
      return;
    }

    await db
      .insert(lojaComprasTable)
      .values({ uid, itemId: item.id, precoPago: 0 })
      .onConflictDoNothing();

    res.json({ ok: true, item: serializeItem(item, null, 0) });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível resgatar o código." });
  }
});

// ── Stripe ───────────────────────────────────────────────────────────────────

function requestOrigin(req: Request) {
  const proto = String(req.headers["x-forwarded-proto"] ?? "https").split(",")[0];
  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  if (host) return `${proto}://${host}`;
  return process.env.DOMAIN || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
}

async function fulfillSession(session: Stripe.Checkout.Session, origin: string) {
  const uid = session.metadata?.uid || session.client_reference_id || "";
  const ids = (session.metadata?.itemIds ?? "")
    .split(",")
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value));
  if (!uid || ids.length === 0) return 0;

  const itens = await db.select().from(lojaItensTable).where(inArray(lojaItensTable.id, ids));
  let criados = 0;
  for (const item of itens) {
    const result = await db
      .insert(lojaComprasTable)
      .values({
        uid,
        itemId: item.id,
        precoPago: finalPrice(item),
        sessionId: session.id,
      })
      .onConflictDoNothing()
      .returning({ id: lojaComprasTable.id });
    criados += result.length;
  }
  if (origin) req_log("Pedido concluído", { uid, itens: itens.length, criados });
  return criados;
}

function req_log(message: string, extra: Record<string, unknown>) {
  // eslint-disable-next-line no-console
  console.log(`[loja] ${message}`, JSON.stringify(extra));
}

/** Webhook da Stripe. O corpo bruto é lido antes do express.json em app.ts. */
export async function stripeWebhookHandler(req: Request, res: Response) {
  if (!stripe) {
    res.status(503).json({ error: "Stripe não configurada" });
    return;
  }
  let event: Stripe.Event;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  try {
    if (secret) {
      event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, secret);
    } else {
      event = JSON.parse(req.body.toString()) as Stripe.Event;
    }
  } catch (e) {
    req_log("assinatura do webhook inválida", { error: String(e) });
    res.status(400).send("Webhook signature verification failed");
    return;
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      await ensureTable();
      await fulfillSession(session, "");
    }
    res.status(200).json({ received: true });
  } catch (e) {
    req_log("erro ao processar webhook", { error: String(e) });
    res.status(500).json({ error: "Webhook error" });
  }
}

router.post("/loja/checkout", async (req, res) => {
  try {
    await ensureTable();
    if (!stripe) {
      res.status(503).json({ error: "A Stripe ainda não está configurada no servidor." });
      return;
    }
    const { uid } = req.body ?? {};
    const itemIds: number[] = Array.isArray(req.body?.itemIds)
      ? req.body.itemIds.map(Number).filter((id: number) => Number.isFinite(id))
      : [];
    if (typeof uid !== "string" || !uid.trim() || itemIds.length === 0) {
      res.status(400).json({ error: "Escolha pelo menos um item para comprar." });
      return;
    }
    const user = await findUser(uid);
    if (!user) {
      res.status(404).json({ error: "Conta não encontrada" });
      return;
    }

    const config = await getConfigMap();
    if (config.lojaAtiva !== "true") {
      res.status(403).json({ error: "A loja está fechada no momento." });
      return;
    }

    const itens = await db.select().from(lojaItensTable).where(inArray(lojaItensTable.id, itemIds));
    const ativos = itens.filter((item) => item.ativo);
    if (ativos.length === 0) {
      res.status(400).json({ error: "Nenhum item disponível." });
      return;
    }

    const compras = await db
      .select({ itemId: lojaComprasTable.itemId })
      .from(lojaComprasTable)
      .where(and(eq(lojaComprasTable.uid, uid), inArray(lojaComprasTable.itemId, ativos.map((item) => item.id))));
    const jaTem = new Set(compras.map((row) => row.itemId));
    const novos = ativos.filter((item) => !jaTem.has(item.id));
    if (novos.length === 0) {
      res.status(409).json({ error: "Você já tem todos esses itens." });
      return;
    }

    const colecoes = await db.select().from(lojaColecoesTable);
    const colecaoMap = new Map(colecoes.map((colecao) => [colecao.id, colecao]));
    const origin = requestOrigin(req);
    const descontoGlobal = clampPercent(config.descontoGlobal);

    const session = await stripe.checkout.sessions.create({
      ui_mode: "form",
      mode: "payment",
      billing_address_collection: "auto",
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      submit_type: "auto",
      integration_identifier: "custom_embedded_web_0002",
      return_url: `${origin}/loja?pago=1&session_id={CHECKOUT_SESSION_ID}`,
      client_reference_id: uid,
      metadata: {
        uid,
        itemIds: novos.map((item) => item.id).join(","),
      },
      line_items: novos.map((item) => ({
        quantity: 1,
        price_data: {
          currency: "brl",
          unit_amount: finalPrice(item, colecaoMap.get(item.colecaoId ?? -1), descontoGlobal),
          product_data: {
            name: item.nome,
            ...(item.descricao ? { description: item.descricao.slice(0, 200) } : {}),
            ...(item.imageUrl && item.imageUrl.startsWith("http")
              ? { images: [item.imageUrl] }
              : {}),
          },
        },
      })),
    });

    res.json({ clientSecret: session.client_secret, sessionId: session.id });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível abrir o pagamento." });
  }
});

/** Confirma na Stripe o que o webhook pode ter perdido (ex.: teste local). */
router.post("/loja/checkout/:sessionId/sincronizar", async (req, res) => {
  try {
    await ensureTable();
    if (!stripe) {
      res.status(503).json({ error: "A Stripe ainda não está configurada no servidor." });
      return;
    }
    const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
    if (session.status !== "complete" && session.payment_status !== "paid") {
      res.status(409).json({ error: "Pagamento ainda não concluído.", status: session.status });
      return;
    }
    const criados = await fulfillSession(session, "");
    res.json({ ok: true, criados });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível confirmar o pagamento." });
  }
});

// ── admin ────────────────────────────────────────────────────────────────────

function novoCodigoAleatorio() {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let sufixo = "";
  for (let i = 0; i < 8; i += 1) {
    sufixo += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  }
  return `ZEN-${sufixo}`;
}

function serializarCodigo(
  codigo: typeof lojaCodigosTable.$inferSelect,
  itemNome: string | null,
) {
  return {
    id: codigo.id,
    codigo: codigo.codigo,
    itemId: codigo.itemId,
    itemNome: itemNome ?? "Item removido",
    limiteUsos: codigo.limiteUsos,
    usos: codigo.usos,
    ativo: codigo.ativo,
    esgotado: codigo.usos >= codigo.limiteUsos,
    criadoEm: codigo.createdAt.toISOString(),
  };
}

async function listarCodigos() {
  const rows = await db
    .select({ codigo: lojaCodigosTable, itemNome: lojaItensTable.nome })
    .from(lojaCodigosTable)
    .leftJoin(lojaItensTable, eq(lojaCodigosTable.itemId, lojaItensTable.id))
    .orderBy(asc(lojaCodigosTable.id));
  return rows.map((row) => serializarCodigo(row.codigo, row.itemNome));
}

router.get("/loja/admin/dados", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const [config, categorias, colecoes, itens, vendas, codigos] = await Promise.all([
      getConfigMap(),
      db.select().from(lojaCategoriasTable).orderBy(asc(lojaCategoriasTable.ordem), asc(lojaCategoriasTable.id)),
      db.select().from(lojaColecoesTable).orderBy(asc(lojaColecoesTable.ordem), asc(lojaColecoesTable.id)),
      db.select().from(lojaItensTable).orderBy(asc(lojaItensTable.ordem), asc(lojaItensTable.id)),
      db
        .select({
          itemId: lojaComprasTable.itemId,
          total: sql<number>`count(*)::int`,
          receita: sql<number>`coalesce(sum(${lojaComprasTable.precoPago}), 0)::int`,
        })
        .from(lojaComprasTable)
        .groupBy(lojaComprasTable.itemId),
      listarCodigos(),
    ]);
    const vendasMap = new Map(vendas.map((row) => [row.itemId, row]));
    res.json({
      config,
      categorias,
      colecoes,
      codigos,
      itens: itens.map((item) => {
        const venda = vendasMap.get(item.id);
        return {
          ...serializeItem(item, null, 0),
          config: item.config ?? {},
          vendas: venda?.total ?? 0,
          receita: venda?.receita ?? 0,
        };
      }),
    });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível carregar o painel." });
  }
});

router.patch("/loja/admin/config", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const updates = (req.body?.config ?? {}) as Record<string, unknown>;
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === null) continue;
      const text = String(value);
      await db.execute(sql`
        INSERT INTO loja_config (key, value) VALUES (${key}, ${text})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `);
    }
    res.json(await getConfigMap());
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível salvar a configuração." });
  }
});

router.post("/loja/admin/itens", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const body = req.body ?? {};
    const nome = String(body.nome ?? "").trim().slice(0, 80);
    const tipo = TIPOS.find((option) => option === body.tipo);
    const raridade = RARIDADES.find((option) => option === body.raridade);
    if (!nome || !tipo || !raridade) {
      res.status(400).json({ error: "Informe nome, tipo e raridade." });
      return;
    }
    const [item] = await db
      .insert(lojaItensTable)
      .values({
        slug: `${slugify(nome)}-${Date.now().toString(36)}`,
        nome,
        descricao: String(body.descricao ?? "").slice(0, 500),
        tipo,
        raridade,
        preco: toPrice(body.preco),
        desconto: clampPercent(body.desconto),
        categoriaId: Number(body.categoriaId) || null,
        colecaoId: Number(body.colecaoId) || null,
        imageUrl: typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null,
        config: cleanConfig(body.config),
        ativo: body.ativo !== false,
        ordem: Number(body.ordem) || 0,
      })
      .returning();
    res.status(201).json(serializeItem(item, null, 0));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível criar o item." });
  }
});

router.patch("/loja/admin/itens/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const id = Number(req.params.id);
    const body = req.body ?? {};
    const [atual] = await db.select().from(lojaItensTable).where(eq(lojaItensTable.id, id));
    if (!atual) {
      res.status(404).json({ error: "Item não encontrado" });
      return;
    }
    const updates: Partial<LojaItem> = {};
    if (body.nome !== undefined) {
      const nome = String(body.nome).trim().slice(0, 80);
      if (!nome) {
        res.status(400).json({ error: "Informe o nome do item." });
        return;
      }
      updates.nome = nome;
    }
    if (body.descricao !== undefined) updates.descricao = String(body.descricao).slice(0, 500);
    if (body.tipo !== undefined) {
      const tipo = TIPOS.find((option) => option === body.tipo);
      if (!tipo) {
        res.status(400).json({ error: "Tipo inválido." });
        return;
      }
      updates.tipo = tipo;
    }
    if (body.raridade !== undefined) {
      const raridade = RARIDADES.find((option) => option === body.raridade);
      if (!raridade) {
        res.status(400).json({ error: "Raridade inválida." });
        return;
      }
      updates.raridade = raridade;
    }
    if (body.preco !== undefined) updates.preco = toPrice(body.preco);
    if (body.desconto !== undefined) updates.desconto = clampPercent(body.desconto);
    if (body.categoriaId !== undefined) updates.categoriaId = Number(body.categoriaId) || null;
    if (body.colecaoId !== undefined) updates.colecaoId = Number(body.colecaoId) || null;
    if (body.imageUrl !== undefined) {
      updates.imageUrl = typeof body.imageUrl === "string" && body.imageUrl.trim() ? body.imageUrl.trim() : null;
    }
    if (body.config !== undefined) updates.config = cleanConfig(body.config);
    if (body.ativo !== undefined) updates.ativo = !!body.ativo;
    if (body.ordem !== undefined) updates.ordem = Number(body.ordem) || 0;
    updates.updatedAt = new Date();

    const [item] = await db.update(lojaItensTable).set(updates).where(eq(lojaItensTable.id, id)).returning();
    res.json(serializeItem(item, null, 0));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível salvar o item." });
  }
});

router.delete("/loja/admin/itens/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const id = Number(req.params.id);
    await db.delete(lojaComprasTable).where(eq(lojaComprasTable.itemId, id));
    await db.delete(lojaItensTable).where(eq(lojaItensTable.id, id));
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível excluir o item." });
  }
});

router.post("/loja/admin/categorias", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const nome = String(req.body?.nome ?? "").trim().slice(0, 80);
    if (!nome) {
      res.status(400).json({ error: "Informe o nome da categoria." });
      return;
    }
    const [row] = await db
      .insert(lojaCategoriasTable)
      .values({
        nome,
        slug: `${slugify(nome)}-${Date.now().toString(36)}`,
        descricao: String(req.body?.descricao ?? "").slice(0, 300),
        ordem: Number(req.body?.ordem) || 0,
        ativo: req.body?.ativo !== false,
      })
      .returning();
    res.status(201).json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível criar a categoria." });
  }
});

router.patch("/loja/admin/categorias/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.nome !== undefined) updates.nome = String(req.body.nome).trim().slice(0, 80);
    if (req.body?.descricao !== undefined) updates.descricao = String(req.body.descricao).slice(0, 300);
    if (req.body?.ordem !== undefined) updates.ordem = Number(req.body.ordem) || 0;
    if (req.body?.ativo !== undefined) updates.ativo = !!req.body.ativo;
    const [row] = await db.update(lojaCategoriasTable).set(updates).where(eq(lojaCategoriasTable.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: "Categoria não encontrada" });
      return;
    }
    res.json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível salvar a categoria." });
  }
});

router.delete("/loja/admin/categorias/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    await db.update(lojaItensTable).set({ categoriaId: null }).where(eq(lojaItensTable.categoriaId, id));
    await db.delete(lojaCategoriasTable).where(eq(lojaCategoriasTable.id, id));
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível excluir a categoria." });
  }
});

router.post("/loja/admin/colecoes", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const nome = String(req.body?.nome ?? "").trim().slice(0, 80);
    if (!nome) {
      res.status(400).json({ error: "Informe o nome da coleção." });
      return;
    }
    const [row] = await db
      .insert(lojaColecoesTable)
      .values({
        nome,
        slug: `${slugify(nome)}-${Date.now().toString(36)}`,
        descricao: String(req.body?.descricao ?? "").slice(0, 300),
        imageUrl: typeof req.body?.imageUrl === "string" && req.body.imageUrl.trim() ? req.body.imageUrl.trim() : null,
        desconto: clampPercent(req.body?.desconto),
        ordem: Number(req.body?.ordem) || 0,
        ativo: req.body?.ativo !== false,
      })
      .returning();
    res.status(201).json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível criar a coleção." });
  }
});

router.patch("/loja/admin/colecoes/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.nome !== undefined) updates.nome = String(req.body.nome).trim().slice(0, 80);
    if (req.body?.descricao !== undefined) updates.descricao = String(req.body.descricao).slice(0, 300);
    if (req.body?.imageUrl !== undefined) {
      updates.imageUrl = typeof req.body.imageUrl === "string" && req.body.imageUrl.trim() ? req.body.imageUrl.trim() : null;
    }
    if (req.body?.desconto !== undefined) updates.desconto = clampPercent(req.body.desconto);
    if (req.body?.ordem !== undefined) updates.ordem = Number(req.body.ordem) || 0;
    if (req.body?.ativo !== undefined) updates.ativo = !!req.body.ativo;
    const [row] = await db.update(lojaColecoesTable).set(updates).where(eq(lojaColecoesTable.id, id)).returning();
    if (!row) {
      res.status(404).json({ error: "Coleção não encontrada" });
      return;
    }
    res.json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível salvar a coleção." });
  }
});

router.delete("/loja/admin/colecoes/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    await db.update(lojaItensTable).set({ colecaoId: null }).where(eq(lojaItensTable.colecaoId, id));
    await db.delete(lojaColecoesTable).where(eq(lojaColecoesTable.id, id));
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível excluir a coleção." });
  }
});

router.post("/loja/admin/codigos", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    await ensureTable();
    const itemId = Number(req.body?.itemId);
    const [item] = Number.isFinite(itemId)
      ? await db.select().from(lojaItensTable).where(eq(lojaItensTable.id, itemId))
      : [];
    if (!item) {
      res.status(400).json({ error: "Escolha o item do código." });
      return;
    }
    const limite = Math.min(100_000, Math.max(1, Math.round(Number(req.body?.limiteUsos) || 1)));
    const informado =
      typeof req.body?.codigo === "string" ? req.body.codigo.trim().toUpperCase().slice(0, 40) : "";
    const codigo = informado || novoCodigoAleatorio();

    const [row] = await db
      .insert(lojaCodigosTable)
      .values({ codigo, itemId: item.id, limiteUsos: limite })
      .returning();
    res.status(201).json(serializarCodigo(row, item.nome));
  } catch (e) {
    const duplicado = String(e).includes("loja_codigos_codigo");
    req.log.error(e);
    res
      .status(duplicado ? 409 : 500)
      .json({ error: duplicado ? "Este código já existe." : "Não foi possível criar o código." });
  }
});

router.patch("/loja/admin/codigos/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (req.body?.limiteUsos !== undefined) {
      updates.limiteUsos = Math.min(100_000, Math.max(1, Math.round(Number(req.body.limiteUsos) || 1)));
    }
    if (req.body?.ativo !== undefined) updates.ativo = !!req.body.ativo;
    const [row] = await db
      .update(lojaCodigosTable)
      .set(updates)
      .where(eq(lojaCodigosTable.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ error: "Código não encontrado" });
      return;
    }
    const [item] = await db.select({ nome: lojaItensTable.nome }).from(lojaItensTable).where(eq(lojaItensTable.id, row.itemId));
    res.json(serializarCodigo(row, item?.nome ?? null));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível salvar o código." });
  }
});

router.delete("/loja/admin/codigos/:id", async (req, res) => {
  try {
    if (!(await requireAdmin(req, res))) return;
    const id = Number(req.params.id);
    await db.delete(lojaCodigoResgatesTable).where(eq(lojaCodigoResgatesTable.codigoId, id));
    await db.delete(lojaCodigosTable).where(eq(lojaCodigosTable.id, id));
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Não foi possível excluir o código." });
  }
});

export default router;
