import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { Cosmetico, CosmeticoPerfil } from "@/lib/loja";

type ProfileAvatarProps = {
  photoUrl?: string | null;
  username?: string | null;
  /** Tamanho em pixels do círculo da foto. */
  size?: number;
  cosmeticos?: CosmeticoPerfil | null;
  className?: string;
  /** Borda clara em volta da foto quando não há moldura equipada. */
  bareRing?: boolean;
};

function cores(item?: Cosmetico | null, fallback?: string[]) {
  const list = item?.config.colors?.filter(Boolean);
  return list && list.length > 0 ? list : fallback;
}

function gradiente(list: string[]) {
  if (list.length === 1) return list[0];
  return `conic-gradient(from 130deg, ${list.join(", ")}, ${list[0]})`;
}

function animacao(item?: Cosmetico | null) {
  switch (item?.config.animation) {
    case "pulsar":
      return "zk-anim-pulsar";
    case "girar":
      return "zk-anim-girar";
    case "neon":
      return "zk-anim-neon";
    case "flutuar":
      return "zk-anim-flutuar";
    case "brilho":
      return "zk-anim-brilho";
    default:
      return "";
  }
}

/**
 * Foto de perfil com as personalizações compradas na loja.
 * A moldura PNG pode ficar atrás da foto ("volta") ou na frente ("frente").
 */
export function ProfileAvatar({
  photoUrl,
  username,
  size = 96,
  cosmeticos,
  className,
  bareRing = true,
}: ProfileAvatarProps) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [photoUrl]);
  const moldura = cosmeticos?.moldura;
  const efeito = cosmeticos?.efeito;
  const temFoto = !!photoUrl && !broken;

  const frameUrl = moldura?.config.frameUrl;
  const camada = moldura?.config.frameLayer ?? "frente";
  const frameEscala = Math.min(200, Math.max(30, moldura?.config.frameScale ?? 100));
  const frameX = Math.min(80, Math.max(-80, moldura?.config.frameX ?? 0));
  const frameY = Math.min(80, Math.max(-80, moldura?.config.frameY ?? 0));
  const frameEstilo = {
    width: `${128 * (frameEscala / 100)}%`,
    height: `${128 * (frameEscala / 100)}%`,
    left: "50%",
    top: "50%",
    transform: `translate(calc(-50% + ${frameX}%), calc(-50% + ${frameY}%))`,
  } as const;
  const corMoldura = cores(moldura, cores(efeito, ["#f5b93b"])) as string[];
  const corEfeito = cores(efeito, corMoldura) as string[];

  const halo = efeito ? (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -inset-[18%] rounded-full opacity-70 blur-xl",
        animacao(efeito) || "zk-anim-pulsar",
      )}
      style={{
        background: `radial-gradient(circle at 50% 45%, ${corEfeito[0]}cc, ${corEfeito[corEfeito.length - 1]}22 70%, transparent 78%)`,
      }}
    />
  ) : null;

  const aro = !frameUrl && moldura ? (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -inset-[5%] rounded-full",
        animacao(moldura),
      )}
      style={{
        background: gradiente(corMoldura),
        boxShadow: moldura.config.animation === "neon" ? `0 0 18px ${corMoldura[0]}` : undefined,
      }}
    />
  ) : null;

  return (
    <span
      className={cn("relative inline-flex shrink-0 isolate", className)}
      style={{ width: size, height: size }}
    >
      {halo}
      {aro}
      {frameUrl && camada === "volta" && (
        <img
          src={frameUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className={cn("pointer-events-none absolute z-0 object-contain", animacao(moldura))}
          style={frameEstilo}
        />
      )}
      <span
        className={cn(
          "relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-secondary",
          bareRing && !moldura ? "ring-2 ring-background" : "",
        )}
      >
        {temFoto ? (
          <img
            src={photoUrl as string}
            alt={username ? `Foto de perfil de ${username}` : "Foto de perfil"}
            className="h-full w-full object-cover"
            loading="lazy"
            onError={() => setBroken(true)}
          />
        ) : (
          <span
            className="font-display font-bold uppercase text-muted-foreground"
            style={{ fontSize: Math.max(12, size * 0.36) }}
          >
            {username?.[0]?.toUpperCase() || "Z"}
          </span>
        )}
      </span>
      {frameUrl && camada === "frente" && (
        <img
          src={frameUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className={cn("pointer-events-none absolute z-20 object-contain", animacao(moldura))}
          style={frameEstilo}
        />
      )}
    </span>
  );
}

/** Insígnia pequena que acompanha o nome da pessoa. */
export function ProfileBadge({
  cosmeticos,
  className,
}: {
  cosmeticos?: CosmeticoPerfil | null;
  className?: string;
}) {
  const insignia = cosmeticos?.insignia;
  if (!insignia) return null;
  const cor = cores(insignia, ["#f5b93b"]) as string[];
  const imagem = insignia.config.iconUrl || insignia.config.frameUrl || insignia.imageUrl;
  const conteudo = insignia.config.icon;

  return (
    <span
      className={cn(
        "inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border text-[11px] leading-none",
        animacao(insignia),
        className,
      )}
      title={insignia.nome}
      style={{
        borderColor: `${cor[0]}88`,
        background: `${cor[0]}1f`,
        boxShadow: `0 0 10px -3px ${cor[0]}`,
      }}
    >
      {imagem ? (
        <img src={imagem} alt={insignia.nome} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{conteudo || "✦"}</span>
      )}
      <span className="sr-only">{insignia.nome}</span>
    </span>
  );
}

/**
 * Cor e brilho do nome, quando a pessoa equipou uma cor.
 * Com duas ou três cores o nome vira um gradiente.
 */
export function estiloDoNome(cosmeticos?: CosmeticoPerfil | null): CSSProperties | undefined {
  const cor = cosmeticos?.cor;
  if (!cor) return undefined;
  const list = cores(cor, ["#f5b93b"]) as string[];
  const brilho = `0 0 14px ${list[list.length - 1]}66`;
  if (list.length === 1) {
    return { color: list[0], textShadow: brilho };
  }
  return {
    backgroundImage: `linear-gradient(90deg, ${list.join(", ")})`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    textShadow: brilho,
  };
}
