import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { CreditCard, Shield, Fingerprint, Lock, ArrowRight, CheckCircle, Mail, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

interface ForgotPasswordPageProps {
  onShowLogin: () => void;
}

export default function ForgotPasswordPage({ onShowLogin }: ForgotPasswordPageProps) {
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async (data: ForgotPasswordFormData) => {
      const response = await apiRequest("POST", "/api/auth/forgot-password", data);
      return response.json();
    },
    onSuccess: (data) => {
      setIsSuccess(true);
      toast({
        title: "Reset link sent!",
        description: "Check your email for password reset instructions",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send reset link",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ForgotPasswordFormData) => {
    forgotPasswordMutation.mutate(data);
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
              <span>EasyTap</span>
            </div>
            
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-2">Reset Password</h1>
              <p className="text-lg text-gray-300 mb-8">We'll help you get back into your account</p>
              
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
                    <h3 className="font-semibold">Secure Process</h3>
                    <p className="text-sm text-gray-300">Email verification required</p>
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
                    <h3 className="font-semibold">Quick Recovery</h3>
                    <p className="text-sm text-gray-300">Reset in just a few steps</p>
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
                    <h3 className="font-semibold">Account Protection</h3>
                    <p className="text-sm text-gray-300">Your security is our priority</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Certifications */}
          <div className="flex gap-8 text-sm text-green-300">
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              Encrypted Recovery
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              Safe & Secure
            </span>
          </div>
        </div>
        
        {/* Right Panel - Forgot Password Form */}
        <div className="flex-1 p-16 flex flex-col justify-center bg-transparent">
          {!isSuccess ? (
            <>
              <div className="mb-8">
                <button
                  onClick={onShowLogin}
                  className="flex items-center gap-2 text-gray-300 hover:text-white mb-6 transition-colors"
                  data-testid="back-to-login"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Sign In
                </button>
                
                <h2 className="text-3xl font-bold text-white mb-2">Forgot Password?</h2>
                <p className="text-gray-300 mb-8">
                  No worries! Enter your email address and we'll send you a reset link.
                </p>
              </div>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Email Field */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-white mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-300" />
                    </div>
                    <input
                      {...form.register("email")}
                      type="email"
                      id="email"
                      placeholder="Enter your registered email"
                      className="w-full pl-10 pr-4 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      }}
                      data-testid="email-input"
                    />
                  </div>
                  {form.formState.errors.email && (
                    <p className="mt-1 text-sm text-red-400">{form.formState.errors.email.message}</p>
                  )}
                </div>
                
                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={forgotPasswordMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-semibold hover:transform hover:-translate-y-0.5 transition-all duration-200"
                  style={{
                    background: 'linear-gradient(to right, #6366f1, #8b5cf6)',
                    boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -2px rgba(99, 102, 241, 0.2)'
                  }}
                  data-testid="reset-submit-button"
                >
                  {forgotPasswordMutation.isPending ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <ArrowRight className="h-5 w-5" />
                      Send Reset Link
                    </>
                  )}
                </button>
              </form>
              
              {/* Sign In Link */}
              <div className="text-center mt-8">
                <p className="text-sm text-gray-300">
                  Remember your password?{" "}
                  <button
                    onClick={onShowLogin}
                    className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline"
                    data-testid="signin-link"
                  >
                    Sign In
                  </button>
                </p>
              </div>
            </>
          ) : (
            /* Success State */
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
                   style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-4">Check Your Email</h2>
              <p className="text-gray-300 mb-8 max-w-md mx-auto">
                We've sent a password reset link to your email address. 
                Click the link in the email to reset your password.
              </p>
              
              <div className="space-y-4">
                <button
                  onClick={onShowLogin}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-semibold border border-white/30 hover:bg-white/10 transition-all duration-200"
                  data-testid="back-to-signin"
                >
                  <ArrowLeft className="h-5 w-5" />
                  Back to Sign In
                </button>
                
                <p className="text-sm text-gray-400">
                  Didn't receive the email? Check your spam folder or{" "}
                  <button
                    onClick={() => {
                      setIsSuccess(false);
                      form.reset();
                    }}
                    className="text-indigo-400 hover:text-indigo-300 hover:underline"
                    data-testid="resend-link"
                  >
                    try again
                  </button>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}