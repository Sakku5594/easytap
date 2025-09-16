import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CreditCard, Shield, Zap, BarChart3, Server, Key, LogIn } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Landing() {
  const [showLogin, setShowLogin] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: z.infer<typeof loginSchema>) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Login successful!",
        description: `Welcome ${data.user.firstName} ${data.user.lastName}`,
      });
      // Redirect to dashboard (root path when authenticated)
      window.location.href = "/";
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    },
  });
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
            Integrate multiple premium payment gateways through a single API. 
            All major providers unified behind one seamless interface.
          </p>
          
          {!showLogin ? (
            <div className="space-y-4">
              <Button 
                size="lg" 
                className="text-lg px-8 py-3 mr-4"
                onClick={() => setShowLogin(true)}
                data-testid="demo-login-button"
              >
                <LogIn className="mr-2 h-5 w-5" />
                Demo Login
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="text-lg px-8 py-3"
                onClick={() => window.location.href = '/api/login'}
                data-testid="oauth-login-button"
              >
                Continue with Replit Auth
              </Button>
              <div className="text-sm text-muted-foreground mt-4">
                <p><strong>Demo Credentials:</strong></p>
                <p>User: userdemo / userdemo</p>
                <p>Admin: admindemo / admindemo</p>
              </div>
            </div>
          ) : (
            <Card className="max-w-md mx-auto">
              <CardHeader>
                <CardTitle className="flex items-center justify-center">
                  <LogIn className="mr-2 h-5 w-5" />
                  Demo Login
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((data) => loginMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter username (userdemo or admindemo)" 
                              {...field} 
                              data-testid="username-input"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder="Enter password" 
                              {...field} 
                              data-testid="password-input"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex space-x-2">
                      <Button 
                        type="submit" 
                        className="flex-1" 
                        disabled={loginMutation.isPending}
                        data-testid="login-submit-button"
                      >
                        {loginMutation.isPending ? "Logging in..." : "Login"}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setShowLogin(false)}
                        data-testid="cancel-login-button"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </Form>
                <div className="mt-4 text-center">
                  <Button 
                    variant="link" 
                    onClick={() => window.location.href = '/api/login'}
                    data-testid="oauth-link"
                  >
                    or continue with Replit Auth
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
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
                Access multiple premium payment gateways through a single unified integration.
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
          {!showLogin ? (
            <div className="space-x-4">
              <Button 
                size="lg"
                onClick={() => setShowLogin(true)}
                data-testid="demo-integration-button"
              >
                Try Demo
              </Button>
              <Button 
                size="lg"
                variant="outline"
                onClick={() => window.location.href = '/api/login'}
                data-testid="get-started-button"
              >
                Start Integration
              </Button>
            </div>
          ) : (
            <Button 
              size="lg"
              variant="outline"
              onClick={() => setShowLogin(false)}
              data-testid="back-to-landing-button"
            >
              Back to Landing
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
