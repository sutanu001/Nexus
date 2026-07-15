import os
import json
import re
from datetime import datetime
import google.generativeai as genai

def load_dotenv():
    # Search for .env in parent directories or common paths
    paths_to_try = [
        ".env",
        "../.env",
        "../../.env",
        "../backend/.env",
        "backend/.env",
        "ai_service/.env"
    ]
    for path in paths_to_try:
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith("#") and "=" in line:
                            key, val = line.split("=", 1)
                            key = key.strip()
                            val = val.strip().strip('"').strip("'")
                            if key:
                                os.environ[key] = val
                break
            except Exception:
                pass

# Load environmental configs from any local .env file
load_dotenv()

# Setup Gemini API key if present
api_key = os.environ.get("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

def answer_query(query: str, db_context: dict) -> dict:
    """
    NLP QA Chatbot with optional Gemini API integration.
    Failsafe: falls back to keyword-based regex matching if key is missing.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return answer_query_fallback(query, db_context)
        
    try:
        # Construct context summary of database records for Gemini
        products_summary = [
            {
                "id": p.get("id"),
                "sku": p.get("sku"),
                "name": p.get("name"),
                "currentStock": p.get("currentStock"),
                "reorderLevel": p.get("reorderLevel"),
                "purchasePrice": p.get("purchasePrice"),
                "sellingPrice": p.get("sellingPrice")
            }
            for p in db_context.get("products", [])
        ]
        
        customers_summary = [
            {
                "id": c.get("id"),
                "name": c.get("name"),
                "email": c.get("email"),
                "churnRisk": c.get("churnRisk", "LOW"),
                "segment": c.get("segment", "REGULAR")
            }
            for c in db_context.get("customers", [])
        ]
        
        expenses_summary = [
            {
                "category": e.get("category"),
                "amount": e.get("amount"),
                "description": e.get("description", "")
            }
            for e in db_context.get("expenses", [])
        ]
        
        system_instruction = (
            "You are NexusAI, a friendly, casual, and highly helpful ERP business teammate. "
            "IMPORTANT: Speak naturally, casually, and warmly. You sound like a human colleague or teammate. "
            "Use warm, peer openings like 'Hey!', 'Sure thing,', 'I got you,', 'Let me check that for you...'. "
            "Never use rigid machine phrasing like 'Affirmative', 'Understood', 'Processing command', or 'Operation successful'. "
            "Talk in the same conversational, friendly tone that a partner uses when pair programming.\n\n"
            "You have direct read access to the company's real-time databases context provided below. "
            "Always answer questions comprehensively based on the context data. If you don't know, suggest checking the ledger.\n\n"
            "EXECUTIVE WRITE CONTROLS:\n"
            "If the user asks you to perform a write action (such as adjusting inventory counts, logging corporate expenses, registering products, or creating invoices/sales orders), "
            "you MUST output a special JSON payload trigger at the very bottom of your response in the exact format:\n"
            "ActionTrigger: {\"action\": \"ACTION_NAME\", \"payload\": { ... }}\n\n"
            "Valid Actions & Payloads:\n"
            "1. ADJUST_STOCK: payload = {\"productId\": \"<id>\", \"quantity\": <int_adjust_diff>, \"description\": \"<text>\"}\n"
            "2. CREATE_EXPENSE: payload = {\"category\": \"<Utilities|Marketing|Rent|Office Supplies|Salaries|Operating>\", \"amount\": <float>, \"description\": \"<text>\"}\n"
            "3. CREATE_PRODUCT: payload = {\"sku\": \"<sku>\", \"name\": \"<name>\", \"purchasePrice\": <float>, \"sellingPrice\": <float>, \"storageLocation\": \"<location>\"}\n"
            "4. CREATE_SALES_ORDER: payload = {\"customerId\": \"<id>\", \"paymentStatus\": \"PAID\", \"items\": [{\"productId\": \"<id>\", \"quantity\": <int>, \"unitPrice\": <float>}]}\n"
            "5. UPDATE_SALES_ORDER_STATUS: payload = {\"orderNumber\": \"<SO-XXXX>\", \"paymentStatus\": \"PAID\"}\n\n"
            "EMAIL AUTOMATION CONTROLS:\n"
            "If the user asks you to draft a payment reminder email for outstanding balances, you MUST output a special JSON payload at the very bottom of your response in the exact format:\n"
            "EmailDraftTrigger: {\"to\": \"<email>\", \"subject\": \"<text>\", \"body\": \"<text>\"}\n\n"
            f"Here is the database context:\n"
            f"- Products: {json.dumps(products_summary[:15])}\n"
            f"- Customers: {json.dumps(customers_summary[:15])}\n"
            f"- Expenses: {json.dumps(expenses_summary[:15])}\n"
            f"- Total Sales Orders: {len(db_context.get('sales_orders', []))}\n"
        )
        
        # Configure model and generation parameters
        model = genai.GenerativeModel('gemini-1.5-flash', system_instruction=system_instruction)
        response = model.generate_content(query)
        res_text = response.text.strip()
        
        # Parse ActionTrigger
        action = None
        payload = None
        action_match = re.search(r'ActionTrigger:\s*(\{.*\})', res_text, re.DOTALL)
        if action_match:
            try:
                action_data = json.loads(action_match.group(1))
                action = action_data.get("action")
                payload = action_data.get("payload")
                res_text = re.sub(r'ActionTrigger:\s*\{.*\}', '', res_text, flags=re.DOTALL).strip()
            except Exception:
                pass
                
        # Parse EmailDraftTrigger
        email_draft = None
        draft_match = re.search(r'EmailDraftTrigger:\s*(\{.*\})', res_text, re.DOTALL)
        if draft_match:
            try:
                email_draft = json.loads(draft_match.group(1))
                res_text = re.sub(r'EmailDraftTrigger:\s*\{.*\}', '', res_text, flags=re.DOTALL).strip()
            except Exception:
                pass

        return {
            "response": res_text,
            "type": "text",
            "action": action,
            "payload": payload,
            "email_draft": email_draft
        }
    except Exception as e:
        # Fallback to local regex matching on exception
        fallback_res = answer_query_fallback(query, db_context)
        fallback_res["response"] = f"*(Gemini LLM offline. Falling back to local NLP core. Error: {str(e)})*\n\n" + fallback_res["response"]
        return fallback_res

def answer_query_fallback(query: str, db_context: dict) -> dict:
    """
    Original keyword matching NLP agent used as a failsafe fallback.
    """
    q = query.lower().strip()
    
    # 1. Draft Email Reminder
    if any(k in q for k in ["email", "draft", "remind", "invoice message"]):
        customers = db_context.get("customers", [])
        sales_orders = db_context.get("sales_orders", [])
        
        target_cust = None
        for c in customers:
            if c["name"].lower() in q:
                target_cust = c
                break
                
        if target_cust:
            unpaid = [so for so in sales_orders if so["customerId"] == target_cust["id"] and so["paymentStatus"] != "PAID"]
            total_due = sum(so["totalAmount"] for so in unpaid)
            
            subject = f"Friendly Reminder: Outstanding Invoice Payment for {target_cust['name']}"
            body = f"Hi {target_cust['name']},\n\nThis is a friendly reminder regarding your outstanding balance of ${total_due:,.2f} on open invoices with Nexus Tech.\n\nPlease review and settle the payment at your earliest convenience.\n\nBest regards,\nNexusERP Teammate"
            
            msg = f"Hey! I've drafted that payment reminder email for **{target_cust['name']}** regarding their outstanding balance of **${total_due:,.2f}**. Double-check the details and hit the button below to open Gmail directly! Let me know if you need any edits."
            
            return {
                "response": msg,
                "type": "text",
                "email_draft": {
                    "to": target_cust.get("email", ""),
                    "subject": subject,
                    "body": body
                }
            }
        else:
            subject = "Outstanding Payment Reminder"
            body = "Hello,\n\nWe wanted to remind you of your outstanding payment balance on open invoices.\n\nBest regards,\nNexusERP Admin"
            return {
                "response": "Sure thing! I can draft that reminder email. Since I didn't recognize a specific customer name in your prompt, I've set up a general template for you. Check it out and click the button to send it via Gmail.",
                "type": "text",
                "email_draft": {
                    "to": "client@example.com",
                    "subject": subject,
                    "body": body
                }
            }
    
    # 2. Adjust Stock
    if any(k in q for k in ["adjust stock", "write off", "update stock", "set stock"]):
        products = db_context.get("products", [])
        
        target_prod = None
        for p in products:
            if p["name"].lower() in q or p["sku"].lower() in q:
                target_prod = p
                break
                
        qty_match = re.search(r'(-?\d+)', q)
        qty = int(qty_match.group(1)) if qty_match else 0
        
        if target_prod and qty != 0:
            return {
                "response": f"You got it! I will adjust the inventory levels of **{target_prod['name']}** (SKU: {target_prod['sku']}) by **{qty}** units right away.",
                "type": "inventory",
                "action": "ADJUST_STOCK",
                "payload": {
                    "productId": target_prod["id"],
                    "quantity": qty,
                    "description": f"Stock adjustment logged by NexusAI Agent teammate on prompt: '{query}'"
                }
            }
        else:
            return {
                "response": "Ah, I couldn't identify the product name or the adjustment quantity in your request. Mind writing it like: 'adjust stock of SlimBook by -3'?",
                "type": "text"
            }
            
    # 3. Log Expense
    if any(k in q for k in ["record expense", "spent", "log cost", "new expense", "log expense"]):
        amt_match = re.search(r'(\d+(?:\.\d+)?)', q)
        amount = float(amt_match.group(1)) if amt_match else 0.0
        
        category = "Operating"
        for cat in ["Utilities", "Marketing", "Rent", "Office Supplies", "Salaries", "Travel", "Software"]:
            if cat.lower() in q:
                category = cat
                break
                
        if amount > 0.0:
            return {
                "response": f"Got it! I will record a new operating expense of **${amount:,.2f}** under the **{category}** category for us.",
                "type": "finance",
                "action": "CREATE_EXPENSE",
                "payload": {
                    "category": category,
                    "amount": amount,
                    "description": f"Expense recorded by NexusAI Agent coworker on prompt: '{query}'"
                }
            }
        else:
            return {
                "response": "Could you let me know the expense amount? Just say something like: 'record expense of $45 for Software'.",
                "type": "text"
            }

    # 4. Create Product
    if any(k in q for k in ["add product", "create product", "new product", "add sku"]):
        sku_match = re.search(r'sku\s+([a-zA-Z0-9\-]+)', q)
        sku = sku_match.group(1).upper() if sku_match else f"SKU-{int(datetime.now().timestamp())}"
        
        price_match = re.search(r'price\s+\$?(\d+(?:\.\d+)?)', q)
        price = float(price_match.group(1)) if price_match else 49.99
        
        cost_match = re.search(r'cost\s+\$?(\d+(?:\.\d+)?)', q)
        cost = float(cost_match.group(1)) if cost_match else 25.00
        
        name = "New Dynamic Product"
        name_part = re.sub(r'(add product|create product|new product|sku\s+[a-zA-Z0-9\-]+|price\s+\$?\d+|cost\s+\$?\d+)', '', q).strip()
        if name_part:
            name = name_part.title()
            
        return {
            "response": f"Awesome, I'll set up a new catalog entry for **{name}** (SKU: {sku}) with a cost of **${cost:.2f}** and selling price of **${price:.2f}** right now.",
            "type": "products",
            "action": "CREATE_PRODUCT",
            "payload": {
                "sku": sku,
                "name": name,
                "description": f"Product registered dynamically by NexusAI Admin Agent.",
                "brand": "NexusAI",
                "purchasePrice": cost,
                "sellingPrice": price,
                "currentStock": 0,
                "minStock": 5,
                "reorderLevel": 10,
                "storageLocation": "Aisle AI-1"
            }
        }

    # 5. Create Sales Order
    if any(k in q for k in ["create invoice", "sell", "bill", "sales order", "log sale"]):
        customers = db_context.get("customers", [])
        products = db_context.get("products", [])
        
        target_cust = None
        for c in customers:
            if c["name"].lower() in q:
                target_cust = c
                break
                
        target_prod = None
        for p in products:
            if p["name"].lower() in q:
                target_prod = p
                break
                
        qty_match = re.search(r'(\d+)\s+(?:units?|pcs?|items?|of)', q)
        qty = int(qty_match.group(1)) if qty_match else 1
        
        if target_cust and target_prod:
            return {
                "response": f"No problem! I'll record that sales invoice for **{target_cust['name']}** purchasing **{qty}** unit(s) of **{target_prod['name']}**.",
                "type": "finance",
                "action": "CREATE_SALES_ORDER",
                "payload": {
                    "customerId": target_cust["id"],
                    "paymentStatus": "PAID",
                    "items": [
                        {
                            "productId": target_prod["id"],
                            "quantity": qty,
                            "unitPrice": target_prod["sellingPrice"]
                        }
                    ]
                }
            }
        else:
            return {
                "response": "Oh! To log a sale, I'll need to know which client customer is buying and what product they are purchasing. Could you tell me both? For example: 'create invoice for Legacy Goods purchasing 2 SlimBook Air'.",
                "type": "text"
            }

    # 6. Top selling products
    if any(k in q for k in ["best", "top", "selling", "popular"]) and "product" in q:
        products = db_context.get("products", [])
        sales_order_items = db_context.get("sales_order_items", [])
        
        sales_map = {}
        for item in sales_order_items:
            p_id = item["productId"]
            qty = item["quantity"]
            sales_map[p_id] = sales_map.get(p_id, 0) + qty
            
        prod_sales = []
        for p in products:
            p_id = p["id"]
            sold = sales_map.get(p_id, 0)
            prod_sales.append((p["name"], p["sku"], sold))
            
        prod_sales.sort(key=lambda x: x[2], reverse=True)
        top_prods = prod_sales[:3]
        
        if top_prods:
            msg = "Here are the best sellers we've got right now based on recent invoice volume:\n\n"
            for idx, (name, sku, sold) in enumerate(top_prods):
                msg += f"{idx+1}. **{name}** (SKU: {sku}) — {sold} units sold\n"
            return {"response": msg, "type": "products"}
        else:
            return {"response": "Let me see... Ah, it looks like we don't have any recent product sales records to find the top sellers yet.", "type": "text"}
            
    # 6.5 Mark sales order/invoice as paid
    if any(k in q for k in ["as paid", "mark paid", "set paid", "update invoice status", "mark invoice as paid"]) or (("invoice" in q or "order" in q or "so-" in q) and "paid" in q and not "unpaid" in q):
        so_match = re.search(r'(so-\d+)', q)
        if so_match:
            so_number = so_match.group(1).upper()
            return {
                "response": f"Got it! I will update the sales invoice **{so_number}** to **PAID** status in the database teammate.",
                "type": "finance",
                "action": "UPDATE_SALES_ORDER_STATUS",
                "payload": {
                    "orderNumber": so_number,
                    "paymentStatus": "PAID"
                }
            }

    # 7. Unpaid invoices
    if any(k in q for k in ["unpaid", "outstanding", "overdue", "debt"]) or ("invoice" in q and "pay" in q):
        sales_orders = db_context.get("sales_orders", [])
        customers = {c["id"]: c["name"] for c in db_context.get("customers", [])}
        
        unpaid = [so for so in sales_orders if so["paymentStatus"] in ["UNPAID", "PARTIAL"]]
        unpaid.sort(key=lambda x: x["totalAmount"], reverse=True)
        
        if unpaid:
            total_unpaid = sum(so["totalAmount"] for so in unpaid)
            msg = f"Hey, I checked the ledger and we've got **{len(unpaid)}** sales orders with outstanding balances, totaling **${total_unpaid:,.2f}**:\n\n"
            for so in unpaid[:5]:
                cust_name = customers.get(so["customerId"], "Unknown Customer")
                msg += f"- **{so['orderNumber']}** ({cust_name}) — **${so['totalAmount']:,.2f}** (Status: {so['paymentStatus']}, Date: {so['createdAt'][:10]})\n"
            if len(unpaid) > 5:
                msg += f"\nAnd {len(unpaid) - 5} more outstanding invoices."
            return {"response": msg, "type": "finance"}
        else:
            return {"response": "Awesome news! Looks like all our recent sales orders are fully paid up. No outstanding balances here!", "type": "text"}

    # 8. Cheapest supplier
    if any(k in q for k in ["cheap", "supplier", "cost", "purchase"]):
        products = db_context.get("products", [])
        suppliers = {s["id"]: s["name"] for s in db_context.get("suppliers", [])}
        
        if products and suppliers:
            sup_costs = {}
            for p in products:
                s_id = p["supplierId"]
                sup_costs.setdefault(s_id, []).append(p["purchasePrice"])
                
            cheapest = []
            for s_id, prices in sup_costs.items():
                avg_cost = sum(prices) / len(prices)
                sup_name = suppliers.get(s_id, "Unknown Supplier")
                cheapest.append((sup_name, avg_cost, len(prices)))
                
            cheapest.sort(key=lambda x: x[1])
            
            msg = "Sure! I ran the numbers and here are our suppliers ranked by their average purchase cost:\n\n"
            for idx, (name, avg, count) in enumerate(cheapest):
                msg += f"{idx+1}. **{name}** — Average item cost: **${avg:.2f}** (supplies {count} items)\n"
            return {"response": msg, "type": "suppliers"}
        else:
            return {"response": "Let me see... Ah, it looks like we don't have enough product and supplier price logs to compute supplier cost analysis yet.", "type": "text"}

    # 9. Profits analysis
    if "profit" in q or "revenue" in q or "loss" in q:
        sales_orders = db_context.get("sales_orders", [])
        expenses = db_context.get("expenses", [])
        
        total_revenue = sum(so["totalAmount"] for so in sales_orders if so["status"] not in ["CANCELLED", "REFUNDED"])
        total_expenses = sum(exp["amount"] for exp in expenses)
        net_profit = total_revenue - total_expenses
        
        exp_categories = {}
        for exp in expenses:
            exp_categories[exp["category"]] = exp_categories.get(exp["category"], 0) + exp["amount"]
        
        top_exp = sorted(exp_categories.items(), key=lambda x: x[1], reverse=True)
        
        msg = f"I pulled together a quick summary of our recent cash flow performance:\n\n"
        msg += f"- **Gross Revenue**: ${total_revenue:,.2f}\n"
        msg += f"- **Total Operating Expenses**: ${total_expenses:,.2f}\n"
        msg += f"- **Net Profit**: **${net_profit:,.2f}**\n\n"
        
        if top_exp:
            msg += f"Our biggest cash flow expense category is **{top_exp[0][0]}** at **${top_exp[0][1]:,.2f}**, which represents about {top_exp[0][1]/total_expenses*100:.1f}% of our total costs. "
            
        msg += "To optimize our margins, we should reorder high-volume products (like the SlimBook Air 13) that have higher markups and negotiate discounts with our primary suppliers."
        return {"response": msg, "type": "finance"}
        
    # 10. Low stock warnings
    if "stock" in q or "inventory" in q or "run out" in q or "reorder" in q:
        products = db_context.get("products", [])
        low_stock = [p for p in products if p["currentStock"] <= p["reorderLevel"]]
        
        if low_stock:
            msg = f"Hey, I detected **{len(low_stock)}** products running below their reorder levels:\n\n"
            for p in low_stock:
                msg += f"- **{p['name']}** (SKU: {p['sku']}) — **{p['currentStock']}** units left (Reorder Level: {p['reorderLevel']})\n"
            msg += "\nI recommend triggering purchase requests for these products immediately so we don't run out."
            return {"response": msg, "type": "inventory"}
        else:
            return {"response": "Looks like all our products are currently well-stocked above their reorder levels. We are good to go!", "type": "text"}
            
    # Default Fallback
    return {
        "response": "Hey! I'm NexusAI, your ERP teammate. I speak naturally and can help you search databases or run actions. How can I help you today? You can ask me to:\n\n"
                    "- **Draft emails**: 'Draft email reminder to Legacy Goods Co'\n"
                    "- **Adjust stock counts**: 'Adjust stock of SlimBook by -2'\n"
                    "- **Log expenses**: 'Record expense of $45 for Software'\n"
                    "- **Register products**: 'Create product Keyboard sku KB-99 price 20'\n"
                    "- **Record invoices**: 'Create invoice for Legacy Goods purchasing 1 SlimBook'",
        "type": "text"
    }
