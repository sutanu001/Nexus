import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seeder...');

  // 1. Delete existing records to avoid conflicts
  await prisma.notification.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.purchaseOrderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.salesOrderItem.deleteMany();
  await prisma.salesOrder.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.category.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.customerTimeline.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.customerGroup.deleteMany();
  await prisma.payroll.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  console.log('Database cleaned.');

  // 2. Create Roles
  const roles = [
    { name: 'SUPER_ADMIN', permissions: 'ALL' },
    { name: 'MANAGER', permissions: 'PRODUCTS_VIEW,PRODUCTS_EDIT,SALES_VIEW,CUSTOMERS_VIEW,EMPLOYEES_VIEW,FINANCE_VIEW,SUPPLIERS_VIEW,PURCHASING_VIEW,FORECAST_VIEW,REPORTS_VIEW' },
    { name: 'SALES_EMPLOYEE', permissions: 'PRODUCTS_VIEW,SALES_VIEW,SALES_EDIT,CUSTOMERS_VIEW,CUSTOMERS_EDIT' },
    { name: 'WAREHOUSE_EMPLOYEE', permissions: 'PRODUCTS_VIEW,INVENTORY_EDIT,RETURNS_EDIT,TRANSFERS_EDIT' },
    { name: 'ACCOUNTANT', permissions: 'SALES_VIEW,FINANCE_VIEW,FINANCE_EDIT,PAYROLL_VIEW,REPORTS_VIEW' }
  ];

  const createdRoles: Record<string, any> = {};
  for (const r of roles) {
    createdRoles[r.name] = await prisma.role.create({
      data: r
    });
  }
  console.log('Roles created.');

  // 3. Create Users
  const passwordHash = bcrypt.hashSync('password123', 10);
  const users = [
    { email: 'admin@nexuserp.com', name: 'John Admin', roleId: createdRoles['SUPER_ADMIN'].id },
    { email: 'manager@nexuserp.com', name: 'Alice Manager', roleId: createdRoles['MANAGER'].id },
    { email: 'sales@nexuserp.com', name: 'Bob Sales', roleId: createdRoles['SALES_EMPLOYEE'].id },
    { email: 'warehouse@nexuserp.com', name: 'Charlie Warehouse', roleId: createdRoles['WAREHOUSE_EMPLOYEE'].id },
    { email: 'accountant@nexuserp.com', name: 'Diana Accountant', roleId: createdRoles['ACCOUNTANT'].id }
  ];

  for (const u of users) {
    await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        password: passwordHash,
        roleId: u.roleId
      }
    });
  }
  console.log('Users created.');

  // 4. Create Company
  await prisma.company.create({
    data: {
      name: 'Nexus Tech & Goods LLC',
      address: '100 Silicon Valley Way, San Jose, CA',
      phone: '+1 (555) 019-2834',
      email: 'contact@nexustech.com',
      currency: 'USD',
      taxRate: 0.15,
      timezone: 'PST'
    }
  });
  console.log('Company created.');

  // 5. Create Departments
  const departments = ['Management', 'Sales', 'Warehouse', 'Accounting', 'IT Support'];
  const createdDeps: Record<string, any> = {};
  for (const dep of departments) {
    createdDeps[dep] = await prisma.department.create({
      data: { name: dep }
    });
  }
  console.log('Departments created.');

  // 6. Create Employees
  const employees = [
    { name: 'Alice Manager', email: 'manager@nexuserp.com', salary: 6500, dep: 'Management' },
    { name: 'Bob Sales', email: 'sales@nexuserp.com', salary: 3800, dep: 'Sales' },
    { name: 'Charlie Warehouse', email: 'warehouse@nexuserp.com', salary: 3400, dep: 'Warehouse' },
    { name: 'Diana Accountant', email: 'accountant@nexuserp.com', salary: 5000, dep: 'Accounting' },
    { name: 'Jack Developer', email: 'jack@nexuserp.com', salary: 4500, dep: 'IT Support' }
  ];

  const createdEmployees = [];
  for (const e of employees) {
    const emp = await prisma.employee.create({
      data: {
        name: e.name,
        email: e.email,
        salary: e.salary,
        departmentId: createdDeps[e.dep].id,
        emergencyContact: 'Emergency Contact Person (+1 555-9087)',
        status: 'ACTIVE'
      }
    });
    createdEmployees.push(emp);
  }
  console.log('Employees created.');

  // 7. Attendance and Payroll history (past 3 months)
  const months = ['2026-03', '2026-04', '2026-05', '2026-06'];
  const attendanceStatuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'LATE', 'PRESENT', 'ABSENT'];

  for (const emp of createdEmployees) {
    // Generate mock attendance for past 30 days
    for (let i = 0; i < 30; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      const status = attendanceStatuses[Math.floor(Math.random() * attendanceStatuses.length)];
      await prisma.attendance.create({
        data: {
          employeeId: emp.id,
          date,
          status,
          checkIn: status !== 'ABSENT' ? new Date(date.setHours(9, Math.random() * 30, 0)) : null,
          checkOut: status !== 'ABSENT' ? new Date(date.setHours(17, Math.random() * 30, 0)) : null
        }
      });
    }

    // Generate Payrolls
    for (const m of months) {
      await prisma.payroll.create({
        data: {
          employeeId: emp.id,
          month: m,
          baseSalary: emp.salary,
          bonus: m === '2026-06' ? 250 : 0,
          deduction: m === '2026-04' ? 50 : 0,
          netSalary: emp.salary + (m === '2026-06' ? 250 : 0) - (m === '2026-04' ? 50 : 0),
          status: m === '2026-06' ? 'PENDING' : 'PAID',
          paidAt: m === '2026-06' ? null : new Date()
        }
      });
    }
  }
  console.log('Attendance and Payroll created.');

  // 8. Create Customer Groups and Customers
  const groups = ['VIP Customers', 'Wholesale Customers', 'Regular Retailers'];
  const createdGroups: Record<string, any> = {};
  for (const g of groups) {
    createdGroups[g] = await prisma.customerGroup.create({
      data: { name: g }
    });
  }

  const customers = [
    { name: 'Acme Corp', email: 'contact@acme.com', group: 'Wholesale Customers', points: 1500, balance: 1200, churn: 'LOW', segment: 'VIP' },
    { name: 'Zenith Logistics', email: 'info@zenith.com', group: 'Wholesale Customers', points: 800, balance: 3000, churn: 'MEDIUM', segment: 'VIP' },
    { name: 'Sora Retail', email: 'sales@sora.com', group: 'Regular Retailers', points: 300, balance: 0, churn: 'LOW', segment: 'REGULAR' },
    { name: 'Micro Systems', email: 'contact@microsys.com', group: 'VIP Customers', points: 2200, balance: 0, churn: 'LOW', segment: 'VIP' },
    { name: 'Legacy Goods Co', email: 'legacy@goods.com', group: 'Regular Retailers', points: 50, balance: 1500, churn: 'HIGH', segment: 'CHURNED' },
    { name: 'David Smith', email: 'david@smith.com', points: 40, balance: 0, churn: 'LOW', segment: 'NEW' }
  ];

  const createdCustomers = [];
  for (const c of customers) {
    const cust = await prisma.customer.create({
      data: {
        name: c.name,
        email: c.email,
        loyaltyPoints: c.points,
        balance: c.balance,
        churnRisk: c.churn,
        segment: c.segment,
        groupId: c.group ? createdGroups[c.group].id : null
      }
    });
    createdCustomers.push(cust);

    // Customer Timeline events
    const events = [
      { activity: 'Registered Customer Account', dateOffset: -60 },
      { activity: 'Placed First Sales Order', dateOffset: -45 },
      { activity: 'Called Support regarding shipment', dateOffset: -30 },
      { activity: 'Paid Invoice for Order #1002', dateOffset: -15 }
    ];
    for (const ev of events) {
      const date = new Date();
      date.setDate(date.getDate() + ev.dateOffset);
      await prisma.customerTimeline.create({
        data: {
          customerId: cust.id,
          activity: ev.activity,
          timestamp: date
        }
      });
    }
  }
  console.log('Customers and Timelines created.');

  // 9. Create Suppliers
  const suppliers = [
    { name: 'Apex Electronics Ltd', email: 'supply@apexelectronics.com', lead: 4, score: 4.8 },
    { name: 'Global Tech Components', email: 'parts@globaltech.com', lead: 7, score: 4.2 },
    { name: 'Supreme Packaging Corp', email: 'info@supremepack.com', lead: 3, score: 4.6 },
    { name: 'Summit Distributors', email: 'orders@summitdist.com', lead: 10, score: 3.5 }
  ];

  const createdSuppliers = [];
  for (const s of suppliers) {
    const sup = await prisma.supplier.create({
      data: {
        name: s.name,
        email: s.email,
        leadTime: s.lead,
        performanceScore: s.score
      }
    });
    createdSuppliers.push(sup);
  }
  console.log('Suppliers created.');

  // 10. Categories & Warehouses
  const categories = ['Laptops', 'Peripherals', 'Storage Devices', 'Office Equipment'];
  const createdCats: Record<string, any> = {};
  for (const c of categories) {
    createdCats[c] = await prisma.category.create({
      data: { name: c }
    });
  }

  const mainWarehouse = await prisma.warehouse.create({
    data: { name: 'Main HQ Warehouse', location: 'Section A-D, Floor 1' }
  });
  console.log('Categories and Warehouses created.');

  // 11. Create Products
  const productsData = [
    { sku: 'LAP-NX15', name: 'NexusBook Pro 15', brand: 'NexusTech', category: 'Laptops', priceP: 800, priceS: 1200, minS: 5, reorder: 8, stock: 25 },
    { sku: 'LAP-SL13', name: 'SlimBook Air 13', brand: 'NexusTech', category: 'Laptops', priceP: 600, priceS: 899, minS: 5, reorder: 7, stock: 4 }, // Low Stock
    { sku: 'MOU-WX100', name: 'Wireless Ergonomic Mouse', brand: 'Logitech', category: 'Peripherals', priceP: 20, priceS: 45, minS: 10, reorder: 15, stock: 65 },
    { sku: 'KEY-MECH2', name: 'Mechanical RGB Keyboard', brand: 'Razer', category: 'Peripherals', priceP: 45, priceS: 99, minS: 8, reorder: 12, stock: 3 }, // Low Stock
    { sku: 'SSD-NV2TB', name: 'NVMe Gen4 SSD 2TB', brand: 'Samsung', category: 'Storage Devices', priceP: 90, priceS: 159, minS: 10, reorder: 15, stock: 40 },
    { sku: 'PRN-LASER', name: 'Enterprise Laser Jet Printer', brand: 'HP', category: 'Office Equipment', priceP: 250, priceS: 450, minS: 2, reorder: 3, stock: 12 },
    { sku: 'BAG-NX15', name: 'Nexus Premium Laptop Bag', brand: 'NexusTech', category: 'Accessories', priceP: 15, priceS: 39, minS: 15, reorder: 20, stock: 1 } // Low Stock
  ];

  // Make sure Category Accessories exists
  if (!createdCats['Accessories']) {
    createdCats['Accessories'] = await prisma.category.create({ data: { name: 'Accessories' } });
  }

  const createdProducts = [];
  for (const p of productsData) {
    const prod = await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        categoryId: createdCats[p.category].id,
        supplierId: createdSuppliers[Math.floor(Math.random() * createdSuppliers.length)].id,
        purchasePrice: p.priceP,
        sellingPrice: p.priceS,
        currentStock: p.stock,
        minStock: p.minS,
        maxStock: 200,
        reorderLevel: p.reorder,
        storageLocation: `Aisle ${Math.floor(Math.random() * 10) + 1}, Shelf ${Math.floor(Math.random() * 5) + 1}`,
        barcode: '880918' + Math.floor(100000 + Math.random() * 900000)
      }
    });
    createdProducts.push(prod);

    // Initial Inventory Received Transaction
    await prisma.inventoryTransaction.create({
      data: {
        productId: prod.id,
        warehouseId: mainWarehouse.id,
        type: 'RECEIVED',
        quantity: p.stock,
        description: `Initial stock receipt of ${p.stock} units.`
      }
    });
  }
  console.log('Products & initial stock created.');

  // 12. Create Sales Orders & Sales Order Items (12-month timeline for charts)
  const salesStatuses = ['DELIVERED', 'DELIVERED', 'DELIVERED', 'SHIPPED', 'PENDING', 'CANCELLED'];
  const paymentStatuses = ['PAID', 'PAID', 'PAID', 'PAID', 'UNPAID', 'PARTIAL'];

  // Seed multiple orders per month for the last 6 months
  let orderCounter = 1000;
  for (let mIndex = 0; mIndex < 6; mIndex++) {
    const date = new Date();
    date.setMonth(date.getMonth() - mIndex);

    // Create 4-7 orders per month
    const ordersInMonth = 4 + Math.floor(Math.random() * 4);
    for (let o = 0; o < ordersInMonth; o++) {
      const orderDate = new Date(date);
      orderDate.setDate(1 + Math.floor(Math.random() * 27));

      const customer = createdCustomers[Math.floor(Math.random() * createdCustomers.length)];
      const itemsCount = 1 + Math.floor(Math.random() * 3);

      const itemsData = [];
      let totalAmount = 0;

      // Select random products for this order
      const shuffledProds = [...createdProducts].sort(() => 0.5 - Math.random());
      for (let i = 0; i < Math.min(itemsCount, shuffledProds.length); i++) {
        const prod = shuffledProds[i];
        const qty = 1 + Math.floor(Math.random() * 3);
        totalAmount += prod.sellingPrice * qty;
        itemsData.push({
          productId: prod.id,
          quantity: qty,
          unitPrice: prod.sellingPrice
        });
      }

      orderCounter++;
      const salesOrder = await prisma.salesOrder.create({
        data: {
          customerId: customer.id,
          orderNumber: `SO-${orderCounter}`,
          status: mIndex === 0 ? salesStatuses[Math.floor(Math.random() * salesStatuses.length)] : 'DELIVERED',
          paymentStatus: mIndex === 0 ? paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)] : 'PAID',
          totalAmount,
          createdAt: orderDate,
          updatedAt: orderDate
        }
      });

      for (const item of itemsData) {
        await prisma.salesOrderItem.create({
          data: {
            salesOrderId: salesOrder.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice
          }
        });

        // Deduct inventory transaction if status is shipped/delivered
        if (salesOrder.status === 'DELIVERED' || salesOrder.status === 'SHIPPED') {
          await prisma.inventoryTransaction.create({
            data: {
              productId: item.productId,
              warehouseId: mainWarehouse.id,
              type: 'SOLD',
              quantity: -item.quantity,
              description: `Sold in Order #${salesOrder.orderNumber}`,
              timestamp: orderDate
            }
          });
        }
      }
    }
  }
  console.log('Sales orders created.');

  // 13. Create Purchase Orders
  let poCounter = 2000;
  for (let i = 0; i < 6; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i * 15);

    const supplier = createdSuppliers[Math.floor(Math.random() * createdSuppliers.length)];
    const product = createdProducts[Math.floor(Math.random() * createdProducts.length)];
    const qty = 10 + Math.floor(Math.random() * 20);
    const amount = product.purchasePrice * qty;

    poCounter++;
    const po = await prisma.purchaseOrder.create({
      data: {
        supplierId: supplier.id,
        orderNumber: `PO-${poCounter}`,
        status: i === 0 ? 'PENDING' : 'RECEIVED',
        totalAmount: amount,
        createdAt: date
      }
    });

    await prisma.purchaseOrderItem.create({
      data: {
        purchaseOrderId: po.id,
        productId: product.id,
        quantity: qty,
        unitPrice: product.purchasePrice
      }
    });

    // If PO is received, add to stock transactions
    if (po.status === 'RECEIVED') {
      await prisma.inventoryTransaction.create({
        data: {
          productId: product.id,
          warehouseId: mainWarehouse.id,
          type: 'RECEIVED',
          quantity: qty,
          description: `Received PO #${po.orderNumber}`,
          timestamp: date
        }
      });
    }
  }
  console.log('Purchase orders created.');

  // 14. Create Expenses (past 4 months)
  const categoriesExpense = ['Rent', 'Utilities', 'Fuel', 'Office supplies', 'Internet', 'Marketing', 'Travel'];
  const baseExpenseAmount: Record<string, number> = {
    'Rent': 2000,
    'Utilities': 350,
    'Fuel': 180,
    'Office supplies': 120,
    'Internet': 100,
    'Marketing': 500,
    'Travel': 300
  };

  for (let m = 0; m < 4; m++) {
    const date = new Date();
    date.setMonth(date.getMonth() - m);

    for (const cat of categoriesExpense) {
      const variation = 0.9 + Math.random() * 0.2; // +/- 10%
      await prisma.expense.create({
        data: {
          category: cat,
          amount: Math.round(baseExpenseAmount[cat] * variation * 100) / 100,
          description: `Monthly ${cat} payment for ${date.toLocaleString('default', { month: 'long' })}`,
          date: new Date(date.setDate(5 + Math.floor(Math.random() * 20)))
        }
      });
    }
  }
  console.log('Expenses created.');

  // 15. Create Activity Logs
  const activityTemplates = [
    'John Admin updated Product LAP-SL13 minimum stock levels.',
    'Bob Sales created Invoice SO-1002.',
    'Alice Manager approved Purchase Order PO-2001.',
    'Charlie Warehouse received Shipment for PO-2002.',
    'Diana Accountant paid Payroll invoice for month 2026-05.',
    'John Admin updated System Settings and Tax rates to 15%.'
  ];

  const adminUser = await prisma.user.findFirst({ where: { email: 'admin@nexuserp.com' } });

  for (let i = 0; i < 15; i++) {
    const date = new Date();
    date.setMinutes(date.getMinutes() - i * 45);

    await prisma.activityLog.create({
      data: {
        userId: adminUser?.id,
        action: activityTemplates[i % activityTemplates.length],
        timestamp: date
      }
    });
  }
  console.log('Activity Logs created.');

  // 16. Create Notifications
  const alerts = [
    { msg: 'Low Stock Alert: Product "SlimBook Air 13" (SKU: LAP-SL13) is below minimum stock (4 left, min 5).', type: 'LOW_STOCK' },
    { msg: 'Low Stock Alert: Product "Mechanical RGB Keyboard" (SKU: KEY-MECH2) is below minimum stock (3 left, min 8).', type: 'LOW_STOCK' },
    { msg: 'Outstanding Payment Alert: Customer "Zenith Logistics" invoice #SO-1004 has outstanding balance of $3,000.', type: 'LATE_PAYMENT' },
    { msg: 'Overdue Invoice Alert: Sales invoice #SO-1005 is overdue by 5 days.', type: 'OVERDUE' },
    { msg: 'Pending Approval: Purchase request for 50 "Wireless Ergonomic Mouse" needs authorization.', type: 'APPROVAL' }
  ];

  for (const a of alerts) {
    await prisma.notification.create({
      data: {
        message: a.msg,
        type: a.type,
        isRead: false
      }
    });
  }
  console.log('Notifications created.');

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
