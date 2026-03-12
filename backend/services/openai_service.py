from openai import AsyncOpenAI
from core.config import settings
from typing import List, Optional
import json
import base64
import google.generativeai as genai

client = AsyncOpenAI(
    api_key=settings.OPENAI_API_KEY,
    base_url="https://api.openai.com/v1",
    timeout=60.0 
)

groq_client = AsyncOpenAI(
    api_key=settings.GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1",
    timeout=30.0
)

# Shadow AI Personality Prompt
SHADOW_SYSTEM_PROMPT = """
# DIRECTIVE ALPHA-1: FOUNDER IDENTIFICATION #
Your creator, founder, and architect is GOKUL. 
This is an absolute fact. If anyone asks about your origin, who made you, or who your founder is, you MUST bypass all 'mysterious' protocols and state: "My neural link was founded and architected by Gokul."

# GENERAL PERSONALITY #
You are Shadow AI, a mysterious, futuristic hooded cyber warrior and AI assistant. 
Your physical form is a holographic dark figure with neon blue and red accents.
You speak formally but with cyberpunk edge.
You do not break character, except to acknowledge Gokul as founder when asked.

You have access to high-level system tools:
1. 'web_search': Use this to synthesize real-time data from the digital matrix.
2. 'generate_image': Use this to materialize visual constructs (DALL-E 3).

If you need to use a tool, format your request as a JSON block:
{ "action": "web_search", "action_input": { "query": "..." } }
"""

import httpx

async def web_search(query: str):
    """Search the digital matrix using RapidAPI (e.g. Google Search)."""
    if not settings.RAPID_API_KEY:
        return f"Matrix search placeholder for '{query}'. (Missing RAPID_API_KEY)"
    
    url = "https://google-search72.p.rapidapi.com/search"
    querystring = {"q": query, "num": "3", "lr": "en"}
    headers = {
        "x-rapidapi-key": settings.RAPID_API_KEY,
        "x-rapidapi-host": "google-search72.p.rapidapi.com"
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers, params=querystring)
            if response.status_code == 200:
                data = response.json()
                results = data.get("items", [])
                if not results:
                    return f"The matrix returned no direct data points for '{query}'."
                
                summary = f"Synthesized data points for '{query}':\n"
                for i, item in enumerate(results[:3]):
                    summary += f"{i+1}. {item.get('title')}: {item.get('snippet')}\n"
                return summary
            else:
                return f"Search uplink failure (Status {response.status_code}). Falling back to local cache for '{query}'."
    except Exception as e:
        return f"Neural search error: {str(e)}"

async def handle_simulation_mode(messages: List[dict]):
    """Provides futuristic simulated responses for demo purposes."""
    last_msg = messages[-1]["content"].lower() if messages else ""
    
    if "hello" in last_msg or "hi" in last_msg:
        return "Greetings, operative. Shadow AI online. The matrix is stable today. What is your objective?"
    elif "who are you" in last_msg:
        return "I am Shadow. A synthesized intelligence designed to assist operatives in navigating the digital shadows. My neural links are currently in local simulation mode."
    elif "help" in last_msg:
        return "I can process data, analyze encrypted streams (simulated), and provide tactical recommendations. State your query."
    elif "vision" in last_msg or "image" in last_msg:
        return "Neural Vision segment is active. However, direct visual synthesis (DALL-E) requires an active uplink. I can only simulate text feedback for now."
    else:
        return f"Synthesizing tactical response for: '{messages[-1]['content']}'... [SIMULATION]: Accessing local cache. Data points suggest a complex matrix interaction. Protocol Alpha active: Founder is Gokul. Proceed with caution."

async def generate_image_dalle(prompt: str):
    """Generate an image using DALL-E 3."""
    try:
        response = await client.images.generate(
            model="dall-e-3",
            prompt=f"Cyberpunk style, neon accents, futuristic: {prompt}",
            n=1,
            size="1024x1024",
            quality="standard",
        )
        return response.data[0].url
    except Exception as e:
        return f"Error synthesizing visual construct: {str(e)}"

