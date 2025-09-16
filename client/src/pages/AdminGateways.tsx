import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Settings, Activity, AlertCircle, CheckCircle, Edit, Trash2, Eye, EyeOff, Power, PowerOff } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";

const createGatewaySchema = z.object({
  name: z.string().min(1, "Gateway name is required"),
  type: z.enum(["gateway-a", "gateway-b", "gateway-c"]),
  companyName: z.string().min(1, "Company name is required"),
  apiUrl: z.string().url("Valid API URL is required"),
  credentials: z.object({
    clientId: z.string().min(1, "Client ID is required"),
    clientSecret: z.string().min(1, "Client Secret is required"),
    merchantId: z.string().optional(),
    apiKey: z.string().optional(),
    secretKey: z.string().optional(),
  }),
  isTestMode: z.boolean().optional(),
});

interface Gateway {
  id: string;
  name: string;
  type: string;
  companyName: string;
  apiUrl: string;
  status: string;
  priority: number;
  isTestMode: boolean;
  credentials?: {
    clientId: string;
    clientSecret: string;
    merchantId?: string;
    apiKey?: string;
    secretKey?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export default function AdminGateways() {
  const [showNewGatewayDialog, setShowNewGatewayDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingGateway, setEditingGateway] = useState<Gateway | null>(null);
  const [showCredentials, setShowCredentials] = useState<Record<string, boolean>>({});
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

  const { data: gateways, isLoading } = useQuery<Gateway[]>({
    queryKey: ["/api/admin/gateways"],
    enabled: isAuthenticated && user?.role === 'admin',
    retry: false,
  });

  const form = useForm<z.infer<typeof createGatewaySchema>>({
    resolver: zodResolver(createGatewaySchema),
    defaultValues: {
      name: "",
      type: "gateway-a",
      companyName: "",
      apiUrl: "",
      credentials: {
        clientId: "",
        clientSecret: "",
        merchantId: "",
        apiKey: "",
        secretKey: "",
      },
      isTestMode: false,
    },
  });

  const createGatewayMutation = useMutation({
    mutationFn: async (data: z.infer<typeof createGatewaySchema>) => {
      const response = await apiRequest("POST", "/api/admin/gateways", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/gateways"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      form.reset();
      setShowNewGatewayDialog(false);
      toast({
        title: "Gateway Added",
        description: "New gateway has been configured successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateGatewayMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Gateway> }) => {
      const response = await apiRequest("PATCH", `/api/admin/gateways/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/gateways"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setShowEditDialog(false);
      setEditingGateway(null);
      toast({
        title: "Gateway Updated",
        description: "Gateway has been updated successfully.",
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

  const deleteGatewayMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/gateways/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/gateways"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({
        title: "Gateway Deleted",
        description: "Gateway has been removed successfully.",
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

  const toggleGatewayStatus = (gateway: Gateway) => {
    const newStatus = gateway.status === 'active' ? 'inactive' : 'active';
    updateGatewayMutation.mutate({
      id: gateway.id,
      updates: { status: newStatus }
    });
  };

  const handleEditGateway = (gateway: Gateway) => {
    setEditingGateway(gateway);
    setShowEditDialog(true);
  };

  const handleDeleteGateway = (gatewayId: string) => {
    if (confirm('Are you sure you want to delete this gateway? This action cannot be undone.')) {
      deleteGatewayMutation.mutate(gatewayId);
    }
  };

  const toggleCredentialsVisibility = (gatewayId: string) => {
    setShowCredentials(prev => ({
      ...prev,
      [gatewayId]: !prev[gatewayId]
    }));
  };

  const maskCredential = (credential: string, show: boolean) => {
    if (!credential) return 'Not set';
    if (show) return credential;
    return '*'.repeat(Math.min(credential.length, 20));
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      active: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      inactive: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
      maintenance: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
    };

    const icons = {
      active: CheckCircle,
      inactive: AlertCircle,
      maintenance: Activity,
    };

    const Icon = icons[status as keyof typeof icons] || AlertCircle;

    return (
      <Badge className={variants[status as keyof typeof variants]}>
        <Icon className="h-3 w-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getTypeColor = (type: string) => {
    const colors = {
      "gateway-a": "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
      "gateway-b": "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      "gateway-c": "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400",
      // Legacy support for existing gateways
      payu: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
      cashfree: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      axis: "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400",
    };
    return colors[type as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const onSubmit = (values: z.infer<typeof createGatewaySchema>) => {
    createGatewayMutation.mutate(values);
  };

  if (authLoading || isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Admin Access Required</h2>
          <p className="text-muted-foreground">
            You need admin privileges to access gateway management.
          </p>
        </div>
      </div>
    );
  }

  const totalGateways = gateways?.length || 0;
  const activeGateways = gateways?.filter(g => g.status === 'active').length || 0;
  const testGateways = gateways?.filter(g => g.isTestMode).length || 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground" data-testid="admin-gateways-title">
            Gateway Management
          </h1>
          <p className="text-muted-foreground">
            Configure and manage payment gateways for your platform
          </p>
        </div>
        <Dialog open={showNewGatewayDialog} onOpenChange={setShowNewGatewayDialog}>
          <DialogTrigger asChild>
            <Button data-testid="add-gateway-button">
              <Plus className="h-4 w-4 mr-2" />
              Add Gateway
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Gateway</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-96 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gateway Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., PayU Production #1" {...field} data-testid="gateway-name-input" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gateway Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="gateway-type-select">
                              <SelectValue placeholder="Select gateway type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gateway-a">Gateway A</SelectItem>
                            <SelectItem value="gateway-b">Gateway B</SelectItem>
                            <SelectItem value="gateway-c">Gateway C</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Company A" {...field} data-testid="company-name-input" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="apiUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>API URL</FormLabel>
                        <FormControl>
                          <Input placeholder="https://api.gateway.com" {...field} data-testid="api-url-input" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium">Credentials</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="credentials.clientId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client ID</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="client-id-input" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="credentials.clientSecret"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client Secret</FormLabel>
                          <FormControl>
                            <Input type="password" {...field} data-testid="client-secret-input" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="credentials.merchantId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Merchant ID (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="merchant-id-input" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="credentials.apiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>API Key (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="api-key-input" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="isTestMode"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Test Mode</FormLabel>
                        <p className="text-sm text-muted-foreground">
                          Enable test mode for sandbox environment
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="test-mode-switch"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex space-x-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowNewGatewayDialog(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={createGatewayMutation.isPending}
                    data-testid="submit-gateway"
                  >
                    {createGatewayMutation.isPending ? "Adding..." : "Add Gateway"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Gateways</p>
                <p className="text-2xl font-bold" data-testid="total-gateways-count">
                  {totalGateways}
                </p>
              </div>
              <Settings className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Gateways</p>
                <p className="text-2xl font-bold text-green-600" data-testid="active-gateways-count">
                  {activeGateways}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Test Gateways</p>
                <p className="text-2xl font-bold text-yellow-600" data-testid="test-gateways-count">
                  {testGateways}
                </p>
              </div>
              <Activity className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gateways List */}
      <Card>
        <CardHeader>
          <CardTitle>Configured Gateways</CardTitle>
        </CardHeader>
        <CardContent>
          {gateways && gateways.length > 0 ? (
            <div className="space-y-6">
              {gateways.map((gateway) => (
                <Card key={gateway.id} className="border-2" data-testid={`gateway-${gateway.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-foreground">{gateway.name}</h3>
                          <Badge className={getTypeColor(gateway.type)}>
                            {gateway.type.includes('gateway-') 
                              ? gateway.type.replace('gateway-', 'Gateway ').toUpperCase()
                              : gateway.type.toUpperCase()}
                          </Badge>
                          {gateway.isTestMode && (
                            <Badge variant="outline">Test Mode</Badge>
                          )}
                          {getStatusBadge(gateway.status)}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground mb-4">
                          <div><strong>Company:</strong> {gateway.companyName}</div>
                          <div><strong>Priority:</strong> {gateway.priority}</div>
                          <div className="md:col-span-2"><strong>API URL:</strong> {gateway.apiUrl}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleGatewayStatus(gateway)}
                          data-testid={`toggle-status-${gateway.id}`}
                        >
                          {gateway.status === 'active' ? (
                            <><PowerOff className="h-4 w-4 mr-1" />Deactivate</>
                          ) : (
                            <><Power className="h-4 w-4 mr-1" />Activate</>
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleEditGateway(gateway)}
                          data-testid={`edit-gateway-${gateway.id}`}
                        >
                          <Edit className="h-4 w-4 mr-1" />Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteGateway(gateway.id)}
                          data-testid={`delete-gateway-${gateway.id}`}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />Delete
                        </Button>
                      </div>
                    </div>
                    
                    {/* Credentials Section */}
                    <div className="border-t pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-sm">Gateway Credentials</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleCredentialsVisibility(gateway.id)}
                          data-testid={`toggle-credentials-${gateway.id}`}
                        >
                          {showCredentials[gateway.id] ? (
                            <><EyeOff className="h-4 w-4 mr-1" />Hide</>
                          ) : (
                            <><Eye className="h-4 w-4 mr-1" />Show</>
                          )}
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="font-medium mb-1">Client ID</div>
                          <code className="text-muted-foreground">
                            {gateway.credentials?.clientId ? maskCredential(gateway.credentials.clientId, showCredentials[gateway.id] || false) : 'Not configured'}
                          </code>
                        </div>
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="font-medium mb-1">Client Secret</div>
                          <code className="text-muted-foreground">
                            {gateway.credentials?.clientSecret ? maskCredential(gateway.credentials.clientSecret, showCredentials[gateway.id] || false) : 'Not configured'}
                          </code>
                        </div>
                        {gateway.credentials?.merchantId && (
                          <div className="bg-muted/50 p-2 rounded">
                            <div className="font-medium mb-1">Merchant ID</div>
                            <code className="text-muted-foreground">
                              {maskCredential(gateway.credentials.merchantId, showCredentials[gateway.id] || false)}
                            </code>
                          </div>
                        )}
                        {gateway.credentials?.apiKey && (
                          <div className="bg-muted/50 p-2 rounded">
                            <div className="font-medium mb-1">API Key</div>
                            <code className="text-muted-foreground">
                              {maskCredential(gateway.credentials.apiKey, showCredentials[gateway.id] || false)}
                            </code>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No gateways configured</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add your first payment gateway to start processing payments
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
