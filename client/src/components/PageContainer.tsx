import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  padding?: "sm" | "md" | "lg";
}

export default function PageContainer({ 
  children, 
  className, 
  maxWidth = "full",
  padding = "md"
}: PageContainerProps) {
  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md", 
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    "2xl": "max-w-7xl",
    full: "max-w-full"
  };

  const paddingClasses = {
    sm: "px-4 py-4 sm:px-6 sm:py-6",
    md: "px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
    lg: "px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12"
  };

  return (
    <div className={cn(
      "w-full mx-auto",
      maxWidthClasses[maxWidth],
      paddingClasses[padding],
      className
    )}>
      <div className="space-y-6">
        {children}
      </div>
    </div>
  );
}