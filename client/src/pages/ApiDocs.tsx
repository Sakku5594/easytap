import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Code, 
  Copy, 
  KeyRound, 
  CreditCard, 
  RefreshCw, 
  Download, 
  Building,
  AlertTriangle,
  CheckCircle,
  BookOpen
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface EndpointProps {
  method: string;
  endpoint: string;
  description: string;
  auth?: string;
  requestBody?: any;
  responseExample?: any;
  headers?: Record<string, string>;
}

function EndpointCard({ method, endpoint, description, auth, requestBody, responseExample, headers }: EndpointProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ 
      title: "Copied!", 
      description: "Code snippet copied to clipboard" 
    });
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'POST': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'PATCH': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'DELETE': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Badge className={getMethodColor(method)}>{method}</Badge>
            <code className="font-mono text-sm bg-muted px-2 py-1 rounded">{endpoint}</code>
          </div>
          {auth && (
            <Badge variant="outline" className="flex items-center space-x-1">
              <KeyRound className="h-3 w-3" />
              <span>{auth}</span>
            </Badge>
          )}
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="request">Request</TabsTrigger>
            <TabsTrigger value="response">Response</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="mt-4">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{description}</p>
              {headers && (
                <div>
                  <h4 className="font-semibold mb-2">Required Headers:</h4>
                  <div className="space-y-1">
                    {Object.entries(headers).map(([key, value]) => (
                      <div key={key} className="flex items-center space-x-2 text-sm">
                        <code className="bg-muted px-1 py-0.5 rounded text-xs">{key}</code>
                        <span className="text-muted-foreground">:</span>
                        <span>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="request" className="mt-4">
            {requestBody ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Request Body</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(JSON.stringify(requestBody, null, 2))}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{JSON.stringify(requestBody, null, 2)}</code>
                </pre>
              </div>
            ) : (
              <p className="text-muted-foreground">No request body required.</p>
            )}
          </TabsContent>
          
          <TabsContent value="response" className="mt-4">
            {responseExample ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Response Example</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(JSON.stringify(responseExample, null, 2))}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{JSON.stringify(responseExample, null, 2)}</code>
                </pre>
              </div>
            ) : (
              <p className="text-muted-foreground">Response example not available.</p>
            )}
          </TabsContent>
          
          <TabsContent value="examples" className="mt-4">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold">cURL Example</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(generateCurlExample(method, endpoint, requestBody, headers))}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{generateCurlExample(method, endpoint, requestBody, headers)}</code>
                </pre>
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold">JavaScript Example</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(generateJsExample(method, endpoint, requestBody, headers))}
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{generateJsExample(method, endpoint, requestBody, headers)}</code>
                </pre>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function generateCurlExample(method: string, endpoint: string, requestBody?: any, headers?: Record<string, string>) {
  const baseUrl = window.location.origin;
  let curl = `curl -X ${method} "${baseUrl}${endpoint}"`;
  
  if (headers) {
    Object.entries(headers).forEach(([key, value]) => {
      curl += ` \\\n  -H "${key}: ${value}"`;
    });
  }
  
  if (requestBody && method !== 'GET') {
    curl += ` \\\n  -H "Content-Type: application/json"`;
    curl += ` \\\n  -d '${JSON.stringify(requestBody)}'`;
  }
  
  return curl;
}

function generateJsExample(method: string, endpoint: string, requestBody?: any, headers?: Record<string, string>) {
  const baseUrl = window.location.origin;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    ...(requestBody && method !== 'GET' && { body: JSON.stringify(requestBody) })
  };

  return `const response = await fetch('${baseUrl}${endpoint}', ${JSON.stringify(options, null, 2)});
const data = await response.json();
console.log(data);`;
}

