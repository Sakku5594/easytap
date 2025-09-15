import WithdrawalRequests from "@/components/WithdrawalRequests";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Clock, CheckCircle } from "lucide-react";

export default function Withdrawals() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="withdrawals-title">
          Withdrawals
        </h1>
        <p className="text-muted-foreground">
          Request withdrawals and track their status
        </p>
      </div>

      {/* Process Information */}
      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
        <CardContent className="p-6">
          <div className="flex items-start space-x-3">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                Withdrawal Process
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-800 dark:text-blue-200">1. Request</p>
                    <p className="text-blue-700 dark:text-blue-300">Submit withdrawal request with bank details</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <div>
                    <p className="font-medium text-blue-800 dark:text-blue-200">2. Review</p>
                    <p className="text-blue-700 dark:text-blue-300">Admin reviews and approves request</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <div>
                    <p className="font-medium text-blue-800 dark:text-blue-200">3. Transfer</p>
                    <p className="text-blue-700 dark:text-blue-300">Funds transferred to your account</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>Processing Time:</strong> Withdrawals typically take 1-3 business days to process. 
                  You'll receive email notifications at each stage of the process.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Withdrawal Requests Component */}
      <WithdrawalRequests />

      {/* Additional Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Withdrawal Limits</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Minimum Amount</span>
                <span className="font-medium">₹100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Maximum Amount</span>
                <span className="font-medium">₹5,00,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Daily Limit</span>
                <span className="font-medium">₹10,00,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Processing Fee</span>
                <span className="font-medium text-green-600">Free</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-4">Supported Banks</h3>
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">• All major Indian banks</p>
              <p className="text-muted-foreground">• NEFT/RTGS transfers</p>
              <p className="text-muted-foreground">• UPI-enabled accounts</p>
              <p className="text-muted-foreground">• IFSC code required</p>
            </div>
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">
                Ensure your bank account details are accurate to avoid delays in processing.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
