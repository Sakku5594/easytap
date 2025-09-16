import { Link, useLocation } from "wouter";
import { useState } from "react";
import { 
  BarChart3, 
  CreditCard, 
  Home, 
  Key, 
  Users, 
  Wallet, 
  Download, 
  Settings, 
  Server,
  LogOut,
  Building,
  BookOpen,
  FileCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import UserProfile from "./UserProfile";

const navigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Transactions", href: "/transactions", icon: CreditCard },
  { name: "API Keys", href: "/api-keys", icon: Key },
  { name: "API Documentation", href: "/api-docs", icon: BookOpen },
  { name: "Wallet", href: "/wallet", icon: Wallet },
  { name: "Withdrawals", href: "/withdrawals", icon: Download },
  { name: "Settlement", href: "/settlement", icon: Building },
];

const adminNavigation = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Users", href: "/admin/users", icon: Users },
  { name: "KYC Management", href: "/admin/kyc", icon: FileCheck },
  { name: "Settlement Accounts", href: "/admin/settlements", icon: Building },
  { name: "Gateways", href: "/admin/gateways", icon: Server },
  { name: "User-Gateway Mapping", href: "/admin/gateway-mapping", icon: Settings },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const [showProfile, setShowProfile] = useState(false);

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col">
      <div className="flex flex-col flex-grow pt-5 overflow-y-auto bg-card border-r border-border custom-scrollbar">
        <div className="flex items-center flex-shrink-0 px-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground">PayTap</h1>
          </div>
        </div>
        
        <nav className="mt-8 flex-1 px-4 space-y-2" data-testid="sidebar-navigation">
          {user?.role === 'admin' ? (
            // Admin navigation only - no user features
            <>
              <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Admin Panel
              </p>
              {adminNavigation.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link 
                    key={item.name} 
                    href={item.href}
                    className={cn(
                      "group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                    data-testid={`admin-nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <item.icon className="mr-3 h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </>
          ) : (
            // Regular user navigation
            navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link 
                  key={item.name} 
                  href={item.href}
                  className={cn(
                    "group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                  data-testid={`nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                >
                  <item.icon className="mr-3 h-4 w-4" />
                  {item.name}
                </Link>
              );
            })
          )}
        </nav>
        
        <div className="flex-shrink-0 p-4 border-t border-border">
          <div className="flex items-center">
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center flex-1 min-w-0 hover:bg-secondary rounded-lg p-2 transition-colors"
              data-testid="user-profile-button"
            >
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                {user?.profileImageUrl ? (
                  <img 
                    src={user.profileImageUrl} 
                    alt="Profile" 
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <Users className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <div className="ml-3 flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-foreground truncate" data-testid="user-name">
                  {user?.firstName || user?.lastName 
                    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                    : user?.email?.split('@')[0] || 'User'
                  }
                </p>
                <p className="text-xs text-muted-foreground truncate" data-testid="user-email">
                  {user?.email || 'user@example.com'}
                </p>
              </div>
            </button>
            <button 
              className="ml-2 text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-secondary"
              onClick={() => window.location.href = '/api/logout'}
              data-testid="logout-button"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* User Profile Dialog */}
        <UserProfile open={showProfile} onOpenChange={setShowProfile} />
      </div>
    </aside>
  );
}
