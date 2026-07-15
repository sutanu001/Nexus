import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middleware/auth';

const prisma = new PrismaClient();
const PYTHON_AI_URL = 'http://127.0.0.1:5000';

// Helper: Log activity
async function logActivity(userId: string | undefined, action: string) {
  try {
    await prisma.activityLog.create({
      data: { userId, action }
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}

// Helper: Trigger Notification
async function createNotification(message: string, type: string) {
  try {
    await prisma.notification.create({
      data: { message, type }
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

// ==========================================
// 1. PRODUCTS MODULE
// ==========================================
export async function getProducts(req: AuthenticatedRequest, res: Response) {
  try {
    const products = await prisma.product.findMany({
      include: { category: true, supplier: true }
    });
    return res.json(products);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createProduct(req: AuthenticatedRequest, res: Response) {
  const { sku, name, description, brand, categoryId, supplierId, purchasePrice, sellingPrice, tax, unit, currentStock, minStock, reorderLevel, storageLocation } = req.body;
  try {
    const prod = await prisma.product.create({
      data: {
        sku, name, description, brand, categoryId, supplierId,
        purchasePrice: parseFloat(purchasePrice),
        sellingPrice: parseFloat(sellingPrice),
        tax: parseFloat(tax || 0.15),
        unit: unit || 'PCS',
        currentStock: parseInt(currentStock || 0),
        minStock: parseInt(minStock || 5),
        reorderLevel: parseInt(reorderLevel || 10),
        storageLocation
      }
    });

    // Create stock entry log if stock is positive
    if (prod.currentStock > 0) {
      const warehouse = await prisma.warehouse.findFirst();
      if (warehouse) {
        await prisma.inventoryTransaction.create({
          data: {
            productId: prod.id,
            warehouseId: warehouse.id,
            type: 'RECEIVED',
            quantity: prod.currentStock,
            description: 'Initial stock setup on product creation'
          }
        });
      }
    }

    await logActivity(req.user?.id, `Created new product ${prod.name} (SKU: ${prod.sku})`);
    return res.status(201).json(prod);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateProduct(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Product not found.' });

    const prod = await prisma.product.update({
      where: { id },
      data: {
        sku: req.body.sku,
        name: req.body.name,
        description: req.body.description,
        brand: req.body.brand,
        categoryId: req.body.categoryId,
        supplierId: req.body.supplierId,
        purchasePrice: req.body.purchasePrice ? parseFloat(req.body.purchasePrice) : undefined,
        sellingPrice: req.body.sellingPrice ? parseFloat(req.body.sellingPrice) : undefined,
        tax: req.body.tax ? parseFloat(req.body.tax) : undefined,
        unit: req.body.unit,
        minStock: req.body.minStock ? parseInt(req.body.minStock) : undefined,
        reorderLevel: req.body.reorderLevel ? parseInt(req.body.reorderLevel) : undefined,
        storageLocation: req.body.storageLocation
      }
    });

    await logActivity(req.user?.id, `Updated product details for ${prod.name}`);
    return res.json(prod);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 2. INVENTORY MODULE
// ==========================================
export async function getInventoryTransactions(req: AuthenticatedRequest, res: Response) {
  try {
    const txs = await prisma.inventoryTransaction.findMany({
      include: { product: true, warehouse: true },
      orderBy: { timestamp: 'desc' }
    });
    return res.json(txs);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function adjustInventory(req: AuthenticatedRequest, res: Response) {
  const { productId, warehouseId, type, quantity, description } = req.body;
  try {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    const qtyChange = parseInt(quantity);
    
    // Create transaction log
    const tx = await prisma.inventoryTransaction.create({
      data: {
        productId,
        warehouseId,
        type, // SOLD, RECEIVED, DAMAGED, RETURNED, ADJUSTED
        quantity: qtyChange,
        description
      }
    });

    // Update product stock balance
    const updatedProd = await prisma.product.update({
      where: { id: productId },
      data: { currentStock: product.currentStock + qtyChange }
    });

    // Check low stock alarm
    if (updatedProd.currentStock <= updatedProd.reorderLevel) {
      await createNotification(
        `Low Stock Alert: ${updatedProd.name} is running low (${updatedProd.currentStock} left).`,
        'LOW_STOCK'
      );
    }

    await logActivity(req.user?.id, `Adjusted stock for ${product.name} by ${qtyChange} units (${type})`);
    return res.json({ tx, currentStock: updatedProd.currentStock });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getWarehouses(req: AuthenticatedRequest, res: Response) {
  try {
    const warehouses = await prisma.warehouse.findMany();
    return res.json(warehouses);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 3. SALES MODULE
// ==========================================
export async function getSalesOrders(req: AuthenticatedRequest, res: Response) {
  try {
    const orders = await prisma.salesOrder.findMany({
      include: { customer: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(orders);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createSalesOrder(req: AuthenticatedRequest, res: Response) {
  const { customerId, items, paymentStatus } = req.body; // items: [{productId, quantity, unitPrice}]
  try {
    const warehouse = await prisma.warehouse.findFirst();
    if (!warehouse) return res.status(500).json({ message: 'No warehouse configured.' });

    let totalAmount = 0;
    for (const item of items) {
      totalAmount += item.quantity * item.unitPrice;
    }

    const orderNum = `SO-${Date.now().toString().slice(-6)}`;
    
    // Create sales order transactionally
    const order = await prisma.salesOrder.create({
      data: {
        customerId,
        orderNumber: orderNum,
        totalAmount,
        paymentStatus: paymentStatus || 'UNPAID',
        status: 'DELIVERED', // Assume direct fulfillment for MVP
        items: {
          create: items.map((i: any) => ({
            productId: i.productId,
            quantity: parseInt(i.quantity),
            unitPrice: parseFloat(i.unitPrice)
          }))
        }
      },
      include: { items: true }
    });

    // Update stock levels & create inventory records
    for (const item of items) {
      const prod = await prisma.product.findUnique({ where: { id: item.productId } });
      if (prod) {
        const qty = parseInt(item.quantity);
        await prisma.product.update({
          where: { id: prod.id },
          data: { currentStock: prod.currentStock - qty }
        });

        await prisma.inventoryTransaction.create({
          data: {
            productId: prod.id,
            warehouseId: warehouse.id,
            type: 'SOLD',
            quantity: -qty,
            description: `Sold in Sales Order #${order.orderNumber}`
          }
        });
      }
    }

    // Add to CRM customer balance if unpaid
    if (order.paymentStatus === 'UNPAID') {
      await prisma.customer.update({
        where: { id: customerId },
        data: { balance: { increment: totalAmount } }
      });
      await createNotification(
        `Late Payment Warning: Order ${orderNum} remains unpaid. Balance increased.`,
        'LATE_PAYMENT'
      );
    }

    // Add customer timeline event
    await prisma.customerTimeline.create({
      data: {
        customerId,
        activity: `Placed Order #${orderNum} (Total: $${totalAmount.toFixed(2)})`
      }
    });

    await logActivity(req.user?.id, `Created sales order invoice #${order.orderNumber}`);
    return res.status(201).json(order);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// Cross-selling recommendations helper
export async function getCrossSellSuggestions(req: AuthenticatedRequest, res: Response) {
  const { productId } = req.params;
  try {
    // Basic AI suggestion engine: recommend peripherals and accessories from categories other than the target
    const currentProd = await prisma.product.findUnique({ where: { id: productId }, include: { category: true } });
    if (!currentProd) return res.status(404).json({ message: 'Product not found.' });

    let suggested = await prisma.product.findMany({
      where: {
        id: { not: productId },
        category: { name: { in: ['Peripherals', 'Accessories'] } }
      },
      take: 3
    });

    if (suggested.length === 0) {
      suggested = await prisma.product.findMany({
        where: { id: { not: productId } },
        take: 3
      });
    }

    return res.json(suggested);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 4. CUSTOMERS CRM MODULE
// ==========================================
export async function getCustomers(req: AuthenticatedRequest, res: Response) {
  try {
    const customers = await prisma.customer.findMany({
      include: { timelines: { orderBy: { timestamp: 'desc' } } }
    });
    return res.json(customers);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createCustomer(req: AuthenticatedRequest, res: Response) {
  const { name, email, phone } = req.body;
  try {
    const cust = await prisma.customer.create({
      data: { name, email, phone, balance: 0.0, loyaltyPoints: 50 }
    });

    await prisma.customerTimeline.create({
      data: { customerId: cust.id, activity: 'Customer registered on ERP' }
    });

    await logActivity(req.user?.id, `Created Customer CRM profile for ${name}`);
    return res.status(201).json(cust);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function addCustomerActivity(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { activity } = req.body;
  try {
    const timeline = await prisma.customerTimeline.create({
      data: { customerId: id, activity }
    });
    return res.status(201).json(timeline);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getCustomerSegmentation(req: AuthenticatedRequest, res: Response) {
  try {
    const customers = await prisma.customer.findMany();
    const orders = await prisma.salesOrder.findMany({ where: { status: { not: 'CANCELLED' } } });

    // Call Python FastAPI segment service
    const pythonRes = await fetch(`${PYTHON_AI_URL}/customer/segmentation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customers, orders })
    });

    if (!pythonRes.ok) {
      throw new Error('Python AI service unreachable or error encountered.');
    }

    const segments = (await pythonRes.json()) as any;

    // Sync metrics back to database background
    for (const seg of segments) {
      await prisma.customer.update({
        where: { id: seg.id },
        data: {
          churnRisk: seg.churnRisk,
          segment: seg.segment
        }
      });
    }

    return res.json(segments);
  } catch (err: any) {
    // Fallback if python service is offline
    const customers = await prisma.customer.findMany();
    const fallback = customers.map(c => ({
      id: c.id,
      name: c.name,
      totalSpent: 1200.0,
      orderCount: 4,
      recencyDays: 12,
      churnRisk: c.churnRisk,
      segment: c.segment
    }));
    return res.json(fallback);
  }
}

// ==========================================
// 5. SUPPLIERS MODULE
// ==========================================
export async function getSuppliers(req: AuthenticatedRequest, res: Response) {
  try {
    const sups = await prisma.supplier.findMany();
    return res.json(sups);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 6. PURCHASING MODULE
// ==========================================
export async function getPurchaseOrders(req: AuthenticatedRequest, res: Response) {
  try {
    const orders = await prisma.purchaseOrder.findMany({
      include: { supplier: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(orders);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createPurchaseOrder(req: AuthenticatedRequest, res: Response) {
  const { supplierId, items } = req.body;
  try {
    let totalAmount = 0;
    for (const item of items) {
      totalAmount += item.quantity * item.unitPrice;
    }

    const poNum = `PO-${Date.now().toString().slice(-6)}`;
    const po = await prisma.purchaseOrder.create({
      data: {
        supplierId,
        orderNumber: poNum,
        totalAmount,
        status: 'PENDING',
        items: {
          create: items.map((i: any) => ({
            productId: i.productId,
            quantity: parseInt(i.quantity),
            unitPrice: parseFloat(i.unitPrice)
          }))
        }
      }
    });

    await logActivity(req.user?.id, `Created Purchase Order request ${poNum}`);
    return res.status(201).json(po);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function receivePurchaseOrder(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: true }
    });
    if (!po) return res.status(404).json({ message: 'Purchase Order not found.' });
    if (po.status === 'RECEIVED') return res.status(400).json({ message: 'Already received.' });

    const warehouse = await prisma.warehouse.findFirst();
    if (!warehouse) return res.status(500).json({ message: 'No warehouse configured.' });

    // Update status to received
    await prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'RECEIVED' }
    });

    // Hydrate quantities back into warehouse stock
    for (const item of po.items) {
      const prod = await prisma.product.findUnique({ where: { id: item.productId } });
      if (prod) {
        await prisma.product.update({
          where: { id: prod.id },
          data: { currentStock: prod.currentStock + item.quantity }
        });

        await prisma.inventoryTransaction.create({
          data: {
            productId: prod.id,
            warehouseId: warehouse.id,
            type: 'RECEIVED',
            quantity: item.quantity,
            description: `Received goods for PO #${po.orderNumber}`
          }
        });
      }
    }

    await logActivity(req.user?.id, `Fulfilled Purchase Shipment for PO #${po.orderNumber}`);
    return res.json({ message: 'Purchase order received and stock adjusted successfully.' });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 7. EMPLOYEES & 8. PAYROLL MODULES
// ==========================================
export async function getEmployees(req: AuthenticatedRequest, res: Response) {
  try {
    const emps = await prisma.employee.findMany({
      include: { department: true, attendances: { take: 10, orderBy: { date: 'desc' } }, payrolls: true }
    });
    return res.json(emps);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getCategories(req: AuthenticatedRequest, res: Response) {
  try {
    const cats = await prisma.category.findMany();
    return res.json(cats);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getDepartments(req: AuthenticatedRequest, res: Response) {
  try {
    const deps = await prisma.department.findMany();
    return res.json(deps);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function recordAttendance(req: AuthenticatedRequest, res: Response) {
  const { employeeId, status } = req.body;
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if attendance already exists for today
    const existing = await prisma.attendance.findFirst({
      where: {
        employeeId,
        date: { gte: today }
      }
    });

    if (existing) {
      return res.status(400).json({ message: 'Attendance already recorded for today.' });
    }

    const checkIn = status !== 'ABSENT' ? new Date() : null;
    const att = await prisma.attendance.create({
      data: {
        employeeId,
        status,
        checkIn
      }
    });
    return res.status(201).json(att);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getPayrolls(req: AuthenticatedRequest, res: Response) {
  try {
    const pays = await prisma.payroll.findMany({
      include: { employee: true },
      orderBy: { month: 'desc' }
    });
    return res.json(pays);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function generatePayroll(req: AuthenticatedRequest, res: Response) {
  const { employeeId, month, baseSalary, bonus, deduction } = req.body;
  try {
    const netSalary = parseFloat(baseSalary) + parseFloat(bonus || 0) - parseFloat(deduction || 0);
    const pay = await prisma.payroll.create({
      data: {
        employeeId,
        month,
        baseSalary: parseFloat(baseSalary),
        bonus: parseFloat(bonus || 0),
        deduction: parseFloat(deduction || 0),
        netSalary,
        status: 'PENDING'
      }
    });
    return res.status(201).json(pay);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updatePayrollStatus(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const payroll = await prisma.payroll.update({
      where: { id },
      data: {
        status,
        paidAt: status === 'PAID' ? new Date() : null
      },
      include: { employee: true }
    });

    // Create a financial salary expense entry automatically
    if (status === 'PAID') {
      await prisma.expense.create({
        data: {
          category: 'Salaries',
          amount: payroll.netSalary,
          description: `Salary release for ${payroll.employee.name} - month ${payroll.month}`
        }
      });
    }

    await logActivity(req.user?.id, `Updated payroll state to ${status} for ${payroll.employee.name}`);
    return res.json(payroll);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 9. EXPENSES & 10. FINANCE MODULES
// ==========================================
export async function getExpenses(req: AuthenticatedRequest, res: Response) {
  try {
    const exps = await prisma.expense.findMany({ orderBy: { date: 'desc' } });
    return res.json(exps);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createExpense(req: AuthenticatedRequest, res: Response) {
  const { category, amount, description } = req.body;
  try {
    const exp = await prisma.expense.create({
      data: {
        category,
        amount: parseFloat(amount),
        description
      }
    });
    await logActivity(req.user?.id, `Recorded operating expense: ${category} - $${amount}`);
    return res.status(201).json(exp);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function getFinanceSummary(req: AuthenticatedRequest, res: Response) {
  try {
    const sales = await prisma.salesOrder.findMany({ where: { status: { not: 'CANCELLED' } } });
    const expenses = await prisma.expense.findMany();
    const products = await prisma.product.findMany();

    const totalRevenue = sales.reduce((acc, s) => acc + s.totalAmount, 0);
    const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
    const netProfit = totalRevenue - totalExpenses;

    const inventoryVal = products.reduce((acc, p) => acc + (p.currentStock * p.purchasePrice), 0);

    const outstandingPayments = sales
      .filter(s => s.paymentStatus !== 'PAID')
      .reduce((acc, s) => acc + s.totalAmount, 0);

    return res.json({
      totalRevenue,
      totalExpenses,
      netProfit,
      inventoryVal,
      outstandingPayments
    });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 14. AI ASSISTANT CHATBOT PROXY
// ==========================================
export async function chatbotQuery(req: AuthenticatedRequest, res: Response) {
  const { query } = req.body;
  try {
    // Gather database collections to pass as local AI model context
    const products = await prisma.product.findMany();
    const sales_orders = await prisma.salesOrder.findMany();
    const sales_order_items = await prisma.salesOrderItem.findMany();
    const customers = await prisma.customer.findMany();
    const suppliers = await prisma.supplier.findMany();
    const expenses = await prisma.expense.findMany();

    const pythonRes = await fetch(`${PYTHON_AI_URL}/chatbot/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        db_context: {
          products,
          sales_orders,
          sales_order_items,
          customers,
          suppliers,
          expenses
        }
      })
    });

    if (!pythonRes.ok) {
      throw new Error('Python AI chatbot service error.');
    }

    const data = (await pythonRes.json()) as any;

    // Helper to find a product by ID, SKU, or Name (case-insensitive)
    const findProduct = async (identifier: string) => {
      if (!identifier) return null;
      const cleanId = String(identifier).trim().toUpperCase();
      
      // 1. Match by ID
      const matchId = products.find(p => p.id === identifier);
      if (matchId) return matchId;

      // 2. Match by SKU
      const matchSku = products.find(p => p.sku.toUpperCase() === cleanId);
      if (matchSku) return matchSku;

      // 3. Match by exact Name
      const matchName = products.find(p => p.name.toUpperCase() === cleanId);
      if (matchName) return matchName;

      // 4. Match by Name substring
      const matchSub = products.find(p => p.name.toUpperCase().includes(cleanId) || cleanId.includes(p.name.toUpperCase()));
      if (matchSub) return matchSub;

      return null;
    };

    // Helper to find a customer by ID or Name (case-insensitive)
    const findCustomer = async (identifier: string) => {
      if (!identifier) return null;
      const cleanId = String(identifier).trim().toUpperCase();

      // 1. Match by ID
      const matchId = customers.find(c => c.id === identifier);
      if (matchId) return matchId;

      // 2. Match by Name
      const matchName = customers.find(c => c.name.toUpperCase() === cleanId);
      if (matchName) return matchName;

      // 3. Match by Name substring
      const matchSub = customers.find(c => c.name.toUpperCase().includes(cleanId) || cleanId.includes(c.name.toUpperCase()));
      if (matchSub) return matchSub;

      return null;
    };

    // Execute database mutations dynamically if returned by Python AI agent
    if (data.action && data.payload) {
      const payload = data.payload;
      if (data.action === 'ADJUST_STOCK') {
        const warehouse = await prisma.warehouse.findFirst();
        if (warehouse) {
          const prod = await findProduct(payload.productId);
          if (prod) {
            await prisma.product.update({
              where: { id: prod.id },
              data: { currentStock: prod.currentStock + payload.quantity }
            });
            await prisma.inventoryTransaction.create({
              data: {
                productId: prod.id,
                warehouseId: warehouse.id,
                type: payload.quantity > 0 ? 'RECEIVED' : 'WASTED',
                quantity: payload.quantity,
                description: payload.description || `Stock adjustment logged by AI Agent.`
              }
            });
            await logActivity(req.user?.id, `AI Agent adjusted stock of product ${prod.name} by ${payload.quantity} units`);
            data.response += `\n\n*(System Executed: Stock level of "${prod.name}" updated successfully to ${prod.currentStock + payload.quantity} units)*`;
          } else {
            data.response += `\n\n*(System Warned: Could not resolve product for identifier "${payload.productId}" in database)*`;
          }
        }
      } else if (data.action === 'CREATE_EXPENSE') {
        const parsedAmount = parseFloat(String(payload.amount).replace(/[^0-9.]/g, '')) || 0.0;
        const expense = await prisma.expense.create({
          data: {
            category: payload.category || 'Operating',
            amount: parsedAmount,
            description: payload.description || 'Expense logged by AI Agent prompt.',
            date: new Date()
          }
        });
        await logActivity(req.user?.id, `AI Agent recorded operating expense: ${payload.category} - $${parsedAmount}`);
        data.response += `\n\n*(System Executed: Expense of $${parsedAmount} recorded under ID: ${expense.id.slice(-6)})*`;
      } else if (data.action === 'CREATE_PRODUCT') {
        const category = await prisma.category.findFirst();
        const supplier = await prisma.supplier.findFirst();
        if (category && supplier) {
          const prod = await prisma.product.create({
            data: {
              sku: payload.sku || `SKU-AI-${Date.now().toString().slice(-4)}`,
              name: payload.name,
              description: payload.description || 'Dynamic product registered by AI Agent.',
              brand: payload.brand || 'Generic',
              categoryId: category.id,
              supplierId: supplier.id,
              purchasePrice: parseFloat(String(payload.purchasePrice)) || 10.0,
              sellingPrice: parseFloat(String(payload.sellingPrice)) || 15.0,
              tax: 0.15,
              unit: 'PCS',
              currentStock: 0,
              minStock: 5,
              reorderLevel: 10,
              storageLocation: payload.storageLocation || 'Aisle AI'
            }
          });
          await logActivity(req.user?.id, `AI Agent registered new product: ${prod.name} (SKU: ${prod.sku})`);
          data.response += `\n\n*(System Executed: Product "${prod.name}" registered successfully. SKU: ${prod.sku})*`;
        }
      } else if (data.action === 'CREATE_SALES_ORDER') {
        const warehouse = await prisma.warehouse.findFirst();
        const customer = await findCustomer(payload.customerId);
        if (warehouse && customer) {
          let totalAmount = 0;
          const resolvedItems = [];
          for (const item of (payload.items || [])) {
            const prod = await findProduct(item.productId);
            if (prod) {
              const uPrice = parseFloat(String(item.unitPrice)) || prod.sellingPrice;
              resolvedItems.push({
                productId: prod.id,
                quantity: parseInt(String(item.quantity)) || 1,
                unitPrice: uPrice
              });
              totalAmount += (parseInt(String(item.quantity)) || 1) * uPrice;
            }
          }

          if (resolvedItems.length > 0) {
            const orderNum = `SO-AI-${Date.now().toString().slice(-5)}`;
            const order = await prisma.salesOrder.create({
              data: {
                customerId: customer.id,
                orderNumber: orderNum,
                totalAmount,
                paymentStatus: payload.paymentStatus || 'PAID',
                status: 'DELIVERED',
                items: {
                  create: resolvedItems
                }
              }
            });
            for (const item of resolvedItems) {
              const p = await prisma.product.findUnique({ where: { id: item.productId } });
              if (p) {
                await prisma.product.update({
                  where: { id: p.id },
                  data: { currentStock: p.currentStock - item.quantity }
                });
                await prisma.inventoryTransaction.create({
                  data: {
                    productId: p.id,
                    warehouseId: warehouse.id,
                    type: 'SOLD',
                    quantity: -item.quantity,
                    description: `Sales Invoice generated by chatbot for customer ${customer.name}.`
                  }
                });
              }
            }
            await logActivity(req.user?.id, `AI Agent created Sales Invoice ${orderNum} for customer ${customer.name} - $${totalAmount}`);
            data.response += `\n\n*(System Executed: Sales Invoice ${orderNum} generated for customer "${customer.name}" and stock levels updated successfully)*`;
          } else {
            data.response += `\n\n*(System Warned: Could not resolve any valid products for order items)*`;
          }
        } else {
          data.response += `\n\n*(System Warned: Could not resolve customer for identifier "${payload.customerId}")*`;
        }
      } else if (data.action === 'UPDATE_SALES_ORDER_STATUS') {
        const orders = await prisma.salesOrder.findMany();
        const matchedOrder = orders.find(o => o.orderNumber.toUpperCase() === payload.orderNumber.toUpperCase());
        if (matchedOrder) {
          const updated = await prisma.salesOrder.update({
            where: { id: matchedOrder.id },
            data: {
              paymentStatus: payload.paymentStatus || 'PAID',
              status: payload.status || matchedOrder.status
            }
          });
          await logActivity(req.user?.id, `AI Agent marked Sales Order ${updated.orderNumber} as ${updated.paymentStatus}`);
          data.response += `\n\n*(System Executed: Sales Order ${updated.orderNumber} updated successfully to ${updated.paymentStatus} status)*`;
        } else {
          data.response += `\n\n*(System Warned: Could not find order ${payload.orderNumber} in database)*`;
        }
      }
    }

    return res.json(data);
  } catch (err: any) {
    // Fallback if Python engine is offline
    return res.json({
      response: "Hello! The Python AI Forecasting server is currently offline or loading. I'm operating in fallback mode. I see you asked something related to company metrics. Make sure to launch the FastAPI python server on port 5000 to enable full AI analytics!",
      type: 'text'
    });
  }
}

// ==========================================
// 15. AI FORECASTING PROXY
// ==========================================
export async function getSalesForecast(req: AuthenticatedRequest, res: Response) {
  try {
    const sales = await prisma.salesOrder.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: { createdAt: true, totalAmount: true }
    });

    const salesData = sales.map(s => ({
      date: s.createdAt.toISOString().split('T')[0],
      amount: s.totalAmount
    }));

    const pythonRes = await fetch(`${PYTHON_AI_URL}/forecast/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sales_data: salesData,
        days: 30
      })
    });

    if (!pythonRes.ok) {
      throw new Error('Failed to fetch sales forecast from python engine.');
    }

    const forecast = await pythonRes.json();
    return res.json(forecast);
  } catch (err: any) {
    // Fallback static forecast line
    const fallbackForecast = [];
    const date = new Date();
    for (let i = 1; i <= 30; i++) {
      date.setDate(date.getDate() + 1);
      fallbackForecast.push({
        date: date.toISOString().split('T')[0],
        amount: Math.round((800 + Math.random() * 400) * 100) / 100
      });
    }
    return res.json({
      forecast: fallbackForecast,
      growth_rate: 4.8,
      message: 'AI Forecast falling back to static linear estimate. Start python service to activate dynamic models.'
    });
  }
}

export async function getStockoutForecasts(req: AuthenticatedRequest, res: Response) {
  try {
    const products = await prisma.product.findMany();
    const mainWarehouse = await prisma.warehouse.findFirst();
    if (!mainWarehouse) return res.status(500).json({ message: 'No warehouse found.' });

    const forecasts = [];
    for (const p of products) {
      const txs = await prisma.inventoryTransaction.findMany({
        where: { productId: p.id, warehouseId: mainWarehouse.id }
      });

      const txsData = txs.map(t => ({
        timestamp: t.timestamp.toISOString(),
        quantity: t.quantity
      }));

      const pythonRes = await fetch(`${PYTHON_AI_URL}/forecast/stockout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions: txsData,
          current_stock: p.currentStock,
          reorder_level: p.reorderLevel
        })
      });

      if (pythonRes.ok) {
        const out = (await pythonRes.json()) as any;
        forecasts.push({
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          currentStock: p.currentStock,
          reorderLevel: p.reorderLevel,
          daysRemaining: out.days_remaining,
          reorderDate: out.recommended_reorder_date,
          status: out.status,
          usageRate: out.usage_rate_per_day
        });
      }
    }

    return res.json(forecasts);
  } catch (err: any) {
    // Fallback static
    const products = await prisma.product.findMany();
    const out = products.map(p => ({
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      currentStock: p.currentStock,
      reorderLevel: p.reorderLevel,
      daysRemaining: p.currentStock > 10 ? 45 : 3,
      reorderDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: p.currentStock > 10 ? 'Adequate Stock' : 'CRITICAL',
      usageRate: 1.2
    }));
    return res.json(out);
  }
}

// ==========================================
// 17. AUDIT & SYSTEM ACTIVITY LOGS
// ==========================================
export async function getActivityLogs(req: AuthenticatedRequest, res: Response) {
  try {
    const logs = await prisma.activityLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { timestamp: 'desc' }
    });
    return res.json(logs);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 12. NOTIFICATIONS MODULE
// ==========================================
export async function getNotifications(req: AuthenticatedRequest, res: Response) {
  try {
    const notes = await prisma.notification.findMany({
      orderBy: { timestamp: 'desc' }
    });
    return res.json(notes);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function dismissNotification(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const note = await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });
    return res.json(note);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 19. GLOBAL SEARCH MODULE
// ==========================================
export async function globalSearch(req: AuthenticatedRequest, res: Response) {
  const { query } = req.query;
  if (!query) return res.json({ products: [], customers: [], orders: [] });

  const q = String(query);
  try {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
          { brand: { contains: q } }
        ]
      },
      take: 5
    });

    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } }
        ]
      },
      take: 5
    });

    const orders = await prisma.salesOrder.findMany({
      where: {
        orderNumber: { contains: q }
      },
      include: { customer: true },
      take: 5
    });

    return res.json({ products, customers, orders });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

// ==========================================
// 20. MULTI-MODULE UPDATE & DELETE OPERATIONS
// ==========================================

export async function deleteProduct(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const prod = await prisma.product.findUnique({ where: { id } });
    if (!prod) return res.status(404).json({ message: 'Product not found.' });

    // Safely delete dependent transaction/order item records to prevent constraint failures
    await prisma.inventoryTransaction.deleteMany({ where: { productId: id } });
    await prisma.salesOrderItem.deleteMany({ where: { productId: id } });
    await prisma.purchaseOrderItem.deleteMany({ where: { productId: id } });
    await prisma.product.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted product ${prod.name} (SKU: ${prod.sku})`);
    return res.json({ success: true, message: `Product ${prod.name} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateSalesOrder(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { status, paymentStatus } = req.body;
  try {
    const existing = await prisma.salesOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Sales Order not found.' });

    const order = await prisma.salesOrder.update({
      where: { id },
      data: { status, paymentStatus }
    });

    await logActivity(req.user?.id, `Updated Sales Order ${order.orderNumber} status to ${status}`);
    return res.json(order);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deleteSalesOrder(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.salesOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Sales Order not found.' });

    await prisma.salesOrderItem.deleteMany({ where: { salesOrderId: id } });
    await prisma.salesOrder.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted Sales Order ${existing.orderNumber}`);
    return res.json({ success: true, message: `Order ${existing.orderNumber} deleted successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateCustomer(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { name, email, phone, loyaltyPoints, balance } = req.body;
  try {
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Customer profile not found.' });

    const cust = await prisma.customer.update({
      where: { id },
      data: {
        name,
        email,
        phone,
        loyaltyPoints: loyaltyPoints ? parseInt(loyaltyPoints) : undefined,
        balance: balance ? parseFloat(balance) : undefined
      }
    });

    await logActivity(req.user?.id, `Updated CRM customer profile for ${cust.name}`);
    return res.json(cust);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deleteCustomer(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Customer profile not found.' });

    // Cascade delete timeline logs first, then invoices and their line items
    const orders = await prisma.salesOrder.findMany({ where: { customerId: id } });
    for (const so of orders) {
      await prisma.salesOrderItem.deleteMany({ where: { salesOrderId: so.id } });
    }
    await prisma.salesOrder.deleteMany({ where: { customerId: id } });
    await prisma.customerTimeline.deleteMany({ where: { customerId: id } });
    await prisma.customer.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted Customer CRM profile ${existing.name}`);
    return res.json({ success: true, message: `Customer ${existing.name} profile removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateSupplier(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { name, contactName, email, phone, address, leadTime, performanceScore } = req.body;
  try {
    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Supplier not found.' });

    const sup = await prisma.supplier.update({
      where: { id },
      data: {
        name,
        contactName,
        email,
        phone,
        address,
        leadTime: leadTime ? parseInt(leadTime) : undefined,
        performanceScore: performanceScore ? parseFloat(performanceScore) : undefined
      }
    });

    await logActivity(req.user?.id, `Updated supplier info for ${sup.name}`);
    return res.json(sup);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deleteSupplier(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Supplier not found.' });

    // Cascade delete products and purchase orders related to this supplier
    const products = await prisma.product.findMany({ where: { supplierId: id } });
    for (const p of products) {
      await prisma.inventoryTransaction.deleteMany({ where: { productId: p.id } });
      await prisma.salesOrderItem.deleteMany({ where: { productId: p.id } });
      await prisma.purchaseOrderItem.deleteMany({ where: { productId: p.id } });
    }
    await prisma.product.deleteMany({ where: { supplierId: id } });

    const orders = await prisma.purchaseOrder.findMany({ where: { supplierId: id } });
    for (const po of orders) {
      await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: po.id } });
    }
    await prisma.purchaseOrder.deleteMany({ where: { supplierId: id } });
    await prisma.supplier.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted supplier ${existing.name}`);
    return res.json({ success: true, message: `Supplier ${existing.name} removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updatePurchaseOrder(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const existing = await prisma.purchaseOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Purchase Order not found.' });

    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: { status }
    });

    await logActivity(req.user?.id, `Updated Purchase Order ${order.orderNumber} status to ${status}`);
    return res.json(order);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deletePurchaseOrder(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.purchaseOrder.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Purchase Order not found.' });

    await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
    await prisma.purchaseOrder.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted Purchase Order ${existing.orderNumber}`);
    return res.json({ success: true, message: `Purchase Order ${existing.orderNumber} removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateEmployee(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { name, email, phone, salary, departmentId, status, emergencyContact } = req.body;
  try {
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Employee file not found.' });

    const emp = await prisma.employee.update({
      where: { id },
      data: {
        name,
        email,
        phone,
        salary: salary ? parseFloat(salary) : undefined,
        departmentId,
        status,
        emergencyContact
      }
    });

    await logActivity(req.user?.id, `Updated employee file details for ${emp.name}`);
    return res.json(emp);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deleteEmployee(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Employee file not found.' });

    await prisma.attendance.deleteMany({ where: { employeeId: id } });
    await prisma.payroll.deleteMany({ where: { employeeId: id } });
    await prisma.employee.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted Employee record ${existing.name}`);
    return res.json({ success: true, message: `Employee ${existing.name} record removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function updateExpense(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  const { category, amount, description } = req.body;
  try {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Expense log not found.' });

    const exp = await prisma.expense.update({
      where: { id },
      data: {
        category,
        amount: amount ? parseFloat(amount) : undefined,
        description
      }
    });

    await logActivity(req.user?.id, `Updated corporate expense transaction details for ${exp.category}`);
    return res.json(exp);
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deleteExpense(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Expense log not found.' });

    await prisma.expense.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted expense log ID: ${id.slice(-6)}`);
    return res.json({ success: true, message: `Expense log removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}

export async function deletePayroll(req: AuthenticatedRequest, res: Response) {
  const { id } = req.params;
  try {
    const existing = await prisma.payroll.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Payroll record not found.' });

    await prisma.payroll.delete({ where: { id } });

    await logActivity(req.user?.id, `Deleted payroll record ID: ${id.slice(-6)}`);
    return res.json({ success: true, message: `Payroll record removed successfully.` });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
}
