"""
SmartSoil - ML Training Script
Trains a RandomForest on Soil Data.csv
Classes: NORMAL SOIL (0) vs MYCORRHIZAL SOIL (1)
Features: N, P, K, Soil Temp, Env Temp, Soil Moisture
Outputs into: models/
"""
import pandas as pd
import numpy as np
import joblib
import os
import json
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, roc_auc_score

CSV_PATH  = "Soil Data.csv"
MODEL_DIR = "models"
FEATURES  = ["Nitrogen","Phosphorus","Potassium","Soil_Temp","Env_Temp","Soil_Moisture"]
CLASS_MAP = {0:"Normal Soil", 1:"Mycorrhizal Soil"}

os.makedirs(MODEL_DIR, exist_ok=True)

print("=" * 58)
print("  SmartSoil - ML Model Training")
print("=" * 58)

raw = pd.read_csv(CSV_PATH, header=None)

df_normal = raw.iloc[3:, [0,1,2,3,4,5]].copy()
df_myco   = raw.iloc[3:, [7,8,9,10,11,12]].copy()
df_normal.columns = FEATURES
df_myco.columns   = FEATURES
df_normal["label"] = 0
df_myco["label"]   = 1

df = pd.concat([df_normal, df_myco], ignore_index=True).dropna()
df[FEATURES] = df[FEATURES].astype(float)

print(f"\nDataset shape: {df.shape}")
print(df["label"].value_counts().rename(CLASS_MAP))

# Save reference ranges
reference_ranges = {}
for label, name in CLASS_MAP.items():
    sub = df[df["label"]==label][FEATURES]
    reference_ranges[name] = {
        f: {"min":round(sub[f].min(),2),"max":round(sub[f].max(),2),
            "mean":round(sub[f].mean(),2),"std":round(sub[f].std(),2)}
        for f in FEATURES
    }
with open(os.path.join(MODEL_DIR,"reference_ranges.json"),"w") as f:
    json.dump(reference_ranges, f, indent=2)
print("\nReference ranges saved -> models/reference_ranges.json")

X = df[FEATURES].values
y = df["label"].values
X_train,X_test,y_train,y_test = train_test_split(X,y,test_size=0.2,random_state=42,stratify=y)

scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s  = scaler.transform(X_test)

print("\nTraining Random Forest...")
rf = RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1)
rf.fit(X_train_s, y_train)

y_pred       = rf.predict(X_test_s)
y_pred_proba = rf.predict_proba(X_test_s)[:,1]
accuracy     = accuracy_score(y_test, y_pred)
auc          = roc_auc_score(y_test, y_pred_proba)
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_scores = cross_val_score(rf, scaler.transform(X), y, cv=cv, scoring="accuracy")

print("\n" + "="*58)
print(f"  Test Accuracy  : {accuracy*100:.2f}%")
print(f"  ROC-AUC Score  : {auc:.4f}")
print(f"  CV Accuracy    : {cv_scores.mean()*100:.2f}% +- {cv_scores.std()*100:.2f}%")
print("\nClassification Report:")
print(classification_report(y_test, y_pred, target_names=list(CLASS_MAP.values())))
print("Confusion Matrix:")
print(confusion_matrix(y_test, y_pred))

print("\nFeature Importances:")
for feat, imp in sorted(zip(FEATURES, rf.feature_importances_), key=lambda x: -x[1]):
    print(f"  {feat:<20} {'|'*int(imp*40)} {imp:.4f}")

joblib.dump(rf,     os.path.join(MODEL_DIR,"soil_classifier.pkl"))
joblib.dump(scaler, os.path.join(MODEL_DIR,"scaler.pkl"))

meta = {
    "features": FEATURES, "classes": {str(k):v for k,v in CLASS_MAP.items()},
    "accuracy": round(accuracy*100,2), "auc": round(auc,4),
    "cv_mean":  round(cv_scores.mean()*100,2), "cv_std": round(cv_scores.std()*100,2),
    "train_size": int(len(X_train)), "test_size": int(len(X_test))
}
with open(os.path.join(MODEL_DIR,"model_meta.json"),"w") as f:
    json.dump(meta, f, indent=2)

print("\nModel  -> models/soil_classifier.pkl")
print("Scaler -> models/scaler.pkl")
print("Meta   -> models/model_meta.json")
print("\nDone!")
