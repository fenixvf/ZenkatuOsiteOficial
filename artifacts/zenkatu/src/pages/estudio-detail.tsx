import { useState } from "react";
import { Link, useRoute } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Users,
  Pencil,
  CalendarDays,
  Mic2,
  Film,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { VerifiedBadge } from "@/components/verified-badge";
import { useAuth } from "@/lib/auth-context";
import { useEstudio, useEstudioObras } from "@/lib/studios";
import { SOCIAL_PLATFORMS } from "@/lib/social-platforms";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

function MemberAvatar({ photoUrl, nome }: { photoUrl?: string | null; nome: string }) {
  const [broken, setBroken] = useState(false);
  const showImage = !!photoUrl && !broken;

  return (
    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-secondary">
      {showImage ? (
        <img
          src={photoUrl as string}
          alt={nome}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-muted-foreground">
          {nome[0]?.toUpperCase() || "Z"}
        </div>
      )}
    </div>
  );
}

export default function EstudioDetail() {
  const [, params] = useRoute("/estudio/:slug");
  const slug = params?.slug ?? "";
  const { data: estudio, isLoading, isError } = useEstudio(slug);
  const { currentUser, isZenkatuber } = useAuth();

  const uids = estudio
    ? [
        estudio.ownerUid,
        ...estudio.membros.map((membro) => membro.uid).filter((uid): uid is string => !!uid),
      ]
    : [];
  const { data: obrasEstudio, isLoading: obrasCarregando } = useEstudioObras(uids);
  const obras = Array.isArray(obrasEstudio) ? obrasEstudio : [];

  if (isLoading) {
    return (
      <div className="container mx-auto w-full max-w-screen-md px-4 py-8">
        <Skeleton className="mb-6 h-10 w-40 rounded-lg" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="mt-5 h-40 rounded-2xl" />
      </div>
    );
  }

  if (isError || !estudio) {
    return (
      <div className="container mx-auto w-full max-w-screen-md px-4 py-16">
        <div className="rounded-2xl border border-dashed border-border py-16 text-center text-muted-foreground">
          <Building2 className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p className="font-medium">Estúdio não encontrado.</p>
          <p className="mt-1 text-sm">Ele pode ter sido removido ou o link está errado.</p>
          <Button asChild variant="outline" className="mt-6 gap-2">
            <Link href="/descobrir">
              <ArrowLeft className="h-4 w-4" /> Voltar ao Descobrir
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const isOwner = !!currentUser && estudio.ownerUid === currentUser.uid;
  const links = SOCIAL_PLATFORMS.filter((platform) => estudio.links[platform.key]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="container mx-auto w-full min-w-0 max-w-screen-md px-4 py-7 sm:py-10"
    >
      <Link
        href="/descobrir"
        className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg pr-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" /> Voltar ao Descobrir
      </Link>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-background/30">
        <div className="relative h-32 bg-gradient-to-br from-violet-500/30 via-fuchsia-500/10 to-background sm:h-40">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(168,85,247,0.35),transparent_60%)]" />
          <div aria-hidden="true" className="absolute -right-10 -top-16 h-56 w-56 rounded-full border border-violet-300/15" />
          <p className="absolute right-4 top-4 hidden font-display text-[11px] font-bold uppercase tracking-[0.22em] text-foreground/55 sm:block">
            Estúdio Zenkatu
          </p>
        </div>

        <div className="relative -mt-14 flex flex-col items-center px-5 pb-7 text-center sm:px-8">
          <div className="rounded-2xl bg-gradient-to-br from-violet-400 via-fuchsia-400/60 to-sky-400 p-[2px] shadow-[0_0_30px_-6px_rgba(168,85,247,0.6)]">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-background bg-secondary">
              {estudio.iconUrl ? (
                <img src={estudio.iconUrl} alt={estudio.nome} className="h-full w-full object-cover" />
              ) : (
                <Building2 className="h-10 w-10 text-violet-300" />
              )}
            </div>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold text-foreground sm:text-3xl">{estudio.nome}</h1>

          {estudio.owner?.username && (
            <Link
              href={`/perfil/${estudio.owner.uid}`}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-violet-300/40 hover:text-foreground"
            >
              Responsável: @{estudio.owner.username}
              <VerifiedBadge verifiedAt={estudio.owner.verifiedAt} size="sm" />
            </Link>
          )}

          <p className="mt-4 w-full whitespace-pre-wrap rounded-xl border border-border bg-background/50 p-4 text-left text-sm leading-relaxed text-foreground">
            {estudio.descricao}
          </p>

          {links.length > 0 && (
            <div className="mt-4 flex w-full flex-wrap justify-center gap-2">
              {links.map(({ key, label, icon: Icon, color }) => (
                <a
                  key={key}
                  href={estudio.links[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-violet-300/40 hover:bg-violet-500/5"
                >
                  <Icon className={`h-4 w-4 ${color}`} />
                  {label}
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1">
              <Users className="h-3.5 w-3.5" />
              {estudio.membros.length} {estudio.membros.length === 1 ? "membro" : "membros"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1">
              <CalendarDays className="h-3.5 w-3.5" />
              Desde {format(new Date(estudio.createdAt), "MMMM 'de' yyyy", { locale: ptBR })}
            </span>
          </div>

          {(isOwner || (isZenkatuber && false)) && (
            <Button asChild className="mt-5 w-full gap-2 rounded-xl font-display font-semibold sm:w-auto">
              <Link href="/perfil?aba=estudio">
                <Pencil className="h-4 w-4" /> Editar estúdio
              </Link>
            </Button>
          )}
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-lg shadow-background/20 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-lg bg-sky-400/15 p-2 text-sky-300">
            <Film className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-foreground">Obras do estúdio</h2>
            <p className="text-xs text-muted-foreground">
              Produções publicadas na Zenkatu pelo estúdio e seus membros.
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            {obras.length}
          </span>
        </div>

        {obrasCarregando ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((indice) => (
              <Skeleton key={indice} className="aspect-[2/3] rounded-xl" />
            ))}
          </div>
        ) : obras.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-muted-foreground">
            <Film className="mx-auto mb-2 h-8 w-8 opacity-30" />
            <p className="text-sm font-medium">Nenhuma obra publicada ainda.</p>
            <p className="mt-1 text-xs">As obras do estúdio aparecem aqui automaticamente.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {obras.map((obra) => (
              <li key={obra.id}>
                <Link
                  href={`/obra/${obra.slug}`}
                  className="group block overflow-hidden rounded-xl border border-border bg-background/50 transition-colors hover:border-sky-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="relative aspect-[2/3] overflow-hidden bg-secondary">
                    <img
                      src={
                        obra.capaUrl ||
                        `https://placehold.co/400x600/0F1C2E/1E3A8A?text=${encodeURIComponent(obra.titulo)}`
                      }
                      alt={obra.titulo}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur">
                      {obra.ano}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-2.5">
                      <p className="line-clamp-2 font-display text-sm font-semibold leading-tight text-white drop-shadow">
                        {obra.titulo}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-white/70">
                        <Eye className="h-3 w-3" /> {obra.views ?? 0} visualizações
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-lg shadow-background/20 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-lg bg-violet-400/15 p-2 text-violet-300">
            <Users className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">Elenco do estúdio</h2>
            <p className="text-xs text-muted-foreground">Membros vinculados a este estúdio.</p>
          </div>
        </div>

        {estudio.membros.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-muted-foreground">
            <Mic2 className="mx-auto mb-2 h-8 w-8 opacity-30" />
            <p className="text-sm font-medium">Nenhum membro cadastrado ainda.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {estudio.membros.map((membro, index) => {
              const content = (
                <>
                  <MemberAvatar photoUrl={membro.photoUrl} nome={membro.nome} />
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm font-semibold text-foreground">{membro.nome}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {membro.papel || (membro.uid ? "Membro da Zenkatu" : "Membro do estúdio")}
                    </p>
                  </div>
                  {membro.uid && <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                </>
              );

              return (
                <li key={`${membro.uid ?? "avulso"}-${index}`}>
                  {membro.uid ? (
                    <Link
                      href={`/perfil/${membro.uid}`}
                      className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background/50 p-3 transition-colors hover:border-violet-300/40 hover:bg-violet-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background/50 p-3">
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </motion.div>
  );
}
