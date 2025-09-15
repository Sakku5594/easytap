import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Shield, Zap, BarChart3, Server, Key } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/20">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mr-4">
              <CreditCard className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">PayFlow</h1>
          </div>
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6">
            Unified Payment Gateway
            <span className="block text-primary">Aggregator Platform</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Integrate multiple payment gateways through a single API. 
            PayU, Cashfree, Axis Bank and more - all behind one unified interface.
          </p>
          <Button 
            size="lg" 
            className="text-lg px-8 py-3"
            onClick={() => window.location.href = '/api/login'}
            data-testid="login-button"
          >
            Get Started
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Server className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle>Multiple Gateways</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Access 43+ payment gateways including PayU, Cashfree, and Axis Bank through a single integration.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Shield className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <CardTitle>Secure & Reliable</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Enterprise-grade security with encrypted API keys, role-based access control, and comprehensive audit logs.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Zap className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <CardTitle>Smart Routing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Automatic gateway selection based on availability, success rates, and load balancing algorithms.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <CardTitle>Real-time Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Comprehensive dashboard with transaction analytics, success rates, and commission tracking.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Key className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <CardTitle>Easy Integration</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Simple REST APIs with comprehensive documentation. Generate API keys and start processing payments in minutes.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <CreditCard className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <CardTitle>Commission Management</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Transparent commission structure with automated calculations and real-time wallet updates.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* API Example */}
        <Card className="mb-16">
          <CardHeader>
            <CardTitle className="text-center">Simple API Integration</CardTitle>
            <p className="text-center text-muted-foreground">
              Process payments with just a few lines of code
            </p>
          </CardHeader>
          <CardContent>
            <div className="bg-muted p-6 rounded-lg">
              <pre className="text-sm text-foreground overflow-x-auto">
{`curl -X POST https://api.payflow.com/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 1000,
    "currency": "INR",
    "customerInfo": {
      "email": "customer@example.com",
      "phone": "9999999999"
    },
    "returnUrl": "https://yoursite.com/success"
  }'`}
              </pre>
            </div>
          </CardContent>
        </Card>

        {/* Call to Action */}
        <div className="text-center">
          <h3 className="text-2xl font-bold text-foreground mb-4">
            Ready to streamline your payments?
          </h3>
          <p className="text-muted-foreground mb-6">
            Join thousands of businesses using PayFlow for their payment processing needs.
          </p>
          <Button 
            size="lg"
            onClick={() => window.location.href = '/api/login'}
            data-testid="get-started-button"
          >
            Start Integration
          </Button>
        </div>
      </div>
    </div>
  );
}