export default function ApiDocs() {
  const [activeSection, setActiveSection] = useState("overview");

  const paymentEndpoints: EndpointProps[] = [
    {
      method: "POST",
      endpoint: "/api/v1/payments",
      description: "Create a new payment request and initiate the payment process",
      auth: "API Key Required",
      headers: { "Authorization": "Bearer YOUR_API_KEY" },
      requestBody: {
        amount: 1000.00,
        currency: "INR",
        orderId: "order_12345",
        customerInfo: {
          email: "customer@example.com",
          phone: "+91 9876543210",
          name: "John Doe"
        },
        returnUrl: "https://yoursite.com/success",
        notifyUrl: "https://yoursite.com/webhook",
        metadata: {
          custom_field: "custom_value"
        },
        gatewayType: "gateway-a"
      },
      responseExample: {
        success: true,
        data: {
          transactionId: "txn_abc123",
          paymentUrl: "https://gateway.com/pay/abc123",
          status: "pending"
        }
      }
    },
    {
      method: "GET",
      endpoint: "/api/v1/payments/{transactionId}",
      description: "Get the current status of a payment transaction",
      auth: "API Key Required",
      headers: { "Authorization": "Bearer YOUR_API_KEY" },
      responseExample: {
        success: true,
        data: {
          transactionId: "txn_abc123",
          status: "success",
          amount: "1000.00",
          currency: "INR",
          createdAt: "2024-01-15T10:30:00Z",
          updatedAt: "2024-01-15T10:32:00Z"
        }
      }
    },
    {
      method: "POST",
      endpoint: "/api/v1/refunds",
      description: "Process a refund for a completed payment transaction",
      auth: "API Key Required",
      headers: { "Authorization": "Bearer YOUR_API_KEY" },
      requestBody: {
        transactionId: "txn_abc123",
        amount: 500.00
      },
      responseExample: {
        success: true,
        data: {
          refundId: "rfnd_xyz789",
          status: "processing",
          amount: "500.00",
          transactionId: "txn_abc123"
        }
      }
    }
  ];

  return (
    <div className="space-y-6" data-testid="api-docs-page">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center">
          <BookOpen className="mr-3 h-8 w-8" />
          API Documentation
        </h1>
        <p className="text-muted-foreground mt-2">
          Complete guide to integrate PayFlow's payment processing APIs into your application
        </p>
      </div>

      {/* Quick Start Alert */}
      <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20">
        <CheckCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertDescription className="text-blue-800 dark:text-blue-200">
          <strong>Quick Start:</strong> Generate your API keys from the 
          <a href="/api-keys" className="underline mx-1">API Keys section</a> 
          to start integrating immediately.
        </AlertDescription>
      </Alert>

      <Tabs value={activeSection} onValueChange={setActiveSection} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="authentication">Authentication</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Welcome to PayFlow API</CardTitle>
              <CardDescription>
                PayFlow is a unified payment gateway aggregator that provides a single API interface 
                for integrating multiple premium payment gateways.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <CreditCard className="h-8 w-8 text-blue-600 mb-2" />
                  <h3 className="font-semibold">Multiple Gateways</h3>
                  <p className="text-sm text-muted-foreground">
                    Access PayU, Cashfree, Axis and more through one API
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <KeyRound className="h-8 w-8 text-green-600 mb-2" />
                  <h3 className="font-semibold">Secure Authentication</h3>
                  <p className="text-sm text-muted-foreground">
                    API keys with production and sandbox environments
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <RefreshCw className="h-8 w-8 text-purple-600 mb-2" />
                  <h3 className="font-semibold">Real-time Status</h3>
                  <p className="text-sm text-muted-foreground">
                    Get instant payment status updates and webhooks
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="font-semibold mb-2">Base URL</h3>
                <code className="bg-muted p-2 rounded block">
                  {window.location.origin}/api/v1
                </code>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">Rate Limits</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Payments: 100 requests per minute</li>
                  <li>• Transaction Status: 200 requests per minute</li>
                  <li>• Refunds: 50 requests per minute</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="authentication" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <KeyRound className="mr-2 h-5 w-5" />
                API Authentication
              </CardTitle>
              <CardDescription>
                PayFlow uses API keys to authenticate requests. Include your API key in the Authorization header.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert className="border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/20">
                <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                  <strong>Security:</strong> Never expose your API keys in client-side code. 
                  Always make API calls from your backend server.
                </AlertDescription>
              </Alert>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">API Key Formats</h3>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">Production</Badge>
                      <code className="text-sm bg-muted px-2 py-1 rounded">sk_live_...</code>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">Sandbox</Badge>
                      <code className="text-sm bg-muted px-2 py-1 rounded">sk_test_...</code>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-2">Authentication Header</h3>
                  <pre className="bg-muted p-4 rounded-lg text-sm">
                    <code>Authorization: Bearer YOUR_API_KEY</code>
                  </pre>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-2">Example Request</h3>
                  <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                    <code>{`curl -X POST "${window.location.origin}/api/v1/payments" \\
  -H "Authorization: Bearer sk_live_your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 1000.00,
    "currency": "INR",
    "customerInfo": {
      "email": "customer@example.com"
    }
  }'`}</code>
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center">
              <CreditCard className="mr-2 h-6 w-6" />
              Payment Endpoints
            </h2>
            <p className="text-muted-foreground mb-6">
              Create payments, check status, and process refunds through our unified API.
            </p>
          </div>
          
          {paymentEndpoints.map((endpoint, index) => (
            <EndpointCard key={index} {...endpoint} />
          ))}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center">
              <RefreshCw className="mr-2 h-6 w-6" />
              Transaction Management
            </h2>
            <p className="text-muted-foreground mb-6">
              Manage and monitor your transactions through the web dashboard.
            </p>
          </div>
          
          <EndpointCard
            method="GET"
            endpoint="/api/transactions"
            description="Get your transaction history with optional filtering and pagination"
            auth="Session Required"
            headers={{ "Cookie": "session=your_session_token" }}
            responseExample={{
              success: true,
              data: [
                {
                  id: "txn_abc123",
                  amount: "1000.00",
                  currency: "INR",
                  status: "success",
                  gatewayType: "gateway-a",
                  createdAt: "2024-01-15T10:30:00Z"
                }
              ],
              pagination: {
                total: 150,
                page: 1,
                limit: 50
              }
            }}
          />
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <RefreshCw className="mr-2 h-5 w-5" />
                Webhook Notifications
              </CardTitle>
              <CardDescription>
                Receive real-time notifications about payment status changes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Webhook Events</h3>
                <ul className="text-sm space-y-1">
                  <li>• <code>payment.success</code> - Payment completed successfully</li>
                  <li>• <code>payment.failed</code> - Payment failed</li>
                  <li>• <code>payment.pending</code> - Payment is processing</li>
                  <li>• <code>refund.processed</code> - Refund completed</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2">Webhook Payload Example</h3>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                  <code>{JSON.stringify({
                    event: "payment.success",
                    transactionId: "txn_abc123",
                    orderId: "order_12345",
                    amount: "1000.00",
                    currency: "INR",
                    status: "success",
                    gatewayTransactionId: "gw_xyz789",
                    timestamp: "2024-01-15T10:32:00Z"
                  }, null, 2)}</code>
                </pre>
              </div>
              
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Configure your webhook URL in the payment request's <code>notifyUrl</code> field.
                  Always verify webhook signatures for security.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}