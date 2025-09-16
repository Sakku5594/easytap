import { useQuery } from "@tanstack/react-query";
import type { KycApplication } from "@shared/schema";
import { useAuth } from "./useAuth";

export function useKycStatus() {
  const { user, isAuthenticated } = useAuth();
  
  // Check if this is a demo account (has username instead of just mobile)
  const isDemoAccount = user?.username && user.username.length > 0;
  
  const { data: kycApplication, isLoading, error } = useQuery<KycApplication | null>({
    queryKey: ["/api/kyc"],
    enabled: isAuthenticated,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    queryFn: async () => {
      const res = await fetch("/api/kyc", {
        credentials: 'include', // Include cookies for authentication
      });
      if (res.status === 404) return null; // No KYC application yet
      if (!res.ok) throw new Error(await res.text() || `KYC fetch failed: ${res.status}`);
      return res.json();
    },
  });

  // If data is null, it means no KYC application exists
  const hasNoKycApplication = kycApplication === null;
  
  // If we have KYC data, check its status
  const kycStatus = kycApplication?.status;
  const isKycPending = kycStatus === 'pending';
  const isKycApproved = kycStatus === 'approved';
  const isKycRejected = kycStatus === 'rejected';
  
  // Determine if user needs to complete KYC (skip for demo accounts)
  const needsKyc = !isDemoAccount && (hasNoKycApplication || isKycRejected);
  const canAccessDashboard = isDemoAccount || isKycApproved;
  const kycInReview = !isDemoAccount && isKycPending;

  return {
    kycApplication,
    isLoading,
    error,
    kycStatus,
    needsKyc,
    canAccessDashboard,
    kycInReview,
    hasNoKycApplication,
    isKycPending,
    isKycApproved,
    isKycRejected,
    isDemoAccount,
  };
}