import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

const DB_PATH = path.join(process.cwd(), "src", "db.json");

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { companies: [], users: [], customers: [], categories: [], products: [], orders: [], coupons: [], banners: [] };
    }
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database:", err);
    return { companies: [], users: [], customers: [], categories: [], products: [], orders: [], coupons: [], banners: [] };
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error writing database:", err);
    return false;
  }
}

// --------------------------------------------------------------------------
// API ROUTES FIRST (As required by Vite full-stack guidelines)
// --------------------------------------------------------------------------

// 1. Auth Endpoint
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find((u: any) => u.email === email && u.password === password);
  
  if (!user) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }
  
  // Return user info and tenant info
  const tenant = db.companies.find((c: any) => c.id === user.tenantId);
  const customer = db.customers.find((cust: any) => cust.id === user.id);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId
    },
    tenant,
    customer
  });
});

app.post("/api/auth/register", (req, res) => {
  const { name, email, password, phone, tenantId, role } = req.body;
  const db = readDB();
  
  if (db.users.some((u: any) => u.email === email)) {
    return res.status(400).json({ error: "Este e-mail já está cadastrado." });
  }

  const selectedTenant = tenantId || "baje"; // Default tenant is baje
  const userId = "u_" + Date.now();
  
  const newUser = {
    id: userId,
    email,
    name,
    role: role || "customer",
    tenantId: selectedTenant,
    password
  };

  db.users.push(newUser);

  if (newUser.role === "customer") {
    const newCustomer = {
      id: userId,
      name,
      email,
      phone: phone || "",
      tenantId: selectedTenant,
      addresses: [],
      loyaltyPoints: 0
    };
    db.customers.push(newCustomer);
  }

  writeDB(db);
  
  const tenant = db.companies.find((c: any) => c.id === selectedTenant);
  const customer = db.customers.find((cust: any) => cust.id === userId);

  res.json({
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      tenantId: newUser.tenantId
    },
    tenant,
    customer
  });
});

app.post("/api/auth/recover-password", (req, res) => {
  const { email } = req.body;
  const db = readDB();
  const user = db.users.find((u: any) => u.email === email);
  if (!user) {
    return res.status(404).json({ error: "Este e-mail não está cadastrado na nossa base." });
  }
  // Standard simulated success
  res.json({ success: true, message: "Instruções enviadas com sucesso." });
});

// 2. Tenants (Companies) Endpoints
app.get("/api/companies", (req, res) => {
  const db = readDB();
  res.json(db.companies || []);
});

app.get("/api/companies/:id", (req, res) => {
  const db = readDB();
  const company = db.companies.find((c: any) => c.id === req.params.id);
  if (!company) return res.status(404).json({ error: "Empresa não encontrada" });
  res.json(company);
});

// Create Market (SaaS Master Admin Panel)
app.post("/api/companies", (req, res) => {
  const { id, name, slug, whatsapp, address, plan, deliveryFee, minFreeDelivery } = req.body;
  const db = readDB();
  
  if (db.companies.some((c: any) => c.id === id || c.slug === slug)) {
    return res.status(400).json({ error: "Empresa ou slug já existe." });
  }

  const newCompany = {
    id,
    name,
    slug,
    whatsapp: whatsapp || "",
    address: address || "",
    plan: plan || "Bronze",
    billingStatus: "Adimplente",
    status: "Ativo",
    workingHours: {
      weekday: "08:00 - 20:00",
      weekend: "08:00 - 13:00",
      isOpen: true
    },
    loyaltyPointsPerReal: 1,
    deliveryFee: Number(deliveryFee) || 0,
    minFreeDelivery: Number(minFreeDelivery) || 150
  };

  db.companies.push(newCompany);
  writeDB(db);
  res.json(newCompany);
});

// Edit Settings / Working Hours (Dashboard Store Settings)
app.put("/api/companies/:id", (req, res) => {
  const db = readDB();
  const index = db.companies.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Empresa não encontrada" });

  db.companies[index] = {
    ...db.companies[index],
    ...req.body
  };
  writeDB(db);
  res.json(db.companies[index]);
});

// SaaS Master Admin Plan Control
app.put("/api/companies/:id/subscription", (req, res) => {
  const { plan, billingStatus, status } = req.body;
  const db = readDB();
  const index = db.companies.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Empresa não encontrada" });

  if (plan) db.companies[index].plan = plan;
  if (billingStatus) db.companies[index].billingStatus = billingStatus;
  if (status) db.companies[index].status = status;

  writeDB(db);
  res.json(db.companies[index]);
});

