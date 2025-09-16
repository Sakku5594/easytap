import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { CreditCard, Shield, Fingerprint, Lock, ArrowRight, CheckCircle, User, Eye, EyeOff } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LoginPageProps {
  onShowSignup: () => void;
  onShowForgotPassword: () => void;
}

const loginSchema = z.object({
  username: z.string().min(1, "Username or mobile number is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage({ onShowSignup, onShowForgotPassword }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormData) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Login successful!",
        description: `Welcome ${data.user.firstName} ${data.user.lastName}`,
      });
      // Redirect to dashboard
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

  const onSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" 
         style={{
           background: 'linear-gradient(135deg, #0d7377 0%, #14a085 25%, #2dd4bf 50%, #5eead4 75%, #a7f3d0 100%)'
         }}>
      
      {/* Glass Container */}
      <div className="flex w-full max-w-6xl min-h-[600px] rounded-3xl overflow-hidden"
           style={{
             backgroundColor: 'rgba(255, 255, 255, 0.1)',
             backdropFilter: 'blur(12px)',
             border: '1px solid rgba(255, 255, 255, 0.2)',
             boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
           }}>
        
        {/* Left Panel */}
        <div className="flex-1 p-8 lg:p-12 text-white flex flex-col justify-between"
             style={{
               backgroundColor: 'rgba(0, 0, 0, 0.1)',
               borderRight: '1px solid rgba(255, 255, 255, 0.1)'
             }}>
          
          {/* Logo and Welcome Section */}
          <div>
            <div className="flex items-center gap-3 text-xl lg:text-2xl font-semibold mb-8 lg:mb-12">
              <CreditCard className="h-6 w-6 lg:h-8 lg:w-8 text-teal-300" />
              <span>EaseTap</span>
            </div>
            
            <div className="mb-8">
              <h1 className="text-3xl lg:text-5xl font-bold mb-2">Welcome Back</h1>
              <p className="text-base lg:text-lg text-gray-300 mb-6 lg:mb-8">Access your secure account with confidence</p>
              
              {/* Features */}
              <div className="space-y-3 lg:space-y-4">
                <div className="flex items-center gap-3 lg:gap-4 p-3 lg:p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Shield className="h-5 w-5 lg:h-6 lg:w-6 text-teal-300" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm lg:text-base">Bank-Grade Security</h3>
                    <p className="text-xs lg:text-sm text-gray-300">256-bit SSL encryption</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 lg:gap-4 p-3 lg:p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Fingerprint className="h-5 w-5 lg:h-6 lg:w-6 text-teal-300" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm lg:text-base">Two-Factor Auth</h3>
                    <p className="text-xs lg:text-sm text-gray-300">Extra layer of protection</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 lg:gap-4 p-3 lg:p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Lock className="h-5 w-5 lg:h-6 lg:w-6 text-teal-300" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm lg:text-base">Privacy Protected</h3>
                    <p className="text-xs lg:text-sm text-gray-300">Your data is safe with us</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Certifications */}
          <div className="flex gap-4 lg:gap-8 text-xs lg:text-sm text-green-300">
            <span className="flex items-center gap-2">
              <CheckCircle className="h-3 w-3 lg:h-4 lg:w-4 text-green-400" />
              ISO Certified
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-3 w-3 lg:h-4 lg:w-4 text-green-400" />
              SSL Compliant
            </span>
          </div>
        </div>
        
        {/* Right Panel - Login Options */}
        <div className="flex-1 p-8 lg:p-16 flex flex-col justify-center bg-transparent">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">Sign In</h2>
          <p className="text-gray-700 mb-6 lg:mb-8">Enter your credentials to access your account</p>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 lg:space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-900 mb-2">
                Username or Mobile Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-600" />
                </div>
                <input
                  {...form.register("username")}
                  type="text"
                  id="username"
                  placeholder="Enter username or mobile number"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:border-teal-400 focus:ring-3 focus:ring-teal-400/30 transition-all"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  }}
                  data-testid="email-input"
                />
              </div>
              {form.formState.errors.username && (
                <p className="mt-1 text-sm text-red-600">{form.formState.errors.username.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-900 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-600" />
                </div>
                <input
                  {...form.register("password")}
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:border-teal-400 focus:ring-3 focus:ring-teal-400/30 transition-all"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  }}
                  data-testid="password-input"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-600 hover:text-gray-900" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-600 hover:text-gray-900" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="mt-1 text-sm text-red-600">{form.formState.errors.password.message}</p>
              )}
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-lg text-white font-semibold hover:transform hover:-translate-y-0.5 transition-all duration-200"
              style={{
                background: 'linear-gradient(135deg, #14a085, #2dd4bf)',
                boxShadow: '0 10px 15px -3px rgba(20, 160, 133, 0.3), 0 4px 6px -2px rgba(20, 160, 133, 0.2)'
              }}
              data-testid="login-submit-button"
            >
              {loginMutation.isPending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Shield className="h-5 w-5" />
                  Sign In
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>

          {/* Additional Options */}
          <div className="text-center mt-6">
            <p className="text-xs text-gray-700 mb-4">
              By signing in, you agree to our secure authentication practices
            </p>
            
            {/* Alternative Actions */}
            <div className="flex justify-center space-x-6 text-sm">
              <button
                onClick={onShowForgotPassword}
                className="text-teal-400 hover:text-teal-300 hover:underline"
                data-testid="forgot-password-link"
              >
                Need Help?
              </button>
              <button
                onClick={onShowSignup}
                className="text-teal-400 hover:text-teal-300 hover:underline"
                data-testid="create-account-link"
              >
                New User?
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}