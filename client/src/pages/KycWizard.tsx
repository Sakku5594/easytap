import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { 
  Building, 
  MapPin, 
  Phone, 
  User, 
  CreditCard, 
  FileText,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Upload
} from "lucide-react";

// Step schemas for validation
const businessInfoSchema = z.object({
  businessType: z.enum(['individual', 'sole_prop', 'pvt_ltd', 'llp']),
  businessName: z.string().optional(),
  legalName: z.string().min(1, "Legal name is required"),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format (e.g., ABCDE1234F)"),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][Z][0-9A-Z]$/, "Invalid GSTIN format").optional(),
  udyamNo: z.string().optional(),
  cin: z.string().optional(),
  aadhaar: z.string().regex(/^[0-9]{12}$/, "Invalid Aadhaar number").optional(),
  website: z.string().url("Invalid website URL").optional(),
  businessCategory: z.string().min(1, "Business category is required"),
  businessDescription: z.string().optional(),
  expectedMonthlyVolume: z.number().positive("Expected monthly volume is required"),
  averageTicketSize: z.number().positive("Average ticket size is required"),
  refundPolicy: z.string().url("Valid refund policy URL is required"),
  privacyPolicy: z.string().url("Valid privacy policy URL is required"),
  termsConditions: z.string().url("Valid terms & conditions URL is required"),
}).refine((data) => {
  // Business name is required for non-individual businesses
  if (data.businessType !== 'individual' && !data.businessName) {
    return false;
  }
  // GSTIN is required for companies
  if ((data.businessType === 'pvt_ltd' || data.businessType === 'llp') && !data.gstin) {
    return false;
  }
  // Aadhaar is required for individuals and sole proprietors
  if ((data.businessType === 'individual' || data.businessType === 'sole_prop') && !data.aadhaar) {
    return false;
  }
  return true;
}, {
  message: "Please provide required documents based on business type",
  path: ["businessType"],
});

const addressSchema = z.object({
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(6).max(6, "Pincode must be 6 digits"),
  country: z.string().default('India'),
});

const contactSchema = z.object({
  contactEmail: z.string().email("Valid email is required"),
  contactPhone: z.string().min(10).max(10, "Phone number must be 10 digits"),
});

const signatorySchema = z.object({
  name: z.string().min(1, "Signatory name is required"),
  dob: z.string().min(1, "Date of birth is required"),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format (e.g., ABCDE1234F)"),
  aadhaar: z.string().regex(/^[0-9]{12}$/, "Invalid Aadhaar number").optional(),
  designation: z.string().min(1, "Designation is required"),
});

const bankDetailsSchema = z.object({
  accountHolder: z.string().min(1, "Account holder name is required"),
  accountNumber: z.string().min(9).max(18, "Invalid account number length"),
  ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code format"),
  bankName: z.string().min(1, "Bank name is required"),
  accountType: z.enum(['savings', 'current']),
});

const documentsSchema = z.object({
  pan: z.string().min(1, "PAN document is required"),
  aadhaar: z.string().optional(),
  gst: z.string().optional(),
  addressProof: z.string().min(1, "Address proof is required"),
  bankProof: z.string().min(1, "Bank proof is required"),
  incorporation: z.string().optional(),
  websiteScreenshots: z.string().optional(),
});

const completeKycSchema = z.object({
  businessInfo: businessInfoSchema,
  address: addressSchema,
  contact: contactSchema,
  signatory: signatorySchema,
  bankDetails: bankDetailsSchema,
  documents: documentsSchema,
});

type CompleteKycData = z.infer<typeof completeKycSchema>;

const STEPS = [
  { id: 1, title: "Business Information", icon: Building },
  { id: 2, title: "Address Details", icon: MapPin },
  { id: 3, title: "Contact Information", icon: Phone },
  { id: 4, title: "Signatory Details", icon: User },
  { id: 5, title: "Bank Details", icon: CreditCard },
  { id: 6, title: "Document Upload", icon: FileText },
  { id: 7, title: "Review & Submit", icon: CheckCircle },
];

interface StepProps {
  data: any;
  onNext: (data: any) => void;
  onPrev: () => void;
  isFirst: boolean;
  isLast: boolean;
}

