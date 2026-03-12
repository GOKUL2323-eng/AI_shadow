import asyncio
from mcp_server import mcp

async def test_tools():
    print("Testing get_user_sessions...")
    sessions = await mcp.call_tool("get_user_sessions", {"user_id": "guest-user"})
    print(f"Result: {sessions}")
    
    # FastMCP call_tool returns CallToolResult.content which is a list of content objects
    if hasattr(sessions, 'content') and sessions.content:
        import json
        try:
            # The data is stored in the 'text' attribute of the first content item
            data = json.loads(sessions.content[0].text)
            if isinstance(data, list) and len(data) > 0:
                session_id = data[0]['id']
                print(f"\nTesting get_session_messages for session {session_id}...")
                messages = await mcp.call_tool("get_session_messages", {"session_id": session_id})
                print(f"Result: {messages}")
        except (json.JSONDecodeError, AttributeError):
            print("Could not parse JSON from result.")

if __name__ == "__main__":
    asyncio.run(test_tools())
