import ApiKeyManagement from "@/components/ApiKeyManagement";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Code, AlertTriangle } from "lucide-react";

export default function ApiKeys() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground" data-testid="api-keys-title">
          API Keys
        </h1>
        <p className="text-muted-foreground">
          Generate and manage API keys for your payment integration
        </p>
      </div>

      {/* Security Notice */}
      <Card className="border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/20">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-yellow-800 dark:text-yellow-200">
                Security Best Practices
              </h4>
              <ul className="text-sm text-yellow-700 dark:text-yellow-300 mt-1 space-y-1">
                <li>• Never share your API keys publicly or commit them to version control</li>
                <li>• Use production keys only in production environments</li>
                <li>• Rotate your keys regularly and revoke unused ones</li>
                <li>• Monitor API key usage through the dashboard</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Documentation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ApiKeyManagement />
        </div>
        
        <div className="space-y-6">
          {/* Quick Start */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Code className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Quick Start</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-medium mb-1">1. Generate API Key</p>
                  <p className="text-muted-foreground">Create a new API key for your environment</p>
                </div>
                <div>
                  <p className="font-medium mb-1">2. Make API Call</p>
                  <p className="text-muted-foreground">Use the key in Authorization header</p>
                </div>
                <div>
                  <p className="font-medium mb-1">3. Process Payments</p>
                  <p className="text-muted-foreground">Start accepting payments instantly</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Endpoints */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Shield className="h-5 w-5 text-green-600" />
                <h3 className="font-semibold">API Endpoints</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    POST /api/v1/payments
                  </code>
                  <p className="text-muted-foreground mt-1">Create payment</p>
                </div>
                <div>
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    GET /api/v1/payments/:id
                  </code>
                  <p className="text-muted-foreground mt-1">Get payment status</p>
                </div>
                <div>
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    POST /api/v1/refunds
                  </code>
                  <p className="text-muted-foreground mt-1">Process refund</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rate Limits */}
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Rate Limits</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Production Keys</span>
                  <span className="text-muted-foreground">1000/min</span>
                </div>
                <div className="flex justify-between">
                  <span>Sandbox Keys</span>
                  <span className="text-muted-foreground">100/min</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
