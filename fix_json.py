import json

with open('firebase-service-account.json', 'r', encoding='utf-8-sig') as f:
    data = json.load(f)

with open('firebase-service-account.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)
print("Fixed BOM")
