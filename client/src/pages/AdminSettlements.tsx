import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Search, Building, Smartphone, CheckCircle, XCircle, Eye, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

const reviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().optional(),
}).refine((data) => {
  if (data.status === "rejected" && !data.rejectionReason) {
    return false;
  }
  return true;
}, {
  message: "Rejection reason is required when rejecting",
  path: ["rejectionReason"],
});

interface SettlementDetail {
  id: string;
  userId: string;
  type: string;
  accountName: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  upiId?: string;
  status: string;
  approvedBy?: string;
  rejectionReason?: string;
  isDefault: boolean;
  requestedAt: string;
  approvedAt?: string;
}

export default function AdminSettlements() {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementDetail | null>(null);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: settlements, isLoading, error } = useQuery<SettlementDetail[]>({
    queryKey: ["/api/admin/settlement-details/pending"],
    enabled: isAuthenticated && !authLoading && user?.role === 'admin',
  });

  const reviewForm = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      status: "approved",
      rejectionReason: "",
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, reviewData }: { id: string; reviewData: any }) => {
      await apiRequest("PATCH", `/api/admin/settlement-details/${id}`, reviewData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settlement-details/pending"] });
      setShowReviewDialog(false);
      setSelectedSettlement(null);
      reviewForm.reset();
      toast({
        title: "Success",
        description: "Settlement account reviewed successfully",
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session Expired",
          description: "Please log in again to continue.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to review settlement account",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error)) {
      toast({
        title: "Session Expired",
        description: "Please log in again to continue.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 1500);
      return;
    }
  }, [error, toast]);

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">
            You don't have permission to access this page. Admin privileges required.
          </p>
        </div>
      </div>
    );
  }

  const filteredSettlements = settlements?.filter((settlement) => {
    const matchesSearch = settlement.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      settlement.bankName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      settlement.upiId?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || settlement.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const formatAccountNumber = (accountNumber?: string) => {
    if (!accountNumber) return 'N/A';
    return `****${accountNumber.slice(-4)}`;
  };

  const onReviewSubmit = (values: z.infer<typeof reviewSchema>) => {
    if (!selectedSettlement) return;
    reviewMutation.mutate({
      id: selectedSettlement.id,
      reviewData: values,
    });
  };

  if (authLoading || isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
        </div>
        
        <Skeleton className="h-10 w-80" />
        
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="admin-settlements-title">
            Settlement Account Management
          </h1>
          <p className="text-muted-foreground">
            Review and approve user settlement account details
          </p>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by account name, bank, or UPI ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="search-settlements"
          />
        </div>
        <div className="flex gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-40" data-testid="filter-type">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="bank">Bank Accounts</SelectItem>
              <SelectItem value="upi">UPI Accounts</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Pending</p>
                <p className="text-2xl font-bold">{settlements?.length || 0}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Building className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Bank Accounts</p>
                <p className="text-2xl font-bold">
                  {settlements?.filter(s => s.type === 'bank').length || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Building className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">UPI Accounts</p>
                <p className="text-2xl font-bold">
                  {settlements?.filter(s => s.type === 'upi').length || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Smartphone className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Settlements List */}
      <Card>
        <CardHeader>
          <CardTitle>Pending Settlement Accounts</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredSettlements && filteredSettlements.length > 0 ? (
            <div className="space-y-4">
              {filteredSettlements.map((settlement) => (
                <div 
                  key={settlement.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  data-testid={`settlement-${settlement.id}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      {settlement.type === 'bank' ? (
                        <Building className="h-5 w-5 text-primary" />
                      ) : (
                        <Smartphone className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{settlement.accountName}</h3>
                        <Badge variant="outline" className="capitalize">
                          {settlement.type}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-1">
                        {settlement.type === 'bank' ? (
                          <>
                            <span>{settlement.bankName}</span>
                            <span>Account: {formatAccountNumber(settlement.accountNumber)}</span>
                            <span>IFSC: {settlement.ifscCode}</span>
                          </>
                        ) : (
                          <span>UPI ID: {settlement.upiId}</span>
                        )}
                        <span>•</span>
                        <span>Requested {formatDistanceToNow(new Date(settlement.requestedAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Dialog open={showDetailsDialog && selectedSettlement?.id === settlement.id} onOpenChange={setShowDetailsDialog}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedSettlement(settlement)}
                          data-testid={`view-settlement-${settlement.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View Details
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-xl">
                        <DialogHeader>
                          <DialogTitle>Settlement Account Details</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                            <h4 className="font-semibold">Account Information</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <label className="font-medium text-muted-foreground">Account Holder</label>
                                <p>{selectedSettlement?.accountName}</p>
                              </div>
                              <div>
                                <label className="font-medium text-muted-foreground">Type</label>
                                <p className="capitalize">{selectedSettlement?.type}</p>
                              </div>
                              {selectedSettlement?.type === 'bank' ? (
                                <>
                                  <div>
                                    <label className="font-medium text-muted-foreground">Bank Name</label>
                                    <p>{selectedSettlement?.bankName}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium text-muted-foreground">Account Number</label>
                                    <p className="font-mono">{formatAccountNumber(selectedSettlement?.accountNumber)}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium text-muted-foreground">IFSC Code</label>
                                    <p className="font-mono">{selectedSettlement?.ifscCode}</p>
                                  </div>
                                </>
                              ) : (
                                <div className="col-span-2">
                                  <label className="font-medium text-muted-foreground">UPI ID</label>
                                  <p className="font-mono">{selectedSettlement?.upiId}</p>
                                </div>
                              )}
                              <div>
                                <label className="font-medium text-muted-foreground">Status</label>
                                <Badge variant="outline" className="capitalize">{selectedSettlement?.status}</Badge>
                              </div>
                              <div>
                                <label className="font-medium text-muted-foreground">Default Account</label>
                                <p>{selectedSettlement?.isDefault ? 'Yes' : 'No'}</p>
                              </div>
                              <div className="col-span-2">
                                <label className="font-medium text-muted-foreground">Requested At</label>
                                <p>{selectedSettlement ? formatDistanceToNow(new Date(selectedSettlement.requestedAt), { addSuffix: true }) : ''}</p>
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <Button variant="outline" onClick={() => setShowDetailsDialog(false)}>
                              Close
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Dialog open={showReviewDialog && selectedSettlement?.id === settlement.id} onOpenChange={setShowReviewDialog}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedSettlement(settlement);
                            reviewForm.reset();
                          }}
                          data-testid={`review-settlement-${settlement.id}`}
                        >
                          Review
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Review Settlement Account</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-6">
                          {/* Settlement Details */}
                          <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                            <h4 className="font-semibold">Account Details</h4>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <label className="font-medium text-muted-foreground">Account Holder</label>
                                <p>{selectedSettlement?.accountName}</p>
                              </div>
                              <div>
                                <label className="font-medium text-muted-foreground">Type</label>
                                <p className="capitalize">{selectedSettlement?.type}</p>
                              </div>
                              {selectedSettlement?.type === 'bank' ? (
                                <>
                                  <div>
                                    <label className="font-medium text-muted-foreground">Bank Name</label>
                                    <p>{selectedSettlement?.bankName}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium text-muted-foreground">Account Number</label>
                                    <p className="font-mono">{formatAccountNumber(selectedSettlement?.accountNumber)}</p>
                                  </div>
                                  <div>
                                    <label className="font-medium text-muted-foreground">IFSC Code</label>
                                    <p className="font-mono">{selectedSettlement?.ifscCode}</p>
                                  </div>
                                </>
                              ) : (
                                <div className="col-span-2">
                                  <label className="font-medium text-muted-foreground">UPI ID</label>
                                  <p className="font-mono">{selectedSettlement?.upiId}</p>
                                </div>
                              )}
                              <div className="col-span-2">
                                <label className="font-medium text-muted-foreground">Requested At</label>
                                <p>{selectedSettlement ? formatDistanceToNow(new Date(selectedSettlement.requestedAt), { addSuffix: true }) : ''}</p>
                              </div>
                            </div>
                          </div>

                          {/* Review Form */}
                          <Form {...reviewForm}>
                            <form onSubmit={reviewForm.handleSubmit(onReviewSubmit)} className="space-y-4">
                              <FormField
                                control={reviewForm.control}
                                name="status"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Decision</FormLabel>
                                    <FormControl>
                                      <div className="flex space-x-4">
                                        <Button
                                          type="button"
                                          variant={field.value === "approved" ? "default" : "outline"}
                                          className="flex-1"
                                          onClick={() => field.onChange("approved")}
                                          data-testid="approve-settlement"
                                        >
                                          <CheckCircle className="h-4 w-4 mr-2" />
                                          Approve
                                        </Button>
                                        <Button
                                          type="button"
                                          variant={field.value === "rejected" ? "destructive" : "outline"}
                                          className="flex-1"
                                          onClick={() => field.onChange("rejected")}
                                          data-testid="reject-settlement"
                                        >
                                          <XCircle className="h-4 w-4 mr-2" />
                                          Reject
                                        </Button>
                                      </div>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {reviewForm.watch("status") === "rejected" && (
                                <FormField
                                  control={reviewForm.control}
                                  name="rejectionReason"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Rejection Reason *</FormLabel>
                                      <FormControl>
                                        <Textarea
                                          placeholder="Please provide a reason for rejection..."
                                          {...field}
                                          data-testid="rejection-reason"
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              )}

                              <div className="flex justify-end space-x-2 pt-4">
                                <Button type="button" variant="outline" onClick={() => setShowReviewDialog(false)}>
                                  Cancel
                                </Button>
                                <Button type="submit" disabled={reviewMutation.isPending} data-testid="submit-review">
                                  {reviewMutation.isPending ? "Processing..." : "Submit Review"}
                                </Button>
                              </div>
                            </form>
                          </Form>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {searchTerm ? "No settlement accounts found matching your search" : "No pending settlement accounts"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}