import asyncio
import base64
import sys
import os

# Add the current directory to sys.path to find 'services'
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.openai_service import generate_chat_response

async def test_multimodal():
    print("Testing Vision (Multimodal)...")
    # Small placeholder 1x1 black pixel base64
    pixel_b64 = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
    response = await generate_chat_response(
        messages=[{"role": "user", "content": "What is in this image?"}],
        image_data=pixel_b64
    )
    print(f"Response: {response}")

async def test_tools():
    print("\nTesting Tool Calling (Search/Image Gen)...")
    response_search = await generate_chat_response(
        messages=[{"role": "user", "content": "Search the matrix for the latest news on AI."}]
    )
    print(f"Search Response: {response_search}")
    
    response_gen = await generate_chat_response(
        messages=[{"role": "user", "content": "Generate an image of a red cyber samurai."}]
    )
    print(f"Gen Response: {response_gen}")

if __name__ == "__main__":
    # Note: These will fail if the API key in .env is invalid or doesn't have GPT-4o access
    asyncio.run(test_multimodal())
    asyncio.run(test_tools())
