import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Users, Server, Clock, CheckCircle, XCircle } from "lucide-react";

interface AdminStats {
  totalUsers: number;
  activeGateways: number;
  totalGateways: number;
  pendingWithdrawals: number;
}

interface Gateway {
  id: string;
  name: string;
  type: string;
  companyName: string;
  status: string;
}

interface PendingWithdrawal {
  id: string;
  userId: string;
  amount: string;
  bankDetails: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
  };
  requestedAt: string;
}

export default function AdminPanel() {
  const { toast } = useToast();

  const { data: adminStats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: gateways, isLoading: gatewaysLoading } = useQuery<Gateway[]>({
    queryKey: ["/api/admin/gateways"],
  });

  const { data: pendingWithdrawals, isLoading: withdrawalsLoading } = useQuery<PendingWithdrawal[]>({
    queryKey: ["/api/admin/withdrawals/pending"],
  });

  const updateWithdrawalMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      await apiRequest("PATCH", `/api/admin/withdrawals/${id}`, { status, rejectionReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Success",
        description: "Withdrawal request updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(parseFloat(amount));
  };

  const getGatewayStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'inactive':
        return 'bg-red-500';
      case 'maintenance':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (statsLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Badge variant="destructive">Admin Access</Badge>
            <span>Admin Panel</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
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
          <CardTitle className="flex items-center space-x-2">
            <Badge variant="destructive">Admin Access</Badge>
            <span>Admin Panel</span>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-secondary p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-xl font-bold text-foreground" data-testid="admin-total-users">
                  {adminStats?.totalUsers || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </div>
          </div>

          <div className="bg-secondary p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Gateways</p>
                <p className="text-xl font-bold text-foreground" data-testid="admin-active-gateways">
                  {adminStats?.activeGateways || 0}/{adminStats?.totalGateways || 0}
                </p>
              </div>
              <Server className="h-8 w-8 text-primary" />
            </div>
          </div>

          <div className="bg-secondary p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Approvals</p>
                <p className="text-xl font-bold text-foreground" data-testid="admin-pending-approvals">
                  {adminStats?.pendingWithdrawals || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gateway Configuration */}
          <div className="border border-border rounded-lg p-4">
            <h4 className="font-semibold text-foreground mb-3">Gateway Configuration</h4>
            <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
              {gatewaysLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))
              ) : gateways && gateways.length > 0 ? (
                gateways.map((gateway) => (
                  <div 
                    key={gateway.id} 
                    className="flex items-center justify-between p-3 bg-background rounded border"
                    data-testid={`gateway-${gateway.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div 
                        className={`w-3 h-3 rounded-full ${getGatewayStatusColor(gateway.status)}`}
                      ></div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{gateway.name}</p>
                        <p className="text-xs text-muted-foreground">{gateway.companyName}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="outline" data-testid={`test-gateway-${gateway.id}`}>
                        Test
                      </Button>
                      <Button size="sm" variant="secondary" data-testid={`config-gateway-${gateway.id}`}>
                        Config
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No gateways configured
                </p>
              )}
            </div>
          </div>

          {/* Pending Approvals */}
          <div className="border border-border rounded-lg p-4">
            <h4 className="font-semibold text-foreground mb-3">Pending Approvals</h4>
            <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
              {withdrawalsLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))
              ) : pendingWithdrawals && pendingWithdrawals.length > 0 ? (
                pendingWithdrawals.map((withdrawal) => (
                  <div 
                    key={withdrawal.id} 
                    className="flex items-center justify-between p-3 bg-background rounded border"
                    data-testid={`pending-withdrawal-${withdrawal.id}`}
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">Withdrawal Request</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(withdrawal.amount)} - {withdrawal.bankDetails.accountHolderName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {withdrawal.bankDetails.bankName}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="default"
                        className="bg-green-500 hover:bg-green-600 text-white"
                        onClick={() => updateWithdrawalMutation.mutate({ 
                          id: withdrawal.id, 
                          status: 'approved' 
                        })}
                        disabled={updateWithdrawalMutation.isPending}
                        data-testid={`approve-withdrawal-${withdrawal.id}`}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updateWithdrawalMutation.mutate({ 
                          id: withdrawal.id, 
                          status: 'rejected',
                          rejectionReason: 'Rejected by admin'
                        })}
                        disabled={updateWithdrawalMutation.isPending}
                        data-testid={`reject-withdrawal-${withdrawal.id}`}
                      >
                        <XCircle className="h-3 w-3 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No pending approvals
                </p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
