import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import AuthManager from "@/pages/AuthManager";
import Dashboard from "@/pages/Dashboard";
import Transactions from "@/pages/Transactions";
import ApiKeys from "@/pages/ApiKeys";
import Wallet from "@/pages/Wallet";
import Withdrawals from "@/pages/Withdrawals";
import Settlement from "@/pages/Settlement";
import Analytics from "@/pages/Analytics";
import AdminGateways from "@/pages/AdminGateways";
import AdminUsers from "@/pages/AdminUsers";
import Settings from "@/pages/Settings";
import ApiDocs from "@/pages/ApiDocs";
import KycWizard from "@/pages/KycWizard";
import Layout from "@/components/Layout";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading indicator while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={AuthManager} />
      ) : (
        <Layout>
          <Route path="/" component={Dashboard} />
          <Route path="/kyc" component={KycWizard} />
          <Route path="/transactions" component={Transactions} />
          <Route path="/api-keys" component={ApiKeys} />
          <Route path="/api-docs" component={ApiDocs} />
          <Route path="/wallet" component={Wallet} />
          <Route path="/withdrawals" component={Withdrawals} />
          <Route path="/settlement" component={Settlement} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/admin/gateways" component={AdminGateways} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/settings" component={Settings} />
        </Layout>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
