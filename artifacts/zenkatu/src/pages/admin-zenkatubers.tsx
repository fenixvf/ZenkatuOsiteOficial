import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Check,
  X,
  Link as LinkIcon,
  MessageCircle,
  Instagram,
  Users,
  Loader2,
  BadgeCheck,
  ShieldAlert,
  Settings2,
  Users2,
  UserPlus,
  Pencil,
  Save,
  Trash2,
  List,
  ExternalLink,
  Search,
  Film,
  ListVideo,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const API_BASE = "/api";

type ActiveZenkatuber = {
  uid: string;
  email: string;
  username?: string | null;
  photoUrl?: string | null;
  contactWhatsapp?: string | null;
  contactInstagram?: string | null;
  contactDiscord?: string | null;
  verifiedAt?: string | null;
};

type ZenkatuberRequest = {
  id: number;
  uid: string;
  email: string;
  username: string;
  whatsapp?: string | null;
  instagram?: string | null;
  discord?: string | null;
  fandubLink: string;
  categoria: string;
  equipe?: string | null;
  redesocial?: string | null;
  seguidores?: number | null;
  aceitouTermos: boolean;
  status: string;
  stage: number;
  postUrl?: string | null;
  createdAt: string;
};

type ZenkatuberConfig = {
  minFollowers: number;
  minAge: number;
  requireFandub: boolean;
  enabled: boolean;
};

const CATEGORIA_LABELS: Record<string, string> = {
  dublador_solo: "Dublador Solo",
  diretor_equipe: "Diretor de Equipe",
  editor: "Editor",
};

const REDE_LABELS: Record<string, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  twitter: "Twitter/X",
  facebook: "Facebook",
};

