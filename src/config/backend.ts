/**
 * Backend configuration
 * 
 * Set VITE_BACKEND_URL environment variable to use external Python/FastAPI backend
 * Falls back to Lovable Cloud Supabase integration if not set
 */

export const BACKEND_CONFIG = {
  // External backend URL (Python/FastAPI)
  externalBackendUrl: import.meta.env.VITE_BACKEND_URL || null,
  
  // WebSocket URL (derived from backend URL or default)
  wsUrl: import.meta.env.VITE_BACKEND_URL 
    ? import.meta.env.VITE_BACKEND_URL.replace(/^http/, 'ws')
    : null,
  
  // Use external backend if URL is configured
  useExternalBackend: !!import.meta.env.VITE_BACKEND_URL,
} as const;

export type BackendConfig = typeof BACKEND_CONFIG;
