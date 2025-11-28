from sqlalchemy import Column, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()


class Room(Base):
    """SQLAlchemy model for collaboration rooms"""
    __tablename__ = "rooms"
    
    id = Column(String, primary_key=True, index=True)
    language = Column(String, nullable=False, default="python")
    code = Column(Text, nullable=False, default="")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f"<Room(id='{self.id}', language='{self.language}')>"
