// Gateway type mapping utility to hide actual gateway implementations from users

export interface GatewayMapping {
  genericType: string;
  implementationType: string;
  displayName: string;
}

// Mapping between generic types (shown to users) and implementation types (used for processing)
export const GATEWAY_MAPPINGS: GatewayMapping[] = [
  {
    genericType: 'gateway-a',
    implementationType: 'payu',
    displayName: 'Gateway A'
  },
  {
    genericType: 'gateway-b', 
    implementationType: 'cashfree',
    displayName: 'Gateway B'
  },
  {
    genericType: 'gateway-c',
    implementationType: 'axis',
    displayName: 'Gateway C'
  }
];

export class GatewayMapper {
  /**
   * Convert generic type to implementation type for payment processing
   */
  static toImplementationType(genericType: string): string {
    const mapping = GATEWAY_MAPPINGS.find(m => m.genericType === genericType);
    if (mapping) {
      return mapping.implementationType;
    }
    
    // Legacy support: if it's already an implementation type, return as is
    if (['payu', 'cashfree', 'axis'].includes(genericType)) {
      return genericType;
    }
    
    throw new Error(`Unknown gateway type: ${genericType}`);
  }

  /**
   * Convert implementation type to generic type for display
   */
  static toGenericType(implementationType: string): string {
    const mapping = GATEWAY_MAPPINGS.find(m => m.implementationType === implementationType);
    if (mapping) {
      return mapping.genericType;
    }
    
    // If it's already a generic type, return as is
    if (implementationType.startsWith('gateway-')) {
      return implementationType;
    }
    
    // Legacy fallback
    return implementationType;
  }

  /**
   * Get display name for any gateway type
   */
  static getDisplayName(type: string): string {
    // Check if it's a generic type
    const genericMapping = GATEWAY_MAPPINGS.find(m => m.genericType === type);
    if (genericMapping) {
      return genericMapping.displayName;
    }
    
    // Check if it's an implementation type
    const implMapping = GATEWAY_MAPPINGS.find(m => m.implementationType === type);
    if (implMapping) {
      return implMapping.displayName;
    }
    
    // Fallback to type name
    return type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  /**
   * Get all valid generic types
   */
  static getValidGenericTypes(): string[] {
    return GATEWAY_MAPPINGS.map(m => m.genericType);
  }

  /**
   * Get all valid implementation types
   */
  static getValidImplementationTypes(): string[] {
    return GATEWAY_MAPPINGS.map(m => m.implementationType);
  }
}