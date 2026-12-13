import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

export type LojaItemTipo = "insignia" | "moldura" | "cor" | "efeito";
export type LojaRaridade = "comum" | "raro" | "epico" | "lendario";
export type LojaFrameLayer = "frente" | "volta";
export type LojaAnimacao =
  | "nenhuma"
  | "neon"
  | "brilho"
  | "pulsar"
  | "girar"
  | "flutuar";

/**
 * Personalização extra que vem junto com o item principal.
 * Serve para vender um item combinado (moldura + insígnia + cor).
 */
export type LojaItemExtra = {
  tipo: LojaItemTipo;
  colors?: string[];
  icon?: string;
  /** PNG da insígnia, quando ela usa imagem em vez de emoji. */
  iconUrl?: string | null;
  frameUrl?: string | null;
  frameLayer?: LojaFrameLayer;
  animation?: LojaAnimacao;
  frameScale?: number;
  frameX?: number;
  frameY?: number;
};

/**
 * Aparência do item. O mesmo formato serve para insígnias, molduras,
 * cores de nome e efeitos, então o frontend só lê estes campos.
 */
export type LojaItemConfig = {
  /** Cores usadas na moldura, no brilho e no nome. */
  colors?: string[];
  /** Emoji ou texto curto da insígnia. */
  icon?: string;
  /** PNG da insígnia. Substitui o emoji quando preenchido. */
  iconUrl?: string | null;
  /** PNG da moldura (fundo transparente). */
  frameUrl?: string | null;
  /** "frente" desenha o PNG sobre a foto; "volta" deixa a foto por cima. */
  frameLayer?: LojaFrameLayer;
  /** Animação aplicada na moldura/insígnia. */
  animation?: LojaAnimacao;
  /** Tamanho do PNG da moldura em %. 100 = tamanho padrão. */
  frameScale?: number;
  /** Deslocamento horizontal do PNG em % do tamanho da moldura. */
  frameX?: number;
  /** Deslocamento vertical do PNG em % do tamanho da moldura. */
  frameY?: number;
  /** Outras personalizações entregues junto com o item. */
  extras?: LojaItemExtra[];
};

export const lojaCategoriasTable = pgTable("loja_categorias", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).unique().notNull(),
  nome: varchar("nome", { length: 80 }).notNull(),
  descricao: text("descricao"),
  ordem: integer("ordem").default(0).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lojaColecoesTable = pgTable("loja_colecoes", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).unique().notNull(),
  nome: varchar("nome", { length: 80 }).notNull(),
  descricao: text("descricao"),
  imageUrl: text("image_url"),
  desconto: integer("desconto").default(0).notNull(),
  ordem: integer("ordem").default(0).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const lojaItensTable = pgTable("loja_itens", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).unique().notNull(),
  nome: varchar("nome", { length: 80 }).notNull(),
  descricao: text("descricao"),
  tipo: varchar("tipo", { length: 20 }).notNull(),
  raridade: varchar("raridade", { length: 20 }).notNull(),
  preco: integer("preco").default(0).notNull(),
  desconto: integer("desconto").default(0).notNull(),
  categoriaId: integer("categoria_id"),
  colecaoId: integer("colecao_id"),
  imageUrl: text("image_url"),
  config: jsonb("config").$type<LojaItemConfig>().default({}),
  ativo: boolean("ativo").default(true).notNull(),
  ordem: integer("ordem").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Itens que cada conta comprou. `equipped` marca o item em uso do tipo. */
export const lojaComprasTable = pgTable("loja_compras", {
  id: serial("id").primaryKey(),
  uid: varchar("uid", { length: 128 }).notNull(),
  itemId: integer("item_id").notNull(),
  equipped: boolean("equipped").default(false).notNull(),
  precoPago: integer("preco_pago").default(0).notNull(),
  sessionId: varchar("session_id", { length: 200 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Códigos de resgate. O item só fica com quem resgatar antes do limite acabar. */
export const lojaCodigosTable = pgTable("loja_codigos", {
  id: serial("id").primaryKey(),
  codigo: varchar("codigo", { length: 40 }).unique().notNull(),
  itemId: integer("item_id").notNull(),
  limiteUsos: integer("limite_usos").default(1).notNull(),
  usos: integer("usos").default(0).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Uma linha por conta que resgatou o código. */
export const lojaCodigoResgatesTable = pgTable("loja_codigo_resgates", {
  id: serial("id").primaryKey(),
  codigoId: integer("codigo_id").notNull(),
  uid: varchar("uid", { length: 128 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type LojaItem = typeof lojaItensTable.$inferSelect;
export type LojaCodigo = typeof lojaCodigosTable.$inferSelect;
export type LojaCategoria = typeof lojaCategoriasTable.$inferSelect;
export type LojaColecao = typeof lojaColecoesTable.$inferSelect;
export type LojaCompra = typeof lojaComprasTable.$inferSelect;
