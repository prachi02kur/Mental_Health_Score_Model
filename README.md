# Mental_Health_Score_Model
# Student Mental Health Score Predictor

A web app that estimates a student’s mental health score from their social media use, study, sleep, physical activity and stress level. It uses a Random Forest regression model served by a FastAPI backend, with a plain HTML, CSS and JavaScript frontend.

**API:** https://mental-health-score-model-3-pgjc.onrender.com/

> This is a model estimate for learning purposes, not a medical diagnosis. If you are struggling, talk to a counsellor or someone you trust.

## Features

- Form for demographics, social media habits and daily routine
- Visual breakdown of the hours in your day
- Predicted score shown out of 10
- Input validation in the API using Pydantic

## Tech stack

- **Model:** scikit-learn 1.7.2, pandas, joblib
- **Backend:** FastAPI, Uvicorn
- **Frontend:** HTML, CSS, JavaScript
- **Hosting:** Render

## Model

The dataset has 5,000 records and 13 columns (4,998 after removing duplicates). The data was split 70% for training and 30% for testing.

Preprocessing is part of the saved pipeline: a log transform for study hours, scaling for numeric features, ordinal encoding for stress level and one-hot encoding for the other categories. Countries outside the ten most frequent values are grouped as `Other`.

| Model | Training R² | Test R² | MAE | RMSE |
|---|---|---|---|---|
| Linear Regression | 0.724 | 0.740 | 0.536 | 0.676 |
| **Random Forest (default)** | 0.981 | **0.878** | **0.347** | **0.464** |
| Random Forest (tuned) | 0.955 | 0.865 | 0.369 | 0.487 |

The default Random Forest was saved because it had the best test results. The gap between its training and test R² suggests some overfitting.

## Project structure

```
├── main.py                                  # FastAPI app
├── Mental_Health_Model.pkl                  # Trained pipeline
├── Student_Mental_Health_Prediction.ipynb   # Analysis and training
├── Student Social Media And Mental Health Impact.csv
├── index.html, style.css, script.js         # Frontend
├── load.py                                  # Prints the saved model
└── requirements.txt
```

## Run locally

```bash
git clone https://github.com/prachi02kur/Mental_Health_Score_Model.git
cd Mental_Health_Score_Model

python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt

uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`, with interactive docs at `/docs`.

To use the frontend with your local API, set the first line of `script.js` to:

```js
const API_URL = "http://127.0.0.1:8000/predict";
```

Then open `index.html` in your browser.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Welcome message |
| POST | `/predict` | Returns the predicted score |

Example request body:

```json
{
  "age": 20,
  "gender": "Female",
  "country": "India",
  "academic_level": "Undergraduate",
  "most_used_platform": "Instagram",
  "purpose_of_use": "Entertainment",
  "avg_daily_usage_hours": 4,
  "daily_unlocks": 80,
  "study_hours": 4,
  "physical_activity_hours": 1,
  "sleep_hours_per_night": 7,
  "stress_level": "Medium"
}
```

Example response:

```json
{ "predicted_mental_health_score": 6.52 }
```

## Deploy on Render

- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`

Keep `scikit-learn==1.7.2` pinned. The saved model fails to load on 1.10.0. If you upgrade scikit-learn, retrain and save the model again.
