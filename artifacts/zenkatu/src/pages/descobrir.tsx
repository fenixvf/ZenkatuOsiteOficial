import { useMemo, useState } from "react";
import { useListUsuarios } from "@workspace/api-client-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Users,
  Search,
  CalendarDays,
  SearchX,
  ArrowUpRight,
  ArrowRight,
  Cat,
  Building2,
  Sparkles,
  Plus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifiedBadge } from "@/components/verified-badge";
import { useAuth } from "@/lib/auth-context";
import { useEstudios, findStudioByOwner, type Estudio } from "@/lib/studios";
import { ProfileAvatar, ProfileBadge, estiloDoNome } from "@/components/profile-avatar";
import { useCosmeticosPorUid, type CosmeticoPerfil } from "@/lib/loja";
import { SOCIAL_PLATFORMS } from "@/lib/social-platforms";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const SECTION_LIMIT = 6;

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  accent,
  total,
  expanded,
  onToggle,
}: {
  icon: typeof Cat;
  title: string;
  subtitle: string;
  accent: "amber" | "violet" | "sky";
  total: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const tone = {
    amber: {
      icon: "border-amber-400/30 bg-amber-400/10 text-amber-300",
      title: "text-amber-300",
      link: "text-amber-300 hover:text-amber-200",
    },
    violet: {
      icon: "border-violet-400/30 bg-violet-400/10 text-violet-300",
      title: "text-violet-300",
      link: "text-violet-300 hover:text-violet-200",
    },
    sky: {
      icon: "border-sky-400/30 bg-sky-400/10 text-sky-300",
      title: "text-sky-300",
      link: "text-sky-300 hover:text-sky-200",
    },
  }[accent];

  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${tone.icon}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className={`font-display text-2xl font-bold leading-tight sm:text-3xl ${tone.title}`}>{title}</h2>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
        </div>
      </div>
      {total > SECTION_LIMIT && (
        <button
          type="button"
          onClick={onToggle}
          className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${tone.link}`}
        >
          {expanded ? "Ver menos" : "Ver todos"}
          <ArrowRight className={`h-4 w-4 transition-transform ${expanded ? "-rotate-90" : ""}`} />
        </button>
      )}
    </div>
  );
}

function DubladorCard({
  usuario,
  index,
  cosmeticos,
}: {
  usuario: any;
  index: number;
  cosmeticos?: CosmeticoPerfil | null;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.04, 0.4) }}>
      <Link
        href={`/perfil/${usuario.uid}`}
        aria-label={`Abrir perfil público de ${usuario.username || "zenkatuber"}`}
        data-testid={`link-profile-${usuario.uid}`}
        className="group relative flex h-full flex-col items-center gap-3 overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-b from-card/90 to-background/70 px-4 py-6 text-center transition-all hover:-translate-y-0.5 hover:border-amber-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-2 h-28 rounded-full bg-amber-400/10 blur-2xl transition-opacity group-hover:opacity-100 sm:opacity-60"
        />
        <div className="relative">
          {cosmeticos ? (
            <ProfileAvatar
              photoUrl={usuario.photoUrl}
              username={usuario.username}
              size={96}
              cosmeticos={cosmeticos}
            />
          ) : (
            <div className="rounded-full bg-[conic-gradient(from_140deg,#fbbf24,#fb7185,#a855f7,#fbbf24)] p-[2px] shadow-[0_0_24px_-6px_rgba(251,191,36,0.55)]">
              <div className="rounded-full border-[3px] border-background p-0.5">
                <ProfileAvatar photoUrl={usuario.photoUrl} username={usuario.username} size={88} />
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 w-full">
          <div className="flex items-center justify-center gap-1.5">
            <p
              className="min-w-0 truncate font-display text-lg font-bold text-foreground transition-colors group-hover:text-amber-200"
              style={estiloDoNome(cosmeticos)}
            >
              {usuario.username || "Sem nome"}
            </p>
            <ProfileBadge cosmeticos={cosmeticos} />
            <VerifiedBadge verifiedAt={usuario.verifiedAt} size="sm" />
          </div>
        </div>

        <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-foreground/70 transition-colors group-hover:text-amber-200">
          Ver perfil <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </motion.div>
  );
}

function StudioCard({ estudio, index }: { estudio: Estudio; index: number }) {
  const icons = SOCIAL_PLATFORMS.filter((platform) => estudio.links[platform.key]);

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.04, 0.4) }}>
      <Link
        href={`/estudio/${estudio.slug}`}
        data-testid={`link-studio-${estudio.slug}`}
        className="group flex h-full flex-col gap-3 rounded-2xl border border-white/5 bg-card/80 p-4 transition-all hover:-translate-y-0.5 hover:border-violet-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center gap-3">
          <span className="relative inline-flex shrink-0 rounded-2xl bg-gradient-to-br from-violet-400/70 via-fuchsia-400/40 to-sky-400/60 p-[1.5px]">
            <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-background">
              {estudio.iconUrl ? (
                <img src={estudio.iconUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <Building2 className="h-7 w-7 text-violet-300" />
              )}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-bold text-foreground transition-colors group-hover:text-violet-200">
              {estudio.nome}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {estudio.owner?.username ? `@${estudio.owner.username}` : "Estúdio Zenkatu"}
            </p>
          </div>
        </div>

        <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">{estudio.descricao}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/40 pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            {estudio.membros.length} {estudio.membros.length === 1 ? "membro" : "membros"}
          </span>
          <div className="flex items-center gap-1">
            {icons.slice(0, 4).map(({ key, icon: Icon, color }) => (
              <Icon key={key} className={`h-3.5 w-3.5 ${color}`} />
            ))}
            {icons.length === 0 && <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Descobrir() {
  const { data: usuariosRaw, isLoading, isError, refetch } = useListUsuarios();
  const { data: estudiosRaw, isLoading: estudiosLoading, isError: estudiosError, refetch: refetchEstudios } =
    useEstudios();
  const { isZenkatuber, userProfile, currentUser } = useAuth();
  const cosmeticosPorUid = useCosmeticosPorUid();
  const [query, setQuery] = useState("");
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});

  const usuarios = useMemo(
    () => (Array.isArray(usuariosRaw) ? usuariosRaw : []),
    [usuariosRaw],
  );
  const estudios = useMemo(
    () => (Array.isArray(estudiosRaw) ? estudiosRaw : []),
    [estudiosRaw],
  );

  const term = query.trim().toLowerCase();
  const matches = (values: Array<string | null | undefined>) =>
    !term || values.some((value) => (value || "").toLowerCase().includes(term));

  const zenkatubers = useMemo(
    () => usuarios.filter((u) => u.isZenkatuber && matches([u.username])),
    [usuarios, term],
  );
  const membros = useMemo(
    () => usuarios.filter((u) => !u.isZenkatuber && matches([u.username])),
    [usuarios, term],
  );
  const estudiosFiltrados = useMemo(
    () =>
      estudios.filter((estudio) =>
        matches([estudio.nome, estudio.descricao, estudio.owner?.username]),
      ),
    [estudios, term],
  );

  const isExpanded = (key: string) => !!expandidos[key];
  const toggle = (key: string) => setExpandidos((prev) => ({ ...prev, [key]: !prev[key] }));
  const visible = <T,>(items: T[], key: string) =>
    isExpanded(key) ? items : items.slice(0, SECTION_LIMIT);

  const meuEstudio = findStudioByOwner(estudios, currentUser?.uid);
  const totalEncontrado = zenkatubers.length + membros.length + estudiosFiltrados.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="container mx-auto max-w-screen-xl px-4 py-8 sm:py-10"
    >
      <div className="relative mb-7 overflow-hidden rounded-2xl border border-border bg-card/70 px-5 py-7 sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="rounded-xl border border-primary/20 bg-primary/10 p-2.5 text-primary">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Comunidade Zenkatu</p>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">Descobrir</h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Vozes, projetos e estúdios de fandublagem. Abra um perfil ou um estúdio para conhecer o elenco.
            </p>
          </div>
        </div>
      </div>

      <div className="relative mb-8 w-full max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Buscar zenkatubers, estúdios e membros"
          data-testid="input-search-people"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar zenkatuber, estúdio ou membro..."
          className="h-11 rounded-xl border-border bg-secondary/60 pl-10 focus-visible:ring-primary/50"
        />
      </div>

      {/* Zenkatubers */}
      <section className="mb-10">
        <SectionHeader
          icon={Cat}
          title="Zenkatubers"
          subtitle="Vozes para conhecer"
          accent="amber"
          total={zenkatubers.length}
          expanded={isExpanded("zenkatubers")}
          onToggle={() => toggle("zenkatubers")}
        />
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="rounded-2xl border border-destructive/25 bg-card px-6 py-10 text-center">
            <p className="font-semibold text-foreground">Não foi possível carregar os Zenkatubers.</p>
            <button
              type="button"
              data-testid="button-retry-discover"
              onClick={() => refetch()}
              className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Tentar novamente
            </button>
          </div>
        ) : zenkatubers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
            {term ? "Nenhum Zenkatuber encontrado para esta busca." : "Nenhum Zenkatuber cadastrado ainda."}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visible(zenkatubers, "zenkatubers").map((usuario, index) => (
              <DubladorCard
                key={usuario.uid}
                usuario={usuario}
                index={index}
                cosmeticos={cosmeticosPorUid.get(usuario.uid)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Estúdios */}
      <section className="mb-10">
        <SectionHeader
          icon={Building2}
          title="Estúdios"
          subtitle="Quem produz fandublagem na Zenkatu"
          accent="violet"
          total={estudiosFiltrados.length}
          expanded={isExpanded("estudios")}
          onToggle={() => toggle("estudios")}
        />
        {estudiosLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-2xl" />
            ))}
          </div>
        ) : estudiosError ? (
          <div role="alert" className="rounded-2xl border border-destructive/25 bg-card px-6 py-10 text-center">
            <p className="font-semibold text-foreground">Não foi possível carregar os estúdios.</p>
            <button
              type="button"
              onClick={() => refetchEstudios()}
              className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Tentar novamente
            </button>
          </div>
        ) : estudiosFiltrados.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {visible(estudiosFiltrados, "estudios").map((estudio, index) => (
              <StudioCard key={estudio.id} estudio={estudio} index={index} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-8 text-center">
            <Building2 className="mx-auto mb-3 h-8 w-8 text-violet-300/60" />
            <p className="text-sm font-semibold text-foreground">
              {term ? "Nenhum estúdio encontrado para esta busca." : "Ainda não há estúdios registrados."}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Zenkatubers podem registrar o próprio estúdio no perfil.
            </p>
          </div>
        )}

        {isZenkatuber && userProfile && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-violet-300/25 bg-violet-500/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-violet-200">
                {meuEstudio ? meuEstudio.nome : "Você ainda não registrou seu estúdio"}
              </p>
              <p className="text-xs text-muted-foreground">
                {meuEstudio
                  ? "Atualize ícone, descrição, redes e membros no seu perfil."
                  : "Mostre quem produz o seu projeto: ícone, descrição, redes sociais e membros."}
              </p>
            </div>
            <Link
              href="/perfil?aba=estudio"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-violet-500/90 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {meuEstudio ? "Editar estúdio" : (<><Plus className="h-4 w-4" /> Registrar estúdio</>)}
            </Link>
          </div>
        )}
      </section>

      {/* Membros */}
      <section>
        <SectionHeader
          icon={Users}
          title="Membros"
          subtitle="Gente que acompanha a comunidade"
          accent="sky"
          total={membros.length}
          expanded={isExpanded("membros")}
          onToggle={() => toggle("membros")}
        />
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : membros.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
            <SearchX className="mx-auto mb-2 h-7 w-7 opacity-30" />
            {term ? "Nenhum membro encontrado para esta busca." : "Nenhum membro cadastrado ainda."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible(membros, "membros").map((usuario) => (
              <Link
                key={usuario.uid}
                href={`/perfil/${usuario.uid}`}
                className="group flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card/60 p-3 transition-all hover:border-sky-300/40 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ProfileAvatar
                  photoUrl={usuario.photoUrl}
                  username={usuario.username}
                  size={44}
                  cosmeticos={cosmeticosPorUid.get(usuario.uid)}
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-foreground group-hover:text-sky-200">
                    <span className="truncate" style={estiloDoNome(cosmeticosPorUid.get(usuario.uid))}>
                      {usuario.username || "Sem nome"}
                    </span>
                    <ProfileBadge cosmeticos={cosmeticosPorUid.get(usuario.uid)} />
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <CalendarDays className="h-3 w-3" />
                    {usuario.createdAt
                      ? `Desde ${format(new Date(usuario.createdAt), "MM/yyyy", { locale: ptBR })}`
                      : "Membro Zenkatu"}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {!isLoading && !estudiosLoading && totalEncontrado === 0 && (
        <p className="mt-8 text-center text-xs text-muted-foreground">Nenhum resultado para a sua busca.</p>
      )}
    </motion.div>
  );
}
