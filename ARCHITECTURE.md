# Architecture (ARCHITECTURE.md) - Licita Intelligence

## 1. Modular Monolith Architecture
The platform is built as a robust modular monolith using:
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts for analytics.
- **Backend**: Node.js, Express, TypeScript, Better-SQLite3 for structured relational data storage and fast querying.
- **AI Layer**: Google GenAI SDK (`@google/genai`) using `ai.interactions.create` with `gemini-4-neon` / `gemini-helium` for edital document analysis and requirement extraction.

## 2. System Component Diagram
```
+-------------------------------------------------------------+
|                     React Frontend (SPA)                    |
|  (Dashboard | Radar | Pricing | Viability | CRM | AI Edital)  |
+------------------------------+------------------------------+
                               | REST API / JSON
+------------------------------v------------------------------+
|                    Express Backend (server.ts)              |
|  +--------------------+  +------------------+  +----------+ |
|  | PNCP Adapter       |  | Viability Engine |  | Gemini AI| |
|  +--------------------+  +------------------+  +----------+ |
+------------------------------+------------------------------+
                               | SQL (Better-SQLite3)
+------------------------------v------------------------------+
|                     SQLite Relational DB                    |
|      (organizations, procurements, items, prices, pipeline) |
+-------------------------------------------------------------+
```
