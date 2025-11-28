# Pair Programming Backend - Python/FastAPI

This is the Python/FastAPI backend for the real-time collaborative code editor.

## Features

- ✅ FastAPI REST API
- ✅ WebSocket support for real-time collaboration
- ✅ SQLAlchemy ORM with SQLite (easily switchable to PostgreSQL)
- ✅ Room creation and management
- ✅ Real-time code synchronization
- ✅ Mock autocomplete with language-specific rules
- ✅ Connection pooling and management

## Architecture

```
backend/
├── main.py              # FastAPI application entry point
├── websocket_manager.py # WebSocket connection manager
├── models.py            # SQLAlchemy database models
├── database.py          # Database configuration
├── requirements.txt     # Python dependencies
└── README.md           # This file
```

## Local Development

### Prerequisites

- Python 3.11+
- pip or poetry

### Installation

1. Create a virtual environment:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the development server:
```bash
python main.py
```

Or using uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

### API Documentation

FastAPI automatically generates interactive API documentation:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Database Configuration

### SQLite (Default)

The application uses SQLite by default. No configuration needed.

### PostgreSQL (Production)

Set the `DATABASE_URL` environment variable:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
```

Or create a `.env` file:
```
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
```

## API Endpoints

### REST API

- `POST /rooms` - Create a new room
  ```json
  {
    "language": "python"
  }
  ```

- `GET /rooms/{room_id}` - Get room details

- `PUT /rooms/{room_id}/code` - Update room code
  ```json
  {
    "code": "print('Hello World')"
  }
  ```

- `POST /autocomplete` - Get autocomplete suggestions
  ```json
  {
    "code": "def",
    "language": "python"
  }
  ```

- `GET /health` - Health check

### WebSocket

- `WS /ws/{room_id}` - Real-time collaboration WebSocket

**Message Types:**

1. **Init** (Server → Client):
```json
{
  "type": "init",
  "code": "# Welcome",
  "language": "python"
}
```

2. **Code Update** (Bidirectional):
```json
{
  "type": "code_update",
  "code": "print('hello')",
  "userId": "user-123"
}
```

3. **Cursor Update** (Client → Server):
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

## Deployment Options

### Option 1: Docker

Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and run:
```bash
docker build -t pair-programming-backend .
docker run -p 8000:8000 pair-programming-backend
```

### Option 2: Heroku

1. Create `Procfile`:
```
web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

2. Deploy:
```bash
heroku create your-app-name
git push heroku main
```

### Option 3: Railway

1. Connect your GitHub repository
2. Railway will auto-detect Python
3. Set environment variables if needed
4. Deploy automatically

### Option 4: DigitalOcean App Platform

1. Connect your repository
2. Configure build command: `pip install -r requirements.txt`
3. Configure run command: `uvicorn main:app --host 0.0.0.0 --port 8080`
4. Deploy

### Option 5: AWS EC2

1. Launch an EC2 instance
2. Install Python 3.11+
3. Clone repository
4. Install dependencies
5. Run with systemd or supervisor:

```ini
# /etc/systemd/system/pair-programming.service
[Unit]
Description=Pair Programming Backend
After=network.target

[Service]
User=ubuntu
WorkingDirectory=/home/ubuntu/backend
ExecStart=/home/ubuntu/backend/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

## Production Considerations

### 1. Use PostgreSQL
SQLite is not suitable for production with concurrent writes.

### 2. Use Gunicorn with Workers
```bash
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### 3. Configure CORS
Update `allow_origins` in `main.py` with your frontend domain:
```python
allow_origins=["https://your-frontend-domain.com"]
```

### 4. Add Authentication
Implement JWT or session-based authentication for production.

### 5. Add Rate Limiting
Use FastAPI middleware or nginx for rate limiting.

### 6. Enable HTTPS
Use nginx or Caddy as a reverse proxy with SSL certificates.

### 7. Monitor and Log
- Use structlog or loguru for structured logging
- Set up monitoring with Prometheus/Grafana
- Track WebSocket connection metrics

## Environment Variables

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
CORS_ORIGINS=https://your-frontend.com
PORT=8000
```

## Testing

Run tests (after setting up pytest):
```bash
pytest
```

## WebSocket Manager Details

The `ConnectionManager` class handles:
- Connection pooling per room
- Broadcasting messages to room participants
- Code caching in memory for performance
- Automatic cleanup of disconnected clients
- Last-write-wins conflict resolution

## Autocomplete Logic

The mock autocomplete system provides language-specific suggestions:

**Python:**
- `def` → function stub
- `class` → class stub
- `if` → conditional stub

**JavaScript:**
- `function` → function declaration
- `const` → variable declaration

**TypeScript:**
- `interface` → interface stub
- `type` → type alias

## License

MIT
