import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import pickle

print("Generating synthetic patient data...")
# 1. Generate 1000 fake patient records
np.random.seed(42)
data = {
    'age': np.random.randint(20, 80, 1000),
    'systolic_bp': np.random.randint(90, 180, 1000),
    'diastolic_bp': np.random.randint(60, 120, 1000),
    'cholesterol_mg': np.random.randint(150, 300, 1000)
}
df = pd.DataFrame(data)

# 2. Define the "ground truth" logic for the model to learn
# (High risk if older and high BP/Cholesterol)
def determine_risk(row):
    if row['age'] > 50 and row['systolic_bp'] > 140 and row['cholesterol_mg'] > 240:
        return 1 # High Risk
    elif row['systolic_bp'] > 160:
        return 1 # High Risk
    return 0 # Low Risk

df['high_risk'] = df.apply(determine_risk, axis=1)

X = df[['age', 'systolic_bp', 'diastolic_bp', 'cholesterol_mg']]
y = df['high_risk']

print("Training Random Forest model...")
# 3. Train the model
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X, y)

# 4. Save the trained model to a file so FastAPI can use it
with open('health_model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("Model trained and saved successfully as 'health_model.pkl'!")