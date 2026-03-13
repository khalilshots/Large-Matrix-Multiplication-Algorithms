import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import joblib
import csv
import os
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.pipeline import Pipeline

# ── Reproducibility ──────────────────────────────────────────────────────────
SEED = 42
np.random.seed(SEED)

# ── Load data ─────────────────────────────────────────────────────────────────
df = pd.read_csv("data/benchmarks.csv")

# Feature engineering
df["log_matrix_size"] = np.log2(df["matrix_size"])
df["cores_inv"] = 1.0 / df["n_cores"]

FEATURES = ["matrix_size", "n_cores", "log_matrix_size", "cores_inv"]
TARGET = "cpu_usage_seconds"

X = df[FEATURES].values
y = df[TARGET].values

# ── Train / val / test split (60/20/20) ───────────────────────────────────────
X_temp, X_test, y_temp, y_test = train_test_split(
    X, y, test_size=0.20, random_state=SEED
)
X_train, X_val, y_train, y_val = train_test_split(
    X_temp, y_temp, test_size=0.25, random_state=SEED  # 0.25 x 0.80 = 0.20
)

print(f"Train: {len(X_train)} | Val: {len(X_val)} | Test: {len(X_test)}")

# ── Models ────────────────────────────────────────────────────────────────────
models = {
    "LinearRegression": Pipeline([
        ("scaler", StandardScaler()),
        ("model", LinearRegression())
    ]),
    "RandomForest": RandomForestRegressor(
        n_estimators=100, max_depth=5, random_state=SEED
    ),
    "GradientBoosting": GradientBoostingRegressor(
        n_estimators=100, max_depth=3, learning_rate=0.1, random_state=SEED
    ),
}

# ── Train, validate, log ──────────────────────────────────────────────────────
results = []
trained = {}

for name, model in models.items():
    model.fit(X_train, y_train)
    trained[name] = model

    val_preds = model.predict(X_val)
    val_rmse = np.sqrt(mean_squared_error(y_val, val_preds))
    val_r2   = r2_score(y_val, val_preds)

    test_preds = model.predict(X_test)
    test_rmse = np.sqrt(mean_squared_error(y_test, test_preds))
    test_r2   = r2_score(y_test, test_preds)

    results.append({
        "run_id": f"{name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
        "model": name,
        "seed": SEED,
        "val_rmse": round(val_rmse, 4),
        "val_r2":   round(val_r2, 4),
        "test_rmse": round(test_rmse, 4),
        "test_r2":   round(test_r2, 4),
        "n_train": len(X_train),
        "features": str(FEATURES),
    })

    print(f"\n{name}")
    print(f"  Val  RMSE={val_rmse:.4f}  R²={val_r2:.4f}")
    print(f"  Test RMSE={test_rmse:.4f}  R²={test_r2:.4f}")

# ── Save experiment log ───────────────────────────────────────────────────────
log_path = "ml/results/experiment_log.csv"
keys = results[0].keys()
with open(log_path, "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=keys)
    writer.writeheader()
    writer.writerows(results)
print(f"\nExperiment log saved → {log_path}")

# ── Save best model ───────────────────────────────────────────────────────────
best = min(results, key=lambda r: r["test_rmse"])
best_model = trained[best["model"]]
checkpoint = f"ml/results/best_model_{best['model']}.pkl"
joblib.dump(best_model, checkpoint)
print(f"Best model: {best['model']} (test RMSE={best['test_rmse']}) → {checkpoint}")

# ── Error analysis ────────────────────────────────────────────────────────────
best_preds = best_model.predict(X_test)
residuals  = y_test - best_preds

# Reconstruct test df for readable error analysis
df_test = df.iloc[
    [i for i in range(len(df)) if i not in
     list(range(len(X_train))) + list(range(len(X_train), len(X_train)+len(X_val)))]
].copy().reset_index(drop=True)

df_test["predicted"] = best_preds
df_test["residual"]  = residuals
df_test["abs_error"] = np.abs(residuals)

print("\n── Top 5 worst predictions (error analysis) ──")
print(df_test.sort_values("abs_error", ascending=False)
      [["matrix_size","n_cores","cpu_usage_seconds","predicted","residual"]].head())

# ── Plot: actual vs predicted ─────────────────────────────────────────────────
plt.figure(figsize=(7, 5))
plt.scatter(y_test, best_preds, color="steelblue", edgecolors="k", alpha=0.8)
plt.plot([y_test.min(), y_test.max()],
         [y_test.min(), y_test.max()], "r--", lw=1.5, label="Perfect fit")
plt.xlabel("Actual CPU Usage (s)")
plt.ylabel("Predicted CPU Usage (s)")
plt.title(f"Actual vs Predicted — {best['model']}")
plt.legend()
plt.tight_layout()
plt.savefig("ml/results/actual_vs_predicted.png", dpi=150)
plt.show()
print("Plot saved → ml/results/actual_vs_predicted.png")

# ── Plot: residuals ───────────────────────────────────────────────────────────
plt.figure(figsize=(7, 4))
plt.bar(range(len(residuals)), residuals, color="salmon", edgecolor="k")
plt.axhline(0, color="black", lw=1)
plt.xlabel("Test Sample Index")
plt.ylabel("Residual (actual − predicted)")
plt.title("Residual Plot — " + best["model"])
plt.tight_layout()
plt.savefig("ml/results/residuals.png", dpi=150)
plt.show()
print("Residual plot saved → ml/results/residuals.png")