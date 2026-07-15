from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional, Any

from forecast import predict_sales_trend, predict_stockout
from segment import segment_and_analyze_customers
from chatbot import answer_query

app = FastAPI(title="NexusERP AI Core Service", version="1.0.0")

# Enable CORS for all local requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic schemas for request validation
class SalesForecastRequest(BaseModel):
    sales_data: List[Dict[str, Any]]
    days: Optional[int] = 30

class StockoutForecastRequest(BaseModel):
    transactions: List[Dict[str, Any]]
    current_stock: int
    reorder_level: int

class SegmentationRequest(BaseModel):
    customers: List[Dict[str, Any]]
    orders: List[Dict[str, Any]]

class ChatbotRequest(BaseModel):
    query: str
    db_context: Dict[str, Any]

@app.get("/")
def read_root():
    return {"status": "running", "service": "NexusERP AI Engine"}

@app.post("/forecast/sales")
def forecast_sales(req: SalesForecastRequest):
    try:
        res = predict_sales_trend(req.sales_data, req.days)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/forecast/stockout")
def forecast_stockout(req: StockoutForecastRequest):
    try:
        res = predict_stockout(req.transactions, req.current_stock, req.reorder_level)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/customer/segmentation")
def segment_customers(req: SegmentationRequest):
    try:
        res = segment_and_analyze_customers(req.customers, req.orders)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chatbot/query")
def chat_query(req: ChatbotRequest):
    try:
        res = answer_query(req.query, req.db_context)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=5000)
