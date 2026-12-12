import { Router } from "express";
// Estúdios pertencem ao conteúdo de usuários, então ficam no segundo banco.
import { db2 as db } from "@workspace/db";
import { estudiosTable, usersTable, type StudioMember, type StudioSocialLinks } from "@workspace/db";
import { and, eq, inArray, sql } from "drizzle-orm";

const router = Router();

const ADMIN_EMAIL = "souzawalisonlopes52@gmail.com";
const MAX_MEMBROS = 40;
const LINK_KEYS = ["youtube", "instagram", "discord", "twitter", "tiktok", "site"] as const;

/**
 * A tabela é criada sob demanda, igual a site_config. Assim o deploy na Vercel
 * funciona sem precisar rodar drizzle-kit push no banco de produção.
 */
let tableReady: Promise<void> | null = null;

function ensureTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS estudios (
          id SERIAL PRIMARY KEY,
          slug VARCHAR(120) UNIQUE NOT NULL,
          nome VARCHAR(80) NOT NULL,
          descricao TEXT NOT NULL,
          icon_url TEXT,
          owner_uid VARCHAR(128) NOT NULL,
          links JSONB DEFAULT '{}'::jsonb,
          membros JSONB DEFAULT '[]'::jsonb,
          created_at TIMESTAMP DEFAULT NOW() NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW() NOT NULL
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS estudios_owner_uid_idx ON estudios (owner_uid)
      `);
    })().catch((e) => {
      tableReady = null;
      throw e;
    });
  }
  return tableReady;
}

function slugify(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "estudio"
  );
}

async function uniqueSlug(nome: string, ignoreId?: number) {
  const base = slugify(nome);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const [existing] = await db
      .select({ id: estudiosTable.id })
      .from(estudiosTable)
      .where(eq(estudiosTable.slug, candidate));
    if (!existing || existing.id === ignoreId) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

function cleanLinks(raw: unknown): StudioSocialLinks {
  if (!raw || typeof raw !== "object") return {};
  const links: StudioSocialLinks = {};
  for (const key of LINK_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value !== "string") continue;
    const url = value.trim();
    if (!url) continue;
    if (!/^https?:\/\//i.test(url)) continue;
    links[key] = url.slice(0, 300);
  }
  return links;
}

function cleanMembros(raw: unknown): StudioMember[] {
  if (!Array.isArray(raw)) return [];
  const membros: StudioMember[] = [];
  for (const entry of raw.slice(0, MAX_MEMBROS)) {
    if (!entry || typeof entry !== "object") continue;
    const nome = typeof (entry as StudioMember).nome === "string"
      ? (entry as StudioMember).nome.trim().slice(0, 60)
      : "";
    const uid = typeof (entry as StudioMember).uid === "string" && (entry as StudioMember).uid!.trim()
      ? (entry as StudioMember).uid!.trim().slice(0, 128)
      : undefined;
    if (!nome && !uid) continue;
    const papel = typeof (entry as StudioMember).papel === "string"
      ? (entry as StudioMember).papel.trim().slice(0, 40)
      : undefined;
    membros.push({ ...(uid ? { uid } : {}), nome, ...(papel ? { papel } : {}) });
  }
  return membros;
}

type StudioRow = typeof estudiosTable.$inferSelect;

async function serialize(rows: StudioRow[]) {
  if (rows.length === 0) return [];

  const owners = [...new Set(rows.map((row) => row.ownerUid))];
  const memberUids = [
    ...new Set(
      rows.flatMap((row) =>
        (row.membros ?? []).map((membro) => membro.uid).filter((uid): uid is string => !!uid),
      ),
    ),
  ];
  const allUids = [...new Set([...owners, ...memberUids])];

  const users = allUids.length
    ? await db
        .select({
          uid: usersTable.uid,
          username: usersTable.username,
          photoUrl: usersTable.photoUrl,
          isZenkatuber: usersTable.isZenkatuber,
          verifiedAt: usersTable.verifiedAt,
        })
        .from(usersTable)
        .where(inArray(usersTable.uid, allUids))
    : [];

  const userMap = new Map(users.map((user) => [user.uid, user]));

  return rows.map((row) => {
    const owner = userMap.get(row.ownerUid);
    return {
      id: row.id,
      slug: row.slug,
      nome: row.nome,
      descricao: row.descricao,
      iconUrl: row.iconUrl ?? null,
      ownerUid: row.ownerUid,
      links: row.links ?? {},
      membros: (row.membros ?? []).map((membro) => {
        const linked = membro.uid ? userMap.get(membro.uid) : undefined;
        return {
          ...membro,
          nome: membro.nome || linked?.username || "Membro",
          username: linked?.username ?? null,
          photoUrl: linked?.photoUrl ?? null,
        };
      }),
      owner: owner
        ? {
            uid: owner.uid,
            username: owner.username,
            photoUrl: owner.photoUrl,
            isZenkatuber: owner.isZenkatuber ?? false,
            verifiedAt: owner.verifiedAt ? owner.verifiedAt.toISOString() : null,
          }
        : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

async function findOwner(uid: string) {
  if (!uid) return undefined;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.uid, uid));
  return user;
}

router.get("/estudios", async (req, res) => {
  try {
    await ensureTable();
    const rows = await db.select().from(estudiosTable).orderBy(estudiosTable.createdAt);
    res.json(await serialize(rows));
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/estudios/:slug", async (req, res) => {
  try {
    await ensureTable();
    const [row] = await db
      .select()
      .from(estudiosTable)
      .where(eq(estudiosTable.slug, req.params.slug));
    if (!row) {
      res.status(404).json({ error: "Estúdio não encontrado" });
      return;
    }
    const [studio] = await serialize([row]);
    res.json(studio);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

/** Cria o estúdio do Zenkatuber logado. Cada conta pode ter um estúdio. */
router.post("/estudios", async (req, res) => {
  try {
    await ensureTable();
    const { ownerUid, nome, descricao, iconUrl, links, membros } = req.body ?? {};

    if (typeof ownerUid !== "string" || !ownerUid.trim()) {
      res.status(400).json({ error: "ownerUid é obrigatório" });
      return;
    }
    const owner = await findOwner(ownerUid);
    if (!owner) {
      res.status(404).json({ error: "Conta não encontrada" });
      return;
    }
    const canRegister = owner.isZenkatuber || owner.email === ADMIN_EMAIL;
    if (!canRegister) {
      res.status(403).json({ error: "Apenas Zenkatubers podem registrar um estúdio." });
      return;
    }

    const cleanNome = typeof nome === "string" ? nome.trim().slice(0, 80) : "";
    const cleanDescricao = typeof descricao === "string" ? descricao.trim().slice(0, 1200) : "";
    if (cleanNome.length < 2) {
      res.status(400).json({ error: "Informe o nome do estúdio." });
      return;
    }
    if (cleanDescricao.length < 10) {
      res.status(400).json({ error: "Escreva uma descrição com pelo menos 10 caracteres." });
      return;
    }

    const [existing] = await db
      .select({ id: estudiosTable.id })
      .from(estudiosTable)
      .where(eq(estudiosTable.ownerUid, owner.uid));
    if (existing) {
      res.status(409).json({ error: "Você já registrou um estúdio. Edite o estúdio existente." });
      return;
    }

    const [row] = await db
      .insert(estudiosTable)
      .values({
        slug: await uniqueSlug(cleanNome),
        nome: cleanNome,
        descricao: cleanDescricao,
        iconUrl: typeof iconUrl === "string" && iconUrl.trim() ? iconUrl.trim() : null,
        ownerUid: owner.uid,
        links: cleanLinks(links),
        membros: cleanMembros(membros),
      })
      .returning();

    const [studio] = await serialize([row]);
    res.status(201).json(studio);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

/** Atualiza o estúdio. Só o dono (ou um admin) pode editar. */
router.patch("/estudios/:id", async (req, res) => {
  try {
    await ensureTable();
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "id inválido" });
      return;
    }
    const { ownerUid, nome, descricao, iconUrl, links, membros } = req.body ?? {};
    if (typeof ownerUid !== "string" || !ownerUid.trim()) {
      res.status(400).json({ error: "ownerUid é obrigatório" });
      return;
    }

    const [current] = await db.select().from(estudiosTable).where(eq(estudiosTable.id, id));
    if (!current) {
      res.status(404).json({ error: "Estúdio não encontrado" });
      return;
    }

    const requester = await findOwner(ownerUid);
    const isOwner = current.ownerUid === ownerUid;
    const isAdmin = requester?.email === ADMIN_EMAIL || requester?.role === "admin";
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: "Sem permissão para editar este estúdio." });
      return;
    }

    const updates: Partial<typeof estudiosTable.$inferInsert> = { updatedAt: new Date() };

    if (nome !== undefined) {
      const cleanNome = typeof nome === "string" ? nome.trim().slice(0, 80) : "";
      if (cleanNome.length < 2) {
        res.status(400).json({ error: "Informe o nome do estúdio." });
        return;
      }
      updates.nome = cleanNome;
      if (cleanNome !== current.nome) updates.slug = await uniqueSlug(cleanNome, id);
    }
    if (descricao !== undefined) {
      const cleanDescricao = typeof descricao === "string" ? descricao.trim().slice(0, 1200) : "";
      if (cleanDescricao.length < 10) {
        res.status(400).json({ error: "Escreva uma descrição com pelo menos 10 caracteres." });
        return;
      }
      updates.descricao = cleanDescricao;
    }
    if (iconUrl !== undefined) {
      updates.iconUrl = typeof iconUrl === "string" && iconUrl.trim() ? iconUrl.trim() : null;
    }
    if (links !== undefined) updates.links = cleanLinks(links);
    if (membros !== undefined) updates.membros = cleanMembros(membros);

    const [row] = await db
      .update(estudiosTable)
      .set(updates)
      .where(eq(estudiosTable.id, id))
      .returning();

    const [studio] = await serialize([row]);
    res.json(studio);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/estudios/:id", async (req, res) => {
  try {
    await ensureTable();
    const id = Number(req.params.id);
    const ownerUid = typeof req.query.ownerUid === "string" ? req.query.ownerUid : "";
    if (!Number.isFinite(id) || !ownerUid) {
      res.status(400).json({ error: "id e ownerUid são obrigatórios" });
      return;
    }
    const requester = await findOwner(ownerUid);
    const isAdmin = requester?.email === ADMIN_EMAIL || requester?.role === "admin";
    const deleted = await db
      .delete(estudiosTable)
      .where(
        isAdmin
          ? eq(estudiosTable.id, id)
          : and(eq(estudiosTable.id, id), eq(estudiosTable.ownerUid, ownerUid)),
      )
      .returning({ id: estudiosTable.id });
    if (deleted.length === 0) {
      res.status(404).json({ error: "Estúdio não encontrado" });
      return;
    }
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
