# Backend Setup Guide

This project supports **two backend options**:

1. **Lovable Cloud** (Default) - Serverless, zero-config backend
2. **Python/FastAPI** (Optional) - Self-hosted backend with full control

---

## Option 1: Lovable Cloud (Current Setup)

✅ **Already configured and working**

The project currently uses Lovable Cloud, which provides:
- PostgreSQL database
- Real-time subscriptions (instead of WebSockets)
- Edge functions (TypeScript/Deno)
- Zero configuration required

**No setup needed** - it's already running!

---

## Option 2: Python/FastAPI Backend

If you want to use the Python/FastAPI backend instead:

### Step 1: Deploy the Python Backend

The Python backend code is in the `backend/` directory. Choose a deployment option:

#### Local Development
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

Backend runs at `http://localhost:8000`

#### Production Deployment Options

**Railway:**
1. Push `backend/` to a GitHub repo
2. Create new project on Railway
3. Connect the repo
4. Railway auto-detects Python and deploys
5. Get your deployment URL

**Heroku:**
```bash
cd backend
heroku create your-app-name
echo "web: uvicorn main:app --host 0.0.0.0 --port \$PORT" > Procfile
git push heroku main
```

**Docker:**
```bash
cd backend
docker build -t pair-programming-backend .
docker run -p 8000:8000 pair-programming-backend
```

**DigitalOcean/AWS/GCP:**
See detailed instructions in `backend/README.md`

### Step 2: Configure Frontend

After deploying the Python backend:

1. Create `.env.local` file in the project root:
```bash
VITE_BACKEND_URL=https://your-python-backend.com
```

Or for local development:
```bash
VITE_BACKEND_URL=http://localhost:8000
```

2. Restart the development server:
```bash
npm run dev
```

### Step 3: Update Frontend Code (Optional)

The current frontend uses Supabase/Lovable Cloud APIs. To use the Python backend, you'll need to update:

- `src/store/editorSlice.ts` - Replace Supabase calls with fetch to FastAPI endpoints
- `src/components/CodeEditor.tsx` - Replace Supabase Realtime with WebSocket connection
- `src/pages/Room.tsx` - Replace Supabase Presence with WebSocket messages

Example WebSocket connection:
```typescript
import { BACKEND_CONFIG } from '@/config/backend';

// Connect to Python backend WebSocket
const ws = new WebSocket(`${BACKEND_CONFIG.wsUrl}/ws/${roomId}`);

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'code_update') {
    // Handle code update
  }
};

ws.send(JSON.stringify({
  type: 'code_update',
  code: newCode,
  userId: currentUserId
}));
```

---

## Comparison

| Feature | Lovable Cloud | Python/FastAPI |
|---------|--------------|----------------|
| Setup | ✅ Zero config | ⚙️ Self-deploy |
| Cost | 💰 Usage-based | 💰 Server costs |
| Real-time | Supabase Realtime | WebSockets |
| Database | PostgreSQL (managed) | SQLite/PostgreSQL |
| Scaling | ✅ Automatic | 🔧 Manual |
| Customization | 🔒 Limited | ✅ Full control |
| Deployment | ✅ Automatic | 🔧 Manual |

---

## Recommended Approach

**For Lovable development:** Keep using Lovable Cloud (current setup)
- Zero configuration
- Automatic deployment
- Built-in scaling
- No server management

**For external deployment:** Use Python/FastAPI backend
- Full control over infrastructure
- Can run on any Python-compatible server
- Standard WebSocket implementation
- Easy to integrate with existing Python services

---

## Backend API Documentation

When using Python/FastAPI backend:

**REST Endpoints:**
- `POST /rooms` - Create room
- `GET /rooms/{room_id}` - Get room
- `PUT /rooms/{room_id}/code` - Update code
- `POST /autocomplete` - Get suggestions

**WebSocket:**
- `WS /ws/{room_id}` - Real-time collaboration

Full API docs available at: `http://your-backend/docs`

---

## Need Help?

- Lovable Cloud: Check Lovable documentation
- Python Backend: See `backend/README.md`
- WebSocket Issues: Check browser console and backend logs
- Deployment: Each platform has specific guides in `backend/README.md`
