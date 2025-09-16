import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useKycStatus } from "@/hooks/useKycStatus";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Camera, 
  User, 
  FileCheck, 
  Save, 
  Upload,
  CheckCircle,
  Clock,
  XCircle,
  Building,
  CreditCard,
  Mail,
  Phone,
  MapPin
} from "lucide-react";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  username: z.string().min(3, "Username must be at least 3 characters").optional(),
});

interface UserProfileProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function UserProfile({ open, onOpenChange }: UserProfileProps) {
  const { user } = useAuth();
  const { kycApplication, kycStatus, isDemoAccount } = useKycStatus();
  const { toast } = useToast();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("profile");

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      username: user?.username || "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: z.infer<typeof profileSchema>) => {
      const response = await apiRequest("PATCH", "/api/user/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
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

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('profileImage', file);
      
      const response = await fetch('/api/user/profile/image', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Include cookies for authentication
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setImagePreview(null); // Clear preview since we now have the real image
      toast({
        title: "Profile Image Updated",
        description: "Your profile image has been uploaded successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid File Type",
          description: "Please select a JPEG, PNG, or WebP image file.",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image smaller than 5MB.",
          variant: "destructive",
        });
        return;
      }

      // Show preview immediately for better UX
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Upload the file
      uploadImageMutation.mutate(file);
    }
  };

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateProfileMutation.mutate(data);
  };

  // Demo KYC data for demo users
  const demoKycData = isDemoAccount ? {
    businessType: "individual" as const,
    legalName: `${user?.firstName} ${user?.lastName}`.trim() || "Demo User",
    pan: "ABCDE1234F",
    gstin: "22AAAAA0000A1Z5",
    businessCategory: "E-commerce",
    businessDescription: "Online retail business",
    expectedMonthlyVolume: 500000,
    averageTicketSize: 2500,
    refundPolicy: "https://example.com/refund-policy",
    privacyPolicy: "https://example.com/privacy-policy",
    termsConditions: "https://example.com/terms",
    address: "123 Demo Street, Mumbai, Maharashtra 400001",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    contactNumber: user?.mobile || "9876543210",
    email: user?.email || "demo@paytap.com",
    website: "https://demo-business.com",
    accountHolder: `${user?.firstName} ${user?.lastName}`.trim() || "Demo User",
    accountNumber: "1234567890123456",
    ifscCode: "SBIN0001234",
    bankName: "State Bank of India",
    status: "approved" as const,
    submittedAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
    documents: [
      { type: "PAN Card", status: "verified" },
      { type: "Address Proof", status: "verified" },
      { type: "Bank Statement", status: "verified" },
    ]
  } : null;

  const getKycStatusBadge = () => {
    if (isDemoAccount) {
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"><CheckCircle className="h-3 w-3 mr-1" />Demo Approved</Badge>;
    }
    
    switch (kycStatus) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"><Clock className="h-3 w-3 mr-1" />Under Review</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline"><FileCheck className="h-3 w-3 mr-1" />Not Submitted</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>User Profile</DialogTitle>
          <DialogDescription>
            Manage your profile information and view your KYC status
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="profile" className="flex items-center space-x-2">
              <User className="h-4 w-4" />
              <span>Profile</span>
            </TabsTrigger>
            <TabsTrigger value="kyc" className="flex items-center space-x-2">
              <FileCheck className="h-4 w-4" />
              <span>KYC Status</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            {/* Profile Picture Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Camera className="h-4 w-4" />
                  <span>Profile Picture</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center overflow-hidden relative">
                    {imagePreview || user?.profileImageUrl ? (
                      <img 
                        src={imagePreview || user?.profileImageUrl} 
                        alt="Profile" 
                        className="w-20 h-20 rounded-full object-cover"
                        data-testid="profile-image"
                      />
                    ) : (
                      <User className="h-8 w-8 text-muted-foreground" />
                    )}
                    {uploadImageMutation.isPending && (
                      <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="profile-image"
                      disabled={uploadImageMutation.isPending}
                    />
                    <label htmlFor="profile-image">
                      <Button 
                        variant="outline" 
                        className="cursor-pointer" 
                        disabled={uploadImageMutation.isPending}
                        data-testid="upload-image-button"
                      >
                        {uploadImageMutation.isPending ? (
                          <>
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Photo
                          </>
                        )}
                      </Button>
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      JPEG, PNG or WebP, max 5MB
                    </p>
                    {uploadImageMutation.isPending && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-1" data-testid="upload-status">
                        Uploading your profile image...
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter first name" {...field} data-testid="first-name-input" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter last name" {...field} data-testid="last-name-input" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {isDemoAccount && (
                      <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter username" {...field} data-testid="username-input" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Used for demo login access
                            </p>
                          </FormItem>
                        )}
                      />
                    )}

                    <div>
                      <FormLabel>Email Address</FormLabel>
                      <Input 
                        value={user?.email || ""} 
                        disabled 
                        className="mt-1"
                        data-testid="email-input"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Email cannot be changed for security reasons
                      </p>
                    </div>

                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      data-testid="save-profile-button"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="kyc" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>KYC Status</span>
                  {getKycStatusBadge()}
                </CardTitle>
                <CardDescription>
                  {isDemoAccount 
                    ? "Demo account with pre-approved KYC status" 
                    : "Your Know Your Customer verification status and details"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {isDemoAccount && demoKycData ? (
                  // Demo KYC Data Display
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Business Information */}
                      <div>
                        <h4 className="font-semibold flex items-center space-x-2 mb-3">
                          <Building className="h-4 w-4" />
                          <span>Business Information</span>
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div><strong>Legal Name:</strong> {demoKycData.legalName}</div>
                          <div><strong>Business Type:</strong> Individual</div>
                          <div><strong>PAN:</strong> {demoKycData.pan}</div>
                          <div><strong>GSTIN:</strong> {demoKycData.gstin}</div>
                          <div><strong>Category:</strong> {demoKycData.businessCategory}</div>
                        </div>
                      </div>

                      {/* Contact Information */}
                      <div>
                        <h4 className="font-semibold flex items-center space-x-2 mb-3">
                          <Mail className="h-4 w-4" />
                          <span>Contact Information</span>
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div><strong>Email:</strong> {demoKycData.email}</div>
                          <div><strong>Mobile:</strong> {demoKycData.contactNumber}</div>
                          <div><strong>Address:</strong> {demoKycData.address}</div>
                          <div><strong>City:</strong> {demoKycData.city}, {demoKycData.state}</div>
                          <div><strong>PIN Code:</strong> {demoKycData.pincode}</div>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Banking Information */}
                    <div>
                      <h4 className="font-semibold flex items-center space-x-2 mb-3">
                        <CreditCard className="h-4 w-4" />
                        <span>Banking Information</span>
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div><strong>Account Holder:</strong> {demoKycData.accountHolder}</div>
                        <div><strong>Account Number:</strong> ****{demoKycData.accountNumber.slice(-4)}</div>
                        <div><strong>IFSC Code:</strong> {demoKycData.ifscCode}</div>
                        <div><strong>Bank Name:</strong> {demoKycData.bankName}</div>
                      </div>
                    </div>

                    <Separator />

                    {/* Document Verification */}
                    <div>
                      <h4 className="font-semibold flex items-center space-x-2 mb-3">
                        <FileCheck className="h-4 w-4" />
                        <span>Document Verification</span>
                      </h4>
                      <div className="space-y-2">
                        {demoKycData.documents.map((doc, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                            <span className="text-sm">{doc.type}</span>
                            <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              {doc.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : kycApplication ? (
                  // Real KYC Data Display
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Business Information</h4>
                        <div className="space-y-1 text-sm">
                          <div><strong>Legal Name:</strong> {kycApplication.legalName}</div>
                          <div><strong>Business Type:</strong> {kycApplication.businessType}</div>
                          <div><strong>PAN:</strong> {kycApplication.pan}</div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Contact Details</h4>
                        <div className="space-y-1 text-sm">
                          <div><strong>Email:</strong> {kycApplication.email}</div>
                          <div><strong>Mobile:</strong> {kycApplication.contactNumber}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // No KYC Application
                  <div className="text-center py-6">
                    <FileCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No KYC Application Found</h3>
                    <p className="text-muted-foreground mb-4">
                      You haven't submitted your KYC application yet.
                    </p>
                    <Button onClick={() => onOpenChange(false)}>
                      Complete KYC
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}