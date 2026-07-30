import numpy as np
from sklearn.datasets import fetch_california_housing
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_squared_error, r2_score
import lightgbm as lgb

# Load data
data = fetch_california_housing()
X, y = data.data, data.target

# ==========================================
# 1. CLEAN WORKFLOW (No Leakage)
# ==========================================
X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)

scaler_clean = StandardScaler()
X_train_clean = scaler_clean.fit_transform(X_train) # Fit ONLY on train
X_val_clean = scaler_clean.transform(X_val)         # Transform val

model_clean = lgb.LGBMRegressor(random_state=42, verbose=-1)
model_clean.fit(X_train_clean, y_train)

y_pred_clean = model_clean.predict(X_val_clean)
rmse_clean = np.sqrt(mean_squared_error(y_val, y_pred_clean))
r2_clean = r2_score(y_val, y_pred_clean)

# ==========================================
# 2. LEAKY WORKFLOW (Fit Scaler on Full Data)
# ==========================================
scaler_leaky = StandardScaler()
X_scaled_full = scaler_leaky.fit_transform(X) # <-- LEAK: Scaler sees EVERYTHING first!

X_train_leaky, X_val_leaky, y_train_leaky, y_val_leaky = train_test_split(
    X_scaled_full, y, test_size=0.2, random_state=42
)

model_leaky = lgb.LGBMRegressor(random_state=42, verbose=-1)
model_leaky.fit(X_train_leaky, y_train_leaky)

y_pred_leaky = model_leaky.predict(X_val_leaky)
rmse_leaky = np.sqrt(mean_squared_error(y_val_leaky, y_pred_leaky))
r2_leaky = r2_score(y_val_leaky, y_pred_leaky)

# ==========================================
# 3. COMPARISON & INFLATION
# ==========================================
print(f"Clean Validation  -> RMSE: {rmse_clean:.4f}, R^2: {r2_clean:.4f}")
print(f"Leaky Validation  -> RMSE: {rmse_leaky:.4f}, R^2: {r2_leaky:.4f}")
print("-" * 50)
print(f"Artificial R^2 Gain: +{(r2_leaky - r2_clean):.4f}")
print(f"Artificial RMSE Drop: -{(rmse_clean - rmse_leaky):.4f} (~${(rmse_clean - rmse_leaky)*100000:,.2f})")