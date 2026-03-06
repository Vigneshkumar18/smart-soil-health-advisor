import json
import requests

try:
    with open('firebase-service-account.json') as f:
        cred = json.load(f)
    print("Cred parsed")
except Exception as e:
    print(str(e))
