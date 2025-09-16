import { useQuery } from "@tanstack/react-query";
import type { KycApplication } from "@shared/schema";
import { useAuth } from "./useAuth";

export function useKycStatus() {
  const { user } = useAuth();
  
  // Check if this is a demo account (has username instead of just mobile)
  const isDemoAccount = user?.username && user.username.length > 0;
  
  const { data: kycApplication, isLoading, error } = useQuery<KycApplication>({
    queryKey: ["/api/kyc"],
    retry: false,
    // Only enable KYC queries for non-demo users who are logged in
    enabled: !!user && !isDemoAccount,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // If error is 404, it means no KYC application exists
  const hasNoKycApplication = error && /^404:/.test((error as Error).message);
  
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