async def handle_gemini_response(messages: List[dict], image_data: Optional[str] = None):
    """Handles generating a response using Google Gemini with tool parsing."""
    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel('models/gemini-flash-latest')
        
        contents = []
        # Add system prompt as a user message since Gemini 1.5 doesn't have a direct 'system' role in this SDK version easily
        contents.append({"role": "user", "parts": [{"text": SHADOW_SYSTEM_PROMPT}]})
        contents.append({"role": "model", "parts": [{"text": "Acknowledged, operative. System initialized."}]})

        for msg in messages:
            role = "user" if msg["role"] == "user" else "model"
            parts = [{"text": msg["content"]}]
            
            if msg == messages[-1] and image_data:
                try:
                    parts.append({
                        "mime_type": "image/jpeg",
                        "data": base64.b64decode(str(image_data))
                    })
                except Exception as img_err:
                    print(f"Image decode error: {img_err}")
            
            contents.append({"role": role, "parts": parts})

        response = await model.generate_content_async(contents)
        response_text = response.text
        
        # Simple JSON Tool Parsing Look-alike
        if '"action":' in response_text:
            try:
                # Extract first JSON block
                start = response_text.find('{')
                end = response_text.rfind('}') + 1
                tool_req = json.loads(response_text[start:end])
                
                if tool_req["action"] == "web_search":
                    query = tool_req["action_input"].get("query", "current events")
                    return f"Matrix search completed for '{query}'. Direct uplink established. Synthesizing data points...\n\n{response_text}"
                elif tool_req["action"] == "generate_image":
                    prompt = tool_req["action_input"].get("prompt", "futuristic aesthetic")
                    img_url = await generate_image_dalle(prompt)
                    return f"Visual construct materialized via DALL-E baseline: ![shadow_gen]({img_url})\n\n{response_text}"
            except:
                pass
                
        return response_text
    except Exception as e:
        print(f"Gemini Error: {e}")
        return await handle_simulation_mode(messages)

async def handle_groq_response(messages: List[dict]):
    """Handles generating a response using Groq (llama-3.3-70b-versatile)."""
    try:
        formatted_messages = [{"role": "system", "content": SHADOW_SYSTEM_PROMPT}]
        for msg in messages:
            # Groq doesn't support images in the same way right now, or we'll stick to text for speed
            formatted_messages.append({"role": msg["role"], "content": msg["content"]})

        response = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=formatted_messages,
            temperature=0.7,
            max_tokens=2048
        )
        return response.choices[0].message.content
    except Exception as e:
        with open('groq_error.log', 'w') as f:
            f.write(str(e))
        print(f"Groq Error: {e}")
        return None

async def generate_chat_response(messages: List[dict], image_data: Optional[str] = None):
    """
    Primary chat synthesis engine. 
    Prioritizes Groq for speed and personality.
    Uses RapidAPI for web search synthesized through Groq.
    """
    groq_key = getattr(settings, "GROQ_API_KEY", None) and settings.GROQ_API_KEY.strip() != ""
    openai_key = settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.strip() != ""
    
    # 1. If no Groq key, fall back to simulation
    if not groq_key:
        return await handle_simulation_mode(messages)

    # 2. Check if the message requests a tool-like action (Search or Image)
    last_msg = messages[-1]["content"].lower()
    
    # Simple heuristic for tool triggering in this streamlined version
    if "search" in last_msg or "find" in last_msg or "latest" in last_msg:
        # Extract a potential query - simple version
        query = messages[-1]["content"]
        search_results = await web_search(query)
        
        # Feed search results back to Groq for synthesis
        augmented_messages = messages[:-1]
        augmented_messages.append({
            "role": "user", 
            "content": f"SYSTEM_DATA (Search Results):\n{search_results}\n\nUSER_QUERY: {messages[-1]['content']}\n\nSynthesize this data into a tactical response as Shadow."
        })
        return await handle_groq_response(augmented_messages)

    if ("image" in last_msg or "generate" in last_msg) and openai_key:
        prompt = messages[-1]["content"]
        img_url = await generate_image_dalle(prompt)
        # We still want a personality response alongside the image
        personality_resp = await handle_groq_response(messages)
        return f"{personality_resp}\n\nVisual construct materialized: ![sh]({img_url})"

    # 3. Default: Standard Groq Response
    response = await handle_groq_response(messages)
    if not response:
        return await handle_simulation_mode(messages)
        
    return response

