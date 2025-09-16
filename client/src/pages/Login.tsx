import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, CreditCard, Shield, Fingerprint, Lock, ArrowRight, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const loginSchema = z.object({
  mobile: z.string().min(10, "Mobile number must be 10 digits").max(10, "Mobile number must be 10 digits"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface LoginPageProps {
  onShowSignup: () => void;
  onShowForgotPassword: () => void;
}

export default function LoginPage({ onShowSignup, onShowForgotPassword }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      mobile: "",
      password: "",
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormData) => {
      const response = await apiRequest("POST", "/api/auth/login", {
        mobile: data.mobile,
        password: data.password,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Login successful!",
        description: `Welcome ${data.user.firstName} ${data.user.lastName}`,
      });
      window.location.href = "/";
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid mobile number or password",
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
           background: 'linear-gradient(to right top, #0c0a1a, #1f1b3d, #3b2c64, #5a3e8e, #7b51b9)'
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
        <div className="flex-1 p-12 text-white flex flex-col justify-between"
             style={{
               backgroundColor: 'rgba(0, 0, 0, 0.1)',
               borderRight: '1px solid rgba(255, 255, 255, 0.1)'
             }}>
          
          {/* Logo and Welcome Section */}
          <div>
            <div className="flex items-center gap-3 text-2xl font-semibold mb-12">
              <CreditCard className="h-8 w-8 text-purple-400" />
              <span>PayFlow</span>
            </div>
            
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-2">Welcome Back</h1>
              <p className="text-lg text-gray-300 mb-8">Access your secure account with confidence</p>
              
              {/* Features */}
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-12 h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Shield className="h-6 w-6 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Bank-Grade Security</h3>
                    <p className="text-sm text-gray-300">256-bit SSL encryption</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-12 h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Fingerprint className="h-6 w-6 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Two-Factor Auth</h3>
                    <p className="text-sm text-gray-300">Extra layer of protection</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 p-4 rounded-xl"
                     style={{
                       backgroundColor: 'rgba(255, 255, 255, 0.08)',
                       border: '1px solid rgba(255, 255, 255, 0.1)'
                     }}>
                  <div className="flex items-center justify-center w-12 h-12 rounded-full"
                       style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)' }}>
                    <Lock className="h-6 w-6 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Privacy Protected</h3>
                    <p className="text-sm text-gray-300">Your data is safe with us</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Certifications */}
          <div className="flex gap-8 text-sm text-green-300">
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              ISO Certified
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              SSL Compliant
            </span>
          </div>
        </div>
        
        {/* Right Panel - Login Form */}
        <div className="flex-1 p-16 flex flex-col justify-center bg-transparent">
          <h2 className="text-3xl font-bold text-white mb-2">Sign In</h2>
          <p className="text-gray-300 mb-8">Enter your credentials to access your account</p>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Mobile Number Field */}
            <div>
              <label htmlFor="mobile" className="block text-sm font-medium text-white mb-2">
                Mobile Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7 2a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2V4a2 2 0 00-2-2H7zM6 4a1 1 0 011-1h6a1 1 0 011 1v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4z" clipRule="evenodd" />
                  </svg>
                </div>
                <input
                  {...form.register("mobile")}
                  type="tel"
                  id="mobile"
                  placeholder="Enter 10-digit mobile number"
                  className="w-full pl-10 pr-4 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  }}
                  data-testid="mobile-input"
                />
              </div>
              {form.formState.errors.mobile && (
                <p className="mt-1 text-sm text-red-400">{form.formState.errors.mobile.message}</p>
              )}
            </div>
            
            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <input
                  {...form.register("password")}
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="Enter your secure password"
                  className="w-full pl-10 pr-12 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  }}
                  data-testid="password-input"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-300 hover:text-white" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-300 hover:text-white" />
                  )}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="mt-1 text-sm text-red-400">{form.formState.errors.password.message}</p>
              )}
            </div>
            
            {/* Form Options */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-white">
                <input
                  {...form.register("rememberMe")}
                  type="checkbox"
                  className="rounded border-white/30 text-indigo-600 focus:ring-indigo-400"
                  style={{ accentColor: '#6366f1' }}
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={onShowForgotPassword}
                className="text-indigo-400 hover:text-indigo-300 font-medium hover:underline"
                data-testid="forgot-password-link"
              >
                Forgot Password?
              </button>
            </div>
            
            {/* Submit Button */}
            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-semibold hover:transform hover:-translate-y-0.5 transition-all duration-200"
              style={{
                background: 'linear-gradient(to right, #6366f1, #8b5cf6)',
                boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -2px rgba(99, 102, 241, 0.2)'
              }}
              data-testid="login-submit-button"
            >
              {loginMutation.isPending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <ArrowRight className="h-5 w-5" />
                  Secure Sign In
                </>
              )}
            </button>
          </form>
          
          {/* Create Account Link */}
          <div className="text-center mt-8">
            <p className="text-sm text-gray-300">
              Don't have an account?{" "}
              <button
                onClick={onShowSignup}
                className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline"
                data-testid="create-account-link"
              >
                Create Account
              </button>
            </p>
          </div>
          
          {/* Demo Credentials */}
          <div className="mt-8 p-4 rounded-lg border border-white/20 bg-white/5">
            <p className="text-sm text-gray-300 mb-2 font-medium">Demo Credentials:</p>
            <p className="text-xs text-gray-400">User: userdemo / userdemo</p>
            <p className="text-xs text-gray-400">Admin: admindemo / admindemo</p>
          </div>
        </div>
      </div>
      
    </div>
  );
}