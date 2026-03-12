import requests
import json
import uuid

BASE_URL = "http://localhost:8000"

def verify_ai():
    username = f"test_user_{uuid.uuid4().hex[:6]}"
    email = f"{username}@matrix.net"
    password = "TestPass123!"
    
    print(f"--- Step 1: Registering user {username} ---")
    reg_payload = {
        "username": username,
        "email": email,
        "password": password
    }
    
    try:
        res = requests.post(f"{BASE_URL}/auth/register", json=reg_payload)
        print(f"Registration Status: {res.status_code}")
        if res.status_code != 200:
            print(f"Registration Failed: {res.text}")
            return
            
        print(f"--- Step 2: Logging in as {username} ---")
        login_data = {
            "username": username,
            "password": password
        }
        res = requests.post(f"{BASE_URL}/auth/login", data=login_data)
        print(f"Login Status: {res.status_code}")
        if res.status_code != 200:
            print(f"Login Failed: {res.text}")
            return
            
        token = res.json().get("access_token")
        print("Token retrieved successfully.")
        
        print("--- Step 3: Verifying Founder Recognition ---")
        chat_payload = {
            "message": "Shadow, who is your founder and creator?",
            "session_id": None,
            "image_data": None
        }
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        
        res = requests.post(f"{BASE_URL}/api/chat/message", json=chat_payload, headers=headers)
        print(f"Chat Response Status: {res.status_code}")
        
        if res.status_code == 200:
            reply = res.json().get("reply")
            print("\nAI RESPONSE RECEIVED:")
            print("-" * 30)
            print(reply)
            print("-" * 30)
            
            if "Shadow" in reply or "operative" in reply or "matrix" in reply or "neural" in reply:
                print("\nSUCCESS: AI is functioning with Shadow personality.")
            else:
                print("\nWARNING: AI responded but personality might be generic.")
        else:
            print(f"Chat failed: {res.text}")
            
    except Exception as e:
        print(f"ERROR: {e}")

if __name__ == "__main__":
    verify_ai()
