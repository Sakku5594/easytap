import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useKycStatus } from "@/hooks/useKycStatus";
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
import AdminKyc from "@/pages/AdminKyc";
import AdminSettlements from "@/pages/AdminSettlements";
import Settings from "@/pages/Settings";
import ApiDocs from "@/pages/ApiDocs";
import KycWizard from "@/pages/KycWizard";
import Layout from "@/components/Layout";

function Router() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { 
    needsKyc, 
    canAccessDashboard, 
    kycInReview, 
    isLoading: kycLoading 
  } = useKycStatus();
  
  const isAdmin = user?.role === 'admin';

  // Show loading indicator while checking authentication or KYC status
  if (authLoading || (isAuthenticated && kycLoading)) {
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
      ) : isAdmin ? (
        // Admin users have access to admin routes regardless of KYC status
        <Layout>
          <Route path="/" component={Dashboard} />
          <Route path="/admin/gateways" component={AdminGateways} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/admin/kyc" component={AdminKyc} />
          <Route path="/admin/settlements" component={AdminSettlements} />
          <Route path="/settings" component={Settings} />
          <Route path="*">
            {() => {
              // Redirect admin users to admin dashboard by default
              window.location.href = '/admin/users';
              return null;
            }}
          </Route>
        </Layout>
      ) : needsKyc ? (
        // Redirect to KYC wizard if KYC is needed
        <Layout>
          <Route path="/kyc" component={KycWizard} />
          <Route path="*">
            {() => {
              // Redirect any other route to KYC
              window.location.href = '/kyc';
              return null;
            }}
          </Route>
        </Layout>
      ) : kycInReview ? (
        // Show pending status page if KYC is under review
        <Layout>
          <Route path="*">
            {() => (
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-center max-w-md mx-auto">
                  <div className="mb-6">
                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">KYC Under Review</h2>
                    <p className="text-gray-600 mb-4">
                      Your KYC application is currently being reviewed by our team. 
                      This process typically takes 1-3 business days.
                    </p>
                    <p className="text-sm text-gray-500">
                      You'll receive an email notification once the review is complete.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </Route>
        </Layout>
      ) : canAccessDashboard ? (
        // Show full dashboard if KYC is approved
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
          <Route path="/settings" component={Settings} />
        </Layout>
      ) : (
        // Fallback: redirect to KYC
        <Layout>
          <Route path="*">
            {() => {
              window.location.href = '/kyc';
              return null;
            }}
          </Route>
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
