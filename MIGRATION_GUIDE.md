# Migration to Python/FastAPI Backend

This document describes the changes made to migrate from Lovable Cloud to Python/FastAPI backend.

## What Changed

### Backend Files Created
- `backend/main.py` - FastAPI application with REST endpoints and WebSocket support
- `backend/websocket_manager.py` - WebSocket connection manager for real-time collaboration
- `backend/models.py` - SQLAlchemy database models
- `backend/database.py` - Database configuration and session management
- `backend/requirements.txt` - Python dependencies
- `backend/README.md` - Comprehensive backend documentation
- `backend/.env.example` - Environment variables template
- `backend/.gitignore` - Python-specific gitignore

### Frontend Files Modified

#### 1. `src/store/editorSlice.ts`
**Before:** Used Supabase client for database operations
```typescript
import { supabase } from '@/integrations/supabase/client';
const { data, error } = await supabase.from('rooms').select('*');
```

**After:** Uses fetch API to call Python backend
```typescript
import { BACKEND_CONFIG } from '@/config/backend';
const response = await fetch(`${BACKEND_CONFIG.externalBackendUrl}/rooms/${roomId}`);
```

#### 2. `src/components/CodeEditor.tsx`
**Before:** Used Supabase Realtime for presence tracking
```typescript
const channel = supabase.channel(`presence:${roomId}`);
channel.on('presence', { event: 'sync' }, callback);
```

**After:** Uses WebSocket for real-time updates
```typescript
const ws = new WebSocket(`${BACKEND_CONFIG.wsUrl}/ws/${roomId}`);
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle code_update, cursor_update, init messages
};
```

#### 3. `src/pages/Room.tsx`
**Before:** Used Supabase Presence for user tracking
```typescript
const presence = supabase.channel(`presence:${roomId}`);
await presence.track(userStatus);
```

**After:** Uses WebSocket for presence updates
```typescript
const ws = new WebSocket(`${BACKEND_CONFIG.wsUrl}/ws/${roomId}`);
ws.send(JSON.stringify({
  type: 'presence_update',
  userId, userName, color
}));
```

### Configuration Files Created

#### `src/config/backend.ts`
New configuration file that reads from environment variables:
```typescript
export const BACKEND_CONFIG = {
  externalBackendUrl: import.meta.env.VITE_BACKEND_URL || null,
  wsUrl: import.meta.env.VITE_BACKEND_URL?.replace(/^http/, 'ws'),
  useExternalBackend: !!import.meta.env.VITE_BACKEND_URL,
};
```

#### `.env.example`
Template for environment configuration:
```bash
# External Python/FastAPI Backend
VITE_BACKEND_URL=http://localhost:8000
```

## How to Use

### Step 1: Deploy Python Backend

Choose one of the deployment options from `backend/README.md`:

**Local Development:**
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

**Production:** Deploy to Railway, Heroku, Docker, DigitalOcean, AWS, etc.

### Step 2: Configure Frontend

Create `.env.local` in the project root:
```bash
VITE_BACKEND_URL=http://localhost:8000
# Or your production URL:
# VITE_BACKEND_URL=https://your-backend.railway.app
```

### Step 3: Start Frontend

```bash
npm run dev
```

The frontend will now connect to your Python backend instead of Lovable Cloud.

## WebSocket Protocol

The Python backend uses WebSocket for real-time collaboration with the following message types:

### Client → Server

**Code Update:**
```json
{
  "type": "code_update",
  "code": "print('hello')",
  "userId": "user-123"
}
```

**Cursor Update:**
```json
{
  "type": "cursor_update",
  "userId": "user-123",
  "userName": "Alice",
  "position": {
    "lineNumber": 5,
    "column": 10
  }
}
```

**Presence Update:**
```json
{
  "type": "presence_update",
  "userId": "user-123",
  "userName": "Alice",
  "color": "#3b82f6",
  "lastActivity": 1234567890
}
```

### Server → Client

**Init (on connect):**
```json
{
  "type": "init",
  "code": "# Welcome to the room",
  "language": "python"
}
```

**Code Update (broadcast):**
```json
{
  "type": "code_update",
  "code": "print('hello')",
  "userId": "user-123"
}
```

**Cursor Update (broadcast):**
```json
{
  "type": "cursor_update",
  "userId": "user-123",
  "userName": "Alice",
  "color": "#3b82f6",
  "position": {
    "lineNumber": 5,
    "column": 10
  }
}
```

## REST API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/rooms` | POST | Create a new room |
| `/rooms/{room_id}` | GET | Get room details |
| `/rooms/{room_id}/code` | PUT | Update room code |
| `/autocomplete` | POST | Get autocomplete suggestions |
| `/health` | GET | Health check |

## Database Schema

### Rooms Table
```sql
CREATE TABLE rooms (
  id VARCHAR PRIMARY KEY,
  language VARCHAR NOT NULL DEFAULT 'python',
  code TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

## Architecture Comparison

### Lovable Cloud (Previous)
```
Frontend → Supabase Client → PostgreSQL
        ↘ Supabase Realtime → Presence/Updates
```

### Python/FastAPI (Current)
```
Frontend → fetch API → FastAPI REST
        ↘ WebSocket → ConnectionManager → PostgreSQL
```

## Benefits of Python/FastAPI Backend

✅ **Full Control:** Complete control over backend infrastructure  
✅ **Standard WebSockets:** Industry-standard WebSocket implementation  
✅ **Python Ecosystem:** Access to entire Python ecosystem  
✅ **Easy Integration:** Integrate with existing Python services  
✅ **Flexibility:** Deploy anywhere Python is supported  

## Rollback Instructions

To revert to Lovable Cloud:

1. Remove `VITE_BACKEND_URL` from `.env.local`
2. The app will fall back to Lovable Cloud automatically
3. Restore original files from git:
   ```bash
   git checkout src/store/editorSlice.ts
   git checkout src/components/CodeEditor.tsx
   git checkout src/pages/Room.tsx
   ```

## Testing Checklist

- [ ] Backend server starts successfully
- [ ] Frontend connects to backend
- [ ] Room creation works
- [ ] Code editing syncs in real-time
- [ ] Cursor positions show for other users
- [ ] User presence indicators work
- [ ] Autocomplete suggestions appear
- [ ] Multiple users can collaborate simultaneously
- [ ] WebSocket reconnects after disconnect

## Troubleshooting

**WebSocket connection fails:**
- Check `VITE_BACKEND_URL` is set correctly
- Verify backend is running
- Check firewall/CORS settings

**Code doesn't sync:**
- Check browser console for WebSocket errors
- Verify backend logs for connection issues
- Ensure room_id is valid

**Users not showing:**
- Check WebSocket connection is established
- Verify presence updates are being sent
- Check backend logs for errors

## Documentation

- Backend API: `http://your-backend/docs` (Swagger UI)
- Backend README: `backend/README.md`
- Deployment Guide: `BACKEND_SETUP.md`
