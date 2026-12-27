import numpy as np
import pandas as pd

def make_features(df):
    """One row per day. Every column uses that day and earlier days only."""
    out = df[["date", "rain", "humidity", "cloud", "sun", "pressure", "wind", "t_max", "t_min"]].copy()
    out["rain_3d"] = df["rain"].rolling(3).sum()                  # is the ground already wet?
    out["wet_7d"] = (df["rain"] >= 2.5).rolling(7).mean()         # how rainy was this week?
    out["pressure_change"] = df["pressure"].diff()                # falling pressure often means rain
    out["humidity_change"] = df["humidity"].diff()
    out["t_range"] = df["t_max"] - df["t_min"]                    # cloudy days have a small range
    angle = 2 * np.pi * df["date"].dt.dayofyear / 365.25          # the year as a circle
    out["season_sin"], out["season_cos"] = np.sin(angle), np.cos(angle)
    return out
