import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, CreditCard, Clock } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Transaction {
  id: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  gatewayId?: string;
}

export default function TransactionTable() {
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });
  const isMobile = useIsMobile();

  const getStatusBadge = (status: string) => {
    const variants = {
      success: "default",
      pending: "secondary",
      failed: "destructive",
      cancelled: "outline",
    } as const;

    const colors = {
      success: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
      failed: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
      cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400",
    };

    return (
      <Badge 
        variant={variants[status as keyof typeof variants] || "outline"}
        className={colors[status as keyof typeof colors]}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatCurrency = (amount: string, currency: string = 'INR') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
    }).format(parseFloat(amount));
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Skeleton className="h-9 w-20" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between p-4 border-b border-border">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-16" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            data-testid="view-all-transactions"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {transactions && transactions.length > 0 ? (
          <>
            {/* Mobile Card View */}
            {isMobile ? (
              <div className="space-y-4">
                {transactions.slice(0, 5).map((transaction) => (
                <div 
                  key={transaction.id}
                  className="p-4 border border-border rounded-lg bg-card hover:bg-secondary/50 transition-colors"
                  data-testid={`transaction-card-${transaction.id}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <CreditCard className="h-4 w-4 text-muted-foreground" />
                      <span className="font-mono text-sm text-foreground">
                        {transaction.id.substring(0, 8)}...
                      </span>
                    </div>
                    {getStatusBadge(transaction.status)}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-foreground">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </p>
                      <div className="flex items-center space-x-1 text-sm text-muted-foreground mt-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatDistanceToNow(new Date(transaction.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            ) : (
              /* Desktop Table View */
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                        Transaction ID
                      </th>
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                        Amount
                      </th>
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.slice(0, 5).map((transaction) => (
                      <tr 
                        key={transaction.id} 
                        className="border-b border-border hover:bg-secondary/50 transition-colors"
                        data-testid={`transaction-row-${transaction.id}`}
                      >
                        <td className="py-3 px-2 text-sm text-foreground font-mono">
                          {transaction.id.substring(0, 8)}...{transaction.id.substring(transaction.id.length - 8)}
                        </td>
                        <td className="py-3 px-2 text-sm text-foreground font-semibold">
                          {formatCurrency(transaction.amount, transaction.currency)}
                        </td>
                        <td className="py-3 px-2">
                          {getStatusBadge(transaction.status)}
                        </td>
                        <td className="py-3 px-2 text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(transaction.createdAt), { addSuffix: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No transactions found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
