# NexusERP AI — Frontend Client Portal

This folder contains the frontend client code for **NexusERP AI**, built as a responsive web dashboard designed to provide business owners and warehouse employees with immediate operational insights.

> [!NOTE]
> For the complete system architecture, backend API details, database schemas, and Python AI service setup, please refer to the main repository [Root README.md](../README.md).

---

## 🎨 UI Design System & Aesthetics

The interface is built to prove visual excellence, responsive layout control, and micro-interactions:
*   **Vibrant Color Palette**: Curated dark theme utilizing Tailwind CSS slate scales, custom gradient headers, and HSL highlights.
*   **KPI Metrics Cards**: Displays real-time calculations (e.g. today's revenue, order numbers, low-stock warnings, unpaid invoice aggregates).
*   **Interactive Visual Analytics**: Implements custom Recharts dashboards:
    *   **Gross Revenue vs. Operating Expenses**: An Area Chart showcasing monthly comparisons.
    *   **Asset Category Allocation**: A Pie Chart showcasing department valuations with type-safe formatting tooltips.
*   **Touchpoint Timelines**: Highlights chronological CRM interaction logs and warehouse audit lists.
*   **Role-Based Menu Hiding**: React routes and menu items dynamically show or hide based on the permissions of the authenticated role (Super Admin, Manager, Sales Employee, Warehouse Employee, Accountant).

---

## 🛠️ Tech Stack & Key Libraries

*   **Framework**: Next.js 15 (App Router, Turbopack)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS v4
*   **Icons**: Lucide React
*   **Charts**: Recharts

---

## 🚀 Running Separately

If you wish to run only the Next.js frontend in development mode:

1.  Make sure you have installed packages:
    ```bash
    npm install
    ```
2.  Run the development script:
    ```bash
    npm run dev
    ```
3.  Open [http://localhost:3000](http://localhost:3000) in your browser.

> [!IMPORTANT]
> The frontend depends on the Express API running on port `4000` to fetch data. If the backend is offline, the client uses demo session loggers and fallbacks. To run all services concurrently, run `.\start_all.ps1` from the root workspace folder.
