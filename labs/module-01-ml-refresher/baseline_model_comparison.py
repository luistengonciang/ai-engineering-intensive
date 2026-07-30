import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import Ridge, LinearRegression
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.datasets import fetch_california_housing
import pandas as pd
rng = np.random.default_rng(0)
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_squared_error, r2_score
import lightgbm as lgb
import xgboost as xgb
# Load the dataset
housing = fetch_california_housing(as_frame=True)

# Access feature data (X) and target values (y)
X = housing.data
y = housing.target

# print("Feature matrix shape:", X.shape)      # (20640, 8)
# print("Target vector shape:", y.shape)        # (20640,)
# print()
# print("Feature names:", housing.feature_names)
# df = housing.frame
# print(df.head())
# print()
# 1. Split FIRST (80% train, 10% val, 10% test)
X_train, X_temp, y_train, y_temp = train_test_split(
    X, y, test_size=0.2, random_state=42
)
X_val, X_test, y_val, y_test = train_test_split(
    X_temp, y_temp, test_size=0.5, random_state=42
)

print(f"Train set: {X_train.shape}, Test set: {X_test.shape}")
print(f"Train target: {y_train.shape}, Test target: {y_test.shape}")
print(f"Validation target: {y_val.shape}")

print(f"misssing values: {X_train.isnull().sum().sum()} in training set, {X_test.isnull().sum().sum()} in test set")
#no missing values were in the dataset

#all columns are numbers
pipeline = Pipeline(
    [
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ]
).set_output(transform="pandas") #Convert Preprocessed Output Back to DataFrames (Optional)

X_train_preprocessed = pipeline.fit_transform(X_train)
X_val_preprocessed = pipeline.transform(X_val)
X_test_preprocessed = pipeline.transform(X_test)

dummy_reg = DummyRegressor(strategy="mean")
dummy_reg.fit(X_train_preprocessed, y_train)

# Evaluate baseline on Train set 
y_pred_dummy = dummy_reg.predict(X_test_preprocessed)
mse_dummy = mean_squared_error(y_test, y_pred_dummy)
rmse_dummy = np.sqrt(mse_dummy)
r2_dummy = r2_score(y_test, y_pred_dummy)

print(f"Dummy Regressor - MSE: {mse_dummy:.4f}, RMSE: {rmse_dummy:.4f}, R^2: {r2_dummy:.4f}")

# Evaluate baseline on Validation set first
y_val_pred_dummy = dummy_reg.predict(X_val_preprocessed)
val_mse_dummy = mean_squared_error(y_val, y_val_pred_dummy)
val_r2_dummy = r2_score(y_val, y_val_pred_dummy)

print(
    f"Dummy Regressor (Val)  - MSE: {val_mse_dummy:.4f}, RMSE: {np.sqrt(val_mse_dummy):.4f}, R^2: {val_r2_dummy:.4f}"
)
#do not evaluate on the test set yet.
# metrics:
# Dummy Regressor - MSE: 1.3034, RMSE: 1.1417, R^2: -0.0000
# Dummy Regressor (Val)  - MSE: 1.3180, RMSE: 1.1481, R^2: -0.0010

degrees = [1, 2, 3, 4]
for deg in degrees:
    model = make_pipeline(PolynomialFeatures(degree=deg), StandardScaler(), Ridge(alpha=2))
    model.fit(X_train_preprocessed, y_train)
    y_val_pred = model.predict(X_val_preprocessed)
    val_mse = mean_squared_error(y_val, y_val_pred)
    val_rmse = np.sqrt(val_mse)
    val_r2 = r2_score(y_val, y_val_pred)
    print(
        f"Polynomial Degree {deg} - Validation MSE: {val_mse:.4f}, RMSE: {val_rmse:.4f}, R^2: {val_r2:.4f}"
    )


# Linear Regression:
linear_reg = LinearRegression()
linear_reg.fit(X_train_preprocessed, y_train)

y_val_pred_linear = linear_reg.predict(X_val_preprocessed)
val_mse_linear = mean_squared_error(y_val, y_val_pred_linear)
val_rmse_linear = np.sqrt(val_mse_linear)
val_r2_linear = r2_score(y_val, y_val_pred_linear)
print(f"Linear Regression (Val)    - MSE: {val_mse_linear:.4f}, RMSE: {val_rmse_linear:.4f}, R^2: {val_r2_linear:.4f}")

# --- Option A: LightGBM Regressor ---
lgb_model = lgb.LGBMRegressor(
    n_estimators=100, learning_rate=0.1, random_state=42
)
lgb_model.fit(X_train_preprocessed, y_train)

y_val_pred_lgb = lgb_model.predict(X_val_preprocessed)
val_mse_lgb = mean_squared_error(y_val, y_val_pred_lgb)
print(
    f"LightGBM (Val)                - MSE: {val_mse_lgb:.4f}, RMSE: {np.sqrt(val_mse_lgb):.4f}, R^2: {r2_score(y_val, y_val_pred_lgb):.4f}"
)


# Instantiate XGBoost Regressor
xgb_model = xgb.XGBRegressor(
    n_estimators=100,
    learning_rate=0.1,
    max_depth=6,          # Level-wise depth limit
    random_state=42
)

# Fit on preprocessed training data
xgb_model.fit(X_train_preprocessed, y_train)

# Evaluate on Validation set
y_val_pred_xgb = xgb_model.predict(X_val_preprocessed)
val_mse_xgb = mean_squared_error(y_val, y_val_pred_xgb)

print(f"XGBoost (Val) - MSE: {val_mse_xgb:.4f}, RMSE: {np.sqrt(val_mse_xgb):.4f}, R^2: {r2_score(y_val, y_val_pred_xgb):.4f}")

# Final test evaluation on the winning model
y_test_pred_lgb = lgb_model.predict(X_test_preprocessed)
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

# FINAL TEST SET PERFORMANCE (LightGBM):
#   MSE:  0.2158
#   RMSE: 0.4645 (~$46,449.69)
#   R^2:  0.8345