// Step 1: Business Information
function BusinessInfoStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(businessInfoSchema),
    defaultValues: data,
  });

  const businessType = form.watch("businessType");

  const onSubmit = (values: any) => {
    onNext(values);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Building className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Business Information</h2>
        <p className="text-gray-300">Tell us about your business</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="businessType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-business-type">
                      <SelectValue placeholder="Select business type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="sole_prop">Sole Proprietorship</SelectItem>
                    <SelectItem value="pvt_ltd">Private Limited</SelectItem>
                    <SelectItem value="llp">Limited Liability Partnership</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {businessType !== 'individual' && (
            <FormField
              control={form.control}
              name="businessName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Business Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter business name" {...field} data-testid="input-business-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="legalName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Legal Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter legal name" {...field} data-testid="input-legal-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="pan"
            render={({ field }) => (
              <FormItem>
                <FormLabel>PAN Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter PAN number" {...field} data-testid="input-pan" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {businessType !== 'individual' && (
            <FormField
              control={form.control}
              name="gstin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>GSTIN (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter GSTIN" {...field} data-testid="input-gstin" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="businessCategory"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Category</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., E-commerce, Software, Consulting" {...field} data-testid="input-business-category" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="https://example.com" {...field} data-testid="input-website" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {(businessType === 'individual' || businessType === 'sole_prop') && (
            <FormField
              control={form.control}
              name="aadhaar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Aadhaar Number *</FormLabel>
                  <FormControl>
                    <Input placeholder="123456789012" {...field} data-testid="input-aadhaar" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {(businessType === 'pvt_ltd' || businessType === 'llp') && (
            <FormField
              control={form.control}
              name="gstin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>GSTIN *</FormLabel>
                  <FormControl>
                    <Input placeholder="22AAAAA0000A1Z5" {...field} data-testid="input-gstin-required" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="expectedMonthlyVolume"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expected Monthly Volume (₹) *</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder="100000" 
                    {...field} 
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    data-testid="input-monthly-volume" 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="averageTicketSize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Average Transaction Amount (₹) *</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder="1000" 
                    {...field} 
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    data-testid="input-ticket-size" 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="refundPolicy"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Refund Policy URL *</FormLabel>
                <FormControl>
                  <Input placeholder="https://yoursite.com/refund-policy" {...field} data-testid="input-refund-policy" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="privacyPolicy"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Privacy Policy URL *</FormLabel>
                <FormControl>
                  <Input placeholder="https://yoursite.com/privacy-policy" {...field} data-testid="input-privacy-policy" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="termsConditions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Terms & Conditions URL *</FormLabel>
                <FormControl>
                  <Input placeholder="https://yoursite.com/terms" {...field} data-testid="input-terms-conditions" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="businessDescription"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Description (Optional)</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Describe your business activities" 
                    {...field} 
                    data-testid="textarea-business-description" 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 2: Address Details
function AddressStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: data,
  });

  const onSubmit = (values: any) => {
    onNext(values);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <MapPin className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Address Details</h2>
        <p className="text-gray-300">Provide your business address</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="line1"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address Line 1</FormLabel>
                <FormControl>
                  <Input placeholder="Building number, street name" {...field} data-testid="input-address-line1" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="line2"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address Line 2 (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Area, landmark" {...field} data-testid="input-address-line2" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter city" {...field} data-testid="input-city" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>State</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter state" {...field} data-testid="input-state" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="pincode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pincode</FormLabel>
                  <FormControl>
                    <Input placeholder="000000" {...field} data-testid="input-pincode" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country</FormLabel>
                  <FormControl>
                    <Input {...field} disabled data-testid="input-country" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 3: Contact Information
function ContactStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: data,
  });

  const onSubmit = (values: any) => {
    onNext(values);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Phone className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Contact Information</h2>
        <p className="text-gray-300">How can we reach you?</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="contactEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="business@example.com" {...field} data-testid="input-contact-email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contactPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Business Phone</FormLabel>
                <FormControl>
                  <Input placeholder="1234567890" {...field} data-testid="input-contact-phone" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 4: Signatory Details
function SignatoryStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(signatorySchema),
    defaultValues: data,
  });

  const onSubmit = (values: any) => {
    onNext(values);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <User className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Authorized Signatory</h2>
        <p className="text-gray-300">Details of the authorized person</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter full name" {...field} data-testid="input-signatory-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dob"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Birth</FormLabel>
                <FormControl>
                  <Input type="date" {...field} data-testid="input-signatory-dob" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="pan"
            render={({ field }) => (
              <FormItem>
                <FormLabel>PAN Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter PAN number" {...field} data-testid="input-signatory-pan" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="aadhaar"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Aadhaar Number (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="123456789012" {...field} data-testid="input-signatory-aadhaar" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="designation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Designation</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Director, Partner, Proprietor" {...field} data-testid="input-signatory-designation" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 5: Bank Details
function BankDetailsStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(bankDetailsSchema),
    defaultValues: data,
  });

  const onSubmit = (values: any) => {
    onNext(values);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <CreditCard className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Bank Account Details</h2>
        <p className="text-gray-300">For receiving payments</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="accountHolder"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Holder Name</FormLabel>
                <FormControl>
                  <Input placeholder="As per bank records" {...field} data-testid="input-account-holder" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="accountNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter account number" {...field} data-testid="input-account-number" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="ifsc"
            render={({ field }) => (
              <FormItem>
                <FormLabel>IFSC Code</FormLabel>
                <FormControl>
                  <Input placeholder="ABCD0123456" {...field} data-testid="input-ifsc" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="bankName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bank Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter bank name" {...field} data-testid="input-bank-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="accountType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-account-type">
                      <SelectValue placeholder="Select account type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="savings">Savings</SelectItem>
                    <SelectItem value="current">Current</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 6: Documents
function DocumentsStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const form = useForm({
    resolver: zodResolver(documentsSchema),
    defaultValues: data,
  });

  const onSubmit = (values: any) => {
    onNext(values);
  };

  // Mock file upload handler
  const handleFileUpload = (fieldName: string) => {
    // In a real app, this would handle actual file upload
    const mockFileId = `file_${Date.now()}_${fieldName}`;
    form.setValue(fieldName, mockFileId);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <FileText className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Document Upload</h2>
        <p className="text-gray-300">Upload required documents</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="pan"
            render={({ field }) => (
              <FormItem>
                <FormLabel>PAN Card *</FormLabel>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('pan')}
                      data-testid="button-upload-pan"
                    >
                      Upload PAN Card
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="addressProof"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address Proof *</FormLabel>
                <FormDescription>
                  Utility bill, rent agreement, or bank statement
                </FormDescription>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('addressProof')}
                      data-testid="button-upload-address-proof"
                    >
                      Upload Address Proof
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="bankProof"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bank Account Proof *</FormLabel>
                <FormDescription>
                  Bank statement or cancelled cheque
                </FormDescription>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('bankProof')}
                      data-testid="button-upload-bank-proof"
                    >
                      Upload Bank Proof
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="aadhaar"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Aadhaar Card (Optional)</FormLabel>
                <FormDescription>
                  Required for individuals and sole proprietors
                </FormDescription>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('aadhaar')}
                      data-testid="button-upload-aadhaar"
                    >
                      Upload Aadhaar Card
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="gst"
            render={({ field }) => (
              <FormItem>
                <FormLabel>GST Certificate (Optional)</FormLabel>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('gst')}
                      data-testid="button-upload-gst"
                    >
                      Upload GST Certificate
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="websiteScreenshots"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website Screenshots (Optional)</FormLabel>
                <FormDescription>
                  Screenshots of your website homepage and key pages
                </FormDescription>
                <FormControl>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => handleFileUpload('websiteScreenshots')}
                      data-testid="button-upload-website-screenshots"
                    >
                      Upload Website Screenshots
                    </Button>
                    {field.value && (
                      <p className="text-sm text-green-600 mt-2">✓ Uploaded: {field.value}</p>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onPrev}
              disabled={isFirst}
              className="w-full sm:w-auto"
              data-testid="button-prev"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button type="submit" className="w-full sm:w-auto" data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

// Step 7: Review & Submit
function ReviewStep({ data, onNext, onPrev, isFirst }: StepProps) {
  const { toast } = useToast();

  const submitKycMutation = useMutation({
    mutationFn: async (kycData: any) => {
      const response = await apiRequest("POST", "/api/kyc", {
        businessType: kycData.businessInfo.businessType,
        businessName: kycData.businessInfo.businessName,
        legalName: kycData.businessInfo.legalName,
        pan: kycData.businessInfo.pan,
        gstin: kycData.businessInfo.gstin,
        udyamNo: kycData.businessInfo.udyamNo,
        cin: kycData.businessInfo.cin,
        website: kycData.businessInfo.website,
        businessCategory: kycData.businessInfo.businessCategory,
        businessDescription: kycData.businessInfo.businessDescription,
        address: kycData.address,
        contactEmail: kycData.contact.contactEmail,
        contactPhone: kycData.contact.contactPhone,
        signatory: kycData.signatory,
        bankDetails: kycData.bankDetails,
        documents: kycData.documents,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "KYC Application Submitted",
        description: "Your KYC application has been submitted for review. We'll notify you once it's processed.",
      });
      // Redirect to dashboard
      window.location.href = "/";
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit KYC application",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    submitKycMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <CheckCircle className="h-12 w-12 text-purple-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Review & Submit</h2>
        <p className="text-gray-300">Please review your information before submitting</p>
      </div>

      <div className="space-y-6">
        {/* Business Info Summary */}
        <Card className="bg-white/10 border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Building className="h-5 w-5" />
              Business Information
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p><strong>Type:</strong> {data.businessInfo?.businessType}</p>
            {data.businessInfo?.businessName && <p><strong>Business Name:</strong> {data.businessInfo.businessName}</p>}
            <p><strong>Legal Name:</strong> {data.businessInfo?.legalName}</p>
            <p><strong>PAN:</strong> {data.businessInfo?.pan}</p>
            <p><strong>Category:</strong> {data.businessInfo?.businessCategory}</p>
          </CardContent>
        </Card>

        {/* Address Summary */}
        <Card className="bg-white/10 border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Address
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p>{data.address?.line1}</p>
            {data.address?.line2 && <p>{data.address.line2}</p>}
            <p>{data.address?.city}, {data.address?.state} - {data.address?.pincode}</p>
          </CardContent>
        </Card>

        {/* Contact Summary */}
        <Card className="bg-white/10 border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p><strong>Email:</strong> {data.contact?.contactEmail}</p>
            <p><strong>Phone:</strong> {data.contact?.contactPhone}</p>
          </CardContent>
        </Card>

        {/* Documents Summary */}
        <Card className="bg-white/10 border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p>✓ PAN Card uploaded</p>
            <p>✓ Address Proof uploaded</p>
            <p>✓ Bank Proof uploaded</p>
            {data.documents?.gst && <p>✓ GST Certificate uploaded</p>}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between pt-4">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onPrev}
          disabled={isFirst}
          data-testid="button-prev"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>
        <Button 
          onClick={handleSubmit}
          disabled={submitKycMutation.isPending}
          data-testid="button-submit-kyc"
        >
          {submitKycMutation.isPending ? "Submitting..." : "Submit KYC Application"}
        </Button>
      </div>
    </div>
  );
}

export default function KycWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Partial<CompleteKycData>>({});

  const handleNext = (stepData: any) => {
    const stepKey = getStepKey(currentStep);
    setFormData(prev => ({
      ...prev,
      [stepKey]: stepData
    }));
    setCurrentStep(prev => prev + 1);
  };

  const handlePrev = () => {
    setCurrentStep(prev => prev - 1);
  };

  const getStepKey = (step: number) => {
    const keys = ['businessInfo', 'address', 'contact', 'signatory', 'bankDetails', 'documents'];
    return keys[step - 1];
  };

  const renderStep = () => {
    const stepKey = getStepKey(currentStep);
    const stepData = formData[stepKey as keyof CompleteKycData] || {};
    
    const stepProps = {
      data: stepData,
      onNext: handleNext,
      onPrev: handlePrev,
      isFirst: currentStep === 1,
      isLast: currentStep === STEPS.length,
    };

    switch (currentStep) {
      case 1:
        return <BusinessInfoStep {...stepProps} />;
      case 2:
        return <AddressStep {...stepProps} />;
      case 3:
        return <ContactStep {...stepProps} />;
      case 4:
        return <SignatoryStep {...stepProps} />;
      case 5:
        return <BankDetailsStep {...stepProps} />;
      case 6:
        return <DocumentsStep {...stepProps} />;
      case 7:
        return <ReviewStep {...stepProps} data={formData} />;
      default:
        return null;
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center p-4" 
         style={{
           background: 'linear-gradient(to right top, #0c0a1a, #1f1b3d, #3b2c64, #5a3e8e, #7b51b9)'
         }}>
      
      {/* Glass Container */}
      <div className="w-full max-w-4xl rounded-3xl overflow-hidden"
           style={{
             backgroundColor: 'rgba(255, 255, 255, 0.1)',
             backdropFilter: 'blur(12px)',
             border: '1px solid rgba(255, 255, 255, 0.2)',
             boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
           }}>
        
        {/* Header */}
        <div className="p-8 text-center border-b border-white/10">
          <h1 className="text-3xl font-bold text-white mb-2">KYC Verification</h1>
          <p className="text-gray-300">Complete your verification to start accepting payments</p>
          
          {/* Progress */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-300 mb-2">
              <span>Step {currentStep} of {STEPS.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
          
          {/* Step Indicators */}
          <div className="flex justify-center mt-6 space-x-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              
              return (
                <div 
                  key={step.id} 
                  className={`flex flex-col items-center space-y-1 ${
                    isActive ? 'text-purple-400' : isCompleted ? 'text-green-400' : 'text-gray-500'
                  }`}
                >
                  <div className={`p-2 rounded-full border ${
                    isActive ? 'border-purple-400 bg-purple-400/20' : 
                    isCompleted ? 'border-green-400 bg-green-400/20' : 
                    'border-gray-500 bg-gray-500/20'
                  }`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs text-center hidden sm:block">{step.title}</span>
                </div>
              );
            })}
          </div>
        </div>
        
        {/* Content */}
        <div className="p-8">
          {renderStep()}
        </div>
      </div>
    </div>
  );
}