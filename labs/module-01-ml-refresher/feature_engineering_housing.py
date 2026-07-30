import numpy as np
import pandas as pd
from sklearn.datasets import fetch_california_housing
from sklearn.model_selection import train_test_split
from sklearn.cluster import KMeans
from sklearn.metrics import mean_squared_error, r2_score
import lightgbm as lgb

# 1. Load Data
data = fetch_california_housing(as_frame=True)
df = data.frame.copy()

# 2. Split into Train, Validation, and Test sets FIRST (Prevent Data Leakage)
train_df, temp_df = train_test_split(df, test_size=0.2, random_state=42)
val_df, test_df = train_test_split(temp_df, test_size=0.5, random_state=42)

# =========================================================
# FEATURE ENGINEERING FUNCTION
# =========================================================
def engineer_features(df, kmeans_model=None, fit_kmeans=False):
    df_out = df.copy()
    
    # --- A. Household & Structural Ratios ---
    # Rooms per household (average size of home)
    df_out['rooms_per_household'] = df_out['AveRooms']
    # Bedrooms ratio (percentage of bedrooms relative to total rooms)
    df_out['bedrooms_ratio'] = df_out['AveBedrms'] / (df_out['AveRooms'] + 1e-5)
    # Household size (people per household)
    df_out['people_per_household'] = df_out['AveOccup']
    
    # --- B. Distance to Key California Economic Hubs ---
    # LA Coordinates: 34.0522, -118.2437
    # SF Coordinates: 37.7749, -122.4194
    la_lat, la_lon = 34.0522, -118.2437
    sf_lat, sf_lon = 37.7749, -122.4194
    
    # Euclidean approximation for spatial distance
    df_out['dist_to_LA'] = np.sqrt((df_out['Latitude'] - la_lat)**2 + (df_out['Longitude'] - la_lon)**2)
    df_out['dist_to_SF'] = np.sqrt((df_out['Latitude'] - sf_lat)**2 + (df_out['Longitude'] - sf_lon)**2)
    df_out['min_dist_to_hub'] = np.minimum(df_out['dist_to_LA'], df_out['dist_to_SF'])
    
    # --- C. Geographical K-Means Clustering ---
    coords = df_out[['Latitude', 'Longitude']]
    if fit_kmeans:
        kmeans_model = KMeans(n_clusters=10, random_state=42, n_init=10)
        df_out['geo_cluster'] = kmeans_model.fit_predict(coords)
    else:
        df_out['geo_cluster'] = kmeans_model.predict(coords)
        
    return df_out, kmeans_model

# 3. Apply Transformations Safely
X_train_raw = train_df.drop(columns=['MedHouseVal'])
y_train = train_df['MedHouseVal']

X_val_raw = val_df.drop(columns=['MedHouseVal'])
y_val = val_df['MedHouseVal']

# Fit KMeans on Train ONLY
X_train, kmeans_model = engineer_features(X_train_raw, fit_kmeans=True)
X_val, _ = engineer_features(X_val_raw, kmeans_model=kmeans_model, fit_kmeans=False)

# Make geo_cluster categorical for LightGBM
X_train['geo_cluster'] = X_train['geo_cluster'].astype('category')
X_val['geo_cluster'] = X_val['geo_cluster'].astype('category')

# 4. Train LightGBM Model
model = lgb.LGBMRegressor(n_estimators=100, learning_rate=0.1, random_state=42, verbose=-1)
model.fit(X_train, y_train)

# 5. Evaluate Validation Set
y_val_pred = model.predict(X_val)
val_rmse = np.sqrt(mean_squared_error(y_val, y_val_pred))
val_r2 = r2_score(y_val, y_val_pred)

print("=" * 55)
print(f"ENGINEERED LIGHTGBM VALIDATION PERFORMANCE:")
print(f"  RMSE: {val_rmse:.4f} (~${val_rmse * 100000:,.2f})")
print(f"  R^2:  {val_r2:.4f}")
print("=" * 55)

X_test = test_df.drop(columns=['MedHouseVal'])
# Apply the same feature engineering to the test set
X_test, _ = engineer_features(X_test, kmeans_model=kmeans_model, fit_kmeans=False)
X_test['geo_cluster'] = X_test['geo_cluster'].astype('category')
y_test = test_df['MedHouseVal']


# Final test evaluation on the winning model
y_test_pred_lgb = model.predict(X_test)
test_mse_lgb = mean_squared_error(y_test, y_test_pred_lgb)
test_rmse_lgb = np.sqrt(test_mse_lgb)
test_r2_lgb = r2_score(y_test, y_test_pred_lgb)

print("=" * 50)
print(
    f"FINAL TEST SET PERFORMANCE (LightGBM):"
    f"\n  MSE:  {test_mse_lgb:.4f}"
    f"\n  RMSE: {test_rmse_lgb:.4f} (~${test_rmse_lgb * 100000:,.2f})"
    f"\n  R^2:  {test_r2_lgb:.4f}"
)
print("=" * 50)

import lightgbm as lgb
import matplotlib.pyplot as plt

# Plot Feature Importance
ax = lgb.plot_importance(model, max_num_features=10, height=0.5, importance_type='split')
plt.title("Top 10 Feature Importances (LightGBM Split Count)")
plt.tight_layout()
plt.show()

lgb.plot_importance(model, max_num_features=10, importance_type='gain', title='Top 10 Features by Gain')
plt.show()