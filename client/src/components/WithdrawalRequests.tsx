import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, AlertCircle, CreditCard, Smartphone } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/hooks/useAuth";

const createWithdrawalSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  settlementDetailId: z.string().min(1, "Please select a settlement method"),
});

interface SettlementDetail {
  id: string;
  type: 'bank' | 'upi';
  accountName: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  upiId?: string;
  status: string;
  isDefault: boolean;
}

interface Withdrawal {
  id: string;
  amount: string;
  status: string;
  bankDetails: {
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
    bankName: string;
  };
  requestedAt: string;
  approvedAt?: string;
  completedAt?: string;
  rejectionReason?: string;
}

export default function WithdrawalRequests() {
  const [showNewWithdrawalDialog, setShowNewWithdrawalDialog] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: withdrawals, isLoading } = useQuery<Withdrawal[]>({
    queryKey: ["/api/withdrawals"],
  });

  const { data: approvedSettlements, isLoading: settlementsLoading } = useQuery<SettlementDetail[]>({
    queryKey: ["/api/settlement-details/approved"],
  });

  const form = useForm<z.infer<typeof createWithdrawalSchema>>({
    resolver: zodResolver(createWithdrawalSchema),
    defaultValues: {
      amount: 0,
      settlementDetailId: "",
    },
  });

  const createWithdrawalMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createWithdrawalSchema>) => {
      const response = await apiRequest("POST", "/api/withdrawals", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      form.reset();
      setShowNewWithdrawalDialog(false);
      toast({
        title: "Withdrawal Request Created",
        description: "Your withdrawal request has been submitted successfully.",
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

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
      approved: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
      completed: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
    };

    return (
      <Badge className={variants[status as keyof typeof variants]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(parseFloat(amount));
  };

  const onSubmit = (values: z.infer<typeof createWithdrawalSchema>) => {
    createWithdrawalMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Withdrawal Requests</CardTitle>
            <Skeleton className="h-9 w-28" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="border border-border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-4 w-32 mb-1" />
                <Skeleton className="h-3 w-40" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const userWalletBalance = parseFloat(user?.walletBalance || '0');

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Withdrawal Requests</CardTitle>
          <Dialog open={showNewWithdrawalDialog} onOpenChange={setShowNewWithdrawalDialog}>
            <DialogTrigger asChild>
              <Button data-testid="request-withdrawal-button">
                <Plus className="h-4 w-4 mr-2" />
                New Request
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Request Withdrawal</DialogTitle>
              </DialogHeader>
              
              <div className="mb-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Available balance: {formatCurrency(user?.walletBalance || '0')}
                  </AlertDescription>
                </Alert>
              </div>

              {settlementsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : !approvedSettlements || approvedSettlements.length === 0 ? (
                <div className="text-center py-6">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No Approved Settlement Details</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    You need to add and get approval for your bank account or UPI details before you can request withdrawals.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowNewWithdrawalDialog(false);
                      // Navigate to settings page where users can add settlement details
                      window.location.href = '/settings';
                    }}
                    data-testid="add-settlement-details-button"
                  >
                    Add Settlement Details
                  </Button>
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="withdrawal-amount-input"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="settlementDetailId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Settlement Account</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                            data-testid="settlement-detail-select"
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose your bank account or UPI" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {approvedSettlements?.map((settlement) => (
                                <SelectItem key={settlement.id} value={settlement.id}>
                                  <div className="flex items-center space-x-2">
                                    {settlement.type === 'bank' ? (
                                      <CreditCard className="h-4 w-4" />
                                    ) : (
                                      <Smartphone className="h-4 w-4" />
                                    )}
                                    <div>
                                      <div className="font-medium">
                                        {settlement.accountName}
                                        {settlement.isDefault && (
                                          <Badge variant="secondary" className="ml-2 text-xs">
                                            Default
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        {settlement.type === 'bank'
                                          ? `${settlement.bankName} - ****${settlement.accountNumber?.slice(-4)}`
                                          : settlement.upiId}
                                      </div>
                                    </div>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex space-x-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowNewWithdrawalDialog(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="flex-1"
                        disabled={createWithdrawalMutation.isPending}
                        data-testid="submit-withdrawal-request"
                      >
                        {createWithdrawalMutation.isPending ? "Requesting..." : "Request Withdrawal"}
                      </Button>
                    </div>
                  </form>
                </Form>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {withdrawals && withdrawals.length > 0 ? (
          <div className="space-y-4">
            {withdrawals.map((withdrawal) => (
              <div
                key={withdrawal.id}
                className="border border-border rounded-lg p-4"
                data-testid={`withdrawal-${withdrawal.id}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-foreground">
                      {formatCurrency(withdrawal.amount)}
                    </span>
                    {getStatusBadge(withdrawal.status)}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    #{withdrawal.id.substring(0, 8)}...
                  </span>
                </div>
                <div className="text-sm text-muted-foreground mb-1">
                  {withdrawal.bankDetails.bankName} - ****{withdrawal.bankDetails.accountNumber.slice(-4)}
                </div>
                <div className="text-xs text-muted-foreground">
                  Requested: {formatDistanceToNow(new Date(withdrawal.requestedAt), { addSuffix: true })}
                </div>
                {withdrawal.completedAt && (
                  <div className="text-xs text-green-600 mt-1">
                    Completed: {formatDistanceToNow(new Date(withdrawal.completedAt), { addSuffix: true })}
                  </div>
                )}
                {withdrawal.rejectionReason && (
                  <div className="text-xs text-red-600 mt-1">
                    Reason: {withdrawal.rejectionReason}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No withdrawal requests found</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create your first withdrawal request to cash out your earnings
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
