import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp, PieChart, Activity, Calendar, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Analytics() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const calculateSuccessRate = () => {
    if (!transactions || transactions.length === 0) return 0;
    const successful = transactions.filter((tx: any) => tx.status === 'success').length;
    return ((successful / transactions.length) * 100).toFixed(1);
  };

  const getStatusDistribution = () => {
    if (!transactions || transactions.length === 0) return {};
    const distribution: { [key: string]: number } = {};
    transactions.forEach((tx: any) => {
      distribution[tx.status] = (distribution[tx.status] || 0) + 1;
    });
    return distribution;
  };

  if (isLoading || transactionsLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const statusDistribution = getStatusDistribution();
  const successRate = calculateSuccessRate();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center space-x-2" data-testid="analytics-title">
            <BarChart3 className="h-6 w-6" />
            <span>Analytics</span>
          </h1>
          <p className="text-muted-foreground">
            Detailed insights into your payment processing performance
          </p>
        </div>
        <Button variant="outline" data-testid="export-analytics">
          <Download className="h-4 w-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20 border-blue-200 dark:border-blue-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-700 dark:text-blue-300">Total Volume</p>
                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100" data-testid="total-volume">
                  {formatCurrency(stats?.totalVolume || 0)}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-sm text-green-600">+24.5% vs last month</span>
                </div>
              </div>
              <BarChart3 className="h-10 w-10 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20 border-green-200 dark:border-green-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-700 dark:text-green-300">Success Rate</p>
                <p className="text-2xl font-bold text-green-900 dark:text-green-100" data-testid="success-rate">
                  {successRate}%
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-sm text-green-600">+0.8% vs last month</span>
                </div>
              </div>
              <Activity className="h-10 w-10 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-700 dark:text-purple-300">Avg Transaction</p>
                <p className="text-2xl font-bold text-purple-900 dark:text-purple-100" data-testid="avg-transaction">
                  {formatCurrency(
                    stats?.totalVolume && stats?.totalTransactions 
                      ? parseFloat(stats.totalVolume) / stats.totalTransactions 
                      : 0
                  )}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-sm text-green-600">+12.3% vs last month</span>
                </div>
              </div>
              <Calendar className="h-10 w-10 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950/20 dark:to-orange-900/20 border-orange-200 dark:border-orange-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-700 dark:text-orange-300">Commission Rate</p>
                <p className="text-2xl font-bold text-orange-900 dark:text-orange-100" data-testid="commission-rate">
                  2.5%
                </p>
                <div className="flex items-center mt-2">
                  <span className="text-sm text-muted-foreground">Average across gateways</span>
                </div>
              </div>
              <PieChart className="h-10 w-10 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transaction Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <PieChart className="h-5 w-5" />
              <span>Transaction Status Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(statusDistribution).map(([status, count]) => {
                const percentage = ((count as number) / (transactions?.length || 1) * 100).toFixed(1);
                const statusColors = {
                  success: 'bg-green-500',
                  pending: 'bg-yellow-500',
                  failed: 'bg-red-500',
                  cancelled: 'bg-gray-500',
                };
                
                return (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${statusColors[status as keyof typeof statusColors]}`}></div>
                      <span className="font-medium capitalize">{status}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{count}</Badge>
                      <span className="text-sm text-muted-foreground">{percentage}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Gateway Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Gateway Performance</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="font-medium">Gateway A</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="default" className="bg-green-100 text-green-800">98.5%</Badge>
                  <span className="text-sm text-muted-foreground">Success</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="font-medium">Gateway B</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="default" className="bg-blue-100 text-blue-800">97.2%</Badge>
                  <span className="text-sm text-muted-foreground">Success</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="font-medium">Gateway C</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="default" className="bg-yellow-100 text-yellow-800">95.8%</Badge>
                  <span className="text-sm text-muted-foreground">Success</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Peak Hours</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">10:00 AM - 12:00 PM</span>
                <Badge>High Activity</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">2:00 PM - 4:00 PM</span>
                <Badge variant="secondary">Medium Activity</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">8:00 PM - 10:00 PM</span>
                <Badge>High Activity</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Failure Reasons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Insufficient Funds</span>
                <span className="text-xs text-muted-foreground">45%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Card Declined</span>
                <span className="text-xs text-muted-foreground">28%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Network Issues</span>
                <span className="text-xs text-muted-foreground">18%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Invalid Details</span>
                <span className="text-xs text-muted-foreground">9%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Growth Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Monthly Growth</span>
                <span className="text-sm font-semibold text-green-600">+24.5%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">New Transactions</span>
                <span className="text-sm font-semibold text-blue-600">+156</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Revenue Growth</span>
                <span className="text-sm font-semibold text-purple-600">+18.2%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
