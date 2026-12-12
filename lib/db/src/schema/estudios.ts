import { pgTable, serial, varchar, text, timestamp, jsonb } from "drizzle-orm/pg-core";

export type StudioSocialLinks = {
  youtube?: string;
  instagram?: string;
  discord?: string;
  twitter?: string;
  tiktok?: string;
  site?: string;
};

export type StudioMember = {
  /** uid do perfil na Zenkatu, quando a pessoa tem conta no site */
  uid?: string;
  nome: string;
  papel?: string;
};

export const estudiosTable = pgTable("estudios", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).unique().notNull(),
  nome: varchar("nome", { length: 80 }).notNull(),
  descricao: text("descricao").notNull(),
  iconUrl: text("icon_url"),
  ownerUid: varchar("owner_uid", { length: 128 }).notNull(),
  links: jsonb("links").$type<StudioSocialLinks>().default({}),
  membros: jsonb("membros").$type<StudioMember[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Estudio = typeof estudiosTable.$inferSelect;
