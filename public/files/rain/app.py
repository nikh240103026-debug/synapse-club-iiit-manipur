from datetime import date

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

from rain_features import make_features   # the same code that built the training table

bundle = joblib.load("rain-v1.joblib")
app = FastAPI(title="Rain tomorrow, Imphal")


class Day(BaseModel):
    date: date
    rain: float = Field(ge=0, le=500)
    humidity: float = Field(ge=0, le=100)
    cloud: float = Field(ge=0, le=100)
    sun: float = Field(ge=0, le=45)
    pressure: float = Field(ge=850, le=1000)
    wind: float = Field(ge=0, le=200)
    t_max: float = Field(ge=-5, le=45)
    t_min: float = Field(ge=-10, le=32)


class Week(BaseModel):
    days: list[Day] = Field(min_length=7, max_length=7)   # oldest first, today last


@app.get("/health")
def health():
    return {"status": "ok", "model": "rain-v1"}


@app.post("/predict")
def predict(week: Week):
    df = pd.DataFrame([d.model_dump() for d in week.days])
    df["date"] = pd.to_datetime(df["date"])
    today = make_features(df).tail(1)
    chance = float(bundle["model"].predict_proba(today[bundle["features"]])[0, 1])
    return {"model": "rain-v1", "chance": round(chance, 3), "cover_crop": chance >= bundle["threshold"]}
