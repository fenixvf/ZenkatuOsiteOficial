import { useEffect, useMemo, useState } from "react";
import { useListUsuarios } from "@workspace/api-client-react";
import {
  Building2,
  Check,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploadField } from "@/components/image-upload";
import { useToast } from "@/hooks/use-toast";
import { SOCIAL_PLATFORMS, detectPlatform } from "@/lib/social-platforms";
import {
  findStudioByOwner,
  useDeleteEstudio,
  useEstudios,
  useSaveEstudio,
  type StudioMember,
  type StudioSocialLinks,
} from "@/lib/studios";

function SocialLinksEditor({
  links,
  onChange,
}: {
  links: StudioSocialLinks;
  onChange: (links: StudioSocialLinks) => void;
}) {
  const [inputUrl, setInputUrl] = useState("");

  const addLink = () => {
    const url = inputUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      return;
    }
    const platform = detectPlatform(url);
    onChange({ ...links, [platform.key]: url });
    setInputUrl("");
  };

  const activeLinks = SOCIAL_PLATFORMS.filter((platform) => links[platform.key]);

  return (
    <div className="space-y-3">
      {activeLinks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeLinks.map(({ key, label, icon: Icon, color }) => (
            <span
              key={key}
              className="flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1.5 text-xs font-medium"
            >
              <Icon className={`h-3.5 w-3.5 ${color}`} />
              <span className="max-w-[140px] truncate text-foreground">{label}</span>
              <button
                type="button"
                onClick={() => {
                  const updated = { ...links };
                  delete updated[key];
                  onChange(updated);
                }}
                className="ml-0.5 text-muted-foreground transition-colors hover:text-destructive"
                aria-label={`Remover ${label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addLink();
            }
          }}
          placeholder="Cole o link (Instagram, YouTube, Discord...)"
          className="h-9 min-w-[160px] flex-1 border-border bg-background text-xs"
        />
        <Button type="button" size="sm" variant="outline" className="h-9 shrink-0 gap-1 px-3 text-xs" onClick={addLink}>
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground/70">
        O ícone da rede social é detectado automaticamente pelo link.
      </p>
    </div>
  );
}

/** Cadastro e edição do estúdio do Zenkatuber logado. */
export function StudioForm({ ownerUid }: { ownerUid: string }) {
  const { data: estudiosRaw, isLoading } = useEstudios();
  const { data: usuariosRaw } = useListUsuarios();
  const saveEstudio = useSaveEstudio();
  const deleteEstudio = useDeleteEstudio();
  const { toast } = useToast();

  const estudios = useMemo(() => (Array.isArray(estudiosRaw) ? estudiosRaw : []), [estudiosRaw]);
  const estudio = findStudioByOwner(estudios, ownerUid);
  const usuarios = useMemo(() => (Array.isArray(usuariosRaw) ? usuariosRaw : []), [usuariosRaw]);

  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [links, setLinks] = useState<StudioSocialLinks>({});
  const [membros, setMembros] = useState<StudioMember[]>([]);
  const [loadedStudioId, setLoadedStudioId] = useState<number | null>(null);

  const [buscaMembro, setBuscaMembro] = useState("");
  const [papelMembro, setPapelMembro] = useState("");
  const [novoMembro, setNovoMembro] = useState("");
  const [novoPapel, setNovoPapel] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Preenche o formulário quando o estúdio chega do servidor.
  useEffect(() => {
    if (isLoading) return;
    if (estudio && loadedStudioId !== estudio.id) {
      setLoadedStudioId(estudio.id);
      setNome(estudio.nome);
      setDescricao(estudio.descricao);
      setIconUrl(estudio.iconUrl);
      setLinks(estudio.links ?? {});
      setMembros(estudio.membros.map(({ uid, nome: memberName, papel }) => ({ uid, nome: memberName, papel })));
    }
  }, [estudio, isLoading, loadedStudioId]);

  const term = buscaMembro.trim().toLowerCase();
  const resultados = term
    ? usuarios
        .filter((usuario) => (usuario.username || "").toLowerCase().includes(term))
        .filter((usuario) => !membros.some((membro) => membro.uid === usuario.uid))
        .slice(0, 5)
    : [];

  const addLinkedMember = (usuario: { uid: string; username?: string | null }) => {
    setMembros((prev) => [
      ...prev,
      {
        uid: usuario.uid,
        nome: usuario.username || "Membro",
        ...(papelMembro.trim() ? { papel: papelMembro.trim() } : {}),
      },
    ]);
    setBuscaMembro("");
    setPapelMembro("");
  };

  const addFreeMember = () => {
    const value = novoMembro.trim();
    if (!value) return;
    if (membros.some((membro) => !membro.uid && membro.nome.toLowerCase() === value.toLowerCase())) return;
    setMembros((prev) => [
      ...prev,
      { nome: value.slice(0, 60), ...(novoPapel.trim() ? { papel: novoPapel.trim().slice(0, 40) } : {}) },
    ]);
    setNovoMembro("");
    setNovoPapel("");
  };

  const handleSave = async () => {
    if (nome.trim().length < 2) {
      toast({ title: "Informe o nome do estúdio", variant: "destructive" });
      return;
    }
    if (descricao.trim().length < 10) {
      toast({
        title: "Descrição muito curta",
        description: "Escreva pelo menos 10 caracteres sobre o estúdio.",
        variant: "destructive",
      });
      return;
    }
    try {
      setSaving(true);
      await saveEstudio.mutateAsync({
        id: estudio?.id,
        ownerUid,
        data: {
          nome: nome.trim(),
          descricao: descricao.trim(),
          iconUrl,
          links,
          membros: membros.map(({ uid, nome: memberName, papel }) => ({
            ...(uid ? { uid } : {}),
            nome: memberName,
            ...(papel ? { papel } : {}),
          })),
        },
      });
      toast({
        title: estudio ? "Estúdio atualizado" : "Estúdio registrado",
        description: "Seu estúdio já aparece na área Descobrir.",
      });
      if (!estudio) setLoadedStudioId(null);
    } catch (error) {
      toast({
        title: "Não foi possível salvar",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!estudio) return;
    try {
      await deleteEstudio.mutateAsync({ id: estudio.id, ownerUid });
      setLoadedStudioId(null);
      setNome("");
      setDescricao("");
      setIconUrl(null);
      setLinks({});
      setMembros([]);
      setConfirmDelete(false);
      toast({ title: "Estúdio removido" });
    } catch (error) {
      toast({
        title: "Não foi possível remover",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card id="profile-tabpanel-estudio" tabIndex={0} className="border-border bg-card/60 shadow-lg shadow-background/20 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-violet-300" />
          {estudio ? "Meu estúdio" : "Registrar estúdio"}
        </CardTitle>
        <CardDescription>
          Mostre quem está por trás do seu projeto: ícone, descrição, redes sociais e membros. O estúdio aparece na
          área Descobrir.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-violet-300" />
          </div>
        ) : (
          <>
            <div>
              <Label className="mb-2 block text-muted-foreground">Ícone do estúdio</Label>
              <ImageUploadField
                value={iconUrl}
                onChange={setIconUrl}
                previewClassName="h-24 w-24 rounded-2xl"
                buttonLabel="Enviar ícone"
                hint="Imagem quadrada, de preferência com fundo transparente."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-nome" className="text-muted-foreground">
                Nome do estúdio
              </Label>
              <Input
                id="studio-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={80}
                placeholder="Ex: Estúdio Aurora"
                className="border-border bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-descricao" className="text-muted-foreground">
                Descrição
              </Label>
              <Textarea
                id="studio-descricao"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                maxLength={1200}
                placeholder="Conte a história do estúdio, os projetos e o estilo de trabalho."
                className="min-h-[110px] resize-y border-border bg-background"
              />
              <p className="text-right text-xs text-muted-foreground">{descricao.length}/1200</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">Redes sociais</Label>
              <SocialLinksEditor links={links} onChange={setLinks} />
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-background/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">Membros do estúdio</p>
                <span className="text-xs text-muted-foreground">
                  {membros.length} {membros.length === 1 ? "membro" : "membros"}
                </span>
              </div>

              {membros.length > 0 && (
                <ul className="space-y-2">
                  {membros.map((membro, index) => (
                    <li
                      key={`${membro.uid ?? "avulso"}-${index}`}
                      className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {membro.nome}
                          {membro.uid && <span className="ml-1.5 text-[10px] font-semibold text-primary">na Zenkatu</span>}
                        </p>
                        {membro.papel && <p className="truncate text-xs text-muted-foreground">{membro.papel}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setMembros((prev) => prev.filter((_, i) => i !== index))}
                        className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                        aria-label={`Remover ${membro.nome}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Membro com conta na Zenkatu
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={buscaMembro}
                      onChange={(e) => setBuscaMembro(e.target.value)}
                      placeholder="Buscar pelo nome de usuário"
                      className="h-9 border-border bg-background pl-9 text-xs"
                    />
                  </div>
                  <Input
                    value={papelMembro}
                    onChange={(e) => setPapelMembro(e.target.value)}
                    placeholder="Função (opcional)"
                    className="h-9 border-border bg-background text-xs sm:max-w-[170px]"
                  />
                </div>
                {resultados.length > 0 && (
                  <ul className="space-y-1">
                    {resultados.map((usuario) => (
                      <li key={usuario.uid}>
                        <button
                          type="button"
                          onClick={() => addLinkedMember({ uid: usuario.uid, username: usuario.username })}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-secondary/60"
                        >
                          <UserPlus className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate">{usuario.username}</span>
                          {usuario.isZenkatuber && <Check className="h-3.5 w-3.5 text-blue-400" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {term && resultados.length === 0 && (
                  <p className="text-xs text-muted-foreground">Nenhuma conta encontrada com esse nome.</p>
                )}
              </div>

              <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Membro sem conta no site
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={novoMembro}
                    onChange={(e) => setNovoMembro(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFreeMember();
                      }
                    }}
                    maxLength={60}
                    placeholder="Nome do membro"
                    className="h-9 flex-1 border-border bg-background text-xs"
                  />
                  <Input
                    value={novoPapel}
                    onChange={(e) => setNovoPapel(e.target.value)}
                    maxLength={40}
                    placeholder="Função (opcional)"
                    className="h-9 border-border bg-background text-xs sm:max-w-[170px]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 shrink-0 gap-1 px-3 text-xs"
                    onClick={addFreeMember}
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground/70">
                  Use esta opção para pessoas que ainda não têm perfil na Zenkatu.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleSave}
                disabled={saving}
                data-testid="button-save-studio"
                className="min-h-11 flex-1 gap-2 rounded-xl font-display font-semibold sm:flex-none"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {estudio ? "Salvar estúdio" : "Registrar estúdio"}
              </Button>

              {estudio && (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="destructive" onClick={handleDelete} disabled={deleteEstudio.isPending}>
                      Confirmar exclusão
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-destructive hover:text-destructive"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="h-4 w-4" /> Excluir estúdio
                  </Button>
                )
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
