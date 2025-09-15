import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Wallet as WalletIcon, Download, TrendingUp, TrendingDown, ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface WalletTransaction {
  id: string;
  amount: string;
  commission: string;
  status: string;
  createdAt: string;
}

export default function Wallet() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<WalletTransaction[]>({
    queryKey: ["/api/transactions"],
  });

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  // Calculate recent earnings (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentTransactions = transactions?.filter(tx => 
    new Date(tx.createdAt) >= thirtyDaysAgo && tx.status === 'success'
  ) || [];

  const recentEarnings = recentTransactions.reduce((sum, tx) => sum + parseFloat(tx.commission), 0);

  if (statsLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center space-x-2" data-testid="wallet-title">
            <WalletIcon className="h-6 w-6" />
            <span>Wallet</span>
          </h1>
          <p className="text-muted-foreground">
            Manage your earnings and request withdrawals
          </p>
        </div>
        <Button 
          onClick={() => window.location.href = '/withdrawals'}
          data-testid="request-withdrawal-button"
        >
          <Download className="h-4 w-4 mr-2" />
          Request Withdrawal
        </Button>
      </div>

      {/* Wallet Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Balance</p>
                <p className="text-3xl font-bold text-foreground" data-testid="current-balance">
                  {formatCurrency(stats?.walletBalance || 0)}
                </p>
                <p className="text-sm text-green-600 flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Available for withdrawal
                </p>
              </div>
              <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center">
                <WalletIcon className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Earnings</p>
                <p className="text-2xl font-bold text-foreground" data-testid="total-earnings">
                  {formatCurrency(stats?.commissionEarned || 0)}
                </p>
                <p className="text-sm text-green-600 flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +15.7% from last month
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <ArrowUpRight className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Last 30 Days</p>
                <p className="text-2xl font-bold text-foreground" data-testid="monthly-earnings">
                  {formatCurrency(recentEarnings)}
                </p>
                <p className="text-sm text-blue-600 flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {recentTransactions.length} transactions
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Commission Earnings</CardTitle>
            <Button 
              variant="outline" 
              onClick={() => window.location.href = '/transactions'}
              data-testid="view-all-transactions"
            >
              View All Transactions
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {transactionsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : recentTransactions.length > 0 ? (
            <div className="space-y-4">
              {recentTransactions.slice(0, 10).map((transaction) => (
                <div 
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors"
                  data-testid={`wallet-transaction-${transaction.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        Transaction Commission
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(transaction.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">
                      +{formatCurrency(transaction.commission)}
                    </p>
                    <Badge variant="default" className="text-xs">
                      {transaction.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <TrendingDown className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No recent transactions</p>
              <p className="text-sm text-muted-foreground mt-1">
                Start processing payments to see your commission earnings here
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
