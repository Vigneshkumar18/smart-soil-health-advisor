import firebase_admin
from firebase_admin import credentials
from firebase_admin import db as firebase_db

try:
    cred = credentials.Certificate('firebase-service-account.json')
    firebase_admin.initialize_app(cred, {
        'databaseURL': 'https://soil-micro-default-rtdb.firebaseio.com/'
    })
    
    # Delete the service account JSON keys from the root
    ref = firebase_db.reference('/')
    data = ref.get()
    if data and isinstance(data, dict):
        for key in list(data.keys()):
            if key != "Soil":
                firebase_db.reference(f'/{key}').delete()
                print(f"Deleted /{key}")
    
    print("Database cleansed")
except Exception as e:
    print(str(e))
