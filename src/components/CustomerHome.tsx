import React, { useState, useEffect } from "react";
import { Product, Category, Coupon, Company, User, Address } from "../types";

interface CustomerHomeProps {
  user: User;
  tenant: Company;
  cart: { [productId: string]: number };
  onAddToCart: (pId: string, qty?: number) => void;
  onOpenCheckout: () => void;
  onLogout: () => void;
  customerProfile: any;
  onUpdateProfile: (updated: any) => void;
}

export default function CustomerHome({
  user,
  tenant,
  cart,
  onAddToCart,
  onOpenCheckout,
  onLogout,
  customerProfile,
  onUpdateProfile
}: CustomerHomeProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "categories" | "profile">("home");

  // Profile fields editing
  const [editingName, setEditingName] = useState(customerProfile?.name || user.name);
  const [editingPhone, setEditingPhone] = useState(customerProfile?.phone || "");
  const [addresses, setAddresses] = useState<Address[]>(customerProfile?.addresses || []);
  
  // Adding Address Modal/State
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrTitle, setAddrTitle] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrNumber, setAddrNumber] = useState("");
  const [addrComp, setAddrComp] = useState("");
  const [addrNeighborhood, setAddrNeighborhood] = useState("");
  const [addrCity, setAddrCity] = useState("Bagé");
  const [addrState, setAddrState] = useState("RS");
  const [addrZip, setAddrZip] = useState("96400-000");

  const [successMsg, setSuccessMsg] = useState("");

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  // Fetch store inventory and categorizations
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodsRes, catsRes, coupsRes] = await Promise.all([
          fetch(`/api/products?tenantId=${tenant.id}`),
          fetch(`/api/categories?tenantId=${tenant.id}`),
          fetch(`/api/coupons?tenantId=${tenant.id}`)
        ]);
        const prods = await prodsRes.json();
        const cats = await catsRes.json();
        const coups = await coupsRes.json();

        setProducts(prods);
        setCategories(cats);
        // Fill coupons
        setCoupons(coups.filter((c: any) => c.active));
      } catch (err) {
        console.error("Error fetching shop data:", err);
      }
    };
    fetchData();
  }, [tenant.id]);

  // Handle Search and category filtering
  useEffect(() => {
    let result = [...products];

    if (selectedCategory) {
      result = result.filter((p) => p.categoryId === selectedCategory);
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    setFilteredProducts(result);
  }, [products, selectedCategory, searchQuery]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrTitle || !addrStreet || !addrNumber || !addrNeighborhood) return;

    const newAddr = {
      title: addrTitle,
      street: addrStreet,
      number: addrNumber,
      complement: addrComp,
      neighborhood: addrNeighborhood,
      city: addrCity,
      state: addrState,
      zipCode: addrZip,
      isDefault: addresses.length === 0
    };

    try {
      const res = await fetch(`/api/customers/${customerProfile.id}/addresses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAddr)
      });
      const data = await res.json();
      if (res.ok) {
        setAddresses(data.addresses);
        onUpdateProfile(data);
        setShowAddAddr(false);
        // reset fields
        setAddrTitle("");
        setAddrStreet("");
        setAddrNumber("");
        setAddrComp("");
        setAddrNeighborhood("");
        setSuccessMsg("Endereço adicionado com sucesso!");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (err) {
      console.error("Failed to add address:", err);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/customers/${customerProfile.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingName,
          phone: editingPhone
        })
      });
      const data = await res.json();
      if (res.ok) {
        onUpdateProfile(data);
        setSuccessMsg("Perfil atualizado!");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (err) {
      console.error("Failed to update profile:", err);
    }
  };

  const handleSetDefaultAddress = async (addrId: string) => {
    const updated = addresses.map((a) => ({
      ...a,
      isDefault: a.id === addrId
    }));
    try {
      const res = await fetch(`/api/customers/${customerProfile.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses: updated })
      });
      const data = await res.json();
      if (res.ok) {
        setAddresses(data.addresses);
        onUpdateProfile(data);
      }
    } catch (err) {
      console.error("Failed to set default address:", err);
    }
  };

  return (
    <div className="bg-background text-on-background font-sans min-h-screen pb-24 selection:bg-primary-fixed selection:text-on-primary-fixed relative">
      
      {/* Dynamic Toast feedback */}
      {successMsg && (
        <div className="fixed top-20 right-4 bg-primary text-white px-6 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-3 transition-all">
          <span className="material-symbols-outlined">check_circle</span>
          <span className="font-bold">{successMsg}</span>
        </div>
      )}

      {/* RENDER TOP BAR */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-margin-mobile md:px-margin-desktop h-16 bg-surface-container-lowest border-b border-outline-variant shadow-sm">
        <div className="flex items-center gap-2">
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="p-1 text-on-surface-variant hover:bg-surface-container rounded-full"
            >
              <span className="material-symbols-outlined text-[20px] align-middle">arrow_back</span>
            </button>
          )}
          <img 
            src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
            alt="Logo Mercado Bagé" 
            referrerPolicy="no-referrer"
            className="w-8 h-8 object-cover rounded-lg border-2 border-green-600 shadow-sm shrink-0"
          />
          <h1 className="font-headline text-headline-md font-bold text-primary">
            {tenant.name}
          </h1>
        </div>

        {/* Global actions: Search/Cart/Profile */}
        <div className="flex items-center gap-2 md:gap-4">
          <div className="relative">
            {searchActive ? (
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar produto..."
                onBlur={() => {
                  if (searchQuery === "") setSearchActive(false);
                }}
                className="px-3 py-1.5 rounded-full border border-outline bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary w-40 md:w-60 text-on-surface"
              />
            ) : (
              <button
                onClick={() => setSearchActive(true)}
                className="material-symbols-outlined text-on-surface-variant hover:bg-surface-container-low transition-colors p-2 rounded-full active:scale-95 text-[24px]"
              >
                search
              </button>
            )}
          </div>

          <button
            onClick={onOpenCheckout}
            className="relative material-symbols-outlined text-on-surface-variant hover:bg-surface-container-low transition-colors p-2 rounded-full active:scale-95 text-[24px]"
          >
            shopping_cart
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 w-5 h-5 bg-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-surface-container-lowest">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`material-symbols-outlined transition-colors p-2 rounded-full active:scale-95 text-[24px] ${
              activeTab === "profile" ? "text-primary bg-primary-fixed/20" : "text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            account_circle
          </button>
        </div>
      </header>

      {/* MAIN RENDER CONTENT */}
      <main className="pt-24 px-margin-mobile md:px-margin-desktop max-w-6xl mx-auto">
        
        {/* TAB 1: HOME CATALOG WITH BENTO CATEGORIES AND RECOMMENDATIONS */}
        {activeTab === "home" && (
          <div className="space-y-lg">
            {/* Greeting */}
            <section className="flex justify-between items-center">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface font-bold">
                  Olá, {editingName.split(" ")[0]}
                </h1>
                <p className="body-md text-on-surface-variant">O que vamos cozinhar hoje?</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold text-primary uppercase tracking-widest bg-primary-fixed/30 px-3 py-1 rounded-full inline-block">
                  🎯 {customerProfile?.loyaltyPoints || 0} pts fidelidade
                </span>
              </div>
            </section>

            {/* Coupons Banner Carousel */}
            <section className="mb-md">
              <div className="flex overflow-x-auto gap-gutter pb-2 hide-scrollbar snap-x">
                {coupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    className="flex-shrink-0 w-72 h-36 bg-primary-container text-on-primary-container rounded-xl p-6 relative overflow-hidden snap-center"
                  >
                    <div className="relative z-10">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-85">
                        Utilize o cupom: <strong className="bg-white/20 px-1.5 py-0.5 rounded text-white">{coupon.code}</strong>
                      </span>
                      <h2 className="font-headline text-headline-sm font-bold mt-1.5">
                        {coupon.discountType === "value" ? `R$ ${coupon.discountValue} OFF` : `${coupon.discountValue}% OFF`}
                      </h2>
                      <p className="text-sm mt-1 opacity-90">
                        Em compras acima de R$ {coupon.minPurchase}
                      </p>
                    </div>
                    <div className="absolute -right-4 -bottom-4 opacity-10">
                      <span className="material-symbols-outlined text-[110px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        local_offer
                      </span>
                    </div>
                  </div>
                ))}

                {/* Default Delivery Coupon */}
                <div className="flex-shrink-0 w-72 h-36 bg-secondary-container text-on-secondary-container rounded-xl p-6 relative overflow-hidden snap-center">
                  <div className="relative z-10">
                    <span className="text-xs uppercase tracking-wider opacity-85">Oferta da Loja</span>
                    <h2 className="font-headline text-headline-sm font-bold mt-1">Frete Grátis</h2>
                    <p className="text-sm mt-1 opacity-90">
                      Nas compras acima de R$ {tenant.minFreeDelivery}
                    </p>
                  </div>
                  <div className="absolute -right-4 -bottom-4 opacity-10">
                    <span className="material-symbols-outlined text-[110px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      delivery_dining
                    </span>
                  </div>
                </div>
              </div>
            </section>

             {/* Categories Grid */}
             <section>
               <div className="flex justify-between items-end mb-3">
                 <h3 className="font-headline text-headline-sm text-on-surface font-bold">Categorias</h3>
                 {selectedCategory && (
                   <button
                     onClick={() => setSelectedCategory(null)}
                     className="text-primary text-sm font-semibold hover:underline"
                   >
                     Limpar Filtro
                   </button>
                 )}
               </div>
               <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
                 {categories.map((cat) => {
                   const isSelected = selectedCategory === cat.id;
                   return (
                     <div
                       key={cat.id}
                       onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                       className={`p-3 rounded-2xl border flex flex-col items-center justify-center text-center cursor-pointer active:scale-95 transition-all duration-200 select-none ${
                         isSelected
                           ? "bg-primary text-white border-primary shadow-md shadow-primary/15"
                           : "bg-surface-container-low text-on-surface-variant border-outline-variant/30 hover:bg-surface-container-high hover:border-outline-variant"
                       }`}
                     >
                       <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-2 transition-transform duration-200 ${
                         isSelected ? "bg-white/20 text-white" : "bg-primary/5 text-primary"
                       }`}>
                         <span className="material-symbols-outlined text-[24px]">
                           {cat.icon || "grid_view"}
                         </span>
                       </div>
                       <span className="text-[10px] font-bold line-clamp-1 w-full tracking-tight">{cat.name}</span>
                     </div>
                   );
                 })}
               </div>
             </section>

            {/* Recommended/Filtered products grid */}
            <section>
              <h3 className="font-headline text-headline-sm text-on-surface font-bold mb-4">
                {selectedCategory
                  ? `Exibindo ${categories.find((c) => c.id === selectedCategory)?.name}`
                  : "Todos os Produtos"}
              </h3>

              {filteredProducts.length === 0 ? (
                <div className="text-center py-12 p-6 bg-surface-container-low rounded-2xl border">
                  <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">shopping_basket</span>
                  <p className="text-on-surface-variant mt-2 font-medium">Nenhum produto encontrado neste filtro.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-gutter shadow-sm">
                  {filteredProducts.map((prod) => (
                    <div
                      key={prod.id}
                      onClick={() => {
                        setSelectedProductDetails(prod);
                        setDetailQuantity(1);
                      }}
                      className="bg-surface-container-lowest border border-outline-variant hover:border-primary/60 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group relative cursor-pointer"
                    >
                      {prod.isOrganic && (
                        <span className="absolute top-2 left-2 bg-primary-fixed text-on-primary-fixed text-[10px] uppercase font-bold px-2 py-0.5 rounded-full z-10 flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[12px]">eco</span>
                          Orgânico
                        </span>
                      )}

                      <div className="aspect-square bg-surface-container-low overflow-hidden relative">
                        <img
                          alt={prod.name}
                          src={prod.imageUrl}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      <div className="p-4 flex-grow flex flex-col justify-between">
                        <div>
                          <h4 className="font-headline text-headline-sm text-on-surface text-sm line-clamp-2 font-bold group-hover:text-primary transition-colors">
                            {prod.name}
                          </h4>
                          <p className="text-xs text-on-surface-variant mt-0.5 font-medium">
                            {prod.unit} {prod.weight ? `• ${prod.weight}` : ""}
                          </p>
                        </div>

                        <div className="flex justify-between items-center mt-3">
                          <div className="flex flex-col">
                            {prod.promoPrice && (
                              <span className="text-[10px] text-error line-through">
                                R$ {prod.price.toFixed(2)}
                              </span>
                            )}
                            <span className="font-bold text-primary text-base">
                              R$ {(prod.promoPrice || prod.price).toFixed(2)}
                            </span>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddToCart(prod.id);
                              // Trigger brief toast logic
                              setSuccessMsg("Item adicionado ao carrinho!");
                              setTimeout(() => setSuccessMsg(""), 2000);
                            }}
                            className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-container active:scale-90 transition-transform shadow-md"
                          >
                            <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Direct from Producer atmospheric card */}
            <section className="rounded-2xl bg-on-tertiary-fixed text-on-tertiary-container p-6 relative overflow-hidden">
              <div className="relative z-10 pr-24">
                <h3 className="font-headline text-display-lg-mobile font-bold mb-2 text-white">Direto do Produtor</h3>
                <p className="text-sm opacity-85 mb-4 max-w-md text-white/90 leading-relaxed">
                  Garantimos o frescor de cada item entregue na sua porta em até 2 horas. Produtores selecionados de Bagé e região para o seu prato!
                </p>
                <button
                  onClick={() => {
                    const hortIndex = categories.find((c) => c.slug === "hortifruti")?.id;
                    if (hortIndex) setSelectedCategory(hortIndex);
                  }}
                  className="bg-primary-fixed text-on-primary-fixed px-5 py-2 rounded-full font-bold text-sm active:scale-95 transition-transform cursor-pointer"
                >
                  Confira o Hortifruti
                </button>
              </div>
              <div className="absolute right-0 bottom-0 opacity-20 pointer-events-none">
                <span className="material-symbols-outlined text-[200px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>
                  eco
                </span>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: ONLY BROWSE CATEGORIES IN DETAIL */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <h1 className="font-headline text-headline-md font-bold mb-4">Nossas Categorias</h1>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setActiveTab("home");
                  }}
                  className="bg-surface-container-low rounded-2xl border p-5 flex flex-col justify-between aspect-video cursor-pointer hover:bg-primary-fixed/25 transition-colors group"
                >
                  <span className="material-symbols-outlined text-primary text-3xl group-hover:scale-110 transition-transform">
                    {cat.icon}
                  </span>
                  <span className="font-bold text-on-surface text-base">{cat.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER PROFILE AND ADDRESS LISTING */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
            {/* Left side: edit credentials info */}
            <div className="md:col-span-5 space-y-md">
              <section className="bg-surface-container-lowest rounded-2xl p-6 border shadow-sm">
                <h3 className="font-headline text-headline-sm font-bold mb-4">Seus Dados</h3>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                      Nome completo
                    </label>
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-outline bg-background text-on-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                      E-mail (Não editável)
                    </label>
                    <input
                      type="text"
                      disabled
                      value={user.email}
                      className="w-full px-3 py-2 rounded-xl border bg-surface-container text-on-surface-variant cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                      Telefone
                    </label>
                    <input
                      type="text"
                      value={editingPhone}
                      onChange={(e) => setEditingPhone(e.target.value)}
                      placeholder="(53) 99999-9999"
                      className="w-full px-3 py-2 rounded-xl border border-outline bg-background text-on-surface"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-primary text-white font-bold rounded-xl text-sm"
                  >
                    Salvar Alterações
                  </button>
                </form>

                <button
                  onClick={onLogout}
                  className="w-full mt-4 py-2 bg-error/10 text-error font-bold rounded-xl text-sm border border-error/20"
                >
                  Log Out / Sair da Conta
                </button>
              </section>
            </div>

            {/* Right side: address listings & Add address */}
            <div className="md:col-span-7 space-y-md">
              <section className="bg-surface-container-lowest rounded-2xl p-6 border shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-headline text-headline-sm font-bold">Endereços Salvos</h3>
                  <button
                    onClick={() => setShowAddAddr(true)}
                    className="text-primary text-xs font-bold bg-primary-fixed/30 px-3 py-1.5 rounded-full hover:bg-primary-fixed transition-colors"
                  >
                    + Novo Endereço
                  </button>
                </div>

                {addresses.length === 0 ? (
                  <p className="text-on-surface-variant text-sm py-4">Nenhum endereço cadastrado.</p>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${
                          addr.isDefault
                            ? "bg-primary-fixed/20 border-primary-container"
                            : "bg-surface-container-low border-outline-variant hover:bg-surface-container"
                        }`}
                        onClick={() => handleSetDefaultAddress(addr.id)}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-on-surface text-sm flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px] text-primary">home</span>
                              {addr.title}
                            </p>
                            <p className="text-xs text-on-surface-variant mt-1">
                              {addr.street}, {addr.number} {addr.complement ? `(${addr.complement})` : ""}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {addr.neighborhood} - {addr.city}, {addr.state}
                            </p>
                          </div>
                          {addr.isDefault && (
                            <span className="bg-primary text-white font-bold text-[9px] px-2 py-0.5 rounded uppercase tracking-wider">
                              Padrão
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Add Address Modal Overlay / Form view inside tab */}
              {showAddAddr && (
                <section className="bg-primary-fixed/10 rounded-2xl p-6 border border-primary-container/30 relative">
                  <button
                    onClick={() => setShowAddAddr(false)}
                    className="absolute top-4 right-4 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                  <h3 className="font-headline text-headline-sm font-bold mb-4">Adicionar Novo Endereço</h3>
                  <form onSubmit={handleAddAddress} className="grid grid-cols-2 gap-4 text-sm">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase">
                        Identificação (ex: Casa, Trabalho)
                      </label>
                      <input
                        type="text"
                        required
                        value={addrTitle}
                        onChange={(e) => setAddrTitle(e.target.value)}
                        placeholder="Minha Casa, Prédio Comercial, etc."
                        className="w-full px-3 py-2 rounded-xl border bg-background text-on-surface"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase">
                        Rua / Avenida
                      </label>
                      <input
                        type="text"
                        required
                        value={addrStreet}
                        onChange={(e) => setAddrStreet(e.target.value)}
                        placeholder="Ex: R. 1500"
                        className="w-full px-3 py-2 rounded-xl border bg-background text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase">
                        Número
                      </label>
                      <input
                        type="text"
                        required
                        value={addrNumber}
                        onChange={(e) => setAddrNumber(e.target.value)}
                        placeholder="123"
                        className="w-full px-3 py-2 rounded-xl border bg-background text-on-surface"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase">
                        Complemento / Bloco
                      </label>
                      <input
                        type="text"
                        value={addrComp}
                        onChange={(e) => setAddrComp(e.target.value)}
                        placeholder="Apto 302 / Bloco B"
                        className="w-full px-3 py-2 rounded-xl border bg-background text-on-surface"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase">
                        Bairro
                      </label>
                      <input
                        type="text"
                        required
                        value={addrNeighborhood}
                        onChange={(e) => setAddrNeighborhood(e.target.value)}
                        placeholder="Centro"
                        className="w-full px-3 py-2 rounded-xl border bg-background text-on-surface"
                      />
                    </div>
                    <button
                      type="submit"
                      className="col-span-2 py-2.5 bg-primary text-white font-bold rounded-xl"
                    >
                      Salvar Endereço
                    </button>
                  </form>
                </section>
              )}
            </div>
          </div>
        )}

        {/* PROFESSIONAL FOOTER */}
        <footer className="mt-12 pt-8 pb-10 border-t border-outline-variant/60 text-xs text-on-surface-variant/85 text-center space-y-6">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <img 
                src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
                alt="Logo Mercado Bagé" 
                referrerPolicy="no-referrer"
                className="w-10 h-10 object-cover rounded-lg border border-green-600 shadow-sm shrink-0"
              />
              <span className="font-headline text-headline-sm font-bold text-primary tracking-tight">Mercado Bagé</span>
            </div>
            <p className="text-on-surface-variant/85 italic font-medium text-[11px] mt-1">
              "O sabor e a tradição da nossa terra, direto na sua mesa."
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto text-left border-y border-outline-variant/40 py-6 px-4">
            <div className="space-y-1.5">
              <h4 className="font-bold text-on-surface flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                Localização
              </h4>
              <p className="leading-snug text-on-surface-variant/90 font-medium">
                R. 1500, 381<br />
                Centro, Balneário Camboriú - SC<br />
                CEP: 88330-524
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-on-surface flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                <span className="material-symbols-outlined text-[16px] text-primary">schedule</span>
                Horário de Atendimento
              </h4>
              <p className="leading-snug text-on-surface-variant/90">
                Segunda a Domingo: <strong className="text-on-surface">08:30 - 01:00</strong><br />
                <span className="text-[10px] text-green-600 font-bold block mt-1">🔴 Loja Online Ativa 24h</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-on-surface flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                <span className="material-symbols-outlined text-[16px] text-primary">contact_support</span>
                Atendimento & Ajuda
              </h4>
              <p className="leading-snug text-on-surface-variant/90">
                Dúvidas ou sugestões no pedido?<br />
                WhatsApp: <strong className="text-on-surface">(53) 99904-1734</strong><br />
                E-mail: <span className="underline select-all text-primary font-semibold font-mono">suporte@mercadobaje.com</span>
              </p>
            </div>
          </div>

          {/* Payments badging */}
          <div className="flex flex-col items-center gap-2">
            <span className="font-semibold text-[10px] uppercase tracking-wider text-on-surface-variant">Métodos de Pagamento Aceitos</span>
            <div className="flex flex-wrap gap-2.5 items-center justify-center text-on-surface-variant/80 text-[10px]">
              <span className="flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full border border-outline-variant font-bold">
                <span className="material-symbols-outlined text-[12px] text-emerald-600 font-extrabold">check_circle</span> PIX (Imediato)
              </span>
              <span className="flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full border border-outline-variant font-bold">
                <span className="material-symbols-outlined text-[12px] text-blue-600">credit_card</span> Cartões de Crédito/Débito
              </span>
              <span className="flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full border border-outline-variant font-bold">
                <span className="material-symbols-outlined text-[12px] text-amber-600">payments</span> Dinheiro Físico
              </span>
            </div>
          </div>

          <div className="pt-4 text-[10px] text-on-surface-variant/60 border-t border-outline-variant/30 flex flex-col sm:flex-row justify-between items-center gap-2 max-w-4xl mx-auto">
            <span>© 1998-2026 Mercado Bagé LTDA. CNPJ: 12.345.678/0001-90.</span>
            <span className="flex items-center gap-1 text-primary font-bold"><span className="material-symbols-outlined text-[12px]">security</span> Ambiente B2C Criptografado & Seguro</span>
          </div>
        </footer>
      </main>

      {/* DETAILED PRODUCT DESCRIPTION MODAL */}
      {selectedProductDetails && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl max-w-lg w-full overflow-hidden flex flex-col relative max-h-[90vh]">
            
            {/* Close Button Button */}
            <button
              onClick={() => setSelectedProductDetails(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-all cursor-pointer shadow"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>

            {/* Product Image */}
            <div className="aspect-video w-full bg-surface-container-low overflow-hidden relative">
              <img
                src={selectedProductDetails.imageUrl}
                alt={selectedProductDetails.name}
                className="w-full h-full object-cover"
              />
              {selectedProductDetails.isOrganic && (
                <span className="absolute bottom-3 left-4 bg-primary text-white text-[10px] uppercase font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                  <span className="material-symbols-outlined text-[13px]">eco</span>
                  Orgânico Certificado
                </span>
              )}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-grow space-y-4 text-left">
              <div>
                <span className="text-[10px] text-primary uppercase font-extrabold tracking-widest bg-primary/10 px-2 py-1 rounded">
                  {categories.find(c => c.id === selectedProductDetails.categoryId)?.name || "Alimentos"}
                </span>
                <h3 className="font-headline text-xl font-extrabold mt-2.5 text-on-surface">
                  {selectedProductDetails.name}
                </h3>
                <p className="text-xs text-on-surface-variant font-medium mt-1">
                  Unidade: <span className="text-on-surface font-semibold">{selectedProductDetails.unit}</span>
                  {selectedProductDetails.weight && (
                    <> • Peso estimado: <span className="text-on-surface font-semibold">{selectedProductDetails.weight}</span></>
                  )}
                </p>
              </div>

              {/* Description Segment */}
              <div className="border-t border-b border-outline-variant/60 py-3.5">
                <p className="text-xs text-primary font-bold uppercase tracking-wider mb-1">Informações & Descrição</p>
                <p className="text-xs text-on-surface/90 leading-relaxed font-sans">
                  {selectedProductDetails.description || "Este item premium selecionado preza pelo frescor e qualidade impecáveis. Perfeito para complementar seu plano alimentar com o carinho do Mercado Bagé."}
                </p>
              </div>

              {/* Details table */}
              <div className="grid grid-cols-2 gap-3 text-[11px] bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/20">
                <div>
                  <span className="text-on-surface-variant font-semibold">Categoria de Venda:</span>
                  <p className="font-bold text-on-surface mt-0.5">
                    {categories.find(c => c.id === selectedProductDetails.categoryId)?.name || "Geral"}
                  </p>
                </div>
                <div>
                  <span className="text-on-surface-variant font-semibold">Situação do Estoque:</span>
                  <p className={`font-bold mt-0.5 ${selectedProductDetails.stock && selectedProductDetails.stock > 0 ? "text-green-600" : "text-error"}`}>
                    {selectedProductDetails.stock && selectedProductDetails.stock > 0 ? `${selectedProductDetails.stock} unidades disponíveis` : "Indisponível no momento"}
                  </p>
                </div>
              </div>

              {/* Quantities and pricing row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="flex flex-col">
                  <span className="text-xs text-on-surface-variant font-medium">Subtotal Consolidado</span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    {selectedProductDetails.promoPrice && (
                      <span className="text-xs text-error line-through">
                        R$ {selectedProductDetails.price.toFixed(2)}
                      </span>
                    )}
                    <span className="font-headline text-xl font-extrabold text-primary">
                      R$ {((selectedProductDetails.promoPrice || selectedProductDetails.price) * detailQuantity).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Counter stepper indicator */}
                <div className="flex items-center gap-3">
                  <span className="text-xs text-on-surface-variant font-bold">Quantidade:</span>
                  <div className="flex items-center border border-outline rounded-lg bg-surface-container-lowest overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setDetailQuantity(q => Math.max(1, q - 1))}
                      className="px-3 py-1.5 hover:bg-surface-container-low text-primary font-bold text-sm transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-3 text-xs font-extrabold text-on-surface w-8 text-center bg-transparent">
                      {detailQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailQuantity(q => q + 1)}
                      className="px-3 py-1.5 hover:bg-surface-container-low text-primary font-bold text-sm transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons footer */}
            <div className="p-4 bg-surface-container-low border-t flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedProductDetails(null)}
                className="flex-1 py-3 border border-outline text-on-surface hover:bg-surface-container font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddToCart(selectedProductDetails.id, detailQuantity);
                  setSelectedProductDetails(null);
                  setSuccessMsg(`${detailQuantity}x ${selectedProductDetails.name} adicionado ao carrinho!`);
                  setTimeout(() => setSuccessMsg(""), 2200);
                }}
                disabled={selectedProductDetails.stock !== undefined && selectedProductDetails.stock === 0}
                className="flex-[2] py-3 bg-primary text-white hover:bg-primary-container font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md disabled:opacity-50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                Adicionar {detailQuantity > 1 ? `(${detailQuantity}x)` : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAV BAR */}
      <nav className="fixed bottom-0 left-0 w-full z-40 flex justify-around items-center px-2 py-3 pb-safe bg-surface-container-lowest border-t border-outline-variant shadow-lg rounded-t-xl">
        <button
          onClick={() => {
            setActiveTab("home");
            setSelectedCategory(null);
          }}
          className={`flex flex-col items-center justify-center transition-all ${
            activeTab === "home" ? "text-primary font-bold scale-105" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: activeTab === "home" ? "'FILL' 1" : "'FILL' 0" }}>
            home
          </span>
          <span className="text-[10px]">Início</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("categories");
            setSelectedCategory(null);
          }}
          className={`flex flex-col items-center justify-center transition-all ${
            activeTab === "categories" ? "text-primary font-bold scale-105" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">grid_view</span>
          <span className="text-[10px]">Categorias</span>
        </button>

        <button
          onClick={onOpenCheckout}
          className="flex flex-col items-center justify-center bg-primary-container text-white rounded-xl px-5 py-1.5 active:scale-90 transition-transform shadow-md"
        >
          <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            shopping_cart
          </span>
          <span className="text-[10px] font-bold">Carrinho</span>
        </button>

        <button
          onClick={() => setActiveTab("profile")}
          className={`flex flex-col items-center justify-center transition-all ${
            activeTab === "profile" ? "text-primary font-bold scale-105" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: activeTab === "profile" ? "'FILL' 1" : "'FILL' 0" }}>
            person
          </span>
          <span className="text-[10px]">Perfil</span>
        </button>
      </nav>
    </div>
  );
}
