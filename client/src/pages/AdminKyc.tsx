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
import { Search, Filter, Eye, CheckCircle, XCircle, Clock, User, Building, FileText, AlertCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

const reviewKycSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().optional(),
});

interface KycApplication {
  id: string;
  userId: string;
  entityType: string;
  status: string;
  rejectionReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
  personalDetails?: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    phoneNumber: string;
    address: string;
    pan: string;
    aadhaar: string;
  };
  businessDetails?: {
    businessName: string;
    businessType: string;
    gstNumber: string;
    incorporationDate: string;
    businessAddress: string;
    website: string;
    description: string;
  };
  bankDetails: {
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    accountType: string;
  };
  documents: Record<string, any>;
}

export default function AdminKyc() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedApplication, setSelectedApplication] = useState<KycApplication | null>(null);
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

  const { data: kycApplications, isLoading, error } = useQuery<KycApplication[]>({
    queryKey: ["/api/admin/kyc", { status: statusFilter !== "all" ? statusFilter : undefined }],
    enabled: isAuthenticated && !authLoading && user?.role === 'admin',
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, reviewData }: { id: string; reviewData: any }) => {
      await apiRequest("PATCH", `/api/admin/kyc/${id}`, reviewData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/kyc"] });
      setShowReviewDialog(false);
      setSelectedApplication(null);
      toast({
        title: "Success",
        description: "KYC application reviewed successfully",
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session Expired",
          description: "Please log in again",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to review KYC application",
        variant: "destructive",
      });
    },
  });

  const form = useForm({
    resolver: zodResolver(reviewKycSchema),
    defaultValues: {
      status: "approved",
      rejectionReason: "",
    },
  });

  const onSubmit = (data: any) => {
    if (!selectedApplication) return;
    
    // Only require rejection reason if status is rejected
    if (data.status === "rejected" && !data.rejectionReason?.trim()) {
      form.setError("rejectionReason", {
        type: "required",
        message: "Rejection reason is required when rejecting an application",
      });
      return;
    }

    reviewMutation.mutate({
      id: selectedApplication.id,
      reviewData: data,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800 border-green-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "in_review":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      case "pending":
      case "in_review":
        return <Clock className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const filteredApplications = kycApplications?.filter((app) => {
    const matchesSearch = 
      app.personalDetails?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.personalDetails?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.businessDetails?.businessName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.userId.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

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

  return (
    <div className="space-y-6" data-testid="admin-kyc-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="page-title">KYC Management</h1>
          <p className="text-muted-foreground">Review and manage KYC applications</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by name, business, or user ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="search-input"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="status-filter">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_review">In Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KYC Applications List */}
      <div className="grid gap-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-9 w-20" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : error ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Error Loading Applications</h3>
                <p className="text-muted-foreground">
                  {error instanceof Error ? error.message : "Failed to load KYC applications"}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : filteredApplications.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No Applications Found</h3>
                <p className="text-muted-foreground">
                  {searchTerm || statusFilter !== "all"
                    ? "No KYC applications match your current filters."
                    : "No KYC applications have been submitted yet."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredApplications.map((application) => (
            <Card key={application.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {application.entityType === 'individual' ? (
                          <User className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Building className="h-4 w-4 text-muted-foreground" />
                        )}
                        <h3 className="text-lg font-semibold text-foreground" data-testid={`application-name-${application.id}`}>
                          {application.entityType === 'individual'
                            ? `${application.personalDetails?.firstName || 'N/A'} ${application.personalDetails?.lastName || ''}`
                            : application.businessDetails?.businessName || 'N/A'}
                        </h3>
                      </div>
                      <Badge 
                        className={`${getStatusColor(application.status)} flex items-center gap-1`}
                        data-testid={`application-status-${application.id}`}
                      >
                        {getStatusIcon(application.status)}
                        {application.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>User ID: {application.userId}</p>
                      <p>Entity Type: {application.entityType === 'individual' ? 'Individual' : 'Business'}</p>
                      <p>Submitted: {formatDistanceToNow(new Date(application.createdAt), { addSuffix: true })}</p>
                      {application.reviewedAt && (
                        <p>Reviewed: {formatDistanceToNow(new Date(application.reviewedAt), { addSuffix: true })}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedApplication(application);
                        setShowDetailsDialog(true);
                      }}
                      data-testid={`view-details-${application.id}`}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                    {application.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedApplication(application);
                          form.reset({ status: "approved", rejectionReason: "" });
                          setShowReviewDialog(true);
                        }}
                        data-testid={`review-${application.id}`}
                      >
                        Review
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Review KYC Application</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Decision</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="review-status-select">
                          <SelectValue placeholder="Select decision" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="approved">Approve</SelectItem>
                        <SelectItem value="rejected">Reject</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {form.watch("status") === "rejected" && (
                <FormField
                  control={form.control}
                  name="rejectionReason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rejection Reason</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Please provide a reason for rejection..."
                          {...field}
                          data-testid="rejection-reason-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowReviewDialog(false)}
                  className="flex-1"
                  data-testid="cancel-review"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={reviewMutation.isPending}
                  className="flex-1"
                  data-testid="submit-review"
                >
                  {reviewMutation.isPending ? "Submitting..." : "Submit Review"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>KYC Application Details</DialogTitle>
          </DialogHeader>
          {selectedApplication && (
            <div className="space-y-6">
              {/* Basic Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">User ID</label>
                      <p className="text-sm">{selectedApplication.userId}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Entity Type</label>
                      <p className="text-sm">{selectedApplication.entityType === 'individual' ? 'Individual' : 'Business'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Status</label>
                      <Badge className={getStatusColor(selectedApplication.status)}>
                        {selectedApplication.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Submitted</label>
                      <p className="text-sm">{new Date(selectedApplication.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  {selectedApplication.rejectionReason && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Rejection Reason</label>
                      <p className="text-sm bg-red-50 p-2 rounded border border-red-200">{selectedApplication.rejectionReason}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Personal/Business Details */}
              {selectedApplication.entityType === 'individual' && selectedApplication.personalDetails && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Personal Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">First Name</label>
                        <p className="text-sm">{selectedApplication.personalDetails.firstName}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Last Name</label>
                        <p className="text-sm">{selectedApplication.personalDetails.lastName}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Date of Birth</label>
                        <p className="text-sm">{selectedApplication.personalDetails.dateOfBirth}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
                        <p className="text-sm">{selectedApplication.personalDetails.phoneNumber}</p>
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium text-muted-foreground">Address</label>
                        <p className="text-sm">{selectedApplication.personalDetails.address}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">PAN</label>
                        <p className="text-sm font-mono">{selectedApplication.personalDetails.pan ? `${selectedApplication.personalDetails.pan.slice(0, 3)}****${selectedApplication.personalDetails.pan.slice(-3)}` : 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Aadhaar</label>
                        <p className="text-sm font-mono">****-****-{selectedApplication.personalDetails.aadhaar?.slice(-4) || 'N/A'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {selectedApplication.entityType === 'business' && selectedApplication.businessDetails && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Business Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Business Name</label>
                        <p className="text-sm">{selectedApplication.businessDetails.businessName}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Business Type</label>
                        <p className="text-sm">{selectedApplication.businessDetails.businessType}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">GST Number</label>
                        <p className="text-sm font-mono">{selectedApplication.businessDetails.gstNumber}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Incorporation Date</label>
                        <p className="text-sm">{selectedApplication.businessDetails.incorporationDate}</p>
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium text-muted-foreground">Business Address</label>
                        <p className="text-sm">{selectedApplication.businessDetails.businessAddress}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Website</label>
                        <p className="text-sm">{selectedApplication.businessDetails.website}</p>
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium text-muted-foreground">Description</label>
                        <p className="text-sm">{selectedApplication.businessDetails.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Bank Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Bank Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Account Holder Name</label>
                      <p className="text-sm">{selectedApplication.bankDetails.accountHolderName}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Account Number</label>
                      <p className="text-sm font-mono">****{selectedApplication.bankDetails.accountNumber.slice(-4)}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">IFSC Code</label>
                      <p className="text-sm font-mono">{selectedApplication.bankDetails.ifscCode}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Bank Name</label>
                      <p className="text-sm">{selectedApplication.bankDetails.bankName}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Account Type</label>
                      <p className="text-sm">{selectedApplication.bankDetails.accountType}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Documents */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.keys(selectedApplication.documents || {}).length > 0 ? (
                      Object.entries(selectedApplication.documents).map(([type, doc]: [string, any]) => (
                        <div key={type} className="flex items-center justify-between p-3 border rounded">
                          <div>
                            <p className="text-sm font-medium">{type.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</p>
                            <p className="text-xs text-muted-foreground">{doc?.originalName || 'Document uploaded'}</p>
                          </div>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No documents uploaded</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}