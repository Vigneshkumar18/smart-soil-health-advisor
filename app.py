from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from models import db, SoilData
import os
import joblib
import pandas as pd
from datetime import datetime
import firebase_admin
from firebase_admin import credentials
from firebase_admin import db as firebase_db

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

base_dir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(base_dir, 'database.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

from api.routes import api_bp
app.register_blueprint(api_bp)

with app.app_context():
    db.create_all()
    # Initialize Firebase Admin INSIDE app context so routes can see it
    try:
        if not firebase_admin._apps:
            cred = credentials.Certificate('firebase-service-account.json')
            firebase_admin.initialize_app(cred, {
                'databaseURL': 'https://soil-micro-default-rtdb.firebaseio.com/'
            })
            print("Firebase Admin SDK initialized successfully")
    except Exception as e:
        print(f"Firebase Admin Initialization Error: {e}")

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
