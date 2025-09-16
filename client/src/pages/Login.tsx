import { CreditCard, Shield, Fingerprint, Lock, ArrowRight, CheckCircle } from "lucide-react";

interface LoginPageProps {
  onShowSignup: () => void;
  onShowForgotPassword: () => void;
}

export default function LoginPage({ onShowSignup, onShowForgotPassword }: LoginPageProps) {
  const handleOAuthLogin = () => {
    // Redirect to the OIDC login endpoint
    window.location.href = '/api/login';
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
              <span>EasyTap</span>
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
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-2">Sign In</h2>
          <p className="text-gray-300 mb-6 lg:mb-8">Access your account securely with OAuth</p>
          
          <div className="space-y-4 lg:space-y-6">
            {/* OAuth Login Button */}
            <button
              onClick={handleOAuthLogin}
              className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-lg text-white font-semibold hover:transform hover:-translate-y-0.5 transition-all duration-200"
              style={{
                background: 'linear-gradient(to right, #6366f1, #8b5cf6)',
                boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -2px rgba(99, 102, 241, 0.2)'
              }}
              data-testid="login-submit-button"
            >
              <Shield className="h-5 w-5" />
              Sign In with Replit
              <ArrowRight className="h-5 w-5" />
            </button>
            
            {/* Demo User Note */}
            <div className="p-4 rounded-lg border border-white/20 bg-white/5">
              <h3 className="text-sm font-semibold text-white mb-2">Secure Access</h3>
              <p className="text-xs text-gray-300">
                This application uses secure OAuth authentication. Click "Sign In with Replit" to access your account safely through encrypted authentication.
              </p>
            </div>

            {/* Additional Options */}
            <div className="text-center">
              <p className="text-xs text-gray-400 mb-4">
                By signing in, you agree to our secure authentication practices
              </p>
              
              {/* Alternative Actions */}
              <div className="flex justify-center space-x-6 text-sm">
                <button
                  onClick={onShowForgotPassword}
                  className="text-indigo-400 hover:text-indigo-300 hover:underline"
                  data-testid="forgot-password-link"
                >
                  Need Help?
                </button>
                <button
                  onClick={onShowSignup}
                  className="text-indigo-400 hover:text-indigo-300 hover:underline"
                  data-testid="create-account-link"
                >
                  New User?
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}