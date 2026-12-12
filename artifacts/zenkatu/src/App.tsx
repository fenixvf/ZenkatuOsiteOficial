import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { PushNotificationsProvider } from "@/lib/push-notifications-context";
import { NotificationPrompt } from "@/components/notification-prompt";
import { AppLayout } from "@/components/layout/app-layout";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

import Home from "@/pages/home";
import Login from "@/pages/login";
import Perfil from "@/pages/perfil";
import PerfilPublico from "@/pages/perfil-publico";
import Descobrir from "@/pages/descobrir";
import Loja from "@/pages/loja";
import LojaCheckout from "@/pages/loja-checkout";
import AdminLoja from "@/pages/admin-loja";
import EstudioDetail from "@/pages/estudio-detail";
import ObraDetail from "@/pages/obra-detail";
import Generos from "@/pages/generos";
import GeneroDetail from "@/pages/genero-detail";
import Ranking from "@/pages/ranking";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminObras from "@/pages/admin-obras";
import AdminObrasForm from "@/pages/admin-obras-form";
import AdminEpisodios from "@/pages/admin-episodios";
import AdminGeneros from "@/pages/admin-generos";
import AdminConfig from "@/pages/admin-config";
import AdminNotificacoes from "@/pages/admin-notificacoes";
import AdminZenkatubers from "@/pages/admin-zenkatubers";
import TornarSeZenkatuber from "@/pages/tornar-se-zenkatuber";
import VersaoApp from "@/pages/versao-app";
import NotFound from "@/pages/not-found";
import ZenkatuberPortal from "@/pages/zenkatuber-portal";
import ZenkatuberObraForm from "@/pages/zenkatuber-obra-form";
import ZenkatuberEpisodios from "@/pages/zenkatuber-episodios";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

function AdminRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAdmin, loading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !isAdmin) {
      toast({
        title: "Acesso negado",
        description: "Você não tem permissão para acessar esta área.",
        variant: "destructive",
      });
      setLocation("/");
    }
  }, [isAdmin, loading, setLocation, toast]);

  if (loading || !isAdmin) return null;

  return <Component />;
}

function ZenkatuberRoute({ component: Component }: { component: React.ComponentType }) {
  const { isZenkatuber, loading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !isZenkatuber) {
      toast({
        title: "Acesso negado",
        description: "Esta área é exclusiva para Zenkatubers.",
        variant: "destructive",
      });
      setLocation("/");
    }
  }, [isZenkatuber, loading, setLocation, toast]);

  if (loading || !isZenkatuber) return null;

  return <Component />;
}

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/perfil" component={Perfil} />
        <Route path="/perfil/:uid" component={PerfilPublico} />
        <Route path="/descobrir" component={Descobrir} />
        <Route path="/loja" component={Loja} />
        <Route path="/loja/checkout" component={LojaCheckout} />
        <Route path="/estudio/:slug" component={EstudioDetail} />
        <Route path="/obra/:slug" component={ObraDetail} />
        <Route path="/generos" component={Generos} />
        <Route path="/genero/:slug" component={GeneroDetail} />
        <Route path="/ranking" component={Ranking} />
        <Route path="/versao-app" component={VersaoApp} />

        {/* Admin Routes */}
        <Route path="/admin">
          <AdminRoute component={AdminDashboard} />
        </Route>
        <Route path="/admin/obras">
          <AdminRoute component={AdminObras} />
        </Route>
        <Route path="/admin/obras/:id">
          <AdminRoute component={AdminObrasForm} />
        </Route>
        <Route path="/admin/episodios/:obraId">
          <AdminRoute component={AdminEpisodios} />
        </Route>
        <Route path="/admin/generos">
          <AdminRoute component={AdminGeneros} />
        </Route>
        <Route path="/admin/config">
          <AdminRoute component={AdminConfig} />
        </Route>
        <Route path="/admin/loja">
          <AdminRoute component={AdminLoja} />
        </Route>
        <Route path="/admin/notificacoes">
          <AdminRoute component={AdminNotificacoes} />
        </Route>
        <Route path="/admin/zenkatubers">
          <AdminRoute component={AdminZenkatubers} />
        </Route>

        <Route path="/tornar-se-zenkatuber" component={TornarSeZenkatuber} />

        {/* Zenkatuber Portal Routes */}
        <Route path="/meus-projetos">
          <ZenkatuberRoute component={ZenkatuberPortal} />
        </Route>
        <Route path="/meus-projetos/:obraId/episodios">
          <ZenkatuberRoute component={ZenkatuberEpisodios} />
        </Route>
        <Route path="/meus-projetos/:id">
          <ZenkatuberRoute component={ZenkatuberObraForm} />
        </Route>

        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function useNotificationSound() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "PLAY_NOTIFICATION_SOUND") {
        const audio = new Audio("/notification.mp3");
        audio.volume = 0.7;
        audio.play().catch(() => {});
      }
    };

    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, []);
}

function App() {
  useNotificationSound();

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PushNotificationsProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") || ""}>
              <Router />
              <NotificationPrompt />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </PushNotificationsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
