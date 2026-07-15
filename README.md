# NexusERP AI — AI-Powered Business Operating System

NexusERP AI is a senior-grade, distributed business operating system designed for small-to-medium retail shops, distributors, manufacturers, and service businesses. It provides business owners with a premium, real-time operating dashboard to manage products, inventory logs, purchase orders, CRM accounts, employee attendance, payroll disbursements, and corporate expenditures.

Rather than a simple front-end CRUD wrapper, NexusERP AI is built as a **multi-process distributed architecture** linking a responsive **Next.js 15 client portal**, a hardened **Express.js REST API gateway**, and a **Python FastAPI analytics microservice** running machine learning predictors and a natural NLP chatbot orchestrator.


https://github.com/user-attachments/assets/b5cc9c56-d889-49a9-b83d-bfbd0f38135d


---

## 🚀 Key Engineering & Security Highlights

This codebase serves as a portfolio piece demonstrating production-grade software engineering, security hardening, relational modeling, and AI integration:

*   **🔒 Hardened Express Security & Rate Limits**: Configured `helmet` security middleware to block clickjacking and XSS, locked down Cross-Origin Resource Sharing (CORS) strictly to trusted client origins (`http://localhost:3000`), and integrated IP-based request rate-limiters (200 requests/minute general limit, and a strict 10 trials per 15 minutes limit on authentication endpoints).
*   **🛡️ Leak-Proof Express Error Handler Interceptor**: Implemented a global custom error handler that logs system exceptions internally while returning clean, user-friendly responses. This prevents information disclosure leaks of Prisma SQL queries, SQLite schema mappings, or stack traces to the public internet.
*   **🎭 Dynamic Role-Based Access Control (RBAC)**: Supports 5 database-backed user roles (*Super Admin*, *Manager*, *Sales Employee*, *Warehouse Employee*, *Accountant*) guarded by JWT middleware. Includes a developer profile switcher in the UI that immediately synchronizes Next.js layouts, visual components, and REST route permissions.
*   **🤖 Gemini LLM Agent with Local NLP Failsafe**: Integrates the official Google GenAI SDK (`google-generativeai`) to communicate with the `gemini-1.5-flash` model. 
    *   **Executive Write Controls**: The agent parses chat inputs and generates structured JSON transaction payloads, allowing you to create products, adjust stock, log expenses, or create sales invoices directly from conversation.
    *   **Conversational Teammate Persona**: Guided by system instructions, the agent converses casually like a peer programming partner rather than a rigid robot.
    *   **Zero-Config Fallback Core**: If no `GEMINI_API_KEY` is supplied, the FastAPI microservice automatically degrades gracefully to a local keyword-similarity parser without throwing application exceptions, keeping conversational actions 100% online.
*   **✉️ Gmail Reminder Automation**: Prefills payment reminder messages for outstanding balances. Generates secure redirect anchors using the Google Gmail query schema to open Gmail in a new browser tab with recipients, subjects, and email bodies pre-populated for single-click delivery.
*   **⚙️ Secure API Credentials Management**: Enforces strict environment boundaries. Includes a `.gitignore` layout that prevents accidental commits of local `.env` keys or `dev.db` files, paired with a detailed `.env.template` showing required setup parameters.
*   **📊 Comprehensive Relational Database Architecture**: Uses Prisma ORM with **22 interconnected tables** mapping full logistics pipelines (Purchase Orders $\rightarrow$ Inventory Adjustments $\rightarrow$ Sales Invoices $\rightarrow$ Finance Expenses $\rightarrow$ Activity Logs).
*   **♻️ Cascading Updates & Deletions**: Every major business module features complete interactive CRUD management. All deletion queries perform multi-table relational cleanups (e.g., removing a CRM customer cleans up customer touchpoint timelines first) to protect SQLite integrity constraints.

---

## 🛠️ Technology Stack

| Layer | Technologies Used | Architectural Function |
| :--- | :--- | :--- |
| **Frontend Portal** | Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Recharts, Lucide React | Sleek, dark glassmorphism dashboard, responsive layouts, live charts with hover state transitions. |
| **API Server & DB** | Node.js, Express, TypeScript, Prisma ORM, JSON Web Tokens (JWT), SQLite | REST endpoints, RBAC permission filters, audit loggers, structured database seeder. |
| **AI microservice**| Python 3.10+, FastAPI, Pandas, NumPy, Scikit-Learn, Google GenAI SDK, Uvicorn | Linear regressions for sales trends, daily depletion estimators, RFM segmentation, NLP chatbot core. |

