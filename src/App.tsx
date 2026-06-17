import React, { useState, useEffect } from "react";
import { User, Company, Customer } from "./types";
import LoginScreen from "./components/LoginScreen";
import CustomerHome from "./components/CustomerHome";
import CustomerCheckout from "./components/CustomerCheckout";
import MerchantDashboard from "./components/MerchantDashboard";
import MasterAdminDashboard from "./components/MasterAdminDashboard";

export default function App() {
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [activeTenant, setActiveTenant] = useState<Company | null>(null);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Shop state (Cart)
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  const [clientView, setClientView] = useState<"catalog" | "checkout">("catalog");
  const [companies, setCompanies] = useState<Company[]>([]);

  // Fetch available tenant list on initialization
  useEffect(() => {
    fetch("/api/companies")
      .then((res) => res.json())
      .then((data) => setCompanies(data))
      .catch((err) => console.error("Error loading SaaS companies:", err));
  }, []);

  const handleLoginSuccess = (user: User, tenant: Company | null, customer: any | null) => {
    setActiveUser(user);
    setActiveTenant(tenant);
    setActiveCustomer(customer);
    // Reset cart on login
    setCart({});
    setClientView("catalog");
  };

  const handleLogout = () => {
    setActiveUser(null);
    setActiveTenant(null);
    setActiveCustomer(null);
    setCart({});
    setClientView("catalog");
  };

  // Cart operations
  const handleAddToCart = (productId: string, qty: number = 1) => {
    setCart((prev) => ({
      ...prev,
      [productId]: (prev[productId] || 0) + qty
    }));
  };

  const handleUpdateCartItemQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
    } else {
      setCart((prev) => ({
        ...prev,
        [productId]: qty
      }));
    }
  };

  const handleClearCart = () => {
    setCart({});
  };

  // Render appropriate view according to User Role & Screen state
  if (!activeUser) {
    return <LoginScreen availableCompanies={companies} onLoginSuccess={handleLoginSuccess} />;
  }

  // 1. MASTER PLATFORM ADMIN (SaaS Level)
  if (activeUser.role === "master" || activeUser.role === "master_admin") {
    return <MasterAdminDashboard user={activeUser} onLogout={handleLogout} />;
  }

  // 2. MERCHANT ADMINISTRATOR / STORE MANAGER
  if ((activeUser.role === "admin" || activeUser.role === "store_admin") && activeTenant) {
    return (
      <MerchantDashboard
        user={activeUser}
        tenant={activeTenant}
        onLogout={handleLogout}
      />
    );
  }

  // 3. SECURE B2C CUSTOMER VIEW
  if (activeUser.role === "customer" && activeTenant) {
    if (clientView === "checkout") {
      return (
        <CustomerCheckout
          user={activeUser}
          tenant={activeTenant}
          cart={cart}
          onUpdateCartItemQty={handleUpdateCartItemQty}
          onClearCart={handleClearCart}
          onBackToShop={() => setClientView("catalog")}
          customerProfile={activeCustomer}
        />
      );
    }

    return (
      <CustomerHome
        user={activeUser}
        tenant={activeTenant}
        cart={cart}
        onAddToCart={handleAddToCart}
        onOpenCheckout={() => setClientView("checkout")}
        onLogout={handleLogout}
        customerProfile={activeCustomer}
        onUpdateProfile={(updated) => setActiveCustomer(updated)}
      />
    );
  }

  // Fallback
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-6 bg-surface-container-low rounded-2xl border">
        <p className="text-on-surface-variant font-bold">Incompatibilidade de Tenant / Roles.</p>
        <button
          onClick={handleLogout}
          className="mt-4 px-4 py-2 bg-primary text-white font-bold rounded-xl"
        >
          Limpar e Sair
        </button>
      </div>
    </div>
  );
}
