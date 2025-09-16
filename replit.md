# replit.md

## Overview

EasyTap is a unified payment gateway aggregator platform that provides a single API interface for integrating multiple premium payment gateways. The system serves as an abstraction layer between client applications and various payment providers (PayU, Cashfree, Axis), offering features like transaction management, commission tracking, wallet system, withdrawal processing, and comprehensive admin controls.

The platform is built as a full-stack web application with a React frontend for dashboard management and an Express.js backend providing both web interface and RESTful APIs for payment processing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful APIs with separate routes for web interface and API endpoints
- **Authentication**: 
  - Replit OAuth integration for web dashboard access
  - API key authentication for payment processing endpoints
- **Session Management**: Express sessions with PostgreSQL session store
- **Middleware**: Custom API authentication, rate limiting, and request logging

### Database Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless connection
- **Connection Management**: Connection pooling via @neondatabase/serverless
- **Schema Management**: Drizzle migrations for version control

### Key Database Entities
- **Users**: Authentication, role management, wallet balances
- **Gateways**: Payment provider configurations and credentials
- **API Keys**: Secure authentication tokens for client integrations
- **Transactions**: Payment processing records with commission tracking
- **Withdrawals**: User payout requests and processing status
- **Settlement Details**: Bank account information for payouts

### Gateway Abstraction System
- **Gateway Mapping**: Generic gateway types (gateway-a, gateway-b, gateway-c) mapped to actual providers
- **Dynamic Routing**: Intelligent gateway selection based on availability and configuration
- **Response Masking**: Unified response format hiding underlying gateway implementation
- **Commission Integration**: Automatic markup calculation and application

### Security Architecture
- **Credential Encryption**: Gateway credentials encrypted before database storage
- **API Key Management**: SHA-256 hashed storage with prefix-based identification
- **Session Security**: HTTP-only cookies with CSRF protection
- **Environment Variables**: Sensitive configuration via environment variables

### Service Layer Architecture
- **Payment Service**: Orchestrates payment creation and processing
- **Gateway Service**: Handles gateway selection and communication
- **Commission Service**: Calculates and applies commission rates
- **Storage Service**: Centralized database operations interface

### Admin System
- **User Management**: User roles, status control, and monitoring
- **Gateway Configuration**: Provider setup and management
- **Transaction Monitoring**: Real-time transaction tracking and analytics
- **Withdrawal Processing**: Manual approval workflow for payouts

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting
- **Connection Pooling**: @neondatabase/serverless for connection management

### Authentication Services
- **Replit OAuth**: Primary authentication provider for web interface
- **OpenID Connect**: Identity provider integration

### Development Tools
- **Vite**: Frontend build tool and development server
- **Drizzle Kit**: Database migrations and schema management
- **ESBuild**: Server-side bundling for production

### UI Dependencies
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **React Hook Form**: Form management and validation
- **Zod**: Runtime type validation

### Backend Dependencies
- **Express.js**: Web application framework
- **Passport.js**: Authentication middleware
- **Connect-PG-Simple**: PostgreSQL session storage
- **Crypto**: Built-in encryption for sensitive data
- **Date-fns**: Date manipulation utilities

### Payment Gateway Integrations
- **PayU**: Payment processing provider
- **Cashfree**: Payment processing provider  
- **Axis**: Payment processing provider

Note: The system is designed to be gateway-agnostic, with actual integrations abstracted behind a unified interface.