import pandas as pd
from fastapi.testclient import TestClient

from app import app, bundle
from rain_features import make_features

client = TestClient(app)
raw = pd.read_csv("imphal-weather.csv", parse_dates=["date"])


def week_ending(day):
    rows = raw[raw["date"] <= day].tail(7).copy()
    rows["date"] = rows["date"].dt.strftime("%Y-%m-%d")
    return {"days": rows.to_dict("records")}


def test_service_matches_training_code():
    row = make_features(raw).set_index("date").loc[["2025-07-10"]]
    offline = bundle["model"].predict_proba(row[bundle["features"]])[0, 1]
    online = client.post("/predict", json=week_ending("2025-07-10")).json()["chance"]
    assert abs(offline - online) < 0.001


def test_monsoon_is_wetter_than_winter():
    july = client.post("/predict", json=week_ending("2025-07-10")).json()["chance"]
    january = client.post("/predict", json=week_ending("2025-01-10")).json()["chance"]
    assert july > january


def test_impossible_humidity_is_refused():
    week = week_ending("2025-07-10")
    week["days"][-1]["humidity"] = 180
    assert client.post("/predict", json=week).status_code == 422
