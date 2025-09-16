import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Building, Smartphone, Save, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const bankDetailsSchema = z.object({
  accountHolder: z.string().min(1, "Account holder name is required"),
  accountNumber: z.string().min(8, "Valid account number is required"),
  ifscCode: z.string().min(11, "Valid IFSC code is required"),
  bankName: z.string().min(1, "Bank name is required"),
});

const upiDetailsSchema = z.object({
  upiId: z.string().regex(/^[\w\.-]+@[\w\.-]+$/, "Please enter a valid UPI ID"),
});

export default function Settlement() {
  const { toast } = useToast();

  const bankDetailsForm = useForm<z.infer<typeof bankDetailsSchema>>({
    resolver: zodResolver(bankDetailsSchema),
    defaultValues: {
      accountHolder: "",
      accountNumber: "",
      ifscCode: "",
      bankName: "",
    },
  });

  const upiDetailsForm = useForm<z.infer<typeof upiDetailsSchema>>({
    resolver: zodResolver(upiDetailsSchema),
    defaultValues: {
      upiId: "",
    },
  });

  const addBankDetailsMutation = useMutation({
    mutationFn: async (data: z.infer<typeof bankDetailsSchema>) => {
      const response = await apiRequest("POST", "/api/settlement-details", {
        type: "bank",
        accountName: data.accountHolder,
        accountNumber: data.accountNumber,
        ifscCode: data.ifscCode,
        bankName: data.bankName,
      });
      return response.json();
    },
    onSuccess: () => {
      bankDetailsForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/settlement/accounts"] });
      toast({
        title: "Bank Details Added",
        description: "Your bank details have been submitted for admin approval.",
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

  const addUpiDetailsMutation = useMutation({
    mutationFn: async (data: z.infer<typeof upiDetailsSchema>) => {
      const response = await apiRequest("POST", "/api/settlement-details", {
        type: "upi",
        accountName: "UPI Account",
        upiId: data.upiId,
      });
      return response.json();
    },
    onSuccess: () => {
      upiDetailsForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/settlement/accounts"] });
      toast({
        title: "UPI Details Added", 
        description: "Your UPI details have been submitted for admin approval.",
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

  const onBankDetailsSubmit = (data: z.infer<typeof bankDetailsSchema>) => {
    addBankDetailsMutation.mutate(data);
  };

  const onUpiDetailsSubmit = (data: z.infer<typeof upiDetailsSchema>) => {
    addUpiDetailsMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center space-x-2" data-testid="settlement-title">
          <Building className="h-6 w-6" />
          <span>Settlement Accounts</span>
        </h1>
        <p className="text-muted-foreground">
          Add your bank details and UPI IDs for withdrawal settlements
        </p>
      </div>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          All settlement accounts require admin approval before they can be used for withdrawals. Please ensure your details are accurate.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bank Details Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building className="h-5 w-5" />
              <span>Add Bank Account</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...bankDetailsForm}>
              <form onSubmit={bankDetailsForm.handleSubmit(onBankDetailsSubmit)} className="space-y-4">
                <FormField
                  control={bankDetailsForm.control}
                  name="accountHolder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Holder Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter account holder name" 
                          {...field} 
                          data-testid="bank-account-holder-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={bankDetailsForm.control}
                  name="bankName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bank Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter bank name" 
                          {...field} 
                          data-testid="bank-name-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={bankDetailsForm.control}
                  name="accountNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Number</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter account number" 
                          {...field} 
                          data-testid="bank-account-number-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={bankDetailsForm.control}
                  name="ifscCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>IFSC Code</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter IFSC code" 
                          {...field} 
                          data-testid="bank-ifsc-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={addBankDetailsMutation.isPending}
                  data-testid="add-bank-details-button"
                  className="w-full"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {addBankDetailsMutation.isPending ? "Adding..." : "Add Bank Account"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* UPI Details Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Smartphone className="h-5 w-5" />
              <span>Add UPI ID</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...upiDetailsForm}>
              <form onSubmit={upiDetailsForm.handleSubmit(onUpiDetailsSubmit)} className="space-y-4">
                <FormField
                  control={upiDetailsForm.control}
                  name="upiId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>UPI ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="yourname@paytm (example)" 
                          {...field} 
                          data-testid="upi-id-input"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={addUpiDetailsMutation.isPending}
                  data-testid="add-upi-details-button"
                  className="w-full"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {addUpiDetailsMutation.isPending ? "Adding..." : "Add UPI ID"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}