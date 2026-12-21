# Security Specification (SECURITY.md) - Licita Intelligence

## 1. Security Principles
- **No Client-Side Secrets**: All Gemini API calls are routed securely through server-side Express endpoints using `process.env.GEMINI_API_KEY`.
- **Tenant Isolation**: Database queries enforce organization ID checks to isolate private quotes, margins, and CRM tracking between tenants.
- **Input Validation**: Server-side validation on all query parameters and simulation payloads.
