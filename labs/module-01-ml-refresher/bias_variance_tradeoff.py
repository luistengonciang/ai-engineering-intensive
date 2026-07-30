import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
def true_f(x): return np.sin(1.5 * np.pi * x)

# Noisy sample; SHUFFLED split so test points are interpolated, not extrapolated
X = rng.uniform(0, 1, 80)
y = true_f(X) + rng.normal(0, 0.15, X.shape)
Xtr, Xte, ytr, yte = train_test_split(X[:, None], y, test_size=0.4, random_state=0)

degrees = [1, 2, 3, 4, 6, 10, 16]
tr_errs, te_errs = [], []
best_deg, best_te = None, 1e9
print(f"{'degree':>6} | {'train RMSE':>10} | {'test RMSE':>10}  <- watch this")
print("-" * 46)
for deg in degrees:
    model = make_pipeline(PolynomialFeatures(deg), Ridge(alpha=1e-6))
    model.fit(Xtr, ytr)
    tr = mean_squared_error(ytr, model.predict(Xtr)) ** 0.5
    te = mean_squared_error(yte, model.predict(Xte)) ** 0.5
    tr_errs.append(tr); te_errs.append(te)
    if te < best_te: best_te, best_deg = te, deg
    print(f"{deg:>6} | {tr:>10.3f} | {te:>10.3f}")

print(f"\nTest RMSE is U-shaped — lowest at degree {best_deg}. The upturn IS overfitting.")

# --- visualize the classic bias-variance U-curve ---
import matplotlib.pyplot as plt
plt.figure(figsize=(6.5, 4))
plt.plot(degrees, tr_errs, 'o-', label='train RMSE', color='#2563eb')
plt.plot(degrees, te_errs, 's-', label='test RMSE', color='#dc2626')
plt.axvline(best_deg, ls='--', color='#16a34a', alpha=.7, label=f'sweet spot (deg {best_deg})')
plt.xlabel('polynomial degree (model complexity)'); plt.ylabel('RMSE')
plt.title('Bias–Variance Trade-off'); plt.legend(); plt.grid(alpha=.3)
plt.ylim(0, min(1.0, max(te_errs) * 1.1)); plt.tight_layout(); plt.show()