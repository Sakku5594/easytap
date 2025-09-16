import { useState } from "react";
import LoginPage from "./Login";
import SignupPage from "./Signup";
import ForgotPasswordPage from "./ForgotPassword";

type AuthView = "login" | "signup" | "forgot-password";

export default function AuthManager() {
  const [currentView, setCurrentView] = useState<AuthView>("login");

  const showLogin = () => setCurrentView("login");
  const showSignup = () => setCurrentView("signup");
  const showForgotPassword = () => setCurrentView("forgot-password");

  switch (currentView) {
    case "login":
      return (
        <LoginPage 
          onShowSignup={showSignup} 
          onShowForgotPassword={showForgotPassword} 
        />
      );
    case "signup":
      return (
        <SignupPage 
          onShowLogin={showLogin} 
        />
      );
    case "forgot-password":
      return (
        <ForgotPasswordPage 
          onShowLogin={showLogin} 
        />
      );
    default:
      return (
        <LoginPage 
          onShowSignup={showSignup} 
          onShowForgotPassword={showForgotPassword} 
        />
      );
  }
}