---

## 📊 Relational Database Architecture (22 Tables)

The database schema models realistic enterprise activity and maintains strict database relationships:
*   **Auth & Configuration**: `User`, `Role`, `Company`
*   **Inventory & Products**: `Product`, `Category`, `Warehouse`, `InventoryTransaction`
*   **Purchasing & Logistics**: `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`
*   **Sales & CRM**: `Customer`, `CustomerGroup`, `CustomerTimeline`, `SalesOrder`, `SalesOrderItem`
*   **HR & Payroll**: `Employee`, `Department`, `Attendance`, `Payroll`
*   **Finance & Operations**: `Expense`
*   **Auditing & Notifications**: `ActivityLog`, `Notification`

---

## 🛠️ Setup & Local Quick Start

The repository includes a PowerShell startup orchestrator that concurrently launches all three services in separate terminals.

### Prerequisites
*   Node.js (v20+ recommended)
*   Python (v3.10+ recommended)

### 1. Configure Local Keys
1.  In the root directory, copy the template configuration to create a local `.env`:
    ```bash
    cp .env.template .env
    ```
2.  Open the newly created `.env` file and insert your Google Gemini API Key (`GEMINI_API_KEY`).

### 2. Backend Installation & Seeding
1.  Navigate to `/backend` and install packages:
    ```bash
    cd backend
    npm install
    ```
2.  Push the SQLite database layout and run the seeder:
    ```bash
    npx prisma db push
    npm run prisma:seed
    ```
    *(The seeder generates a full year of sales history, inventory movements, staff payroll records, and system logs).*

### 3. Frontend Installation
1.  Navigate to `/frontend` and install packages:
    ```bash
    cd ../frontend
    npm install
    ```

### 4. AI microservice Installation
1.  Navigate to `/ai_service`, initialize a virtual environment, and install libraries:
    ```bash
    cd ../ai_service
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    ```

### 5. Running the Application Suite
From the root directory of the project, run:
```powershell
.\start_all.ps1
```
This spawns three separate terminal windows:
*   **Client Portal**: `http://localhost:3000` (Next.js)
*   **API Gateway**: `http://localhost:4000` (Express.js)
*   **AI Service**: `http://localhost:5000` (FastAPI)

---

## ⚙️ Interactive Recruiter Walkthrough Guide

When reviewing the project, test these senior-level integrations:

1.  **RBAC Sandbox Switcher**: 
    *   Click the **Profile Switcher** in the topbar.
    *   Switch role to *Sales Employee* $\rightarrow$ notice that Payroll, Finance, and Supplier pages are immediately blocked, and you cannot edit product purchase prices. 
    *   Switch to *Accountant* $\rightarrow$ unlock payroll disbursements and financial aggregates.
2.  **Audit Logs Ledger**: 
    *   Log in as *Super Admin* and check the **Audit Logs** portal. 
    *   Every database mutation—like updating catalog items, deleting order logs, or adjusting warehouse stocks—is captured with timestamp metrics, user names, emails, and action scopes.
3.  **Conversational AI Teammate**: 
    *   Go to the **AI Chat Assistant** page. 
    *   Type: *"Draft a payment reminder email for Sora Retail"* $\rightarrow$ the assistant scans unpaid invoices, prepares a draft email card, and displays an **"Open Gmail"** link that pre-populates your email composition window.
    *   Type: *"mark SO-1007 as paid"* $\rightarrow$ the chatbot recognizes your query, updates the invoice status to PAID in the SQLite database, and confirms the changes conversationally.
4.  **Stockout Predictor**: 
    *   Go to **AI Forecasting**. 
    *   Inspect the **Stockout Predictor Matrix**. The Python microservice uses Pandas to analyze stock depletion rates and estimate the exact number of days remaining until stockout, automatically drafting suggested replenishment dates.
5.  **Interactive Ledger CRUD Actions**:
    *   Navigate to **Products & Inventory**, **CRM Directory**, or **Finance Expenses**.
    *   Use the new **Edit** and **Delete** actions in the tables to modify data on the fly. Deletions automatically perform relational cleanups to avoid database exceptions.
