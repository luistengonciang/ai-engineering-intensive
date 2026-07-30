# Time Series & Forecasting Notes

A time series is data indexed by time, where observations are not independent — order carries information. Classical decomposition splits a series into trend, seasonality, and a remainder, using an additive or multiplicative model.

Stationarity means a series has statistical properties (mean, variance, autocorrelation) that do not change over time. Most classical models assume stationarity. Differencing removes trend, and seasonal differencing removes seasonality. The Augmented Dickey-Fuller and KPSS tests assess stationarity.

ARIMA combines autoregression, differencing (integration), and a moving-average term. ETS models exponential smoothing of error, trend, and seasonal components. Both are strong, interpretable baselines.

Time series cross-validation must respect temporal order: you never train on the future to predict the past. Use a time-ordered split or rolling-origin evaluation, and always compare against naive and seasonal-naive baselines.

Machine learning approaches reshape forecasting into supervised regression using lag features, rolling-window statistics, and calendar features. Gradient-boosted trees like LightGBM on these features are a very strong forecasting baseline. Every feature must use only past information to avoid leakage.

Time-series foundation models such as Chronos, TimesFM, and Moirai are pretrained on billions of observations and can forecast unseen series zero-shot, with no task-specific training. They are competitive starting points but do not universally beat tuned local models, so benchmarking on your own data remains essential.
