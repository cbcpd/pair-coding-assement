from fastapi import WebSocket
from typing import Dict, Set, Optional
import json


class ConnectionManager:
    """Manages WebSocket connections for real-time collaboration"""
    
    def __init__(self):
        # Map of room_id -> set of WebSocket connections
        self.active_connections: Dict[str, Set[WebSocket]] = {}
        # Cache current code for each room in memory
        self.room_code_cache: Dict[str, str] = {}
    
    async def connect(self, websocket: WebSocket, room_id: str):
        """Accept and register a new WebSocket connection"""
        await websocket.accept()
        
        if room_id not in self.active_connections:
            self.active_connections[room_id] = set()
        
        self.active_connections[room_id].add(websocket)
        print(f"Client connected to room {room_id}. Total connections: {len(self.active_connections[room_id])}")
    
    def disconnect(self, websocket: WebSocket, room_id: str):
        """Remove a WebSocket connection"""
        if room_id in self.active_connections:
            self.active_connections[room_id].discard(websocket)
            
            # Clean up empty rooms
            if len(self.active_connections[room_id]) == 0:
                del self.active_connections[room_id]
                if room_id in self.room_code_cache:
                    del self.room_code_cache[room_id]
            
            print(f"Client disconnected from room {room_id}")
    
    async def broadcast(
        self, 
        room_id: str, 
        message: dict, 
        exclude: Optional[WebSocket] = None
    ):
        """
        Broadcast a message to all connections in a room
        
        Args:
            room_id: The room to broadcast to
            message: The message dict to send
            exclude: Optional WebSocket to exclude from broadcast (usually the sender)
        """
        if room_id not in self.active_connections:
            return
        
        # Update cache if it's a code update
        if message.get("type") == "code_update":
            self.room_code_cache[room_id] = message["code"]
        
        disconnected = []
        
        for connection in self.active_connections[room_id]:
            if connection == exclude:
                continue
            
            try:
                await connection.send_json(message)
            except Exception as e:
                print(f"Error sending message: {e}")
                disconnected.append(connection)
        
        # Clean up disconnected connections
        for connection in disconnected:
            self.disconnect(connection, room_id)
    
    def get_connection_count(self, room_id: str) -> int:
        """Get the number of active connections in a room"""
        if room_id not in self.active_connections:
            return 0
        return len(self.active_connections[room_id])
    
    def get_cached_code(self, room_id: str) -> Optional[str]:
        """Get cached code for a room"""
        return self.room_code_cache.get(room_id)
    
    def update_code_cache(self, room_id: str, code: str):
        """Update the code cache for a room"""
        self.room_code_cache[room_id] = code
