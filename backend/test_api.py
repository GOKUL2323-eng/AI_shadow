import requests
import json

def test_api():
    print("Testing API endpoint /api/chat/message...")
    url = "http://localhost:8000/api/chat/message"
    payload = {
        "message": "Verify link status.",
        "session_id": None,
        "image_data": None
    }
    
    try:
        # Note: This might fail if auth is required, but let's see if it returns JSON error or HTML
        response = requests.post(url, json=payload, timeout=5)
        print(f"Status Code: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        
        try:
            data = response.json()
            print("Successfully parsed JSON:")
            print(json.dumps(data, indent=2))
        except ValueError:
            print("FAILURE: Response is not valid JSON.")
            print("First 100 characters of response:")
            print(response.text[:100])
            
    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    test_api()
