from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class SoilData(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Environmental Data
    air_temp = db.Column(db.Float)
    humidity = db.Column(db.Float)
    
    # Soil Data
    soil_temp = db.Column(db.Float)
    soil_moisture = db.Column(db.Float)
    
    # NPK Data
    nitrogen = db.Column(db.Float)
    phosphorus = db.Column(db.Float)
    potassium = db.Column(db.Float)
    
    # Metadata
    device_id = db.Column(db.String(50))

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            "air_temp": self.air_temp,
            "humidity": self.humidity,
            "soil_temp": self.soil_temp,
            "soil_moisture": self.soil_moisture,
            "nitrogen": self.nitrogen,
            "phosphorus": self.phosphorus,
            "potassium": self.potassium,
            "device_id": self.device_id
        }

class Recommendation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    soil_type = db.Column(db.String(100))
    recommended_crops = db.Column(db.String(500))  # Comma separated
    fertilizer_advice = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
