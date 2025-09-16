import { useQuery } from "@tanstack/react-query";
import type { KycApplication } from "@shared/schema";

export function useKycStatus() {
  const { data: kycApplication, isLoading, error } = useQuery<KycApplication>({
    queryKey: ["/api/kyc"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // If error is 404, it means no KYC application exists
  const hasNoKycApplication = error && /^404:/.test((error as Error).message);
  
  // If we have KYC data, check its status
  const kycStatus = kycApplication?.status;
  const isKycPending = kycStatus === 'pending';
  const isKycApproved = kycStatus === 'approved';
  const isKycRejected = kycStatus === 'rejected';
  
  // Determine if user needs to complete KYC
  const needsKyc = hasNoKycApplication || isKycRejected;
  const canAccessDashboard = isKycApproved;
  const kycInReview = isKycPending;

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
  };
}