// Delete Market (SaaS Master Admin Panel)
app.delete("/api/companies/:id", (req, res) => {
  const db = readDB();
  const companies = db.companies.filter((c: any) => c.id !== req.params.id);
  db.companies = companies;
  writeDB(db);
  res.json({ success: true });
});

// 3. Products Endpoints
app.get("/api/products", (req, res) => {
  const { tenantId } = req.query;
  const db = readDB();
  let products = db.products || [];
  if (tenantId) {
    products = products.filter((p: any) => p.tenantId === tenantId);
  }
  res.json(products);
});

app.post("/api/products", (req, res) => {
  const { name, categoryId, price, promoPrice, description, unit, weight, stock, imageUrl, tenantId, featured, isOrganic, lowStockLimit } = req.body;
  const db = readDB();

  const newProduct = {
    id: "prod_" + Date.now(),
    name,
    categoryId,
    price: Number(price),
    promoPrice: promoPrice ? Number(promoPrice) : undefined,
    description: description || "",
    unit: unit || "Unidade",
    weight: weight || null,
    stock: Number(stock) || 0,
    imageUrl: imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=200",
    tenantId: tenantId || "baje",
    featured: !!featured,
    isOrganic: !!isOrganic,
    lowStockLimit: Number(lowStockLimit) || 5
  };

  db.products.push(newProduct);
  writeDB(db);
  res.json(newProduct);
});

