# Deployment (DEPLOYMENT.md) - Licita Intelligence

## Deployment Guide
1. Build the application for production:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm start
   ```
3. Ensure environment variables (`GEMINI_API_KEY`, `PORT`, `NODE_ENV`) are properly configured in your production environment (Docker, Cloud Run, or VPS).
