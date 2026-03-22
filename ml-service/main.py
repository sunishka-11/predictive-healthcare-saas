from fastapi import FastAPI
from pydantic import BaseModel
import uvicorn
import pickle
import numpy as np

app = FastAPI(title="Predictive Health ML API")

# Load the trained ML model when the server starts
with open("health_model.pkl", "rb") as f:
    model = pickle.load(f)

class PatientFeatures(BaseModel):
    age: int
    systolic_bp: int
    diastolic_bp: int
    cholesterol_mg: int

@app.get("/health")
def read_health():
    return {"status": "ML Microservice is active and ready for data!"}

@app.post("/predict")
def predict_risk(features: PatientFeatures):
    # 1. Convert the JSON payload into a format scikit-learn understands (a 2D numpy array)
    input_data = np.array([[
        features.age, 
        features.systolic_bp, 
        features.diastolic_bp, 
        features.cholesterol_mg
    ]])
    
    # 2. Ask the model for a prediction (0 = Low, 1 = High)
    prediction = model.predict(input_data)[0]
    
    # 3. Ask the model how confident it is (Probability)
    probability = model.predict_proba(input_data)[0][1] 
    
    risk_level = "High" if prediction == 1 else "Low"
    
    return {
        "risk_score": round(probability, 2),
        "risk_level": risk_level,
        "features_analyzed": features.model_dump()
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)