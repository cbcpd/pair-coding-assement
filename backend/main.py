from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, Set
import uuid
from datetime import datetime
from pydantic import BaseModel

from database import engine, SessionLocal
from models import Base, Room
from websocket_manager import ConnectionManager

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Pair Programming API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

manager = ConnectionManager()


class CreateRoomRequest(BaseModel):
    language: str = "python"


class UpdateCodeRequest(BaseModel):
    code: str


@app.post("/rooms")
async def create_room(request: CreateRoomRequest):
    """Create a new collaboration room"""
    db = SessionLocal()
    try:
        room = Room(
            id=str(uuid.uuid4()),
            language=request.language,
            code=f"# Welcome to {request.language} room\n",
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(room)
        db.commit()
        db.refresh(room)
        
        return {
            "id": room.id,
            "language": room.language,
            "code": room.code,
            "created_at": room.created_at.isoformat(),
            "updated_at": room.updated_at.isoformat()
        }
    finally:
        db.close()


@app.get("/rooms/{room_id}")
async def get_room(room_id: str):
    """Get room details"""
    db = SessionLocal()
    try:
        room = db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        
        return {
            "id": room.id,
            "language": room.language,
            "code": room.code,
            "created_at": room.created_at.isoformat(),
            "updated_at": room.updated_at.isoformat()
        }
    finally:
        db.close()


@app.put("/rooms/{room_id}/code")
async def update_room_code(room_id: str, request: UpdateCodeRequest):
    """Update room code"""
    db = SessionLocal()
    try:
        room = db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        
        room.code = request.code
        room.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(room)
        
        return {
            "id": room.id,
            "language": room.language,
            "code": room.code,
            "updated_at": room.updated_at.isoformat()
        }
    finally:
        db.close()


@app.post("/autocomplete")
async def autocomplete(request: dict):
    """Mock autocomplete endpoint with language-specific rules"""
    code = request.get("code", "")
    language = request.get("language", "python")
    
    suggestion = ""
    
    if language == "python":
        if code.strip().endswith("def"):
            suggestion = " function_name():\n    pass"
        elif code.strip().endswith("class"):
            suggestion = " ClassName:\n    pass"
        elif code.strip().endswith("if"):
            suggestion = " condition:\n    pass"
    elif language == "javascript":
        if code.strip().endswith("function"):
            suggestion = " functionName() {\n    \n}"
        elif code.strip().endswith("const"):
            suggestion = " variableName = "
    elif language == "typescript":
        if code.strip().endswith("interface"):
            suggestion = " InterfaceName {\n    \n}"
        elif code.strip().endswith("type"):
            suggestion = " TypeName = "
    
    return {"suggestion": suggestion}


@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    """WebSocket endpoint for real-time collaboration"""
    db = SessionLocal()
    try:
        # Validate room exists
        room = db.query(Room).filter(Room.id == room_id).first()
        if not room:
            await websocket.close(code=4004, reason="Room not found")
            return
        
        # Accept connection and add to manager
        await manager.connect(websocket, room_id)
        
        # Send initial room state
        await websocket.send_json({
            "type": "init",
            "code": room.code,
            "language": room.language
        })
        
        try:
            while True:
                data = await websocket.receive_json()
                
                if data["type"] == "code_update":
                    # Update database
                    room.code = data["code"]
                    room.updated_at = datetime.utcnow()
                    db.commit()
                    
                    # Broadcast to other users in the room
                    await manager.broadcast(room_id, {
                        "type": "code_update",
                        "code": data["code"],
                        "userId": data.get("userId")
                    }, exclude=websocket)
                
                elif data["type"] == "cursor_update":
                    # Broadcast cursor position to other users
                    await manager.broadcast(room_id, {
                        "type": "cursor_update",
                        "userId": data["userId"],
                        "userName": data.get("userName"),
                        "position": data["position"]
                    }, exclude=websocket)
        
        except WebSocketDisconnect:
            manager.disconnect(websocket, room_id)
    
    finally:
        db.close()


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
