from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from models.user import UserInDB
from models.chat import ChatMessageRequest
from models.orm import ChatSessionDB, MessageDB
from services.auth_service import get_current_user
from services.db import get_db
from services.openai_service import generate_chat_response
from datetime import datetime

router = APIRouter()

@router.post("/message")
async def send_message(
    request: ChatMessageRequest, 
    current_user: UserInDB = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Allow guests if current_user is None
    user_id = current_user.id if current_user else "guest-user"

    # Check if session exists or create new
    if request.session_id:
        result = await db.execute(
            select(ChatSessionDB)
            .options(selectinload(ChatSessionDB.messages))
            .where(ChatSessionDB.id == request.session_id, ChatSessionDB.user_id == user_id)
        )
        chat_session = result.scalars().first()
        if not chat_session:
            raise HTTPException(status_code=404, detail="Chat session not found")
    else:
        title = request.message[:30] + "..." if len(request.message) > 30 else request.message
        chat_session = ChatSessionDB(
            user_id=user_id,
            title=title
        )
        db.add(chat_session)
        await db.flush() # flush to get the ID for the session
        
    # Add user message
    user_msg = MessageDB(
        session_id=chat_session.id,
        role="user", 
        content=request.message
    )
    db.add(user_msg)
    
    # We need to wait for user message to be in the session list to generate context
    if request.session_id:
        messages_context = [{"role": m.role, "content": m.content} for m in chat_session.messages[-9:]]
    else:
        messages_context = []
        
    messages_context.append({"role": "user", "content": request.message})
    
    # Generate AI response
    ai_response_content = await generate_chat_response(messages_context, image_data=request.image_data)
    
    # Add AI response
    ai_msg = MessageDB(
        session_id=chat_session.id,
        role="assistant", 
        content=ai_response_content
    )
    db.add(ai_msg)
    
    chat_session.updated_at = datetime.utcnow()
    await db.commit()
    
    return {
        "session_id": chat_session.id,
        "reply": ai_response_content
    }

@router.get("/sessions")
async def get_sessions(current_user: UserInDB = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatSessionDB)
        .where(ChatSessionDB.user_id == current_user.id)
        .order_by(ChatSessionDB.updated_at.desc())
    )
    sessions = result.scalars().all()
    
    return [
        {
            "id": session.id,
            "title": session.title,
            "updated_at": session.updated_at
        } for session in sessions
    ]

@router.get("/sessions/{session_id}")
async def get_session_details(session_id: str, current_user: UserInDB = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatSessionDB)
        .options(selectinload(ChatSessionDB.messages))
        .where(ChatSessionDB.id == session_id, ChatSessionDB.user_id == current_user.id)
    )
    session = result.scalars().first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
        
    return {
        "id": session.id,
        "title": session.title,
        "updated_at": session.updated_at,
        "messages": [
            {
                "role": msg.role,
                "content": msg.content,
                "timestamp": msg.timestamp
            } for msg in session.messages
        ]
    }