function RequestCard({
  req,
  processingId,
  onApprove,
  onReject,
  approveLabel,
  approveColor = "bg-green-600 hover:bg-green-700",
  showPostUrl = false,
}: {
  req: ZenkatuberRequest;
  processingId: number | null;
  onApprove: () => void;
  onReject: () => void;
  approveLabel: string;
  approveColor?: string;
  showPostUrl?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      className="bg-card border border-border rounded-2xl p-5 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-bold text-foreground text-lg">{req.username}</span>
            <Badge variant="outline" className="text-xs bg-blue-500/10 border-blue-500/30 text-blue-300">
              {CATEGORIA_LABELS[req.categoria] ?? req.categoria}
            </Badge>
          </div>

          <div className="text-xs text-muted-foreground">
            {req.email} · Enviado em{" "}
            {format(new Date(req.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
          </div>

          {req.seguidores != null && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                <span className="text-foreground font-semibold">
                  {req.seguidores.toLocaleString("pt-BR")}
                </span>{" "}
                seguidores
                {req.redesocial && (
                  <span className="text-muted-foreground">
                    {" "}no {REDE_LABELS[req.redesocial] ?? req.redesocial}
                  </span>
                )}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 text-xs">
            {req.whatsapp && (
              <a
                href={`https://wa.me/${req.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-green-500/30 text-green-400 bg-green-500/10 hover:bg-green-500/20 transition-colors"
              >
                <MessageCircle className="w-3 h-3" /> {req.whatsapp}
              </a>
            )}
            {req.instagram && (
              <a
                href={`https://instagram.com/${req.instagram.replace("@", "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-pink-500/30 text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 transition-colors"
              >
                <Instagram className="w-3 h-3" /> {req.instagram}
              </a>
            )}
            {req.discord && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-indigo-500/30 text-indigo-400 bg-indigo-500/10">
                <MessageCircle className="w-3 h-3" /> {req.discord}
              </span>
            )}
          </div>

          {req.fandubLink && (
            <div className="flex items-start gap-2">
              <LinkIcon className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
              <a
                href={req.fandubLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 hover:text-blue-300 underline break-all"
              >
                {req.fandubLink}
              </a>
            </div>
          )}

          {req.equipe && (
            <div className="flex items-start gap-2">
              <Users className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
              <span className="text-xs text-muted-foreground">Equipe: {req.equipe}</span>
            </div>
          )}

          {showPostUrl && req.postUrl && (
            <div className="flex items-start gap-2 mt-1 p-2.5 rounded-xl bg-blue-500/5 border border-blue-500/20">
              <ExternalLink className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-blue-300 font-semibold mb-0.5">Link de divulgação</p>
                <a
                  href={req.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-400 hover:text-blue-300 underline break-all"
                >
                  {req.postUrl}
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2 sm:flex-col shrink-0">
          <Button
            size="sm"
            className={["flex-1 sm:flex-none gap-1.5 text-white border-0", approveColor].join(" ")}
            disabled={processingId === req.id}
            onClick={onApprove}
          >
            {processingId === req.id ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            {approveLabel}
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 sm:flex-none gap-1.5 border-red-500/40 text-red-400 hover:bg-red-500/10"
                disabled={processingId === req.id}
              >
                <X className="w-3.5 h-3.5" />
                Rejeitar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-destructive" />
                  Rejeitar solicitação?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  A solicitação de <strong>{req.username}</strong> será removida permanentemente.
                  O usuário pode enviar uma nova solicitação no futuro.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-transparent border-border">Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onReject}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Rejeitar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </motion.div>
  );
}

export default function AdminZenkatubers() {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [requests, setRequests] = useState<ZenkatuberRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const [config, setConfig] = useState<ZenkatuberConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [localConfig, setLocalConfig] = useState<ZenkatuberConfig>({
    minFollowers: 500,
    minAge: 16,
    requireFandub: true,
    enabled: true,
  });

  const [activeZenkatubers, setActiveZenkatubers] = useState<ActiveZenkatuber[]>([]);
  const [activeLoading, setActiveLoading] = useState(true);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editFields, setEditFields] = useState({ whatsapp: "", instagram: "", discord: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [revokingUid, setRevokingUid] = useState<string | null>(null);

  const [grantEmail, setGrantEmail] = useState("");
  const [grantWhatsapp, setGrantWhatsapp] = useState("");
  const [grantInstagram, setGrantInstagram] = useState("");
  const [grantDiscord, setGrantDiscord] = useState("");
  const [granting, setGranting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

  const [expandedObraUid, setExpandedObraUid] = useState<string | null>(null);
  const [zenkatuberObras, setZenkatuberObras] = useState<Record<string, any[]>>({});
  const [loadingObras, setLoadingObras] = useState<Record<string, boolean>>({});
  const [linkingObra, setLinkingObra] = useState(false);
  const [obraSearchQuery, setObraSearchQuery] = useState("");
  const [allObras, setAllObras] = useState<any[]>([]);

  const fetchActiveZenkatubers = async () => {
    if (!currentUser?.uid) return;
    setActiveLoading(true);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/list/${currentUser.uid}`);
      if (res.ok) {
        const data = await res.json();
        setActiveZenkatubers(Array.isArray(data) ? data : []);
      }
    } catch {
    } finally {
      setActiveLoading(false);
    }
  };

  const startEdit = (z: ActiveZenkatuber) => {
    setEditingUid(z.uid);
    setEditFields({
      whatsapp: z.contactWhatsapp ?? "",
      instagram: z.contactInstagram ?? "",
      discord: z.contactDiscord ?? "",
    });
  };

  const saveEdit = async (uid: string) => {
    if (!currentUser?.uid) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/edit/${uid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminUid: currentUser.uid,
          whatsapp: editFields.whatsapp.trim() || null,
          instagram: editFields.instagram.trim() || null,
          discord: editFields.discord.trim() || null,
        }),
      });
      if (res.ok) {
        setActiveZenkatubers((prev) =>
          prev.map((z) =>
            z.uid === uid
              ? {
                  ...z,
                  contactWhatsapp: editFields.whatsapp.trim() || null,
                  contactInstagram: editFields.instagram.trim() || null,
                  contactDiscord: editFields.discord.trim() || null,
                }
              : z
          )
        );
        setEditingUid(null);
        toast({ title: "Contato atualizado!" });
      } else {
        toast({ title: "Erro ao salvar", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao salvar", variant: "destructive" });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRevoke = async (uid: string, username: string | null | undefined) => {
    if (!currentUser?.uid) return;
    setRevokingUid(uid);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/revoke/${uid}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid }),
      });
      if (res.ok) {
        setActiveZenkatubers((prev) => prev.filter((z) => z.uid !== uid));
        toast({ title: `Selo de ${username || "usuário"} removido.` });
      } else {
        toast({ title: "Erro ao revogar", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao revogar", variant: "destructive" });
    } finally {
      setRevokingUid(null);
    }
  };

  const handleGrant = async () => {
    if (!currentUser?.uid || !grantEmail.trim()) return;
    setGranting(true);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/grant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminUid: currentUser.uid,
          email: grantEmail.trim(),
          whatsapp: grantWhatsapp.trim() || undefined,
          instagram: grantInstagram.trim() || undefined,
          discord: grantDiscord.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: data.message || "Zenkatuber concedido!" });
        setGrantEmail("");
        setGrantWhatsapp("");
        setGrantInstagram("");
        setGrantDiscord("");
        fetchActiveZenkatubers();
      } else {
        toast({ title: data.error || "Erro ao conceder Zenkatuber", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao conceder Zenkatuber", variant: "destructive" });
    } finally {
      setGranting(false);
    }
  };

  const fetchConfig = async () => {
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/config`);
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
        setLocalConfig(data);
      }
    } catch {
    } finally {
      setConfigLoading(false);
    }
  };

  const saveConfig = async () => {
    if (!currentUser?.uid) return;
    setSavingConfig(true);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/config`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid, ...localConfig }),
      });
      if (res.ok) {
        setConfig(localConfig);
        toast({ title: "Configurações salvas!" });
      } else {
        toast({ title: "Erro ao salvar configurações", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao salvar configurações", variant: "destructive" });
    } finally {
      setSavingConfig(false);
    }
  };

  const fetchRequests = async () => {
    if (!currentUser?.uid) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/zenkatuber/requests/${currentUser.uid}`);
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data) ? data : []);
      }
    } catch {
      toast({ title: "Erro ao carregar solicitações", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchZenkatuberObras = async (uid: string) => {
    setLoadingObras((prev) => ({ ...prev, [uid]: true }));
    try {
      const res = await fetch(`${API_BASE}/obras/por-dono/${uid}`);
      if (res.ok) {
        const data = await res.json();
        setZenkatuberObras((prev) => ({ ...prev, [uid]: Array.isArray(data) ? data : [] }));
      }
    } catch {} finally {
      setLoadingObras((prev) => ({ ...prev, [uid]: false }));
    }
  };

  const fetchAllObras = async () => {
    if (allObras.length > 0) return;
    try {
      const res = await fetch(`${API_BASE}/obras`);
      if (res.ok) setAllObras(await res.json());
    } catch {}
  };

  const handleToggleObras = (uid: string) => {
    if (expandedObraUid === uid) { setExpandedObraUid(null); return; }
    setExpandedObraUid(uid);
    fetchZenkatuberObras(uid);
    fetchAllObras();
    setObraSearchQuery("");
  };

  const handleLinkObra = async (zenkatuberUid: string, obraId: number) => {
    if (!currentUser?.uid) return;
    setLinkingObra(true);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/link-obra`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid, zenkatuberUid, obraId }),
      });
      if (res.ok) {
        toast({ title: "Obra vinculada!" });
        fetchZenkatuberObras(zenkatuberUid);
      } else {
        toast({ title: "Erro ao vincular obra", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao vincular obra", variant: "destructive" });
    } finally {
      setLinkingObra(false);
    }
  };

  const handleUnlinkObra = async (zenkatuberUid: string, obraId: number) => {
    if (!currentUser?.uid) return;
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/unlink-obra`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid, obraId }),
      });
      if (res.ok) {
        toast({ title: "Obra desvinculada!" });
        setZenkatuberObras((prev) => ({
          ...prev,
          [zenkatuberUid]: (prev[zenkatuberUid] ?? []).filter((o) => o.id !== obraId),
        }));
      } else {
        toast({ title: "Erro ao desvincular obra", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao desvincular obra", variant: "destructive" });
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchRequests();
    fetchActiveZenkatubers();
  }, [currentUser?.uid]);

  const handleApprove = async (id: number) => {
    if (!currentUser?.uid) return;
    setProcessingId(id);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/approve/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: data.message || "Zenkatuber aprovado!" });
        setRequests((prev) => prev.filter((r) => r.id !== id));
      } else {
        toast({ title: data.error || "Erro ao aprovar", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao aprovar", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: number) => {
    if (!currentUser?.uid) return;
    setProcessingId(id);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/reject/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: data.message || "Solicitação rejeitada" });
        setRequests((prev) => prev.filter((r) => r.id !== id));
      } else {
        toast({ title: data.error || "Erro ao rejeitar", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao rejeitar", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleStage2Approve = async (id: number) => {
    if (!currentUser?.uid) return;
    setProcessingId(id);
    try {
      const res = await fetch(`${API_BASE}/zenkatuber/stage2-approve/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUid: currentUser.uid }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: data.message || "Zenkatuber confirmado!" });
        setRequests((prev) => prev.filter((r) => r.id !== id));
        fetchActiveZenkatubers();
      } else {
        toast({ title: data.error || "Erro ao aprovar etapa 2", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao aprovar etapa 2", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const configChanged =
    config &&
    (localConfig.minFollowers !== config.minFollowers ||
      localConfig.minAge !== config.minAge ||
      localConfig.requireFandub !== config.requireFandub ||
      localConfig.enabled !== config.enabled);

  return (
    <div className="container max-w-screen-xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <BadgeCheck className="w-7 h-7 text-blue-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Zenkatubers</h1>
          <p className="text-muted-foreground mt-1">Gerencie solicitações e configurações do programa.</p>
        </div>
      </div>

      {/* Painel de configurações */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <Settings2 className="w-5 h-5 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Configurações do Programa</h2>
        </div>

        {configLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Mín. seguidores */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Mínimo de seguidores</Label>
              <Input
                type="number"
                min={0}
                value={localConfig.minFollowers}
                onChange={(e) =>
                  setLocalConfig((c) => ({ ...c, minFollowers: parseInt(e.target.value) || 0 }))
                }
                className="bg-background"
              />
              <p className="text-xs text-muted-foreground">Exigência mínima em qualquer rede social</p>
            </div>

            {/* Idade mínima */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Idade mínima</Label>
              <Input
                type="number"
                min={0}
                max={99}
                value={localConfig.minAge}
                onChange={(e) =>
                  setLocalConfig((c) => ({ ...c, minAge: parseInt(e.target.value) || 0 }))
                }
                className="bg-background"
              />
              <p className="text-xs text-muted-foreground">Idade mínima em anos para candidatura</p>
            </div>

            {/* Exigir link de fandub */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Exigir link de fandub</Label>
              <div className="flex items-center gap-3 h-10">
                <Switch
                  checked={localConfig.requireFandub}
                  onCheckedChange={(v) => setLocalConfig((c) => ({ ...c, requireFandub: v }))}
                />
                <span className="text-sm text-muted-foreground">
                  {localConfig.requireFandub ? "Obrigatório" : "Opcional"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Candidato deve ter trabalho publicado</p>
            </div>

            {/* Programa ativo */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Aceitar novas candidaturas</Label>
              <div className="flex items-center gap-3 h-10">
                <Switch
                  checked={localConfig.enabled}
                  onCheckedChange={(v) => setLocalConfig((c) => ({ ...c, enabled: v }))}
                />
                <span className={["text-sm font-medium", localConfig.enabled ? "text-green-400" : "text-red-400"].join(" ")}>
                  {localConfig.enabled ? "Aberto" : "Fechado"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Desligar bloqueia envio de candidaturas</p>
            </div>
          </div>
        )}

        {configChanged && (
          <div className="flex justify-end mt-4 pt-4 border-t border-border">
            <Button onClick={saveConfig} disabled={savingConfig} size="sm" className="gap-2">
              {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Salvar configurações
            </Button>
          </div>
        )}
      </div>

      {/* Adicionar parceiro manualmente */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <UserPlus className="w-5 h-5 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Adicionar parceiro manualmente</h2>
          <span className="text-xs text-muted-foreground ml-1">— para criadores que já eram parceiros antes do sistema</span>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">E-mail da conta *</Label>
            <Input
              type="email"
              placeholder="email@exemplo.com"
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              className="bg-background max-w-sm"
            />
            <p className="text-xs text-muted-foreground">A conta precisa estar sincronizada no perfil da Zenkatu. Se já entrou, peça para recarregar o site e repetir a sincronização.</p>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm">WhatsApp (opcional)</Label>
              <Input
                placeholder="+55 11 9..."
                value={grantWhatsapp}
                onChange={(e) => setGrantWhatsapp(e.target.value)}
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Instagram (opcional)</Label>
              <Input
                placeholder="@usuario"
                value={grantInstagram}
                onChange={(e) => setGrantInstagram(e.target.value)}
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">Discord (opcional)</Label>
              <Input
                placeholder="usuario#0000"
                value={grantDiscord}
                onChange={(e) => setGrantDiscord(e.target.value)}
                className="bg-background"
              />
            </div>
          </div>

          <Button
            onClick={handleGrant}
            disabled={granting || !grantEmail.trim()}
            className="gap-2"
          >
            {granting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <BadgeCheck className="w-4 h-4" />
            )}
            Conceder selo Zenkatuber
          </Button>
        </div>
      </div>

      {/* Zenkatubers Ativos */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <List className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-semibold text-foreground">Zenkatubers ativos</h2>
            {activeZenkatubers.length > 0 && (
              <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-400 bg-blue-500/10">
                {activeZenkatubers.length}
              </Badge>
            )}
          </div>
        </div>

        {/* Busca */}
        {activeZenkatubers.length > 0 && (
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar por nome ou e-mail..."
              className="pl-9 bg-background/50 border-border h-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {activeLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : activeZenkatubers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center border-2 border-dashed border-border rounded-2xl">
            <BadgeCheck className="w-10 h-10 text-muted-foreground/20 mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum Zenkatuber ativo ainda.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            <AnimatePresence>
              {activeZenkatubers
                .filter((z) =>
                  !searchQuery ||
                  z.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  z.email?.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((z) => (
                <motion.div
                  key={z.uid}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }}
                  className="py-4 first:pt-0 last:pb-0"
                >
                  {editingUid === z.uid ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-2">
                        {z.photoUrl && (
                          <img src={z.photoUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                        )}
                        <span className="font-semibold text-sm text-foreground">{z.username || z.email}</span>
                        <span className="text-xs text-muted-foreground">{z.email}</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">WhatsApp</Label>
                          <Input
                            placeholder="+55 11 9..."
                            value={editFields.whatsapp}
                            onChange={(e) => setEditFields((f) => ({ ...f, whatsapp: e.target.value }))}
                            className="bg-background h-8 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Instagram</Label>
                          <Input
                            placeholder="@usuario"
                            value={editFields.instagram}
                            onChange={(e) => setEditFields((f) => ({ ...f, instagram: e.target.value }))}
                            className="bg-background h-8 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Discord</Label>
                          <Input
                            placeholder="usuario#0000"
                            value={editFields.discord}
                            onChange={(e) => setEditFields((f) => ({ ...f, discord: e.target.value }))}
                            className="bg-background h-8 text-sm"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="gap-1.5 h-8"
                          onClick={() => saveEdit(z.uid)}
                          disabled={savingEdit}
                        >
                          {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          onClick={() => setEditingUid(null)}
                          disabled={savingEdit}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {z.photoUrl ? (
                          <img src={z.photoUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <BadgeCheck className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-foreground">{z.username || z.email}</span>
                            <Badge variant="outline" className="text-[10px] border-blue-500/30 text-blue-400 bg-blue-500/10 px-1.5 py-0">
                              Zenkatuber
                            </Badge>
                          </div>
                          <div className="flex gap-2 mt-1 flex-wrap">
                            {z.contactWhatsapp && (
                              <span className="text-xs text-green-400 flex items-center gap-1">
                                <MessageCircle className="w-3 h-3" /> {z.contactWhatsapp}
                              </span>
                            )}
                            {z.contactInstagram && (
                              <span className="text-xs text-pink-400 flex items-center gap-1">
                                <Instagram className="w-3 h-3" /> {z.contactInstagram}
                              </span>
                            )}
                            {z.contactDiscord && (
                              <span className="text-xs text-indigo-400 flex items-center gap-1">
                                <MessageCircle className="w-3 h-3" /> {z.contactDiscord}
                              </span>
                            )}
                            {!z.contactWhatsapp && !z.contactInstagram && !z.contactDiscord && (
                              <span className="text-xs text-muted-foreground/50">Sem contatos cadastrados</span>
                            )}
                          </div>
                          {z.verifiedAt && (
                            <p className="text-[10px] text-muted-foreground/50 mt-0.5">
                              Verificado em {format(new Date(z.verifiedAt), "dd/MM/yyyy", { locale: ptBR })}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0 flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-xs"
                          onClick={() => startEdit(z)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1.5 text-xs border-red-500/40 text-red-400 hover:bg-red-500/10"
                              disabled={revokingUid === z.uid}
                            >
                              {revokingUid === z.uid ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              Revogar
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="bg-card border-border">
                            <AlertDialogHeader>
                              <AlertDialogTitle className="flex items-center gap-2">
                                <ShieldAlert className="w-5 h-5 text-destructive" />
                                Revogar Zenkatuber?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                O selo de <strong>{z.username || z.email}</strong> será removido. Isso pode ser concedido novamente depois.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="bg-transparent border-border">Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleRevoke(z.uid, z.username)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Revogar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  )}

                  {/* Obras vinculadas */}
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => handleToggleObras(z.uid)}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {expandedObraUid === z.uid ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <Film className="w-3.5 h-3.5" />
                      Obras vinculadas
                      {zenkatuberObras[z.uid] !== undefined && (
                        <span className="ml-1 text-[10px] bg-secondary px-1.5 rounded-full">
                          {zenkatuberObras[z.uid].length}
                        </span>
                      )}
                    </button>

                    <AnimatePresence>
                      {expandedObraUid === z.uid && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pl-3 border-l border-border space-y-3">
                            {loadingObras[z.uid] ? (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground py-2">
                                <Loader2 className="w-3 h-3 animate-spin" /> Carregando...
                              </div>
                            ) : (zenkatuberObras[z.uid] ?? []).length === 0 ? (
                              <p className="text-xs text-muted-foreground/50 py-2">Nenhuma obra vinculada.</p>
                            ) : (
                              <div className="space-y-1.5">
                                {(zenkatuberObras[z.uid] ?? []).map((obra: any) => (
                                  <div key={obra.id} className="flex items-center gap-2 group">
                                    {obra.capaUrl ? (
                                      <img src={obra.capaUrl} alt="" className="w-7 h-10 rounded object-cover shrink-0" />
                                    ) : (
                                      <div className="w-7 h-10 rounded bg-secondary flex items-center justify-center shrink-0">
                                        <Film className="w-3 h-3 text-muted-foreground/30" />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-medium text-foreground truncate">{obra.titulo}</p>
                                      <p className="text-[10px] text-muted-foreground">{obra.ano} · {obra.status}</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleUnlinkObra(z.uid, obra.id)}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-red-400 hover:text-red-300 flex items-center gap-0.5 shrink-0"
                                    >
                                      <X className="w-3 h-3" /> desvincular
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Vincular nova obra */}
                            <div className="pt-2 border-t border-border/40">
                              <p className="text-[10px] text-muted-foreground/60 mb-2 font-medium uppercase tracking-wide">Vincular obra</p>
                              <div className="relative mb-2">
                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
                                <Input
                                  placeholder="Buscar obra..."
                                  className="pl-7 h-7 text-xs bg-background"
                                  value={obraSearchQuery}
                                  onChange={(e) => setObraSearchQuery(e.target.value)}
                                />
                              </div>
                              <div className="max-h-40 overflow-y-auto space-y-1">
                                {allObras
                                  .filter((o: any) =>
                                    (!obraSearchQuery || o.titulo?.toLowerCase().includes(obraSearchQuery.toLowerCase())) &&
                                    !(zenkatuberObras[z.uid] ?? []).some((zo: any) => zo.id === o.id)
                                  )
                                  .slice(0, 20)
                                  .map((o: any) => (
                                    <button
                                      key={o.id}
                                      type="button"
                                      onClick={() => handleLinkObra(z.uid, o.id)}
                                      disabled={linkingObra}
                                      className="w-full flex items-center gap-2 px-2 py-1 rounded-md hover:bg-secondary/60 transition-colors text-left group"
                                    >
                                      {o.capaUrl ? (
                                        <img src={o.capaUrl} alt="" className="w-5 h-7 rounded object-cover shrink-0" />
                                      ) : (
                                        <Film className="w-4 h-4 text-muted-foreground/30 shrink-0" />
                                      )}
                                      <span className="text-xs text-foreground truncate flex-1">{o.titulo}</span>
                                      <span className="text-[10px] text-primary opacity-0 group-hover:opacity-100 shrink-0">+ vincular</span>
                                    </button>
                                  ))}
                                {obraSearchQuery && allObras.filter((o: any) =>
                                  o.titulo?.toLowerCase().includes(obraSearchQuery.toLowerCase()) &&
                                  !(zenkatuberObras[z.uid] ?? []).some((zo: any) => zo.id === o.id)
                                ).length === 0 && (
                                  <p className="text-xs text-muted-foreground/50 px-2 py-1">Nenhuma obra encontrada.</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Solicitações */}
      <div className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-border rounded-2xl">
            <BadgeCheck className="w-12 h-12 text-muted-foreground/20 mb-4" />
            <p className="text-muted-foreground font-medium">Nenhuma solicitação pendente</p>
            <p className="text-sm text-muted-foreground/60 mt-1">As novas solicitações vão aparecer aqui.</p>
          </div>
        ) : (
          <>
            {/* Etapa 1 — Análise de perfil */}
            {(() => {
              const stage1 = requests.filter((r) => r.status === "pending");
              return stage1.length > 0 ? (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold text-yellow-400">1</span>
                    </div>
                    <h2 className="font-semibold text-foreground">Etapa 1 — Análise de perfil</h2>
                    <Badge variant="outline" className="text-xs border-yellow-500/30 text-yellow-400 bg-yellow-500/10">
                      {stage1.length}
                    </Badge>
                    <p className="text-xs text-muted-foreground ml-1">Revisar o perfil e aprovar para a etapa de divulgação.</p>
                  </div>
                  <div className="grid gap-4">
                    <AnimatePresence>
                      {stage1.map((req) => (
                        <RequestCard
                          key={req.id}
                          req={req}
                          processingId={processingId}
                          onApprove={() => handleApprove(req.id)}
                          onReject={() => handleReject(req.id)}
                          approveLabel="Aprovar — Etapa 2"
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Etapa 2 — Verificação de divulgação */}
            {(() => {
              const stage2 = requests.filter((r) => r.status === "stage2_pending");
              return stage2.length > 0 ? (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold text-blue-400">2</span>
                    </div>
                    <h2 className="font-semibold text-foreground">Etapa 2 — Verificação de divulgação</h2>
                    <Badge variant="outline" className="text-xs border-blue-500/30 text-blue-400 bg-blue-500/10">
                      {stage2.length}
                    </Badge>
                    <p className="text-xs text-muted-foreground ml-1">Candidato postou divulgação. Aprovar concede o selo Zenkatuber.</p>
                  </div>
                  <div className="grid gap-4">
                    <AnimatePresence>
                      {stage2.map((req) => (
                        <RequestCard
                          key={req.id}
                          req={req}
                          processingId={processingId}
                          onApprove={() => handleStage2Approve(req.id)}
                          onReject={() => handleReject(req.id)}
                          approveLabel="Confirmar Zenkatuber"
                          approveColor="bg-blue-600 hover:bg-blue-700"
                          showPostUrl
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ) : null;
            })()}
          </>
        )}
      </div>
    </div>
  );
}
