import { useAuth } from "@/hooks/useAuth";
import StatsCards from "@/components/StatsCards";
import TransactionTable from "@/components/TransactionTable";
import AdminPanel from "@/components/AdminPanel";
import PageContainer from "@/components/PageContainer";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <PageContainer>
      {/* Welcome Message */}
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="dashboard-welcome">
          Welcome back, {user?.username || user?.firstName || user?.email?.split('@')[0] || 'User'}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening with your payment gateway today.
        </p>
      </div>

      {/* Stats Cards */}
      <StatsCards />

      {/* Recent Transactions */}
      <TransactionTable />

      {/* Admin Panel - Only shown for admin users */}
      {user?.role === 'admin' && (
        <AdminPanel />
      )}
    </PageContainer>
  );
}
