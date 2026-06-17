import React, { useState, useEffect } from "react";
import { Product, Company, User, Address, Coupon } from "../types";

interface CustomerCheckoutProps {
  user: User;
  tenant: Company;
  cart: { [productId: string]: number };
  onUpdateCartItemQty: (pId: string, qty: number) => void;
  onClearCart: () => void;
  onBackToShop: () => void;
  customerProfile: any;
}

export default function CustomerCheckout({
  user,
  tenant,
  cart,
  onUpdateCartItemQty,
  onClearCart,
  onBackToShop,
  customerProfile
}: CustomerCheckoutProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeAddress, setActiveAddress] = useState<Address | null>(null);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);

  // Delivery type and manual address states
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">("delivery");
  const [isManualAddress, setIsManualAddress] = useState(false);
  const [manualAddress, setManualAddress] = useState<Omit<Address, "id" | "isDefault">>({
    title: "Minha Casa",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "Bagé",
    state: "RS",
    zipCode: ""
  });

  // Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("Pix");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Success state after placement
  const [orderPlaced, setOrderPlaced] = useState<any | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  // Load products inventory to matches cart items descriptions
  useEffect(() => {
    fetch(`/api/products?tenantId=${tenant.id}`)
      .then((res) => res.json())
      .then((data) => setProducts(data))
      .catch((err) => console.error(err));
  }, [tenant.id]);

  // Handle active address & toggle manual form as default if no addresses are present
  useEffect(() => {
    if (customerProfile?.addresses?.length > 0) {
      const def = customerProfile.addresses.find((a: any) => a.isDefault) || customerProfile.addresses[0];
      setActiveAddress(def);
      setIsManualAddress(false);
    } else {
      setIsManualAddress(true);
    }
  }, [customerProfile]);

  // Compute subtotal, items lists, totals
  const cartItems = Object.entries(cart)
    .map(([pId, qty]) => {
      const prod = products.find((p) => p.id === pId);
      return {
        product: prod,
        quantity: qty,
        price: prod ? (prod.promoPrice || prod.price) : 0
      };
    })
    .filter((item) => item.product !== undefined && item.quantity > 0) as {
    product: Product;
    quantity: number;
    price: number;
  }[];

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Calculate discount coupon
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "value") {
      discountAmount = appliedCoupon.discountValue;
    } else {
      discountAmount = (subtotal * appliedCoupon.discountValue) / 100;
    }
    // Cap discount at subtotal
    discountAmount = Math.min(subtotal, discountAmount);
  }

  // Calculate dynamic delivery fee (Grátis if over threshold, else company setting)
  const deliveryFee = deliveryMethod === "pickup" ? 0 : (subtotal >= tenant.minFreeDelivery ? 0 : tenant.deliveryFee);
  const total = Math.max(0, subtotal + deliveryFee - discountAmount);

  // Coupon insertion verification
  const handleApplyCoupon = async () => {
    setCouponError("");
    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    try {
      const res = await fetch(`/api/coupons?tenantId=${tenant.id}`);
      const coupons = await res.json();
      const coup = coupons.find((c: any) => c.code === code && c.active);

      if (!coup) {
        setCouponError("Cupom inválido ou expirado.");
        setAppliedCoupon(null);
        return;
      }

      if (subtotal < coup.minPurchase) {
        setCouponError(`Compra mínima para este cupom é R$ ${coup.minPurchase.toFixed(2)}.`);
        setAppliedCoupon(null);
        return;
      }

      setAppliedCoupon(coup);
      setCouponCode("");
    } catch (err) {
      setCouponError("Erro ao validar cupom.");
    }
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;
    setCheckoutError("");

    let finalAddress: Address;
    if (deliveryMethod === "pickup") {
      finalAddress = {
        id: "pickup",
        title: "Retirada na Loja",
        street: "Retirada na Loja (Mercado Bagé)",
        number: "S/N",
        complement: "",
        neighborhood: "Centro",
        city: "Bagé",
        state: "RS",
        zipCode: "96400-000",
        isDefault: false
      };
    } else if (isManualAddress) {
      if (!manualAddress.street || !manualAddress.number || !manualAddress.neighborhood) {
        setCheckoutError("Por favor, preencha os campos obrigatórios do endereço de entrega: Rua, Número e Bairro.");
        return;
      }
      finalAddress = {
        id: "manual_" + Date.now(),
        title: manualAddress.title || "Endereço de Entrega",
        street: manualAddress.street,
        number: manualAddress.number,
        complement: manualAddress.complement || "",
        neighborhood: manualAddress.neighborhood,
        city: manualAddress.city || "Bagé",
        state: manualAddress.state || "RS",
        zipCode: manualAddress.zipCode || "96400-000",
        isDefault: false
      };
    } else {
      if (!activeAddress) {
        setCheckoutError("Por favor, selecione ou digite seu endereço para entrega.");
        return;
      }
      finalAddress = activeAddress;
    }

    setSubmitting(true);
    const orderPayload = {
      tenantId: tenant.id,
      customerId: customerProfile?.id || user.id,
      customerName: customerProfile?.name || user.name,
      customerPhone: customerProfile?.phone || "(53) 99999-9999",
      deliveryAddress: finalAddress,
      items: cartItems.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity
      })),
      subtotal,
      deliveryFee,
      discount: discountAmount,
      total,
      paymentMethod,
      notes
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json();

      if (res.ok) {
        setOrderPlaced(data.order);
        // Clear global basket items
        onClearCart();
        
        // Generate WhatsApp url with order payload text
        const encodedMessage = encodeURIComponent(data.whatsappMessage);
        const url = `https://wa.me/${data.whatsappNumber}?text=${encodedMessage}`;
        setWhatsappUrl(url);

        // Open WhatsApp automatically
        window.open(url, "_blank");
      } else {
        setCheckoutError(data.error || "Erro ao processar finalizar pedido.");
      }
    } catch (err) {
      console.error(err);
      setCheckoutError("Falha na conexão com o servidor.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-on-background font-sans min-h-screen pb-32">
      {/* HEADER BAR */}
      <header className="fixed top-0 left-0 w-full z-40 flex justify-between items-center px-margin-mobile md:px-margin-desktop h-16 bg-surface-container-lowest border-b border-outline-variant shadow-sm animate-fade-in">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackToShop}
            className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full active:scale-95 transition-transform"
          >
            <span className="material-symbols-outlined align-middle">arrow_back</span>
          </button>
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
        <div className="hidden md:flex gap-4 items-center">
          <button onClick={onBackToShop} className="text-on-surface-variant hover:bg-surface-container px-4 py-2 rounded-full font-label-md">
            Início
          </button>
          <button className="text-primary font-bold border-b-2 border-primary px-4 py-2 font-label-md">
            Carrinho
          </button>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant">
          <span className="material-symbols-outlined text-[24px]">notifications</span>
          <span className="material-symbols-outlined text-[24px]">account_circle</span>
        </div>
      </header>

      {/* DETAILED CONTENT CONTAINER */}
      <main className="pt-24 pb-lg px-margin-mobile md:px-margin-desktop bg-mesh-gradient min-h-screen">
        
        {/* VIEW 1: SUCCESSFUL PLACED CONFIRMATION (REPLACES CHECKOUT SCREEN INLINE) */}
        {orderPlaced ? (
          <div className="max-w-2xl mx-auto bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 shadow-2xl text-center space-y-6">
            <span className="material-symbols-outlined text-6xl text-primary animate-bounce">check_circle</span>
            <div>
              <h2 className="text-2xl font-extrabold text-primary font-headline">Pedido Enviado com Sucesso!</h2>
              <p className="text-on-surface-variant text-sm mt-2 font-medium">
                Seu pedido <strong className="text-on-surface">{orderPlaced.number}</strong> foi registrado no nosso banco de dados e sincronizado com o painel administrativo!
              </p>
            </div>

            {/* Display message template */}
            <div className="p-5 bg-surface-container rounded-xl border border-outline-variant text-left font-mono text-xs text-on-surface whitespace-pre-wrap max-h-60 overflow-y-auto custom-scrollbar">
              {`🛒 NOVO PEDIDO\n\nCliente: ${orderPlaced.customerName}\nTelefone: ${orderPlaced.customerPhone}\nEndereço: ${orderPlaced.deliveryAddress.street}, ${orderPlaced.deliveryAddress.number}\n\nSubtotal: R$ ${orderPlaced.subtotal.toFixed(2)}\nEntrega: ${orderPlaced.deliveryFee === 0 ? "Grátis" : "R$ " + orderPlaced.deliveryFee.toFixed(2)}\nTotal: R$ ${orderPlaced.total.toFixed(2)}\n\nPagamento: ${orderPlaced.paymentMethod}\nObservações: ${orderPlaced.notes || "Nenhuma"}`}
            </div>

            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-white py-4 px-6 rounded-xl font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"></path>
                </svg>
                Abrir WhatsApp Manualmente
              </a>

              <button
                onClick={onBackToShop}
                className="w-full py-3 bg-surface-container text-on-surface font-bold rounded-xl border border-outline-variant hover:bg-surface-container-high transition-colors text-sm"
              >
                Voltar Para a Loja
              </button>
            </div>
          </div>
        ) : (
          /* VIEW 2: NORMAL CHECKOUT FLOW */
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-lg animate-fade-in">
            {/* Left Column: Items & Addresses */}
            <div className="lg:col-span-8 space-y-lg">
              
              {/* Checkout header description */}
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-on-surface font-extrabold leading-tight">
                  Finalizar Pedido
                </h2>
                <p className="body-md text-on-surface-variant font-medium">
                  Revise seus itens e escolha o local de entrega.
                </p>
              </div>

              {/* Cart items list card */}
              <section className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[24px]">shopping_basket</span>
                    Meus Produtos
                  </h3>
                  <span className="text-[11px] bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full font-bold">
                    {totalItemsCount} ITENS
                  </span>
                </div>

                {cartItems.length === 0 ? (
                  <div className="text-center py-12">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant/40">shopping_cart_off</span>
                    <p className="text-on-surface-variant text-sm font-medium mt-2">Seu carrinho está vazio.</p>
                    <button
                      onClick={onBackToShop}
                      className="mt-4 px-6 py-2 bg-primary text-white font-bold rounded-xl text-xs"
                    >
                      Ver Produtos
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-outline-variant">
                    {cartItems.map(({ product, quantity, price }) => (
                      <div key={product.id} className="py-4 flex gap-4 items-center group">
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container-low shrink-0 border border-outline-variant transition-transform group-hover:scale-105">
                          <img className="w-full h-full object-cover" src={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="flex-grow">
                          <h4 className="font-headline text-headline-sm text-on-surface font-bold text-sm">
                            {product.name}
                          </h4>
                          <p className="text-xs text-on-surface-variant mt-0.5 font-medium">
                            {product.unit} {product.weight ? `• ${product.weight}` : ""}
                          </p>

                          <div className="flex justify-between items-center mt-2">
                            <div className="flex items-center gap-2 bg-surface-container-low rounded-lg p-1.5 border border-outline-variant/30">
                              <button
                                onClick={() => onUpdateCartItemQty(product.id, quantity - 1)}
                                className="w-7 h-7 flex items-center justify-center hover:bg-surface-container-high rounded transition-colors text-sm font-bold"
                              >
                                -
                              </button>
                              <span className="font-bold text-sm px-1.5">{quantity}</span>
                              <button
                                onClick={() => onUpdateCartItemQty(product.id, quantity + 1)}
                                className="w-7 h-7 flex items-center justify-center hover:bg-surface-container-high rounded transition-colors text-sm font-bold"
                              >
                                +
                              </button>
                            </div>
                            <span className="font-bold text-primary text-sm">
                              R$ {(price * quantity).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {cartItems.length > 0 && (
                  <button
                    onClick={onBackToShop}
                    className="w-full mt-4 py-3 text-primary border-2 border-primary-fixed-dim rounded-xl font-bold font-label-md hover:bg-primary-fixed/20 transition-colors cursor-pointer"
                  >
                    Adicionar mais itens
                  </button>
                )}
              </section>
              {/* Delivery Method selector */}
              <section className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant shadow-sm space-y-4">
                <h3 className="font-headline text-headline-sm font-bold flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-primary text-[24px]">local_shipping</span>
                  Como deseja receber o seu pedido?
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("delivery")}
                    className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-1.5 transition-all active:scale-95 ${
                      deliveryMethod === "delivery"
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[28px]">local_shipping</span>
                    <span className="font-bold text-xs sm:text-sm">Entrega em Casa</span>
                    <span className="text-[10px] opacity-75">Taxa de R$ {tenant.deliveryFee.toFixed(2)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("pickup")}
                    className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center text-center gap-1.5 transition-all active:scale-95 ${
                      deliveryMethod === "pickup"
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[28px]">storefront</span>
                    <span className="font-bold text-xs sm:text-sm font-headline">Retirada na Loja</span>
                    <span className="text-[10px] text-green-600 font-bold">Sem Taxa extra!</span>
                  </button>
                </div>

                {deliveryMethod === "pickup" ? (
                  <div className="p-4 bg-surface-container rounded-xl border flex gap-3 items-center">
                    <span className="material-symbols-outlined text-primary text-[28px]">storefront</span>
                    <div>
                      <p className="font-bold text-xs text-on-surface">Pegue seus produtos diretamente na nossa loja física:</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">{tenant.address || "Endereço do Supermercado"}</p>
                    </div>
                  </div>
                ) : (
                  // Delivery Mode Address Area
                  <div className="space-y-4 pt-2">
                    <div className="flex justify-between items-center border-t pt-3">
                      <p className="text-xs font-bold text-on-surface uppercase tracking-wider">Endereço para Entrega</p>
                      
                      <div className="flex gap-2">
                        {customerProfile?.addresses?.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsManualAddress(false);
                            }}
                            className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                              !isManualAddress 
                                ? "bg-primary text-white border-primary font-bold" 
                                : "text-primary border-primary font-semibold hover:bg-primary/5"
                            }`}
                          >
                            Endereços Salvos
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setIsManualAddress(true);
                          }}
                          className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                            isManualAddress 
                              ? "bg-primary text-white border-primary font-bold" 
                              : "text-primary border-primary font-semibold hover:bg-primary/5"
                          }`}
                        >
                          Digitar Endereço
                        </button>
                      </div>
                    </div>

                    {!isManualAddress ? (
                      /* SHOW SAVED ADDRESS PANEL */
                      <div className="space-y-3">
                        {activeAddress ? (
                          <div className="p-4 bg-surface-container-low rounded-xl border-2 border-primary-container/40 flex justify-between items-start">
                            <div className="flex gap-4">
                              <div className="bg-primary text-white p-3 rounded-full h-fit flex items-center justify-center">
                                <span className="material-symbols-outlined">home</span>
                              </div>
                              <div>
                                <p className="font-headline text-headline-sm font-bold text-sm">{activeAddress.title}</p>
                                <p className="text-xs text-on-surface-variant mt-0.5">
                                  {activeAddress.street}, {activeAddress.number}
                                  {activeAddress.complement && ` - ${activeAddress.complement}`}
                                </p>
                                <p className="text-xs text-on-surface-variant">
                                  {activeAddress.neighborhood} - {activeAddress.city}, {activeAddress.state} - {activeAddress.zipCode}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowAddressDropdown(!showAddressDropdown)}
                              className="text-primary text-xs font-bold hover:underline py-1 px-2.5 bg-primary/5 rounded"
                            >
                              Alterar
                            </button>
                          </div>
                        ) : (
                          <div className="p-4 bg-error-container/20 border border-error/20 text-error rounded-xl text-sm font-semibold">
                            Nenhum endereço padrão encontrado. Clique em "Digitar Endereço" acima para preencher na hora!
                          </div>
                        )}

                        {/* Dropdown chooser */}
                        {showAddressDropdown && customerProfile?.addresses?.length > 0 && (
                          <div className="bg-surface-container border border-outline shadow-xl rounded-xl p-3 max-h-60 overflow-y-auto custom-scrollbar">
                            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest px-2 mb-2">
                              Selecione um endereço salvo:
                            </p>
                            <div className="space-y-2">
                              {customerProfile.addresses.map((addr: Address) => (
                                <div
                                  key={addr.id}
                                  onClick={() => {
                                    setActiveAddress(addr);
                                    setShowAddressDropdown(false);
                                  }}
                                  className={`p-2.5 rounded-lg border text-xs cursor-pointer ${
                                    activeAddress?.id === addr.id
                                      ? "bg-primary-fixed/20 border-primary"
                                      : "hover:bg-surface-container-low border-outline-variant/40"
                                  }`}
                                >
                                  <p className="font-bold">{addr.title}</p>
                                  <p className="text-on-surface-variant">
                                    {addr.street}, {addr.number} - {addr.neighborhood}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* MANUAL ADDRESS ENTRY FORM */
                      <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant space-y-3">
                        <p className="text-xs font-bold text-primary flex items-center gap-1.5 mb-1">
                          <span className="material-symbols-outlined text-[16px]">draw</span>
                          Informe o endereço de entrega abaixo:
                        </p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                          {/* Street */}
                          <div className="sm:col-span-8 space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Rua / Logradouro *</label>
                            <input
                              type="text"
                              required
                              placeholder="Rua, Avenida, Travessa..."
                              value={manualAddress.street}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, street: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>

                          {/* Number */}
                          <div className="sm:col-span-4 space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Número *</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: 123"
                              value={manualAddress.number}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, number: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {/* Complement */}
                          <div className="space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Complemento (Opcional)</label>
                            <input
                              type="text"
                              placeholder="Ex: Bloco 3, Apto 204"
                              value={manualAddress.complement}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, complement: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>

                          {/* Neighborhood */}
                          <div className="space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Bairro *</label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Centro"
                              value={manualAddress.neighborhood}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, neighborhood: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          {/* Zip Code */}
                          <div className="space-y-1">
                            <label className="block text-on-surface-variant font-semibold">CEP</label>
                            <input
                              type="text"
                              placeholder="96400-000"
                              value={manualAddress.zipCode}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, zipCode: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>

                          {/* City */}
                          <div className="space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Cidade</label>
                            <input
                              type="text"
                              placeholder="Bagé"
                              value={manualAddress.city}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, city: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>

                          {/* State */}
                          <div className="space-y-1">
                            <label className="block text-on-surface-variant font-semibold">Estado</label>
                            <input
                              type="text"
                              placeholder="RS"
                              value={manualAddress.state}
                              onChange={(e) => setManualAddress(prev => ({ ...prev, state: e.target.value }))}
                              className="w-full px-3 py-2 border rounded-lg bg-background"
                            />
                          </div>
                        </div>

                        {customerProfile?.addresses?.length > 0 && (
                          <div className="pt-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setIsManualAddress(false);
                              }}
                              className="text-primary hover:underline text-[11px] font-bold"
                            >
                              Voltar para endereços salvos
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Summaries & checkout controls */}
            <div className="lg:col-span-4">
              <aside className="sticky top-24 space-y-4">
                <div className="bg-surface-container-highest rounded-2xl p-6 border border-outline-variant shadow-sm relative overflow-hidden">
                  <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary rounded-full blur-3xl opacity-10"></div>
                  
                  <h3 className="font-headline text-headline-sm font-bold mb-4 relative z-10">Resumo do Pedido</h3>
                  
                  <div className="space-y-3 relative z-10 text-sm">
                    <div className="flex justify-between text-on-surface-variant font-medium">
                      <span>Subtotal</span>
                      <span>R$ {subtotal.toFixed(2)}</span>
                    </div>

                    {/* Coupon Input line */}
                    <div className="pt-1.5 border-t border-outline-variant/40 pb-1">
                      {appliedCoupon ? (
                        <div className="flex justify-between items-center bg-primary-fixed/20 p-2 rounded-lg text-primary text-xs font-bold">
                          <span>🎁 Cupom: {appliedCoupon.code}</span>
                          <button
                            onClick={() => setAppliedCoupon(null)}
                            className="bg-transparent text-primary hover:text-error text-sm"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-on-surface-variant">Cupom de Desconto</label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={couponCode}
                              onChange={(e) => setCouponCode(e.target.value)}
                              placeholder="CÓDIGO"
                              className="px-3 py-2 border border-outline rounded-lg bg-background text-xs uppercase flex-grow font-semibold"
                            />
                            <button
                              onClick={handleApplyCoupon}
                              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg cursor-pointer"
                            >
                              Aplicar
                            </button>
                          </div>
                          {couponError && <p className="text-[11px] text-error font-medium">{couponError}</p>}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between text-on-surface-variant font-medium">
                      <span>Entrega</span>
                      {deliveryFee === 0 ? (
                        <span className="text-primary font-bold">Grátis</span>
                      ) : (
                        <span>R$ {deliveryFee.toFixed(2)}</span>
                      )}
                    </div>

                    {appliedCoupon && (
                      <div className="flex justify-between text-on-surface-variant font-medium">
                        <span>Descontos</span>
                        <span className="text-error font-bold">- R$ {discountAmount.toFixed(2)}</span>
                      </div>
                    )}

                    <hr className="border-outline-variant/60 my-3" />

                    <div className="flex justify-between items-baseline mb-6">
                      <span className="font-headline text-headline-sm font-bold">Total</span>
                      <span className="font-headline text-headline-md font-extrabold text-primary">
                        R$ {total.toFixed(2)}
                      </span>
                    </div>

                    {/* Payment Method Selector */}
                    <div className="py-2.5 border-t border-outline-variant/30 space-y-1.5">
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                        Forma de Pagamento na Entrega
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-outline bg-background text-xs font-semibold text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="Pix">Pix no ato do recebimento</option>
                        <option value="Cartão de Crédito">Cartão de Crédito na Entrega</option>
                        <option value="Cartão de Débito">Cartão de Débito na Entrega</option>
                        <option value="Dinheiro">Dinheiro com Troco</option>
                      </select>
                    </div>

                    {/* Notes (troco, observações) */}
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-on-surface-variant">Observações</label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Ex: Troco para R$ 100, campainha estragada, etc."
                        className="w-full px-3 py-2 border border-outline rounded-lg bg-background text-xs"
                      />
                    </div>

                    {/* WhatsApp Checkout Placement Button */}
                    <div className="space-y-2 pt-4">
                      {checkoutError && (
                        <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200 flex gap-2 items-center animate-fade-in mb-2 text-left">
                          <span className="material-symbols-outlined text-[16px] shrink-0 text-red-600">error</span>
                          <span className="font-semibold">{checkoutError}</span>
                        </div>
                      )}
                      <button
                        onClick={handlePlaceOrder}
                        disabled={submitting || cartItems.length === 0}
                        className="w-full bg-primary text-white py-4 px-6 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-container active:scale-[0.98] transition-all shadow-lg hover:shadow-primary/20 cursor-pointer text-sm"
                      >
                        <span className="material-symbols-outlined text-[20px]">chat</span>
                        {submitting ? "Enviando..." : "Confirmar e Pedir"}
                      </button>
                      
                      <p className="text-[10px] text-center text-on-surface-variant font-medium leading-tight">
                        Ao clicar em confirmar, seu carrinho será enviado para nosso atendente no WhatsApp para finalizar o pagamento e agendar a entrega.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment Info Card */}
                <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant flex items-start gap-3">
                  <span className="material-symbols-outlined text-secondary text-[24px]">info</span>
                  <div>
                    <p className="text-xs font-bold text-on-secondary-fixed-variant">Pagamento Seguro na Entrega</p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 leading-relaxed">
                      Não exigimos pagamento online prévio! Pague via Pix ou Cartão somente ao receber seus produtos frescos.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
