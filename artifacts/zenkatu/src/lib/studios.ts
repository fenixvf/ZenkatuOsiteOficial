import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type StudioSocialLinks = {
  youtube?: string;
  instagram?: string;
  discord?: string;
  twitter?: string;
  tiktok?: string;
  site?: string;
};

export type StudioMember = {
  uid?: string;
  nome: string;
  papel?: string;
  username?: string | null;
  photoUrl?: string | null;
};

export type EstudioOwner = {
  uid: string;
  username: string | null;
  photoUrl: string | null;
  isZenkatuber: boolean;
  verifiedAt: string | null;
};

export type Estudio = {
  id: number;
  slug: string;
  nome: string;
  descricao: string;
  iconUrl: string | null;
  ownerUid: string;
  links: StudioSocialLinks;
  membros: StudioMember[];
  owner: EstudioOwner | null;
  createdAt: string;
  updatedAt: string;
};

export type StudioInput = {
  nome: string;
  descricao: string;
  iconUrl: string | null;
  links: StudioSocialLinks;
  membros: StudioMember[];
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
  });
  if (!res.ok) {
    let message = "Não foi possível concluir a ação.";
    try {
      const body = await res.json();
      if (typeof body?.error === "string") message = body.error;
    } catch {
      // resposta sem JSON
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function useEstudios() {
  return useQuery({
    queryKey: ["estudios"],
    queryFn: () => request<Estudio[]>("/api/estudios"),
  });
}

export type EstudioObra = {
  id: number;
  titulo: string;
  slug: string;
  sinopse: string;
  generos: string[];
  status: string;
  ano: number;
  capaUrl: string;
  bannerUrl: string;
  tipografiaUrl: string | null;
  views: number;
  totalEps: number | null;
  ownerId: string | null;
};

/** Obras publicadas pelo estúdio (dono e membros). */
export function useEstudioObras(uids: string[]) {
  const chave = uids.filter(Boolean).join(",");
  return useQuery({
    queryKey: ["estudios", "obras", chave],
    queryFn: () =>
      request<EstudioObra[]>(`/api/obras?uids=${encodeURIComponent(chave)}`),
    enabled: !!chave,
    staleTime: 60_000,
  });
}

export function useEstudio(slug: string) {
  return useQuery({
    queryKey: ["estudios", "slug", slug],
    queryFn: () => request<Estudio>(`/api/estudios/${encodeURIComponent(slug)}`),
    enabled: !!slug,
  });
}

export function useSaveEstudio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id?: number; ownerUid: string; data: StudioInput }) => {
      const { id, ownerUid, data } = input;
      return id
        ? request<Estudio>(`/api/estudios/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ ownerUid, ...data }),
          })
        : request<Estudio>("/api/estudios", {
            method: "POST",
            body: JSON.stringify({ ownerUid, ...data }),
          });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["estudios"] });
    },
  });
}

export function useDeleteEstudio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; ownerUid: string }) =>
      request<void>(`/api/estudios/${input.id}?ownerUid=${encodeURIComponent(input.ownerUid)}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["estudios"] });
    },
  });
}

export function findStudioByOwner(estudios: Estudio[] | undefined, uid?: string | null) {
  if (!estudios || !uid) return undefined;
  return estudios.find((estudio) => estudio.ownerUid === uid);
}
