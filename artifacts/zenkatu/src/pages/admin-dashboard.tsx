import { useGetAdminStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Layers,
  Film,
  Users,
  MessageSquare,
  Bell,
  BadgeCheck,
  Plus,
  Settings,
  Tags,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats();
  const { isZenkatuber } = useAuth();

  const statCards = [
    { title: "Total de Obras", value: stats?.totalObras, icon: Layers, color: "text-primary", link: "/admin/obras" },
    { title: "Total de Episódios", value: stats?.totalEpisodios, icon: Film, color: "text-primary", link: "/admin/obras" },
    { title: "Usuários", value: stats?.totalUsuarios, icon: Users, color: "text-primary", link: "#" },
    { title: "Comentários Hoje", value: stats?.comentariosHoje, icon: MessageSquare, color: "text-primary", link: "#" },
  ];

  const modules = [
    {
      title: "Obras",
      description: "Criar, editar e excluir animes do catálogo.",
      href: "/admin/obras",
      icon: Layers,
    },
    {
      title: "Episódios",
      description: "Escolha uma obra para gerenciar os episódios.",
      href: "/admin/obras",
      icon: Film,
    },
    {
      title: "Gêneros",
      description: "Criar e organizar os gêneros do catálogo.",
      href: "/admin/generos",
      icon: Tags,
    },
    {
      title: "Zenkatubers",
      description: "Aprovar, editar contatos e revogar criadores.",
      href: "/admin/zenkatubers",
      icon: BadgeCheck,
    },
    {
      title: "Loja",
      description: "Configurar itens, preços, descontos e personalizações.",
      href: "/admin/loja",
      icon: ShoppingBag,
    },
    {
      title: "Notificações",
      description: "Enviar avisos push para os usuários.",
      href: "/admin/notificacoes",
      icon: Bell,
    },
    {
      title: "Configurações",
      description: "Ajustar o funcionamento e a identidade do site.",
      href: "/admin/config",
      icon: Settings,
    },
    ...(isZenkatuber
      ? [
          {
            title: "Meus Projetos",
            description: "Gerenciar suas próprias obras como criador.",
            href: "/meus-projetos",
            icon: Film,
          },
        ]
      : []),
  ];

  return (
    <div className="container max-w-screen-xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Painel Administrativo</h1>
          <p className="text-muted-foreground mt-1">Visão geral da plataforma Zenkatu.</p>
        </div>
        <Button asChild className="font-display tracking-wide">
          <Link href="/admin/obras/nova">
            <Plus className="w-4 h-4 mr-2" /> Nova Obra
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {statCards.map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            {stat.link !== "#" ? (
              <Link href={stat.link}>
                <Card className="border-border bg-card/50 hover:bg-card hover:border-primary/50 transition-all cursor-pointer shadow-sm hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <Skeleton className="h-8 w-20" />
                    ) : (
                      <div className="text-3xl font-bold font-display">{stat.value?.toLocaleString() || 0}</div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card className="border-border bg-card/50 shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Skeleton className="h-8 w-20" />
                  ) : (
                    <div className="text-3xl font-bold font-display">{stat.value?.toLocaleString() || 0}</div>
                  )}
                </CardContent>
              </Card>
            )}
          </motion.div>
        ))}
      </div>

      <h2 className="font-display text-2xl font-bold text-foreground mb-6">Gerenciar Plataforma</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map(({ title, description, href, icon: Icon }, idx) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Link href={href}>
              <Card className="h-full border-border bg-card/50 hover:bg-card hover:border-primary/50 transition-all cursor-pointer shadow-sm hover:shadow-md group">
                <CardContent className="p-5 flex items-start gap-4">
                  <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-foreground">{title}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1 group-hover:text-primary transition-colors" />
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
