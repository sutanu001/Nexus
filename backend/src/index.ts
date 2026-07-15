import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { login, getProfile } from './controllers/auth.controller';
import {
  authenticateJWT,
  authorizeRoles
} from './middleware/auth';
import {
  getCategories,
  getProducts,
  createProduct,
  updateProduct,
  getInventoryTransactions,
  adjustInventory,
  getWarehouses,
  getSalesOrders,
  createSalesOrder,
  getCrossSellSuggestions,
  getCustomers,
  createCustomer,
  addCustomerActivity,
  getCustomerSegmentation,
  getSuppliers,
  getPurchaseOrders,
  createPurchaseOrder,
  receivePurchaseOrder,
  getEmployees,
  getDepartments,
  recordAttendance,
  getPayrolls,
  generatePayroll,
  updatePayrollStatus,
  getExpenses,
  createExpense,
  getFinanceSummary,
  chatbotQuery,
  getSalesForecast,
  getStockoutForecasts,
  getActivityLogs,
  getNotifications,
  dismissNotification,
  globalSearch,
  deleteProduct,
  updateSalesOrder,
  deleteSalesOrder,
  updateCustomer,
  deleteCustomer,
  updateSupplier,
  deleteSupplier,
  updatePurchaseOrder,
  deletePurchaseOrder,
  updateEmployee,
  deleteEmployee,
  updateExpense,
  deleteExpense,
  deletePayroll
} from './controllers/erp.controller';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Enable Helmet HTTP security headers
app.use(helmet());

// Origin-locked CORS configuration
const allowedOrigins = ['http://localhost:3000'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());

// General API request rate limiter (max 200 requests per minute)
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  message: { error: 'Too many requests from this IP, please try again after a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', generalLimiter);

// Brute-force auth limiter (max 10 login attempts per 15 minutes)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', loginLimiter);

// Public Routes
app.get('/health', (req, res) => res.json({ status: 'OK', service: 'NexusERP Backend' }));
app.post('/api/auth/login', login);

// Authenticated Session Profile
app.get('/api/auth/profile', authenticateJWT, getProfile);

// Global Search & Notification alerts
app.get('/api/search', authenticateJWT, globalSearch);
app.get('/api/notifications', authenticateJWT, getNotifications);
app.put('/api/notifications/dismiss/:id', authenticateJWT, dismissNotification);

// Products CRUD
  app.get('/api/products', authenticateJWT, getProducts);
  app.get('/api/categories', authenticateJWT, getCategories);
app.post('/api/products', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), createProduct);
app.put('/api/products/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), updateProduct);
app.delete('/api/products/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deleteProduct);

// Inventory Log movements
app.get('/api/inventory/transactions', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'WAREHOUSE_EMPLOYEE', 'ACCOUNTANT']), getInventoryTransactions);
app.post('/api/inventory/adjust', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'WAREHOUSE_EMPLOYEE']), adjustInventory);
app.get('/api/inventory/warehouses', authenticateJWT, getWarehouses);

// Sales & Cross-selling Recommendations
app.get('/api/sales', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT']), getSalesOrders);
app.post('/api/sales', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'SALES_EMPLOYEE']), createSalesOrder);
app.put('/api/sales/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'SALES_EMPLOYEE']), updateSalesOrder);
app.delete('/api/sales/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deleteSalesOrder);
app.get('/api/sales/cross-sell/:productId', authenticateJWT, getCrossSellSuggestions);

// CRM Customers Profile timelines
app.get('/api/customers', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT']), getCustomers);
app.post('/api/customers', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'SALES_EMPLOYEE']), createCustomer);
app.put('/api/customers/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE']), updateCustomer);
app.delete('/api/customers/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deleteCustomer);
app.post('/api/customers/activity/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE']), addCustomerActivity);
app.get('/api/customers/segmentation', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), getCustomerSegmentation);

// Suppliers
app.get('/api/suppliers', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE']), getSuppliers);
app.put('/api/suppliers/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), updateSupplier);
app.delete('/api/suppliers/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deleteSupplier);

// Purchasing workflow
app.get('/api/purchase-orders', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE']), getPurchaseOrders);
app.post('/api/purchase-orders', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), createPurchaseOrder);
app.put('/api/purchase-orders/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE']), updatePurchaseOrder);
app.delete('/api/purchase-orders/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deletePurchaseOrder);
app.post('/api/purchase-orders/receive/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'WAREHOUSE_EMPLOYEE']), receivePurchaseOrder);

// Employees HR
app.get('/api/employees', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), getEmployees);
app.put('/api/employees/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), updateEmployee);
app.delete('/api/employees/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), deleteEmployee);
app.get('/api/departments', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER']), getDepartments);
app.post('/api/employees/attendance', authenticateJWT, recordAttendance);

// Payroll
app.get('/api/payroll', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), getPayrolls);
app.post('/api/payroll', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), generatePayroll);
app.put('/api/payroll/status/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), updatePayrollStatus);
app.delete('/api/payroll/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), deletePayroll);

// Finance & Operating Expenses
app.get('/api/expenses', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), getExpenses);
app.post('/api/expenses', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), createExpense);
app.put('/api/expenses/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), updateExpense);
app.delete('/api/expenses/:id', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'ACCOUNTANT']), deleteExpense);
app.get('/api/finance/summary', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT']), getFinanceSummary);

// AI forecasting & Chatbot assistant
app.post('/api/ai/chatbot', authenticateJWT, chatbotQuery);
app.get('/api/ai/forecast/sales', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT']), getSalesForecast);
app.get('/api/ai/forecast/stockout', authenticateJWT, authorizeRoles(['SUPER_ADMIN', 'MANAGER', 'WAREHOUSE_EMPLOYEE']), getStockoutForecasts);

// System Activity Log
app.get('/api/activity-logs', authenticateJWT, authorizeRoles(['SUPER_ADMIN']), getActivityLogs);

// Leak-proof Global Error Interceptor Middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error Intercepted:', err.message || err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred. Please contact the administrator.'
  });
});

// Listen
app.listen(PORT, () => {
  console.log(`NexusERP Backend service listening on http://localhost:${PORT}`);
});
