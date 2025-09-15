import { useAuth } from "@/hooks/useAuth";
import StatsCards from "@/components/StatsCards";
import TransactionTable from "@/components/TransactionTable";
import ApiKeyManagement from "@/components/ApiKeyManagement";
import WithdrawalRequests from "@/components/WithdrawalRequests";
import AdminPanel from "@/components/AdminPanel";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      {/* Welcome Message */}
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="dashboard-welcome">
          Welcome back, {user?.firstName || user?.email?.split('@')[0] || 'User'}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening with your payment gateway today.
        </p>
      </div>

      {/* Stats Cards */}
      <StatsCards />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Quick Actions and Gateway Status */}
        <div className="lg:col-span-1 space-y-6">
          {/* Quick Actions */}
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button 
                className="w-full bg-primary text-primary-foreground px-4 py-3 rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center space-x-2"
                onClick={() => window.location.href = '/api-keys'}
                data-testid="quick-action-generate-api-key"
              >
                <span>Generate API Key</span>
              </button>
              <button 
                className="w-full bg-secondary text-secondary-foreground px-4 py-3 rounded-lg hover:bg-secondary/80 transition-colors flex items-center justify-center space-x-2"
                onClick={() => window.location.href = '/withdrawals'}
                data-testid="quick-action-request-withdrawal"
              >
                <span>Request Withdrawal</span>
              </button>
              <button 
                className="w-full bg-secondary text-secondary-foreground px-4 py-3 rounded-lg hover:bg-secondary/80 transition-colors flex items-center justify-center space-x-2"
                onClick={() => window.location.href = '/analytics'}
                data-testid="quick-action-view-reports"
              >
                <span>View Reports</span>
              </button>
            </div>
          </div>

          {/* Gateway Status */}
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Gateway Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-foreground">PayU (12 active)</span>
                </div>
                <span className="text-xs text-muted-foreground">Online</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-foreground">Cashfree (10 active)</span>
                </div>
                <span className="text-xs text-muted-foreground">Online</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <span className="text-sm font-medium text-foreground">Axis Bank (19 active)</span>
                </div>
                <span className="text-xs text-muted-foreground">Partial</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Recent Transactions */}
        <div className="lg:col-span-2">
          <TransactionTable />
        </div>
      </div>

      {/* Bottom Section - API Keys and Withdrawals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <ApiKeyManagement />
        <WithdrawalRequests />
      </div>

      {/* Admin Panel - Only shown for admin users */}
      {user?.role === 'admin' && (
        <AdminPanel />
      )}
    </div>
  );
}
