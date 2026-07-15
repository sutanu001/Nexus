import pandas as pd
from datetime import datetime

def segment_and_analyze_customers(customers: list[dict], orders: list[dict]) -> list[dict]:
    """
    Computes Recency, Frequency, Monetary (RFM) metrics and updates Churn Risk and Customer Segment.
    customers: [{'id': 'c-1', 'name': 'Acme', 'loyaltyPoints': 20}]
    orders: [{'customerId': 'c-1', 'totalAmount': 500.0, 'createdAt': '2026-06-20T00:00:00Z'}]
    """
    if not customers:
        return []
        
    df_cust = pd.DataFrame(customers)
    
    if not orders:
        # Fallback if no orders exist yet
        results = []
        for c in customers:
            results.append({
                "id": c["id"],
                "name": c["name"],
                "totalSpent": 0.0,
                "orderCount": 0,
                "recencyDays": 999,
                "churnRisk": "HIGH" if c.get("churnRisk") == "HIGH" else "MEDIUM",
                "segment": "NEW"
            })
        return results

    df_orders = pd.DataFrame(orders)
    df_orders['createdAt'] = pd.to_datetime(df_orders['createdAt'])
    
    # Calculate now relative date
    now = datetime.now()
    
    # Calculate RFM aggregates per customer
    rfm_list = []
    for c_id in df_cust['id']:
        cust_orders = df_orders[df_orders['customerId'] == c_id]
        cust_name = df_cust[df_cust['id'] == c_id]['name'].values[0]
        
        if cust_orders.empty:
            rfm_list.append({
                "id": c_id,
                "name": cust_name,
                "totalSpent": 0.0,
                "orderCount": 0,
                "recencyDays": 999,
                "churnRisk": "HIGH",
                "segment": "CHURNED"
            })
            continue
            
        total_spent = float(cust_orders['totalAmount'].sum())
        order_count = len(cust_orders)
        
        last_order_date = cust_orders['createdAt'].max()
        # Calculate diff in days, make sure timezone matches or is naive
        # We can extract timestamp as naive by removing tzinfo if necessary
        last_order_naive = last_order_date.to_pydatetime().replace(tzinfo=None)
        recency_days = (now - last_order_naive).days
        
        # Determine segments based on simple heuristics
        # VIP: high spending or frequent orders
        # CHURN RISK: has order history, but hasn't purchased in > 60 days
        # NEW: recent order, low frequency
        # REGULAR: moderate spend, frequent orders
        
        churn_risk = "LOW"
        segment = "REGULAR"
        
        if recency_days > 90:
            churn_risk = "HIGH"
            segment = "CHURNED"
        elif recency_days > 45:
            churn_risk = "MEDIUM"
            segment = "CHURN RISK"
        else:
            churn_risk = "LOW"
            
        if segment != "CHURNED" and segment != "CHURN RISK":
            if total_spent > 2000 or order_count >= 5:
                segment = "VIP"
            elif order_count == 1:
                segment = "NEW"
            else:
                segment = "REGULAR"
                
        rfm_list.append({
            "id": c_id,
            "name": cust_name,
            "totalSpent": round(total_spent, 2),
            "orderCount": order_count,
            "recencyDays": max(0, recency_days),
            "churnRisk": churn_risk,
            "segment": segment
        })
        
    return rfm_list