app.put("/api/products/:id", (req, res) => {
  const db = readDB();
  const index = db.products.findIndex((p: any) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Produto não encontrado" });

  db.products[index] = {
    ...db.products[index],
    ...req.body,
    price: req.body.price !== undefined ? Number(req.body.price) : db.products[index].price,
    promoPrice: req.body.promoPrice !== undefined ? (req.body.promoPrice ? Number(req.body.promoPrice) : undefined) : db.products[index].promoPrice,
    stock: req.body.stock !== undefined ? Number(req.body.stock) : db.products[index].stock,
    lowStockLimit: req.body.lowStockLimit !== undefined ? Number(req.body.lowStockLimit) : db.products[index].lowStockLimit
  };

  writeDB(db);
  res.json(db.products[index]);
});

app.delete("/api/products/:id", (req, res) => {
  const db = readDB();
  db.products = db.products.filter((p: any) => p.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// 4. Categories Endpoints
app.get("/api/categories", (req, res) => {
  const { tenantId } = req.query;
  const db = readDB();
  let categories = db.categories || [];
  if (tenantId) {
    categories = categories.filter((c: any) => c.tenantId === tenantId);
  }
  res.json(categories);
});

app.post("/api/categories", (req, res) => {
  const { name, slug, icon, imageUrl, tenantId } = req.body;
  const db = readDB();

  const newCategory = {
    id: "cat_" + Date.now(),
    name,
    slug: slug || name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-"),
    icon: icon || "grid_view",
    imageUrl: imageUrl || "",
    tenantId: tenantId || "baje"
  };

  db.categories.push(newCategory);
  writeDB(db);
  res.json(newCategory);
});

app.delete("/api/categories/:id", (req, res) => {
  const db = readDB();
  db.categories = db.categories.filter((c: any) => c.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// 5. Coupons Endpoints
app.get("/api/coupons", (req, res) => {
  const { tenantId } = req.query;
  const db = readDB();
  let coupons = db.coupons || [];
  if (tenantId) {
    coupons = coupons.filter((c: any) => c.tenantId === tenantId);
  }
  res.json(coupons);
});

app.post("/api/coupons", (req, res) => {
  const { code, discountValue, discountType, minPurchase, expiresAt, tenantId } = req.body;
  const db = readDB();

  const newCoupon = {
    id: "coup_" + Date.now(),
    code: code.toUpperCase().trim(),
    discountValue: Number(discountValue),
    discountType: discountType || "value",
    minPurchase: Number(minPurchase) || 0,
    expiresAt: expiresAt || "2027-12-31T23:59:59Z",
    active: true,
    tenantId: tenantId || "baje"
  };

  db.coupons.push(newCoupon);
  writeDB(db);
  res.json(newCoupon);
});

app.put("/api/coupons/:id/toggle", (req, res) => {
  const db = readDB();
  const index = db.coupons.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Cupom não encontrado" });

  db.coupons[index].active = !db.coupons[index].active;
  writeDB(db);
  res.json(db.coupons[index]);
});

// 6. Customers / Profile Endpoints
app.get("/api/customers", (req, res) => {
  const { tenantId } = req.query;
  const db = readDB();
  let customers = db.customers || [];
  if (tenantId) {
    customers = customers.filter((c: any) => c.tenantId === tenantId);
  }
  res.json(customers);
});

app.put("/api/customers/:id", (req, res) => {
  const db = readDB();
  const index = db.customers.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Perfil não encontrado" });

  db.customers[index] = {
    ...db.customers[index],
    ...req.body
  };
  writeDB(db);
  res.json(db.customers[index]);
});

app.post("/api/customers/:id/addresses", (req, res) => {
  const db = readDB();
  const index = db.customers.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Perfil não encontrado" });

  const newAddress = {
    id: "addr_" + Date.now(),
    ...req.body,
    isDefault: db.customers[index].addresses.length === 0 ? true : !!req.body.isDefault
  };

  if (newAddress.isDefault) {
    db.customers[index].addresses.forEach((a: any) => a.isDefault = false);
  }

  db.customers[index].addresses.push(newAddress);
  writeDB(db);
  res.json(db.customers[index]);
});

// 7. Orders Placing & Status Workflow Endpoints
app.get("/api/orders", (req, res) => {
  const { tenantId, customerId } = req.query;
  const db = readDB();
  let orders = db.orders || [];
  if (tenantId) {
    orders = orders.filter((o: any) => o.tenantId === tenantId);
  }
  if (customerId) {
    orders = orders.filter((o: any) => o.customerId === customerId);
  }
  // Sort reverse chronological
  orders.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(orders);
});

// PLACE AN ORDER (Creates transactional history, depletes inventory, gives fidelity points and yields a WhatsApp string!)
app.post("/api/orders", (req, res) => {
  const {
    tenantId,
    customerId,
    customerName,
    customerPhone,
    deliveryAddress,
    items, // { productId, quantity }[]
    subtotal,
    deliveryFee,
    discount,
    total,
    paymentMethod,
    notes
  } = req.body;

  const db = readDB();

  // Validate Products Stock & Deduct
  const resolvedItems: any[] = [];
  for (const item of items) {
    const prod = db.products.find((p: any) => p.id === item.productId);
    if (!prod) {
      return res.status(400).json({ error: `Produto ${item.name || item.productId} não encontrado.` });
    }
    // Deduct stock (but allow going below 0 if they don't restrict, let's keep it safe)
    prod.stock = Math.max(0, prod.stock - item.quantity);
    
    resolvedItems.push({
      productId: prod.id,
      name: prod.name,
      price: prod.promoPrice || prod.price,
      quantity: item.quantity,
      imageUrl: prod.imageUrl
    });
  }

  // Update Customer Loyalty Points
  const pointsEarned = Math.floor(subtotal);
  const custIndex = db.customers.findIndex((c: any) => c.id === customerId);
  if (custIndex !== -1) {
    db.customers[custIndex].loyaltyPoints = (db.customers[custIndex].loyaltyPoints || 0) + pointsEarned;
  }

  const orderNum = "#" + (9400 + db.orders.length + 1);
  const nowStr = new Date().toISOString();

  const newOrder = {
    id: "ord_" + Date.now(),
    number: orderNum,
    tenantId: tenantId || "baje",
    customerId: customerId || "u_anonymous",
    customerName,
    customerPhone,
    deliveryAddress,
    items: resolvedItems,
    subtotal: Number(subtotal),
    deliveryFee: Number(deliveryFee),
    discount: Number(discount),
    total: Number(total),
    paymentMethod,
    status: "novo",
    notes: notes || "",
    createdAt: nowStr,
    statusHistory: [
      { status: "novo", updatedAt: nowStr }
    ]
  };

  db.orders.push(newOrder);
  writeDB(db);

  // Generate WhatsApp Order Message
  const itemsText = resolvedItems.map(item => `• ${item.quantity}x ${item.name} (${item.quantity * item.price})`).join("\n");
  const isPickup = deliveryAddress && (deliveryAddress.id === "pickup" || deliveryAddress.title === "Retirada na Loja");
  const addressLine = isPickup 
    ? `*Método:* Retirada na Loja` 
    : `*Endereço:* ${deliveryAddress.street}, ${deliveryAddress.number} ${deliveryAddress.complement ? `- ${deliveryAddress.complement}` : ""} - ${deliveryAddress.neighborhood}, ${deliveryAddress.city} - ${deliveryAddress.state}`;

  // Find company whatsapp
  const company = db.companies.find((c: any) => c.id === tenantId);
  const targetWhatsapp = company?.whatsapp || "5553999999999";

  const whatsappMessage = `🛒 *NOVO PEDIDO*

*Cliente:* ${customerName}
*Telefone:* ${customerPhone}
${addressLine}

*Itens:*
${itemsText}

*Subtotal:* R$ ${Number(subtotal).toFixed(2)}
*Entrega:* ${Number(deliveryFee) === 0 ? "Grátis" : "R$ " + Number(deliveryFee).toFixed(2)}
*Total:* R$ ${Number(total).toFixed(2)}

*Pagamento:* ${paymentMethod}

*Observações:*
${notes || "Nenhuma"}`;

  res.json({
    order: newOrder,
    whatsappNumber: targetWhatsapp,
    whatsappMessage
  });
});

// UPDATE ORDER STATUS (Workflow: novo -> separando -> saiu_entrega -> entregue)
app.put("/api/orders/:id/status", (req, res) => {
  const { status } = req.body;
  const db = readDB();
  const index = db.orders.findIndex((o: any) => o.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Pedido não encontrado" });

  const nowStr = new Date().toISOString();
  db.orders[index].status = status;
  db.orders[index].statusHistory.push({
    status,
    updatedAt: nowStr
  });

  writeDB(db);
  res.json(db.orders[index]);
});

// 8. Dashboard Indicators (Dynamic Metrics Calculation for merchant panel)
app.get("/api/reports/indicators", (req, res) => {
  const tenantId = req.query.tenantId as string;
  const db = readDB();
  
  const company = db.companies.find((c: any) => c.id === tenantId) || db.companies[0];
  const orders = (db.orders || []).filter((o: any) => o.tenantId === tenantId);
  
  // Calculate indicators for Vendas do Dia (Sum of delivered or active orders created today)
  // Let's summarize:
  const salesToday = orders
    .filter((o: any) => o.status !== "cancelado")
    .reduce((sum: number, o: any) => sum + o.total, 0);

  const activeOrdersCount = orders
    .filter((o: any) => o.status !== "entregue" && o.status !== "cancelado")
    .length;

  const deliveredCount = orders.filter((o: any) => o.status === "entregue").length;

  const averageTicket = orders.length > 0 ? (salesToday / orders.length) : 0;

  // Recent orders
  const recentOrders = [...orders]
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Category performance simulator (percentage of products in this category sold or stocked)
  const categoryStats = db.categories
    .filter((c: any) => c.tenantId === tenantId)
    .map((cat: any) => {
      const catProds = db.products.filter((p: any) => p.categoryId === cat.id);
      const stockAvg = catProds.length > 0 
        ? Math.min(100, Math.round((catProds.reduce((sum: number, p: any) => sum + p.stock, 0) / (catProds.length * 30)) * 100))
        : 50;
      return {
        id: cat.id,
        name: cat.name,
        percentage: stockAvg,
        imageUrl: cat.imageUrl
      };
    });

  // Low stock alerts
  const lowStockAlerts = db.products
    .filter((p: any) => p.tenantId === tenantId && p.stock <= p.lowStockLimit)
    .map((p: any) => ({
      id: p.id,
      name: p.name,
      stock: p.stock
    }));

  res.json({
    salesToday,
    activeOrdersCount,
    deliveredCount,
    averageTicket,
    recentOrders,
    categoryStats,
    lowStockAlerts,
    company
  });
});

// SaaS Master Administrative Reports List
app.get("/api/master/reports", (req, res) => {
  const db = readDB();
  const totalTenants = db.companies.length;
  const totalUsers = db.users.length;
  const totalOrdersCount = db.orders.length;
  
  const totalRevenue = db.orders.reduce((sum: number, o: any) => sum + o.total, 0);
  
  // Calculate subscriptions stats
  const activeSubs = db.companies.filter((c: any) => c.status === "Ativo").length;
  const subRevenue = db.companies.reduce((sum: number, c: any) => {
    const rate = c.plan === "Ouro" ? 499 : c.plan === "Prata" ? 299 : 149;
    return sum + rate;
  }, 0);

  res.json({
    totalTenants,
    totalUsers,
    totalOrdersCount,
    totalRevenue,
    activeSubs,
    subRevenue,
    companies: db.companies
  });
});

// --------------------------------------------------------------------------
// VITE MIDDLEWARE SETUP (As required by Vite full-stack guidelines)
// --------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
