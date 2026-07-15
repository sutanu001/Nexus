import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import datetime, timedelta

def predict_sales_trend(sales_data: list[dict], days_to_forecast: int = 30) -> dict:
    """
    Predicts sales revenue for the next N days using simple linear regression.
    Input sales_data is a list of dicts: [{'date': '2026-06-01', 'amount': 1200.0}, ...]
    """
    if not sales_data or len(sales_data) < 2:
        # Fallback if insufficient data
        return {
            "forecast": [],
            "growth_rate": 0.0,
            "message": "Insufficient historical data for model training."
        }
    
    df = pd.DataFrame(sales_data)
    df['date'] = pd.to_datetime(df['date'])
    # Aggregate sales by date
    df_daily = df.groupby('date')['amount'].sum().reset_index()
    df_daily = df_daily.sort_values('date')
    
    # Check shape again after aggregation
    if len(df_daily) < 2:
        return {
            "forecast": [],
            "growth_rate": 0.0,
            "message": "Insufficient unique dates for linear model."
        }

    # Prepare features: days since start
    start_date = df_daily['date'].min()
    df_daily['days'] = (df_daily['date'] - start_date).dt.days
    
    X = df_daily[['days']].values
    y = df_daily['amount'].values
    
    model = LinearRegression()
    model.fit(X, y)
    
    # Predict future days
    last_day = df_daily['days'].max()
    future_days = np.array([[last_day + i] for i in range(1, days_to_forecast + 1)])
    predictions = model.predict(future_days)
    
    # Construct dates list
    last_date = df_daily['date'].max()
    forecast_results = []
    for i, pred in enumerate(predictions):
        f_date = last_date + timedelta(days=i+1)
        # Avoid negative sales predictions
        val = max(0.0, float(round(pred, 2)))
        forecast_results.append({
            "date": f_date.strftime('%Y-%m-%d'),
            "amount": val
        })
        
    slope = float(model.coef_[0])
    mean_val = float(df_daily['amount'].mean())
    growth_rate = float(round((slope / mean_val) * 100, 2)) if mean_val != 0 else 0.0

    return {
        "forecast": forecast_results,
        "growth_rate": growth_rate,
        "message": f"Forecast generated successfully. Slope is {slope:.2f} per day."
    }

def predict_stockout(transactions: list[dict], current_stock: int, reorder_level: int) -> dict:
    """
    Predicts stockout date and reorder alerts.
    transactions: [{'date': '2026-06-01', 'quantity': -2}] (Sold/Deducted quantities)
    """
    if not transactions or len(transactions) < 3 or current_stock <= 0:
        return {
            "days_remaining": 999,
            "recommended_reorder_date": None,
            "status": "Adequate Stock",
            "usage_rate_per_day": 0.0
        }
        
    df = pd.DataFrame(transactions)
    df['date'] = pd.to_datetime(df['timestamp'])
    
    # Filter only inventory decreases (e.g. sales, transfers, damage)
    df_out = df[df['quantity'] < 0].copy()
    if df_out.empty:
        return {
            "days_remaining": 999,
            "recommended_reorder_date": None,
            "status": "Adequate Stock",
            "usage_rate_per_day": 0.0
        }
        
    df_out['abs_quantity'] = df_out['quantity'].abs()
    
    # Calculate daily usage rate
    min_date = df_out['date'].min()
    max_date = df_out['date'].max()
    total_days = (max_date - min_date).days
    
    if total_days <= 0:
        total_days = 1 # Avoid division by zero
        
    total_used = df_out['abs_quantity'].sum()
    usage_rate = float(total_used) / float(total_days)
    
    if usage_rate <= 0.001:
        return {
            "days_remaining": 999,
            "recommended_reorder_date": None,
            "status": "Adequate Stock",
            "usage_rate_per_day": 0.0
        }
        
    days_remaining = int(current_stock / usage_rate)
    
    # Calculate reorder threshold
    days_to_reorder = max(0, int((current_stock - reorder_level) / usage_rate))
    reorder_date = datetime.now() + timedelta(days=days_to_reorder)
    
    status = "Adequate Stock"
    if days_remaining <= 5:
        status = "CRITICAL"
    elif days_remaining <= reorder_level / usage_rate:
        status = "REORDER_RECOMMENDED"

    return {
        "days_remaining": days_remaining,
        "recommended_reorder_date": reorder_date.strftime('%Y-%m-%d') if days_to_reorder > 0 else datetime.now().strftime('%Y-%m-%d'),
        "status": status,
        "usage_rate_per_day": round(usage_rate, 2)
    }
