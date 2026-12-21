import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Auth from "./pages/Auth";
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
import { PsiLayout } from "@/features/psi/components/PsiLayout";
const PsiDashboard = lazy(() => import("./pages/psi/PsiDashboard"));
const MeuMapa = lazy(() => import("./pages/psi/MeuMapa"));
const MeuProjetoPsi = lazy(() => import("./pages/psi/MeuProjetoPsi"));
const MinhasAcoes = lazy(() => import("./pages/psi/MinhasAcoes"));
const DiarioBordo = lazy(() => import("./pages/psi/DiarioBordo"));
const MinhaEvolucao = lazy(() => import("./pages/psi/MinhaEvolucao"));
const NotFound = lazy(() => import("./pages/NotFound"));
import { MentorLayout } from "@/features/psi/mentor/MentorLayout";
const MentorDashboard = lazy(() => import("./pages/mentor/MentorDashboard"));
const MentorParticipantes = lazy(() => import("./pages/mentor/MentorParticipantes"));
const MentorParticipante = lazy(() => import("./pages/mentor/MentorParticipante"));
import { AdminLayout } from "@/features/psi/admin/AdminLayout";
import { UsageTracker } from "@/features/psi/admin/UsageTracker";
const AdminUsuarios = lazy(() => import("./pages/admin/AdminUsuarios"));
const AdminHistorico = lazy(() => import("./pages/admin/AdminHistorico"));
const AdminUsuario = lazy(() => import("./pages/admin/AdminUsuario"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <UsageTracker />
        <BrowserRouter>
          <Suspense fallback={<div className="min-h-screen bg-background" />}>
          <Routes>
            <Route path="/" element={<Navigate to="/psi" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/psi" element={<PsiLayout />}>
              <Route index element={<PsiDashboard />} />
              <Route path="mapa" element={<MeuMapa />} />
              <Route path="projeto" element={<MeuProjetoPsi />} />
              <Route path="acoes" element={<MinhasAcoes />} />
              <Route path="diario" element={<DiarioBordo />} />
              <Route path="evolucao" element={<MinhaEvolucao />} />
            </Route>
            <Route path="/mentor" element={<MentorLayout />}>
              <Route index element={<MentorDashboard />} />
              <Route path="participantes" element={<MentorParticipantes />} />
              <Route path="participantes/:id" element={<MentorParticipante />} />
            </Route>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminUsuarios />} />
              <Route path="historico" element={<AdminHistorico />} />
              <Route path="usuarios/:id" element={<AdminUsuario />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
