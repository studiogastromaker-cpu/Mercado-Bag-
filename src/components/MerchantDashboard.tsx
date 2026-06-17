import React, { useState, useEffect } from "react";
import { Product, Category, Coupon, Company, Order, User, Customer } from "../types";

interface MerchantDashboardProps {
  user: User;
  tenant: Company;
  onLogout: () => void;
}

export default function MerchantDashboard({ user, tenant, onLogout }: MerchantDashboardProps) {
  // Switcher to view either Desktop layout or Mobile dashboard layout
  const [layoutMode, setLayoutMode] = useState<"desktop" | "mobile">("desktop");
  const [activeMenu, setActiveMenu] = useState<"painel" | "estoque" | "pedidos" | "clientes" | "promocoes" | "configuracoes">("painel");

  // States for sales movement tracking
  const [movementDate, setMovementDate] = useState<string>("2026-06-16");
  const [movementFilterPayment, setMovementFilterPayment] = useState<string>("todos");
  const [movementFilterStatus, setMovementFilterStatus] = useState<string>("todos"); // "todos" | "apenas_entregue"

  // State loaded from DB
  const [indicators, setIndicators] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Editing forms state
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  // Product CRUD states & form fields
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodPromoPrice, setProdPromoPrice] = useState("");
  const [prodDescription, setProdDescription] = useState("");
  const [prodUnit, setProdUnit] = useState("Unidade");
  const [prodWeight, setProdWeight] = useState("");
  const [prodStock, setProdStock] = useState("");
  const [prodLowStockLimit, setProdLowStockLimit] = useState("5");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodIsFeatured, setProdIsFeatured] = useState(false);
  const [prodIsOrganic, setProdIsOrganic] = useState(false);

  // Category states
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("grid_view");

  // Coupon states
  const [newCoupCode, setNewCoupCode] = useState("");
  const [newCoupVal, setNewCoupVal] = useState("");
  const [newCoupType, setNewCoupType] = useState("value");
  const [newCoupMin, setNewCoupMin] = useState("0");

  // Store Settings state
  const [storeName, setStoreName] = useState(tenant.name);
  const [storePhone, setStorePhone] = useState(tenant.whatsapp || "");
  const [storeAddress, setStoreAddress] = useState(tenant.address || "");
  const [storeDeliveryFee, setStoreDeliveryFee] = useState(String(tenant.deliveryFee || 0));
  const [storeMinFreeDelivery, setStoreMinFreeDelivery] = useState(String(tenant.minFreeDelivery || 150));
  const [storeWeekday, setStoreWeekday] = useState(tenant.workingHours?.weekday || "08:00 - 20:00");
  const [storeWeekend, setStoreWeekend] = useState(tenant.workingHours?.weekend || "08:00 - 13:00");
  const [storeIsOpen, setStoreIsOpen] = useState(tenant.workingHours?.isOpen ?? true);

  // Load backend statistics
  const fetchAllMerchantData = async () => {
    try {
      const tenantId = tenant.id;
      const [indRes, ordRes, prodRes, catRes, custRes, coupRes] = await Promise.all([
        fetch(`/api/reports/indicators?tenantId=${tenantId}`),
        fetch(`/api/orders?tenantId=${tenantId}`),
        fetch(`/api/products?tenantId=${tenantId}`),
        fetch(`/api/categories?tenantId=${tenantId}`),
        fetch(`/api/customers?tenantId=${tenantId}`),
        fetch(`/api/coupons?tenantId=${tenantId}`)
      ]);

      const ind = await indRes.json();
      const ords = await ordRes.json();
      const prods = await prodRes.json();
      const cats = await catRes.json();
      const custs = await custRes.json();
      const coups = await coupRes.json();

      setIndicators(ind);
      setOrders(ords);
      setProducts(prods);
      setCategories(cats);
      setCustomers(custs);
      setCoupons(coups);
    } catch (err) {
      console.error("Error loading administration data:", err);
    }
  };

  useEffect(() => {
    fetchAllMerchantData();
  }, [tenant.id]);

  const showToast = (text: string) => {
    setSuccessMsg(text);
    setTimeout(() => {
      setSuccessMsg("");
    }, 3000);
  };

  // Quick state toggling for orders status transitions
  const handleOrderStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showToast("Status do pedido atualizado!");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Quick store inventory adjustment
  const handleQuickStockAdd = async (prodId: string, currentStock: number) => {
    try {
      const res = await fetch(`/api/products/${prodId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: currentStock + 10 })
      });
      if (res.ok) {
        showToast("Controle de estoque acrescido (+10 un)");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete product action
  const handleDeleteProduct = async (pId: string) => {
    if (!confirm("Tem certeza que deseja excluir este produto do catálogo?")) return;
    try {
      const res = await fetch(`/api/products/${pId}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Produto excluído do catálogo.");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Save/Create Product Registry Handler
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodPrice || !prodCategoryId) return;

    setLoading(true);
    const productPayload = {
      name: prodName,
      categoryId: prodCategoryId,
      price: Number(prodPrice),
      promoPrice: prodPromoPrice ? Number(prodPromoPrice) : undefined,
      description: prodDescription,
      unit: prodUnit,
      weight: prodWeight || null,
      stock: Number(prodStock) || 0,
      imageUrl: prodImageUrl || undefined,
      featured: prodIsFeatured,
      isOrganic: prodIsOrganic,
      lowStockLimit: Number(prodLowStockLimit) || 5,
      tenantId: tenant.id
    };

    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : `/api/products`;
      const method = editingProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productPayload)
      });

      if (res.ok) {
        showToast(editingProduct ? "Produto editado com sucesso!" : "Produto cadastrado com sucesso!");
        setShowProductForm(false);
        setEditingProduct(null);
        resetProductForm();
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Populates product form fields for edit
  const openEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdCategoryId(prod.categoryId);
    setProdPrice(String(prod.price));
    setProdPromoPrice(prod.promoPrice ? String(prod.promoPrice) : "");
    setProdDescription(prod.description || "");
    setProdUnit(prod.unit);
    setProdWeight(prod.weight || "");
    setProdStock(String(prod.stock));
    setProdLowStockLimit(String(prod.lowStockLimit || 5));
    setProdImageUrl(prod.imageUrl || "");
    setProdIsFeatured(!!prod.featured);
    setProdIsOrganic(!!prod.isOrganic);
    setShowProductForm(true);
  };

  const resetProductForm = () => {
    setProdName("");
    setProdPrice("");
    setProdPromoPrice("");
    setProdDescription("");
    setProdUnit("Unidade");
    setProdWeight("");
    setProdStock("");
    setProdLowStockLimit("5");
    setProdImageUrl("");
    setProdIsFeatured(false);
    setProdIsOrganic(false);
  };

  // Add category action
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCatName,
          icon: newCatIcon,
          tenantId: tenant.id
        })
      });
      if (res.ok) {
        showToast("Nova categoria cadastrada!");
        setNewCatName("");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!window.confirm("Deseja realmente excluir esta categoria? Os produtos continuarão existindo, mas sem categoria vinculada.")) return;
    try {
      const res = await fetch(`/api/categories/${catId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        showToast("Categoria excluída com sucesso!");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add coupon action
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoupCode || !newCoupVal) return;
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCoupCode,
          discountValue: Number(newCoupVal),
          discountType: newCoupType,
          minPurchase: Number(newCoupMin),
          tenantId: tenant.id
        })
      });
      if (res.ok) {
        showToast("Novo cupom de desconto adicionado!");
        setNewCoupCode("");
        setNewCoupVal("");
        setNewCoupMin("0");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleCouponActive = async (coupId: string) => {
    try {
      const res = await fetch(`/api/coupons/${coupId}/toggle`, { method: "PUT" });
      if (res.ok) {
        showToast("Status de ativação do cupom alterado!");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Store setting adjustments
  const handleSaveStoreConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/companies/${tenant.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: storeName,
          whatsapp: storePhone,
          address: storeAddress,
          deliveryFee: Number(storeDeliveryFee),
          minFreeDelivery: Number(storeMinFreeDelivery),
          workingHours: {
            weekday: storeWeekday,
            weekend: storeWeekend,
            isOpen: storeIsOpen
          }
        })
      });
      if (res.ok) {
        showToast("Configurações da loja salvas!");
        fetchAllMerchantData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sumary calculations
  const totalPaidRevenue = orders.filter(o => o.status === "entregue").reduce((sum, o) => sum + o.total, 0);

  // Sales metrics and filtrations calculations
  const isCard = (method: string) => /cart[aã]o|cr[eé]dito|d[eé]bito|card/i.test(method);
  const isCash = (method: string) => /dinheiro|esp[eé]cie|cash/i.test(method);
  const isPix = (method: string) => /pix/i.test(method);

  const matchesPaymentFilter = (method: string) => {
    if (movementFilterPayment === "todos") return true;
    if (movementFilterPayment === "cartao") return isCard(method);
    if (movementFilterPayment === "dinheiro") return isCash(method);
    if (movementFilterPayment === "pix") return isPix(method);
    return true;
  };

  const matchesStatusFilter = (status: string) => {
    if (movementFilterStatus === "todos") return status !== "cancelado";
    if (movementFilterStatus === "apenas_entregue") return status === "entregue";
    return true;
  };

  const getMetricsForOrders = (filteredList: Order[]) => {
    const total = filteredList.reduce((sum, o) => sum + o.total, 0);
    const count = filteredList.length;
    
    const cashTotal = filteredList.filter(o => isCash(o.paymentMethod)).reduce((sum, o) => sum + o.total, 0);
    const cardTotal = filteredList.filter(o => isCard(o.paymentMethod)).reduce((sum, o) => sum + o.total, 0);
    const pixTotal = filteredList.filter(o => isPix(o.paymentMethod)).reduce((sum, o) => sum + o.total, 0);
    const otherTotal = Math.max(0, total - (cashTotal + cardTotal + pixTotal));

    const cashCount = filteredList.filter(o => isCash(o.paymentMethod)).length;
    const cardCount = filteredList.filter(o => isCard(o.paymentMethod)).length;
    const pixCount = filteredList.filter(o => isPix(o.paymentMethod)).length;
    const otherCount = Math.max(0, count - (cashCount + cardCount + pixCount));

    return {
      total,
      count,
      cashTotal,
      cardTotal,
      pixTotal,
      otherTotal,
      cashCount,
      cardCount,
      pixCount,
      otherCount
    };
  };

  // Safe parsing helper to bypass timezone shift bugs
  const getMidnightTime = (dateStr: string) => {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      return new Date(year, month, day).getTime();
    }
    return new Date(dateStr).getTime();
  };

  const targetTime = getMidnightTime(movementDate);
  const dayInMs = 24 * 60 * 60 * 1000;
  const weekAgoTime = targetTime - 7 * dayInMs;
  const monthAgoTime = targetTime - 30 * dayInMs;

  // 1st Level: strictly on dates (to display totals unfiltered first if desired, but we will filter according to user inputs toggled)
  const dayOrdersRaw = orders.filter(o => o.createdAt.split("T")[0] === movementDate);
  const dayOrders = dayOrdersRaw.filter(o => matchesPaymentFilter(o.paymentMethod) && matchesStatusFilter(o.status));
  const dayMetrics = getMetricsForOrders(dayOrders);

  const weekOrdersRaw = orders.filter(o => {
    const oDate = o.createdAt.split("T")[0];
    const oTime = getMidnightTime(oDate);
    return oTime >= weekAgoTime && oTime <= targetTime;
  });
  const weekOrders = weekOrdersRaw.filter(o => matchesPaymentFilter(o.paymentMethod) && matchesStatusFilter(o.status));
  const weekMetrics = getMetricsForOrders(weekOrders);

  const monthOrdersRaw = orders.filter(o => {
    const oDate = o.createdAt.split("T")[0];
    const oTime = getMidnightTime(oDate);
    return oTime >= monthAgoTime && oTime <= targetTime;
  });
  const monthOrders = monthOrdersRaw.filter(o => matchesPaymentFilter(o.paymentMethod) && matchesStatusFilter(o.status));
  const monthMetrics = getMetricsForOrders(monthOrders);


  return (
    <div className="bg-background min-h-screen text-on-surface font-sans select-none">
      
      {/* Toast Feedback */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 bg-primary text-white font-bold py-3 px-6 rounded-xl shadow-2xl flex items-center gap-3">
          <span className="material-symbols-outlined">verified</span>
          {successMsg}
        </div>
      )}

      {/* RENDER DYNAMIC LAYOUT SELECTOR CONTROL ON THE TOP HEADER BAR */}
      <div className="bg-inverse-surface text-inverse-on-surface px-6 py-2.5 flex justify-between items-center text-xs font-semibold select-none border-b border-outline-variant/10">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
          <span>PAINEL INTEGADO • {tenant.name.toUpperCase()}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setLayoutMode("desktop")}
            className={`px-3 py-1 rounded transition-all ${
              layoutMode === "desktop" ? "bg-primary text-white shadow-sm" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            Layout Desktop (Pág 1)
          </button>
          <button
            onClick={() => setLayoutMode("mobile")}
            className={`px-3 py-1 rounded transition-all ${
              layoutMode === "mobile" ? "bg-secondary text-white shadow-sm" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            Layout Mobile (Pág 3)
          </button>
        </div>
      </div>

      {/* --------------------------------------------------------------------------
          VISUALIZATION MODE 1: APPROVED DESKTOP PORTAL WORKFLOW LAYOUT
          -------------------------------------------------------------------------- */}
      {layoutMode === "desktop" ? (
        <div className="flex h-[calc(100vh-38px)] overflow-hidden relative">
          
          {/* NAVIGATION SIDEBAR */}
          <aside className="w-64 shrink-0 bg-surface-container border-r border-outline-variant flex flex-col justify-between p-6">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <img 
                  src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
                  alt="Logo Mercado Bagé" 
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 object-cover rounded-xl border-2 border-green-600 shadow-sm shrink-0"
                />
                <div>
                  <h2 className="font-headline font-bold text-sm leading-tight text-on-surface">Mercado Bagé</h2>
                  <p className="text-[10px] text-on-surface-variant font-medium">Portal Administrativo</p>
                </div>
              </div>

              {/* Navigation links mapped to active states */}
              <nav className="space-y-1.5 text-sm font-semibold">
                {[
                  { id: "painel", label: "Painel", icon: "dashboard" },
                  { id: "estoque", label: "Estoque/Produtos", icon: "inventory" },
                  { id: "pedidos", label: "Pedidos Clientes", icon: "local_shipping" },
                  { id: "clientes", label: "Clientes & Fidelidade", icon: "group" },
                  { id: "promocoes", label: "Promoções e Cupons", icon: "local_offer" },
                  { id: "configuracoes", label: "Configurações Globais", icon: "settings" }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveMenu(item.id as any)}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all ${
                      activeMenu === item.id
                        ? "bg-primary text-white shadow-md scale-[1.02]"
                        : "text-on-surface-variant hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Profile/Logout Card */}
            <div className="border-t border-outline-variant/60 pt-4 flex justify-between items-center">
              <div>
                <p className="text-xs font-bold">{user.name}</p>
                <p className="text-[9px] text-on-surface-variant uppercase font-bold tracking-wider">Gerente de Loja</p>
              </div>
              <button
                onClick={onLogout}
                className="material-symbols-outlined text-on-surface-variant hover:text-error transition-colors p-2 rounded-full hover:bg-error-container/30"
              >
                logout
              </button>
            </div>
          </aside>

          {/* MAIN ADMINISTRATIVE CONTENT CONTAINER */}
          <main className="flex-grow p-8 overflow-y-auto custom-scrollbar bg-surface-bright">
            
            {/* Header info bar */}
            <header className="flex justify-between items-center mb-8 pb-4 border-b border-outline-variant/40">
              <div className="flex flex-col">
                <h1 className="font-headline text-headline-md font-extrabold text-on-surface flex items-center gap-2">
                  Visão Geral da Loja
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-ping inline-block"></span>
                </h1>
                <p className="body-md text-on-surface-variant font-medium">Status em tempo real baseado nos bancos locais</p>
              </div>
              <button
                onClick={fetchAllMerchantData}
                className="flex items-center gap-2 bg-primary/15 text-primary hover:bg-primary-fixed/40 transition-colors font-bold text-xs px-4 py-2 rounded-xl"
              >
                <span className="material-symbols-outlined text-[16px] align-middle animate-spin">sync</span>
                Sincronizar Banco
              </button>
            </header>

            {/* RENDER INDIVIDUAL CONSOLE SECTIONS */}

            {/* 1. DYNAMIC DASHBOARD KEY METRICS METERS */}
            {activeMenu === "painel" && indicators && (
              <div className="space-y-lg animate-fade-in">
                {/* 1. SELEÇÃO DE MOVIMENTO E FILTROS */}
                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2 text-primary">
                        <span className="material-symbols-outlined text-[22px]">analytics</span>
                        Acompanhamento de Caixa & Fluxo de Vendas
                      </h3>
                      <p className="text-xs text-on-surface-variant font-medium">
                        Selecione a data de referência para visualizar as métricas de faturamento e movimentações de vendas.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {/* Date picker */}
                      <div className="flex flex-col">
                        <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">
                          Data de Referência
                        </label>
                        <input
                          type="date"
                          value={movementDate}
                          onChange={(e) => setMovementDate(e.target.value)}
                          className="px-4 py-2 border rounded-xl bg-background text-on-surface text-xs font-semibold focus:ring-2 focus:ring-primary max-w-[150px]"
                        />
                      </div>

                      {/* Quick Back & Forth Date buttons */}
                      <div className="flex items-end h-[44px]">
                        <button
                          onClick={() => {
                            const prevDate = new Date(getMidnightTime(movementDate) - dayInMs);
                            setMovementDate(prevDate.toISOString().split("T")[0]);
                          }}
                          className="p-2 border rounded-l-xl bg-background text-on-surface hover:bg-surface-container transition-all cursor-pointer"
                          title="Dia Anterior"
                        >
                          <span className="material-symbols-outlined text-[16px] align-middle">chevron_left</span>
                        </button>
                        <button
                          onClick={() => {
                            const nextDate = new Date(getMidnightTime(movementDate) + dayInMs);
                            setMovementDate(nextDate.toISOString().split("T")[0]);
                          }}
                          className="p-2 border-y border-r rounded-r-xl bg-background text-on-surface hover:bg-surface-container transition-all cursor-pointer"
                          title="Próximo Dia"
                        >
                          <span className="material-symbols-outlined text-[16px] align-middle">chevron_right</span>
                        </button>
                      </div>

                      {/* Set to real current date button */}
                      <button
                        onClick={() => setMovementDate(new Date().toISOString().split("T")[0])}
                        className="px-4 py-2 bg-secondary/15 hover:bg-secondary-fixed/40 text-secondary border font-bold text-xs rounded-xl self-end h-[36px] cursor-pointer"
                      >
                        Hoje
                      </button>
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="pt-2 border-t border-outline-variant/50 flex flex-wrap gap-4 items-center justify-between text-xs font-bold">
                    <div className="flex flex-wrap gap-4">
                      {/* Payment Filter */}
                      <div className="space-y-1">
                        <span className="block text-[10px] uppercase text-on-surface-variant">Filtrar por Pagamento:</span>
                        <div className="flex bg-background border rounded-xl p-0.5">
                           {[
                             { id: "todos", label: "Todos os Meios" },
                             { id: "cartao", label: "Cartão (Crédito/Débito)" },
                             { id: "dinheiro", label: "Dinheiro" },
                             { id: "pix", label: "Pix" }
                           ].map((pm) => (
                             <button
                               key={pm.id}
                               onClick={() => setMovementFilterPayment(pm.id)}
                               className={`px-3 py-1.5 rounded-lg transition-all text-[11px] cursor-pointer ${
                                 movementFilterPayment === pm.id
                                   ? "bg-primary text-white shadow-sm"
                                   : "text-on-surface-variant hover:text-on-surface"
                               }`}
                             >
                               {pm.label}
                             </button>
                           ))}
                        </div>
                      </div>

                      {/* Status Filter */}
                      <div className="space-y-1">
                        <span className="block text-[10px] uppercase text-on-surface-variant">Filtrar por Status:</span>
                        <div className="flex bg-background border rounded-xl p-0.5">
                           {[
                             { id: "todos", label: "Confirmados / Ativos" },
                             { id: "apenas_entregue", label: "Apenas Entregues" }
                           ].map((st) => (
                             <button
                               key={st.id}
                               onClick={() => setMovementFilterStatus(st.id)}
                               className={`px-3 py-1.5 rounded-lg transition-all text-[11px] cursor-pointer ${
                                 movementFilterStatus === st.id
                                   ? "bg-primary text-white shadow-sm"
                                   : "text-on-surface-variant hover:text-on-surface"
                               }`}
                             >
                               {st.label}
                             </button>
                           ))}
                        </div>
                      </div>
                    </div>

                    <div className="text-on-surface-variant font-medium text-[11px] flex items-center gap-1.5 self-end">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                      <span>Dados em tempo real • Geral de {orders.length} pedidos</span>
                    </div>
                  </div>
                </div>

                {/* 2. THREE-PANE SALES MOVEMENT GRID */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* DIA PANEL */}
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden transition-all hover:shadow-md">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-black text-primary uppercase tracking-widest block mb-1">
                          Movimento do Dia
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md font-bold">
                          {movementDate.split("-").reverse().slice(0, 2).join("/")} (Data Filtro)
                        </span>
                      </div>
                      
                      <h2 className="font-headline text-headline-lg font-black text-on-surface mt-2">
                        R$ {dayMetrics.total.toFixed(2)}
                      </h2>
                      <p className="text-xs text-on-surface-variant font-semibold mt-0.5">
                        {dayMetrics.count} {dayMetrics.count === 1 ? "pedido" : "pedidos"} no dia
                      </p>

                      {/* Payment breakdown meters */}
                      <div className="mt-5 space-y-3.5 border-t border-outline-variant/30 pt-4">
                        {/* Cartão block */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold">
                            <span className="text-on-surface-variant flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">credit_card</span>
                              Cartões ({dayMetrics.cardCount})
                            </span>
                            <span className="text-on-surface">R$ {dayMetrics.cardTotal.toFixed(2)}</span>
                          </div>
                          <div className="w-full bg-surface-container-high rounded-full h-1.5">
                            <div
                              style={{ width: `${dayMetrics.total > 0 ? (dayMetrics.cardTotal / dayMetrics.total) * 100 : 0}%` }}
                              className="bg-primary h-full rounded-full transition-all"
                            />
                          </div>
                        </div>

                        {/* Dinheiro block */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold">
                            <span className="text-on-surface-variant flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">payments</span>
                              Dinheiro ({dayMetrics.cashCount})
                            </span>
                            <span className="text-on-surface">R$ {dayMetrics.cashTotal.toFixed(2)}</span>
                          </div>
                          <div className="w-full bg-surface-container-high rounded-full h-1.5">
                            <div
                              style={{ width: `${dayMetrics.total > 0 ? (dayMetrics.cashTotal / dayMetrics.total) * 100 : 0}%` }}
                              className="bg-green-600 h-full rounded-full transition-all"
                            />
                          </div>
                        </div>

                        {/* Pix block */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold">
                            <span className="text-on-surface-variant flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">qr_code_2</span>
                              Pix ({dayMetrics.pixCount})
                            </span>
                            <span className="text-on-surface">R$ {dayMetrics.pixTotal.toFixed(2)}</span>
                          </div>
                          <div className="w-full bg-surface-container-high rounded-full h-1.5">
                            <div
                              style={{ width: `${dayMetrics.total > 0 ? (dayMetrics.pixTotal / dayMetrics.total) * 100 : 0}%` }}
                              className="bg-cyan-600 h-full rounded-full transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SEMANA PANEL */}
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden transition-all hover:shadow-md">
                     <div>
                       <div className="flex justify-between items-start">
                         <span className="text-[10px] font-black text-secondary uppercase tracking-widest block mb-1">
                           Movimento da Semana
                         </span>
                         <span className="text-[10px] font-mono text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md font-bold">
                           Filtro + 7 Dias
                         </span>
                       </div>
                       
                       <h2 className="font-headline text-headline-lg font-black text-on-surface mt-2">
                         R$ {weekMetrics.total.toFixed(2)}
                       </h2>
                       <p className="text-xs text-on-surface-variant font-semibold mt-0.5">
                         {weekMetrics.count} {weekMetrics.count === 1 ? "pedido" : "pedidos"} no período
                       </p>

                       {/* Payment breakdown meters */}
                       <div className="mt-5 space-y-3.5 border-t border-outline-variant/30 pt-4">
                         {/* Cartão block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">credit_card</span>
                               Cartões ({weekMetrics.cardCount})
                             </span>
                             <span className="text-on-surface">R$ {weekMetrics.cardTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${weekMetrics.total > 0 ? (weekMetrics.cardTotal / weekMetrics.total) * 100 : 0}%` }}
                               className="bg-primary h-full rounded-full transition-all"
                             />
                           </div>
                         </div>

                         {/* Dinheiro block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">payments</span>
                               Dinheiro ({weekMetrics.cashCount})
                             </span>
                             <span className="text-on-surface">R$ {weekMetrics.cashTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${weekMetrics.total > 0 ? (weekMetrics.cashTotal / weekMetrics.total) * 100 : 0}%` }}
                               className="bg-green-600 h-full rounded-full transition-all"
                             />
                           </div>
                         </div>

                         {/* Pix block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">qr_code_2</span>
                               Pix ({weekMetrics.pixCount})
                             </span>
                             <span className="text-on-surface">R$ {weekMetrics.pixTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${weekMetrics.total > 0 ? (weekMetrics.pixTotal / weekMetrics.total) * 100 : 0}%` }}
                               className="bg-cyan-600 h-full rounded-full transition-all"
                             />
                           </div>
                         </div>
                       </div>
                     </div>
                  </div>

                  {/* MES PANEL */}
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden transition-all hover:shadow-md">
                     <div>
                       <div className="flex justify-between items-start">
                         <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest block mb-1">
                           Movimento do Mês
                         </span>
                         <span className="text-[10px] font-mono text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md font-bold">
                           Filtro + 30 Dias
                         </span>
                       </div>
                       
                       <h2 className="font-headline text-headline-lg font-black text-on-surface mt-2">
                         R$ {monthMetrics.total.toFixed(2)}
                       </h2>
                       <p className="text-xs text-on-surface-variant font-semibold mt-0.5">
                         {monthMetrics.count} {monthMetrics.count === 1 ? "pedido" : "pedidos"} no período
                       </p>

                       {/* Payment breakdown meters */}
                       <div className="mt-5 space-y-3.5 border-t border-outline-variant/30 pt-4">
                         {/* Cartão block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">credit_card</span>
                               Cartões ({monthMetrics.cardCount})
                             </span>
                             <span className="text-on-surface">R$ {monthMetrics.cardTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${monthMetrics.total > 0 ? (monthMetrics.cardTotal / monthMetrics.total) * 100 : 0}%` }}
                               className="bg-primary h-full rounded-full transition-all"
                             />
                           </div>
                         </div>

                         {/* Dinheiro block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">payments</span>
                               Dinheiro ({monthMetrics.cashCount})
                             </span>
                             <span className="text-on-surface">R$ {monthMetrics.cashTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${monthMetrics.total > 0 ? (monthMetrics.cashTotal / monthMetrics.total) * 100 : 0}%` }}
                               className="bg-green-600 h-full rounded-full transition-all"
                             />
                           </div>
                         </div>

                         {/* Pix block */}
                         <div className="space-y-1">
                           <div className="flex justify-between text-[11px] font-bold">
                             <span className="text-on-surface-variant flex items-center gap-1">
                               <span className="material-symbols-outlined text-[14px]">qr_code_2</span>
                               Pix ({monthMetrics.pixCount})
                             </span>
                             <span className="text-on-surface">R$ {monthMetrics.pixTotal.toFixed(2)}</span>
                           </div>
                           <div className="w-full bg-surface-container-high rounded-full h-1.5">
                             <div
                               style={{ width: `${monthMetrics.total > 0 ? (monthMetrics.pixTotal / monthMetrics.total) * 100 : 0}%` }}
                               className="bg-cyan-600 h-full rounded-full transition-all"
                             />
                           </div>
                         </div>
                       </div>
                     </div>
                  </div>
                </div>

                {/* 3. FLUXO DE PEDIDOS FILTRADOS DO DIA */}
                <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 shadow-sm space-y-4 animate-fade-in">
                   <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-outline-variant/50">
                     <div>
                       <h4 className="font-headline text-headline-sm font-bold text-on-surface flex items-center gap-2">
                         <span className="material-symbols-outlined text-primary text-[20px]">list_alt</span>
                         Acompanhamento de Vendas do Dia ({dayOrders.length})
                       </h4>
                       <p className="text-[11px] text-on-surface-variant">
                         Pedidos correspondentes ao dia de referência filtrado. Clique nos botões de data ou filtros para atualizar as ordens.
                       </p>
                     </div>
                     {dayOrders.length > 0 && (
                       <span className="text-xs bg-primary-fixed text-on-primary-fixed px-3 py-1.5 rounded-full font-bold">
                         Faturamento Filtrado do Dia: R$ {dayMetrics.total.toFixed(2)}
                       </span>
                     )}
                   </div>

                   {dayOrders.length === 0 ? (
                     <div className="py-10 text-center text-on-surface-variant flex flex-col items-center justify-center space-y-2">
                       <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">receipt_long</span>
                       <p className="font-medium text-xs text-on-surface-variant">Nenhum pedido correspondente nesta data.</p>
                       <button 
                         onClick={() => {
                           setMovementDate("2026-06-16");
                           setMovementFilterPayment("todos");
                           setMovementFilterStatus("todos");
                         }} 
                         className="text-xs text-primary font-bold hover:underline cursor-pointer"
                       >
                         Carregar dia padrão com registros (16/06/2026)
                       </button>
                     </div>
                   ) : (
                     <div className="overflow-x-auto text-on-surface">
                       <table className="w-full text-left text-xs border-collapse font-medium">
                         <thead>
                           <tr className="border-b border-outline-variant text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">
                             <th className="py-2.5 px-3">Pedido</th>
                             <th className="py-2.5 px-3">Cliente</th>
                             <th className="py-2.5 px-3">Forma de Pagamento</th>
                             <th className="py-2.5 px-3">Hora</th>
                             <th className="py-2.5 px-3 text-right">Subtotal</th>
                             <th className="py-2.5 px-3 text-right">Taxa Entrega</th>
                             <th className="py-2.5 px-3 text-right">Valor Total</th>
                             <th className="py-2.5 px-3 text-center">Status</th>
                           </tr>
                         </thead>
                         <tbody>
                           {dayOrders.map((o) => (
                             <tr key={o.id} className="border-b border-outline-variant/60 hover:bg-surface-container-low transition-colors">
                               <td className="py-3 px-3 font-bold text-primary">{o.number}</td>
                               <td className="py-3 px-3">
                                 <span className="font-bold text-on-surface block">{o.customerName}</span>
                                 <span className="text-[10px] text-on-surface-variant block">{o.customerPhone}</span>
                               </td>
                               <td className="py-3 px-3">
                                 <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                   isCash(o.paymentMethod) ? "bg-green-100 text-green-800" :
                                   isCard(o.paymentMethod) ? "bg-amber-100 text-amber-800" :
                                   "bg-cyan-100 text-cyan-800"
                                 }`}>
                                   <span className="material-symbols-outlined text-[12px]">{
                                     isCash(o.paymentMethod) ? "payments" :
                                     isCard(o.paymentMethod) ? "credit_card" : "qr_code_2"
                                   }</span>
                                   {o.paymentMethod}
                                 </span>
                               </td>
                               <td className="py-3 px-3 font-mono">
                                 {new Date(o.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                               </td>
                               <td className="py-3 px-3 text-right text-on-surface-variant">R$ {o.subtotal.toFixed(2)}</td>
                               <td className="py-3 px-3 text-right text-on-surface-variant">R$ {o.deliveryFee.toFixed(2)}</td>
                               <td className="py-3 px-3 text-right font-bold text-on-surface">R$ {o.total.toFixed(2)}</td>
                               <td className="py-3 px-3 text-center">
                                 <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                   o.status === "novo" ? "bg-amber-100 text-amber-700" :
                                   o.status === "separando" ? "bg-blue-100 text-blue-700" :
                                   o.status === "saiu_entrega" ? "bg-purple-100 text-purple-700" :
                                   "bg-emerald-100 text-emerald-700"
                                 }`}>
                                   {o.status}
                                 </span>
                               </td>
                             </tr>
                           ))}
                         </tbody>
                       </table>
                     </div>
                   )}
                 </div>

                {/* Sub row: Categories bars and quick low stock trackers */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
                  {/* Category Progress Performance */}
                  <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl border p-6 space-y-4 shadow-sm">
                    <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">bar_chart</span>
                      Performance por Categoria
                    </h3>
                    <div className="space-y-4 text-xs font-bold">
                      {indicators.categoryStats.length === 0 ? (
                        <p className="text-sm font-medium text-on-surface-variant">Nenhum dado cadastrado.</p>
                      ) : (
                        indicators.categoryStats.map((cat: any) => (
                          <div key={cat.id} className="space-y-1.5">
                            <div className="flex justify-between items-center text-on-surface">
                              <span>{cat.name}</span>
                              <span className="text-primary">{cat.percentage}%</span>
                            </div>
                            <div className="w-full bg-surface-container-high rounded-full h-3.5 overflow-hidden">
                              <div
                                style={{ width: `${cat.percentage}%` }}
                                className="bg-primary h-full rounded-full transition-all duration-1000"
                              ></div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Inventory Warning Alerts widget */}
                  <div className="lg:col-span-5 bg-surface-container-lowest rounded-2xl border p-6 space-y-4 shadow-sm relative">
                    <h3 className="font-headline text-headline-sm font-bold text-error flex items-center gap-2">
                      <span className="material-symbols-outlined animate-bounce">warning</span>
                      Alertas de Estoque Baixo
                    </h3>
                    
                    {indicators.lowStockAlerts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-6 text-center text-on-surface-variant font-medium">
                        <span className="material-symbols-outlined text-3xl">check_circle</span>
                        <p className="mt-2 text-xs">Todos os itens com estoque estável.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-52 overflow-y-auto custom-scrollbar select-none">
                        {indicators.lowStockAlerts.map((prod: any) => (
                          <div
                            key={prod.id}
                            className="p-3 bg-error-container/10 border border-error/20 rounded-xl flex justify-between items-center text-xs"
                          >
                            <div>
                              <p className="font-bold text-on-surface">{prod.name}</p>
                              <p className="text-error font-medium mt-0.5">Estoque Restante: {prod.stock} un</p>
                            </div>
                            <button
                              onClick={() => handleQuickStockAdd(prod.id, prod.stock)}
                              className="px-3 py-1.5 bg-primary text-white font-bold rounded-lg hover:bg-primary-container active:scale-95 transition-all cursor-pointer"
                            >
                              Repor Agora
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent orders widget */}
                <section className="bg-surface-container-lowest rounded-2xl border p-6 shadow-sm">
                  <h3 className="font-headline text-headline-sm font-bold mb-4">Pedidos Recentes</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-outline-variant font-bold text-on-surface-variant">
                          <th className="py-3 px-4">PEDIDO</th>
                          <th className="py-3 px-4">NOME DO CLIENTE</th>
                          <th className="py-3 px-4">MÉTODO DE PAGAMENTO</th>
                          <th className="py-3 px-4">DATA/HORA</th>
                          <th className="py-3 px-4 text-right">TOTAL</th>
                          <th className="py-3 px-4 text-center">STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id} className="border-b border-outline-variant/50 hover:bg-surface-container-low transition-colors font-medium">
                            <td className="py-3 px-4 font-bold text-primary">{o.number}</td>
                            <td className="py-3 px-4">{o.customerName}</td>
                            <td className="py-3 px-4">{o.paymentMethod}</td>
                            <td className="py-3 px-4">{new Date(o.createdAt).toLocaleString("pt-BR")}</td>
                            <td className="py-3 px-4 text-right font-bold">R$ {o.total.toFixed(2)}</td>
                            <td className="py-3 px-4 text-center">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                o.status === "novo" ? "bg-amber-100 text-amber-700" :
                                o.status === "separando" ? "bg-blue-100 text-blue-700" :
                                o.status === "saiu_entrega" ? "bg-purple-100 text-purple-700" :
                                "bg-emerald-100 text-emerald-700"
                              }`}>
                                {o.status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* 2. PRODUCTS CATALOG COMPREHENSIVE CRUD */}
            {activeMenu === "estoque" && (
              <section className="bg-surface-container-lowest rounded-2xl border p-6 space-y-6 shadow-sm animate-fade-in relative z-20">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">inventory</span>
                      Controle de Estoque e Catálogo de Produtos
                    </h3>
                    <p className="text-xs text-on-surface-variant font-medium mt-1">
                      Adicione novos produtos, edite preços ou controle as quantidades físicas.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingProduct(null);
                      resetProductForm();
                      setShowProductForm(true);
                    }}
                    className="flex items-center gap-2 bg-primary text-white hover:brightness-110 active:scale-95 transition-all text-sm font-bold px-5 py-3 rounded-xl shadow-md"
                  >
                    <span className="material-symbols-outlined">add</span>
                    Cadastrar Novo Produto
                  </button>
                </div>

                {/* SHOW PRODUCT REGISTER/EDIT MODAL SHEET */}
                {showProductForm && (
                  <div className="p-6 bg-surface-container-high rounded-2xl border border-primary-container/20 space-y-4 animate-fade-in relative">
                    <button
                      onClick={() => setShowProductForm(false)}
                      className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface text-xl"
                    >
                      ×
                    </button>
                    <h4 className="font-headline font-bold text-base text-primary">
                      {editingProduct ? `Edição: ${editingProduct.name}` : "Cadastrar Novo Produto"}
                    </h4>

                    <form onSubmit={handleSaveProduct} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold">
                      <div className="md:col-span-2">
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Nome do Produto *</label>
                        <input
                          type="text"
                          required
                          value={prodName}
                          onChange={(e) => setProdName(e.target.value)}
                          placeholder="Ex: Alface Hidropônica, Leite Especial etc"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Categoria *</label>
                        <select
                          required
                          value={prodCategoryId}
                          onChange={(e) => setProdCategoryId(e.target.value)}
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        >
                          <option value="">Selecione...</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Unidade de Medida</label>
                        <select
                          value={prodUnit}
                          onChange={(e) => setProdUnit(e.target.value)}
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        >
                          <option value="Unidade">Unidade (un)</option>
                          <option value="Kg">Quilo (Kg)</option>
                          <option value="Grama">Grama (g)</option>
                          <option value="Litro">Litro (L)</option>
                          <option value="Pacote">Pacote (pct)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Preço Original (R$) *</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={prodPrice}
                          onChange={(e) => setProdPrice(e.target.value)}
                          placeholder="4.90"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Preço Promocional (Opcional)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={prodPromoPrice}
                          onChange={(e) => setProdPromoPrice(e.target.value)}
                          placeholder="3.50"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Qtd em Estoque *</label>
                        <input
                          type="number"
                          required
                          value={prodStock}
                          onChange={(e) => setProdStock(e.target.value)}
                          placeholder="100"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Alerta de Estoque Baixo *</label>
                        <input
                          type="number"
                          required
                          value={prodLowStockLimit}
                          onChange={(e) => setProdLowStockLimit(e.target.value)}
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">URL da Imagem do Produto</label>
                        <input
                          type="text"
                          value={prodImageUrl}
                          onChange={(e) => setProdImageUrl(e.target.value)}
                          placeholder="https://etc.com/strawberry.jpg"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block mb-1 text-on-surface-variant uppercase tracking-wider">Peso/Especificações</label>
                        <input
                          type="text"
                          value={prodWeight}
                          onChange={(e) => setProdWeight(e.target.value)}
                          placeholder="ex: 250g, 1L"
                          className="w-full px-3 py-2 bg-background text-on-surface border border-outline rounded-xl"
                        />
                      </div>

                      <div className="flex gap-4 items-center pt-5">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodIsOrganic}
                            onChange={(e) => setProdIsOrganic(e.target.checked)}
                          />
                          <span>Prod. Orgânico</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prodIsFeatured}
                            onChange={(e) => setProdIsFeatured(e.target.checked)}
                          />
                          <span>Destaque</span>
                        </label>
                      </div>

                      <div className="md:col-span-4 flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowProductForm(false)}
                          className="px-5 py-2.5 bg-surface-container border rounded-xl font-bold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2.5 bg-primary text-white font-bold rounded-xl"
                        >
                          {editingProduct ? "Salvar Edição" : "Salvar Produto"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* PRODUCTS LIST TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-semibold">
                    <thead>
                      <tr className="border-b border-outline-variant text-on-surface-variant font-bold uppercase tracking-wider">
                        <th className="py-3 px-2">Item</th>
                        <th className="py-3 px-2">Preço Original</th>
                        <th className="py-3 px-2">Preço Promo</th>
                        <th className="py-3 px-2">Medida</th>
                        <th className="py-3 px-2 text-center">Físico (Estoq.)</th>
                        <th className="py-3 px-2 text-center">Flags</th>
                        <th className="py-3 px-2 text-right">AÇÕES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => (
                        <tr key={prod.id} className="border-b border-outline-variant/40 hover:bg-surface-container-low font-medium">
                          <td className="py-3 px-2 flex items-center gap-3">
                            <img src={prod.imageUrl} className="w-9 h-9 object-cover rounded-lg border shrink-0" alt="" />
                            <div>
                              <p className="font-bold text-on-surface">{prod.name}</p>
                              <span className="text-[10px] text-primary">{categories.find(c => c.id === prod.categoryId)?.name || "Geral"}</span>
                            </div>
                          </td>
                          <td className="py-3 px-2">R$ {prod.price.toFixed(2)}</td>
                          <td className="py-3 px-2 text-error font-bold">
                            {prod.promoPrice ? `R$ ${prod.promoPrice.toFixed(2)}` : "-"}
                          </td>
                          <td className="py-3 px-2">{prod.unit} ({prod.weight || "Agranel"})</td>
                          <td className="py-3 px-2 text-center">
                            <span className={`px-2.5 py-1 rounded font-bold text-[11px] ${
                              prod.stock <= (prod.lowStockLimit || 5) ? "bg-red-100 text-red-700 font-black animate-pulse" : "bg-green-100 text-green-700"
                            }`}>
                              {prod.stock} un
                            </span>
                          </td>
                          <td className="py-3 px-2 text-center space-x-1">
                            {prod.isOrganic && (
                              <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase">Orgânico</span>
                            )}
                            {prod.featured && (
                              <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase">Destaque</span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right space-x-2">
                            <button
                              onClick={() => openEditProduct(prod)}
                              className="text-primary hover:bg-primary-fixed/20 p-1.5 rounded-lg text-sm"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="text-error hover:bg-error-container/20 p-1.5 rounded-lg text-sm"
                            >
                              Excluir
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* CATEGORIES MANAGEMENT COMPONENT */}
                <div className="border-t pt-6 space-y-4">
                  <div>
                    <h4 className="font-headline font-bold text-base text-primary flex items-center gap-2">
                      <span className="material-symbols-outlined">grid_view</span>
                      Gerenciamento de Categorias do Supermercado
                    </h4>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      Crie novas seções ou remova as categorias existentes que aparecem na loja do cliente.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
                    {/* Cadastrar Categoria Form */}
                    <form onSubmit={handleCreateCategory} className="md:col-span-5 p-4 rounded-xl border bg-surface-container-low space-y-3 text-xs font-semibold">
                      <h5 className="font-bold text-sm text-on-surface">Nova Categoria</h5>
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Nome da Categoria *</label>
                        <input
                          type="text"
                          required
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="EX: Bebidas Geladas, Congelados..."
                          className="w-full px-3 py-2 bg-background border rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Ícone de Exibição *</label>
                        <select
                          value={newCatIcon}
                          onChange={(e) => setNewCatIcon(e.target.value)}
                          className="w-full px-3 py-2 bg-background border rounded-xl"
                        >
                          <option value="grid_view">Padrão (Grid)</option>
                          <option value="local_bar">Bebidas (Taça)</option>
                          <option value="soap">Limpeza (Sabão)</option>
                          <option value="kitchen">Mercearia (Cozinha)</option>
                          <option value="sanitizer">Higiene (Álcool)</option>
                          <option value="eco">Hortifruti (Folha)</option>
                          <option value="egg">Laticínios (Ovo/Queijo)</option>
                          <option value="bakery_dining">Padaria (Pão)</option>
                          <option value="restaurant">Açougue (Carne)</option>
                          <option value="cookie">Biscoitos (Pote)</option>
                          <option value="home">Casa/Utilidades</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-primary text-white font-bold rounded-xl active:scale-95 transition-transform"
                      >
                        Cadastrar Categoria
                      </button>
                    </form>

                    {/* Categorias Cadastradas List */}
                    <div className="md:col-span-7 space-y-2">
                      <h5 className="font-bold text-xs uppercase text-on-surface-variant tracking-wider">Categorias Cadastradas ({categories.length})</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                        {categories.map((c) => (
                          <div key={c.id} className="p-3 border rounded-xl bg-surface-container-lowest flex justify-between items-center text-xs">
                            <div className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-primary text-lg">
                                {c.icon || "grid_view"}
                              </span>
                              <span className="font-bold text-on-surface text-xs">{c.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(c.id)}
                              className="text-error hover:bg-error-container/10 p-1.5 rounded-lg text-[11px] font-bold"
                            >
                              Excluir
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 3. INBOUND CLIENTS ORDERS WORKFLOW STATUS MANAGER */}
            {activeMenu === "pedidos" && (
              <section className="bg-surface-container-lowest rounded-2xl border p-6 space-y-6 shadow-sm animate-fade-in z-20">
                <div>
                  <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">local_shipping</span>
                    Controle de Entregas e Atendimento a Clientes
                  </h3>
                  <p className="text-xs text-on-surface-variant font-medium mt-1">
                    Gerencie o fluxo completo do pedido: Novo Pedido → Em Separação → Saiu para Entrega → Entregue.
                  </p>
                </div>

                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <p className="py-12 text-center text-sm font-medium text-on-surface-variant">Nenhum pedido efetuado até o momento.</p>
                  ) : (
                    orders.map((o) => (
                      <div key={o.id} className="p-5 border border-outline-variant rounded-2xl bg-surface-container-low flex flex-col md:flex-row justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <span className="font-headline text-headline-sm text-primary font-black">{o.number}</span>
                            <span className="text-xs font-bold text-on-surface-variant">{new Date(o.createdAt).toLocaleString("pt-BR")}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                              o.status === "novo" ? "bg-amber-100 text-amber-700 animate-pulse" :
                              o.status === "separando" ? "bg-blue-100 text-blue-700" :
                              o.status === "saiu_entrega" ? "bg-purple-100 text-purple-700" :
                              "bg-emerald-100 text-emerald-700"
                            }`}>
                              {o.status}
                            </span>
                          </div>

                          <div className="text-xs space-y-1">
                            <p><strong>Cliente:</strong> {o.customerName} ({o.customerPhone})</p>
                            <p><strong>Endereço:</strong> {o.deliveryAddress.street}, {o.deliveryAddress.number} - {o.deliveryAddress.neighborhood}</p>
                            <div className="pt-2">
                              <p className="font-bold mb-1">Itens Adquiridos:</p>
                              <div className="pl-3 border-l-2 border-primary space-y-0.5 text-[11px] text-on-surface-variant font-medium">
                                {o.items.map((item: any, idx: number) => (
                                  <p key={idx}>{item.quantity}x {item.name}</p>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* STEP TRANSITIONS FLOW SELECTOR */}
                        <div className="flex flex-col justify-between items-end gap-3 shrink-0">
                          <div className="text-right">
                            <p className="text-xs text-on-surface-variant font-medium">Total do Pedido</p>
                            <p className="font-headline text-headline-sm font-bold text-primary">R$ {o.total.toFixed(2)}</p>
                          </div>

                          <div className="flex gap-2 text-xs">
                            {o.status === "novo" && (
                              <button
                                onClick={() => handleOrderStatusUpdate(o.id, "separando")}
                                className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 active:scale-95 transition-all text-xs"
                              >
                                Iniciar Separação
                              </button>
                            )}
                            {o.status === "separando" && (
                              <button
                                onClick={() => handleOrderStatusUpdate(o.id, "saiu_entrega")}
                                className="px-4 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 active:scale-95 transition-all text-xs"
                              >
                                Despachar Entrega
                              </button>
                            )}
                            {o.status === "saiu_entrega" && (
                              <button
                                onClick={() => handleOrderStatusUpdate(o.id, "entregue")}
                                className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 active:scale-95 transition-all text-xs"
                              >
                                Marcar como Entregue
                              </button>
                            )}
                            {o.status === "entregue" && (
                              <span className="text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-100 px-3 py-1.5 rounded-lg">
                                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                Finalizado e Entregue
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {/* 4. CLIENTS LISTS & LOYALTY SAVED SCORES */}
            {activeMenu === "clientes" && (
              <section className="bg-surface-container-lowest rounded-2xl border p-6 space-y-6 shadow-sm animate-fade-in z-20">
                <div>
                  <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">group</span>
                    Clientes Cadastrados & Fidelidade
                  </h3>
                  <p className="text-xs text-on-surface-variant font-medium mt-1">
                    Consulte os clientes integrados do supermercado e gerencie as tabelas de pontuação de fidelidade.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-semibold">
                    <thead>
                      <tr className="border-b border-outline-variant text-on-surface-variant font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Nome</th>
                        <th className="py-3 px-4">E-mail</th>
                        <th className="py-3 px-4">Celular</th>
                        <th className="py-3 px-4 text-center">Pontos Fidelidade</th>
                        <th className="py-3 px-4 text-center">Tabela Especial</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((c) => (
                        <tr key={c.id} className="border-b border-outline-variant/40 hover:bg-surface-container-low font-medium">
                          <td className="py-3 px-4 font-bold">{c.name}</td>
                          <td className="py-3 px-4">{c.email}</td>
                          <td className="py-3 px-4">{c.phone || "Não cadastrado"}</td>
                          <td className="py-3 px-4 text-center font-bold text-primary text-sm">
                            🎯 {c.loyaltyPoints || 0} pts
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="bg-surface-container px-2 py-1 rounded text-[10px] font-bold">Standard</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 5. CUPONS DE DESCONTO & ADDS MODULE */}
            {activeMenu === "promocoes" && (
              <section className="bg-surface-container-lowest rounded-2xl border p-6 space-y-6 shadow-sm animate-fade-in z-20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                  {/* Left panel: Add new coupon */}
                  <div className="space-y-4">
                    <h3 className="font-headline text-headline-sm font-bold">Adicionar Cupom de Desconto</h3>
                    <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs font-semibold">
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Código do Cupom *</label>
                        <input
                          type="text"
                          required
                          value={newCoupCode}
                          onChange={(e) => setNewCoupCode(e.target.value)}
                          placeholder="EX: BAJE10"
                          className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface uppercase"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Tipo de Desconto *</label>
                        <select
                          value={newCoupType}
                          onChange={(e) => setNewCoupType(e.target.value)}
                          className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                        >
                          <option value="value">Valor Fixo (R$)</option>
                          <option value="percentage">Porcentagem (%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Valor do Desconto *</label>
                        <input
                          type="number"
                          required
                          value={newCoupVal}
                          onChange={(e) => setNewCoupVal(e.target.value)}
                          placeholder="10"
                          className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 text-on-surface-variant">Compra Mínima Ativadora (R$)</label>
                        <input
                          type="number"
                          value={newCoupMin}
                          onChange={(e) => setNewCoupMin(e.target.value)}
                          placeholder="50"
                          className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 bg-primary text-white font-bold rounded-xl"
                      >
                        Cadastrar Cupom
                      </button>
                    </form>
                  </div>

                  {/* Right panel: coupons list & toggle */}
                  <div className="space-y-4">
                    <h3 className="font-headline text-headline-sm font-bold">Cupons de Desconto Cadastrados</h3>
                    <div className="space-y-2 select-none">
                      {coupons.map((c) => (
                        <div key={c.id} className="p-4 border rounded-xl bg-surface-container-low flex justify-between items-center text-xs">
                          <div>
                            <p className="font-headline font-bold text-sm text-primary uppercase">{c.code}</p>
                            <p className="text-on-surface-variant mt-0.5">
                              Desconto: {c.discountType === "value" ? `R$ ${c.discountValue}` : `${c.discountValue}%`}
                            </p>
                            <p className="text-[10px] text-on-surface-variant font-medium">Compra Mínima: R$ {c.minPurchase || 0}</p>
                          </div>
                          <div className="flex gap-2">
                            <span className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                              c.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                            }`}>
                              {c.active ? "ATIVO" : "INATIVO"}
                            </span>
                            <button
                              onClick={() => handleToggleCouponActive(c.id)}
                              className="text-primary hover:underline text-[11px]"
                            >
                              Alternar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 6. STORE GENERAL CONFIGURATIONS PANEL */}
            {activeMenu === "configuracoes" && (
              <section className="bg-surface-container-lowest rounded-2xl border p-6 space-y-6 shadow-sm animate-fade-in z-20 max-w-2xl mx-auto">
                <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2 border-b pb-4">
                  <span className="material-symbols-outlined text-primary">store</span>
                  Configurações do Supermercado
                </h3>

                <form onSubmit={handleSaveStoreConfig} className="space-y-4 text-xs font-semibold">
                  <div>
                    <label className="block mb-1 text-on-surface-variant">Nome de Exibição da Loja</label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-on-surface-variant">WhatsApp Integrado (Pedidos)</label>
                    <input
                      type="text"
                      required
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      placeholder="5553999999999"
                      className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-on-surface-variant">Endereço da Loja</label>
                    <input
                      type="text"
                      required
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-1 text-on-surface-variant">Taxa de Entrega Padrão (R$)</label>
                      <input
                        type="number"
                        required
                        value={storeDeliveryFee}
                        onChange={(e) => setStoreDeliveryFee(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-on-surface-variant">Compra Mínima p/ Frete Grátis (R$)</label>
                      <input
                        type="number"
                        required
                        value={storeMinFreeDelivery}
                        onChange={(e) => setStoreMinFreeDelivery(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t pt-4">
                    <div>
                      <label className="block mb-1 text-on-surface-variant">Horário Seg a Sex</label>
                      <input
                        type="text"
                        required
                        value={storeWeekday}
                        onChange={(e) => setStoreWeekday(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-on-surface-variant">Horário Sáb e Dom</label>
                      <input
                        type="text"
                        required
                        value={storeWeekend}
                        onChange={(e) => setStoreWeekend(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeIsOpen}
                        onChange={(e) => setStoreIsOpen(e.target.checked)}
                      />
                      <span>Supermercado Aberto para Compras no App</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-primary text-white font-bold rounded-xl text-xs mt-4"
                  >
                    Salvar Configurações Gerais
                  </button>
                </form>
              </section>
            )}
          </main>
        </div>
      ) : (
        /* --------------------------------------------------------------------------
            VISUALIZATION MODE 2: APPROVED MOBILE DASHBOARD WORKFLOW LAYOUT (PAGE 3)
            -------------------------------------------------------------------------- */
        <div className="max-w-[440px] mx-auto bg-background min-h-[calc(100vh-38px)] pb-24 shadow-2xl relative border-x border-outline-variant">
          
          {/* Top Info bar */}
          <header className="px-6 pt-8 pb-4 bg-surface-container-lowest border-b border-outline-variant flex justify-between items-center">
            <div className="flex gap-3 items-center">
              <img 
                src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
                alt="Logo Mercado Bagé" 
                referrerPolicy="no-referrer"
                className="w-10 h-10 object-cover rounded-xl border-2 border-green-600 shadow-sm shrink-0"
              />
              <div>
                <p className="text-[10px] uppercase font-black text-on-surface-variant tracking-wider">MERCADO BAGÉ</p>
                <p className="text-sm font-bold text-on-surface mt-0.5">Olá, Gerente!</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-on-surface-variant relative">
                notifications
                <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-red-500"></span>
              </span>
              <button onClick={onLogout} className="material-symbols-outlined text-on-surface-variant">logout</button>
            </div>
          </header>

          <main className="p-6 space-y-6">
            
            {/* Quick Summary state counts */}
            <section className="bg-primary-container text-on-primary-container rounded-2xl p-6 relative overflow-hidden shadow-sm">
              <div className="relative z-10">
                <span className="text-[10px] font-extrabold uppercase tracking-widest opacity-85 block mb-1">
                  Vendas do Dia Confirmadas
                </span>
                <h3 className="font-headline text-headline-sm font-black">
                  R$ {totalPaidRevenue.toFixed(2)}
                </h3>
                <p className="text-xs mt-2 opacity-90 font-medium">
                  🚀 +15% em relação a ontem (compras finalizadas)
                </p>
              </div>
              <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
                <span className="material-symbols-outlined text-[100px] text-white">trending_up</span>
              </div>
            </section>

            {/* MOBILE INTERACTIVE SALES TRACKER */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 space-y-4 shadow-sm animate-fade-in text-on-surface">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-primary tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">analytics</span>
                  Fluxo de Caixa (Movimento)
                </span>
                <div className="flex gap-2 items-center pt-1">
                  <input
                    type="date"
                    value={movementDate}
                    onChange={(e) => setMovementDate(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-xl bg-background text-on-surface text-xs font-semibold focus:ring-2 focus:ring-primary"
                  />
                  <div className="flex shrink-0">
                    <button
                      onClick={() => {
                        const prevDate = new Date(getMidnightTime(movementDate) - dayInMs);
                        setMovementDate(prevDate.toISOString().split("T")[0]);
                      }}
                      className="p-1.5 border rounded-l-xl bg-background hover:bg-surface-container transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] align-middle">chevron_left</span>
                    </button>
                    <button
                      onClick={() => {
                        const nextDate = new Date(getMidnightTime(movementDate) + dayInMs);
                        setMovementDate(nextDate.toISOString().split("T")[0]);
                      }}
                      className="p-1.5 border-y border-r rounded-r-xl bg-background hover:bg-surface-container transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] align-middle">chevron_right</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Day, Week, Month Pills for Mobile */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-surface-container rounded-xl text-center">
                <div className="bg-primary text-white p-2 rounded-lg text-xs font-bold shadow-sm">
                  <p className="text-[9px] opacity-80 uppercase">Dia</p>
                  <p className="font-extrabold mt-0.5">R$ {dayMetrics.total.toFixed(0)}</p>
                </div>
                <div className="bg-surface-container-high text-on-surface p-2 rounded-lg text-xs font-bold">
                  <p className="text-[9px] text-on-surface-variant uppercase">Semana</p>
                  <p className="font-extrabold mt-0.5 text-secondary">R$ {weekMetrics.total.toFixed(0)}</p>
                </div>
                <div className="bg-surface-container-high text-on-surface p-2 rounded-lg text-xs font-bold">
                  <p className="text-[9px] text-on-surface-variant uppercase">Mês</p>
                  <p className="font-extrabold mt-0.5 text-purple-700">R$ {monthMetrics.total.toFixed(0)}</p>
                </div>
              </div>

              {/* Breakdown metrics lists */}
              <div className="space-y-2 border-t border-outline-variant/30 pt-3 text-xs">
                <div className="flex justify-between items-center py-1">
                  <span className="text-on-surface-variant flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[16px]">credit_card</span>
                    Cartão ({dayMetrics.cardCount})
                  </span>
                  <span className="text-on-surface font-bold">R$ {dayMetrics.cardTotal.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between items-center py-1">
                  <span className="text-on-surface-variant flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-green-600 text-[16px]">payments</span>
                    Dinheiro ({dayMetrics.cashCount})
                  </span>
                  <span className="text-on-surface font-bold">R$ {dayMetrics.cashTotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-on-surface-variant flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-cyan-600 text-[16px]">qr_code_2</span>
                    Pix ({dayMetrics.pixCount})
                  </span>
                  <span className="text-on-surface font-bold">R$ {dayMetrics.pixTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Small list link */}
              <div className="pt-2 border-t border-outline-variant/30 flex justify-between items-center text-[10px] font-bold text-on-surface-variant">
                <span>Ref: {movementDate.split("-").reverse().slice(0, 2).join("/")} • {dayOrders.length} ped.</span>
                <button 
                  onClick={() => { setLayoutMode("desktop"); setActiveMenu("pedidos"); }}
                  className="text-primary hover:underline cursor-pointer flex items-center gap-0.5"
                >
                  Ver Lista Completa
                  <span className="material-symbols-outlined text-[10px]">arrow_forward</span>
                </button>
              </div>
            </section>

            {/* Quick action shortcuts */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs font-bold leading-tight select-none">
              <button
                onClick={() => { setLayoutMode("desktop"); setActiveMenu("pedidos"); }}
                className="bg-surface-container-lowest hover:bg-surface-container p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-primary text-[24px]">local_shipping</span>
                <span>Pedidos</span>
              </button>
              <button
                onClick={() => { setLayoutMode("desktop"); setActiveMenu("estoque"); }}
                className="bg-surface-container-lowest hover:bg-surface-container p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-secondary text-[24px]">inventory</span>
                <span>Estoque</span>
              </button>
              <button
                onClick={() => { setLayoutMode("desktop"); setActiveMenu("promocoes"); }}
                className="bg-surface-container-lowest hover:bg-surface-container p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-purple-600 text-[24px]">local_offer</span>
                <span>Cupons</span>
              </button>
              <button
                onClick={fetchAllMerchantData}
                className="bg-surface-container-lowest hover:bg-surface-container p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer animate-pulse"
              >
                <span className="material-symbols-outlined text-green-600 text-[24px]">autorenew</span>
                <span>Recarregar</span>
              </button>
            </div>

            {/* Low stock indicators warning list */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 space-y-3">
              <h4 className="text-xs font-black text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5 border-b pb-2">
                <span className="material-symbols-outlined text-error text-[18px]">warning</span>
                Produtos com Estoque Crítico ({indicators?.lowStockAlerts?.length || 0})
              </h4>
              
              <div className="space-y-2">
                {indicators?.lowStockAlerts?.map((prod: any) => (
                  <div key={prod.id} className="p-2.5 bg-error-container/15 rounded-xl border border-error/10 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold">{prod.name}</p>
                      <p className="text-[11px] text-error">Festa de estoque: fardo baixo ({prod.stock} un)</p>
                    </div>
                    <button
                      onClick={() => handleQuickStockAdd(prod.id, prod.stock)}
                      className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Feed Events Tracker */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 space-y-4">
              <h4 className="text-xs font-black text-on-surface-variant uppercase tracking-wider border-b pb-2">
                Operações em Tempo Real
              </h4>
              
              <div className="space-y-3 font-medium text-xs">
                <div className="flex gap-3 text-on-surface-variant">
                  <span className="material-symbols-outlined text-blue-600">payments</span>
                  <div>
                    <p className="text-on-surface font-bold">Resumo financeiro das vendas gerais</p>
                    <p className="text-[11px] mt-0.5">Soma total: R$ {orders.reduce((sum, o) => sum + o.total, 0).toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex gap-3 text-on-surface-variant">
                  <span className="material-symbols-outlined text-purple-600">star</span>
                  <div>
                    <p className="text-on-surface font-bold">Nova avaliação 5 Estrelas</p>
                    <p className="text-[11px] mt-0.5">Cliente satisfeito João Silva (há 20 min)</p>
                  </div>
                </div>
              </div>
            </section>
          </main>

          {/* Bottom Nav bar emulation */}
          <nav className="absolute bottom-0 left-0 w-full z-40 flex justify-around bg-surface-container-lowest border-t py-3.5 px-2">
            <button className="flex flex-col items-center justify-center text-primary font-bold">
              <span className="material-symbols-outlined">dashboard</span>
              <span className="text-[10px]">Painel</span>
            </button>
            <button onClick={() => { setLayoutMode("desktop"); setActiveMenu("estoque"); }} className="flex flex-col items-center justify-center text-on-surface-variant hover:text-on-surface">
              <span className="material-symbols-outlined">inventory</span>
              <span className="text-[10px]">Estoque</span>
            </button>
            <button onClick={() => { setLayoutMode("desktop"); setActiveMenu("pedidos"); }} className="flex flex-col items-center justify-center text-on-surface-variant hover:text-on-surface">
              <span className="material-symbols-outlined">local_shipping</span>
              <span className="text-[10px]">Pedidos</span>
            </button>
            <button onClick={() => { setLayoutMode("desktop"); setActiveMenu("configuracoes"); }} className="flex flex-col items-center justify-center text-on-surface-variant hover:text-on-surface">
              <span className="material-symbols-outlined">settings</span>
              <span className="text-[10px]">Config</span>
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
