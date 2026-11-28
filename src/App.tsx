import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Auth from "./pages/Auth";
import { PsiLayout } from "@/features/psi/components/PsiLayout";
import PsiDashboard from "./pages/psi/PsiDashboard";
import MeuMapa from "./pages/psi/MeuMapa";
import MeuProjetoPsi from "./pages/psi/MeuProjetoPsi";
import MinhasAcoes from "./pages/psi/MinhasAcoes";
import DiarioBordo from "./pages/psi/DiarioBordo";
import MinhaEvolucao from "./pages/psi/MinhaEvolucao";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/psi" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/psi" element={<PsiLayout />}>
              <Route index element={<PsiDashboard />} />
              <Route path="mapa" element={<MeuMapa />} />
              <Route path="projeto" element={<MeuProjetoPsi />} />
              <Route path="acoes" element={<MinhasAcoes />} />
              <Route path="diario" element={<DiarioBordo />} />
              <Route path="evolucao" element={<MinhaEvolucao />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
