import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, CreditCard, Shield, Fingerprint, Lock, ArrowRight, CheckCircle, User, Mail, Phone } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const signupSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  mobile: z.string().min(10, "Mobile number must be 10 digits").max(10, "Mobile number must be 10 digits"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
  termsAccepted: z.boolean().refine(val => val === true, "You must accept the terms and conditions"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignupFormData = z.infer<typeof signupSchema>;

interface SignupPageProps {
  onShowLogin: () => void;
}

export default function SignupPage({ onShowLogin }: SignupPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      mobile: "",
      password: "",
      confirmPassword: "",
      termsAccepted: false,
    },
  });

  const signupMutation = useMutation({
    mutationFn: async (data: SignupFormData) => {
      const response = await apiRequest("POST", "/api/auth/signup", {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        mobile: data.mobile,
        password: data.password,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Account created successfully!",
        description: "You can now sign in with your credentials",
      });
      onShowLogin();
    },
    onError: (error: any) => {
      toast({
        title: "Signup failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SignupFormData) => {
    signupMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" 
         style={{
           background: 'linear-gradient(to right top, #0c0a1a, #1f1b3d, #3b2c64, #5a3e8e, #7b51b9)'
         }}>
      
      {/* Glass Container */}
      <div className="flex w-full max-w-6xl min-h-[700px] rounded-3xl overflow-hidden"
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
              <span>EaseTap</span>
            </div>
            
            <div className="mb-8">
              <h1 className="text-5xl font-bold mb-2">Join EaseTap</h1>
              <p className="text-lg text-gray-300 mb-8">Start your journey with our secure payment platform</p>
              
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
                    <h3 className="font-semibold">Enterprise Security</h3>
                    <p className="text-sm text-gray-300">Military-grade encryption</p>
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
                    <h3 className="font-semibold">Quick Setup</h3>
                    <p className="text-sm text-gray-300">Get started in minutes</p>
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
                    <h3 className="font-semibold">24/7 Support</h3>
                    <p className="text-sm text-gray-300">Always here to help</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Certifications */}
          <div className="flex gap-8 text-sm text-green-300">
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              PCI DSS Compliant
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-400" />
              ISO 27001 Certified
            </span>
          </div>
        </div>
        
        {/* Right Panel - Signup Form */}
        <div className="flex-1 p-12 flex flex-col justify-center bg-transparent">
          <h2 className="text-3xl font-bold text-white mb-2">Create Account</h2>
          <p className="text-gray-300 mb-6">Join thousands of businesses using EaseTap</p>
          
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-white mb-2">
                  First Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-300" />
                  </div>
                  <input
                    {...form.register("firstName")}
                    type="text"
                    id="firstName"
                    placeholder="John"
                    className="w-full pl-10 pr-4 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    }}
                    data-testid="firstname-input"
                  />
                </div>
                {form.formState.errors.firstName && (
                  <p className="mt-1 text-sm text-red-400">{form.formState.errors.firstName.message}</p>
                )}
              </div>
              
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-white mb-2">
                  Last Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-gray-300" />
                  </div>
                  <input
                    {...form.register("lastName")}
                    type="text"
                    id="lastName"
                    placeholder="Doe"
                    className="w-full pl-10 pr-4 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    }}
                    data-testid="lastname-input"
                  />
                </div>
                {form.formState.errors.lastName && (
                  <p className="mt-1 text-sm text-red-400">{form.formState.errors.lastName.message}</p>
                )}
              </div>
            </div>
            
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
                  placeholder="john@example.com"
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
            
            {/* Mobile Field */}
            <div>
              <label htmlFor="mobile" className="block text-sm font-medium text-white mb-2">
                Mobile Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-5 w-5 text-gray-300" />
                </div>
                <input
                  {...form.register("mobile")}
                  type="tel"
                  id="mobile"
                  placeholder="9876543210"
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
            
            {/* Password Fields */}
            <div className="grid grid-cols-2 gap-4">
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
                    placeholder="Min 6 characters"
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
              
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-white mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <input
                    {...form.register("confirmPassword")}
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    placeholder="Repeat password"
                    className="w-full pl-10 pr-12 py-3 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-400/30 transition-all"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    }}
                    data-testid="confirm-password-input"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-300 hover:text-white" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-300 hover:text-white" />
                    )}
                  </button>
                </div>
                {form.formState.errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-400">{form.formState.errors.confirmPassword.message}</p>
                )}
              </div>
            </div>
            
            {/* Terms and Conditions */}
            <div className="flex items-start gap-3">
              <input
                {...form.register("termsAccepted")}
                type="checkbox"
                id="termsAccepted"
                className="mt-1 rounded border-white/30 text-indigo-600 focus:ring-indigo-400"
                style={{ accentColor: '#6366f1' }}
                data-testid="terms-checkbox"
              />
              <label htmlFor="termsAccepted" className="text-sm text-white">
                I agree to the{" "}
                <a href="#" className="text-indigo-400 hover:text-indigo-300 hover:underline">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="#" className="text-indigo-400 hover:text-indigo-300 hover:underline">
                  Privacy Policy
                </a>
              </label>
            </div>
            {form.formState.errors.termsAccepted && (
              <p className="mt-1 text-sm text-red-400">{form.formState.errors.termsAccepted.message}</p>
            )}
            
            {/* Submit Button */}
            <button
              type="submit"
              disabled={signupMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-semibold hover:transform hover:-translate-y-0.5 transition-all duration-200"
              style={{
                background: 'linear-gradient(to right, #6366f1, #8b5cf6)',
                boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -2px rgba(99, 102, 241, 0.2)'
              }}
              data-testid="signup-submit-button"
            >
              {signupMutation.isPending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <ArrowRight className="h-5 w-5" />
                  Create Account
                </>
              )}
            </button>
          </form>
          
          {/* Sign In Link */}
          <div className="text-center mt-6">
            <p className="text-sm text-gray-300">
              Already have an account?{" "}
              <button
                onClick={onShowLogin}
                className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline"
                data-testid="signin-link"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}