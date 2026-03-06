import json

try:
    with open('firebase-service-account.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    print("Valid JSON")
except Exception as e:
    print(f"Error: {e}")
