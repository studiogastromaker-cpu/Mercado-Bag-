import React, { useState, useEffect } from "react";
import { Company, User } from "../types";

interface MasterAdminDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function MasterAdminDashboard({ user, onLogout }: MasterAdminDashboardProps) {
  const [reports, setReports] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [formError, setFormError] = useState("");

  // Registry form fields
  const [newCompId, setNewCompId] = useState("");
  const [newCompName, setNewCompName] = useState("");
  const [newCompSlug, setNewCompSlug] = useState("");
  const [newCompWhatsapp, setNewCompWhatsapp] = useState("");
  const [newCompAddress, setNewCompAddress] = useState("");
  const [newCompPlan, setNewCompPlan] = useState("Bronze");
  const [newCompDelFee, setNewCompDelFee] = useState("10");
  const [newCompMinFree, setNewCompMinFree] = useState("150");

  const [showAddForm, setShowAddForm] = useState(false);

  const fetchMasterReports = async () => {
    try {
      const res = await fetch("/api/master/reports");
      const data = await res.json();
      setReports(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMasterReports();
  }, []);

  const triggerToast = (text: string) => {
    setSuccessMsg(text);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  // Add Market tenant
  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompId || !newCompName || !newCompSlug) return;
    setFormError("");

    setLoading(true);
    const payload = {
      id: newCompId.trim().toLowerCase(),
      name: newCompName,
      slug: newCompSlug.trim().toLowerCase(),
      whatsapp: newCompWhatsapp || "5553999999999",
      address: newCompAddress || "Bagé, RS",
      plan: newCompPlan,
      deliveryFee: Number(newCompDelFee),
      minFreeDelivery: Number(newCompMinFree)
    };

    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast("Supermercado SaaS cadastrado com sucesso!");
        setShowAddForm(false);
        // Reset fields
        setNewCompId("");
        setNewCompName("");
        setNewCompSlug("");
        setNewCompWhatsapp("");
        setNewCompAddress("");
        fetchMasterReports();
      } else {
        setFormError(data.error || "Erro ao adicionar empresa SaaS.");
      }
    } catch (err) {
      console.error(err);
      setFormError("Erro ao conectar com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  // Toggle company billing status ("Adimplente" or "Atrasado")
  const handleUpdateSubscriptionStatus = async (compId: string, updates: any) => {
    try {
      const res = await fetch(`/api/companies/${compId}/subscription`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        triggerToast("Assinatura SaaS atualizada!");
        fetchMasterReports();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete company SaaS tenant
  const handleDeleteCompany = async (compId: string) => {
    if (!confirm("Atenção: Excluir este mercado irá remover todos seus produtos e configurações. Prosseguir?")) return;
    try {
      const res = await fetch(`/api/companies/${compId}`, { method: "DELETE" });
      if (res.ok) {
        triggerToast("Mercado SaaS removido.");
        fetchMasterReports();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-background min-h-screen text-on-surface font-sans selection:bg-tertiary-fixed selection:text-on-tertiary-fixed">
      
      {/* Toast Alert */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 bg-tertiary text-white font-bold py-3 px-6 rounded-xl shadow-2xl flex items-center gap-3">
          <span className="material-symbols-outlined">shield</span>
          {successMsg}
        </div>
      )}

      {/* ADMIN CONTROLS HEADER */}
      <header className="px-8 py-5 bg-neutral-900 text-white flex justify-between items-center shadow-lg select-none">
        <div className="flex items-center gap-3">
          <img 
            src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
            alt="Logo Mercado Bagé" 
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-cover rounded-xl border-2 border-green-600 shadow-sm shrink-0"
          />
          <div>
            <h1 className="font-headline font-black text-sm tracking-tight">MERCADO BAGÉ • MASTER SAAS</h1>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Painel Administrativo da Nuvem</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-bold">
          <span>Olá, {user.name} (SaaS Root)</span>
          <button
            onClick={onLogout}
            className="bg-zinc-800 hover:bg-zinc-700 hover:text-red-400 px-3.5 py-1.5 rounded-lg transition-all"
          >
            Sair do Master
          </button>
        </div>
      </header>

      <main className="p-8 max-w-6xl mx-auto space-y-8">
        
        {/* KPI COUNTERS */}
        {reports && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 select-none animate-fade-in">
            {/* Box 1 */}
            <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-on-surface-variant">Lojas Cadastradas</span>
              <h2 className="text-3xl font-black font-headline mt-1 text-primary">{reports.totalTenants} mercados</h2>
              <p className="text-[11px] text-on-surface-variant font-semibold mt-2.5">SaaS Multi-tenant isolado</p>
            </div>

            {/* Box 2 */}
            <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-on-surface-variant">Pedidos Processados</span>
              <h2 className="text-3xl font-black font-headline mt-1 text-secondary">{reports.totalOrdersCount} transações</h2>
              <p className="text-[11px] text-on-surface-variant font-semibold mt-2.5">Movimentação global B2C</p>
            </div>

            {/* Box 3 */}
            <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-on-surface-variant">Lucro Assinaturas SaaS</span>
              <h2 className="text-3xl font-black font-headline mt-1 text-tertiary">R$ {reports.subRevenue}/mês</h2>
              <p className="text-[11px] text-on-surface-variant font-semibold mt-2.5">{reports.activeSubs} assinantes ativos</p>
            </div>

            {/* Box 4 */}
            <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-on-surface-variant">Faturamento de Vendas</span>
              <h2 className="text-3xl font-black font-headline mt-1 text-on-surface">R$ {reports.totalRevenue.toFixed(2)}</h2>
              <p className="text-[11px] text-on-surface-variant font-semibold mt-2.5">Volume bruto transacionado</p>
            </div>
          </section>
        )}

        {/* SAAS TENANTS CONTROLLER ROWS */}
        <section className="bg-surface-container-lowest border rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-headline text-headline-sm font-bold">Gestão Multilojas (Supermercados SaaS)</h3>
              <p className="text-xs text-on-surface-variant font-semibold mt-1">
                Monitore faturamento de mensalidades, mude planos, adimplência ou suspenda lojas da plataforma.
              </p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-5 py-3 bg-tertiary hover:brightness-110 text-white font-bold rounded-xl text-xs active:scale-95 transition-all outline-none"
            >
              🚀 Provisionar Nova Loja SaaS
            </button>
          </div>

          {/* ADD STORE FORM */}
          {showAddForm && (
            <div className="p-6 bg-surface-container-low rounded-2xl border border-outline-variant space-y-4">
              <h4 className="font-bold text-sm text-tertiary uppercase tracking-wider">Registrar Supermercado no SaaS</h4>
              
              {formError && (
                <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200 flex gap-2 items-center animate-fade-in text-left font-semibold">
                  <span className="material-symbols-outlined text-[16px] text-red-600 shrink-0">error</span>
                  <span>{formError}</span>
                </div>
              )}
              <form onSubmit={handleCreateCompany} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold">
                <div>
                  <label className="block mb-1 text-on-surface-variant">ID Único da Empresa *</label>
                  <input
                    type="text"
                    required
                    value={newCompId}
                    onChange={(e) => setNewCompId(e.target.value)}
                    placeholder="ex: baje, bento, colonial"
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-on-surface-variant">Nome Comercial *</label>
                  <input
                    type="text"
                    required
                    value={newCompName}
                    onChange={(e) => setNewCompName(e.target.value)}
                    placeholder="Ex: Supermercado Baje"
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-on-surface-variant">Subdomínio/Slug da URL *</label>
                  <input
                    type="text"
                    required
                    value={newCompSlug}
                    onChange={(e) => setNewCompSlug(e.target.value)}
                    placeholder="ex: baje"
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-on-surface-variant">WhatsApp Integrado *</label>
                  <input
                    type="text"
                    required
                    value={newCompWhatsapp}
                    onChange={(e) => setNewCompWhatsapp(e.target.value)}
                    placeholder="5553999999999"
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block mb-1 text-on-surface-variant">Endereço Físico Completo</label>
                  <input
                    type="text"
                    value={newCompAddress}
                    onChange={(e) => setNewCompAddress(e.target.value)}
                    placeholder="R. 1500, 381 - Centro, Balneário Camboriú - SC"
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-on-surface-variant">Plano Assinatura SaaS</label>
                  <select
                    value={newCompPlan}
                    onChange={(e) => setNewCompPlan(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-background text-on-surface"
                  >
                    <option value="Bronze">Plano Bronze (R$ 149/mês)</option>
                    <option value="Prata">Plano Prata (R$ 299/mês)</option>
                    <option value="Ouro">Plano Ouro (R$ 499/mês)</option>
                  </select>
                </div>

                <div className="flex justify-end items-end md:col-span-1 pt-3">
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-tertiary text-white font-bold rounded-xl active:scale-95 transition-all cursor-pointer"
                  >
                    Provisionar Banco
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* LOJAS LIST */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-semibold">
              <thead>
                <tr className="border-b border-outline-variant text-[11px] text-on-surface-variant uppercase font-black">
                  <th className="py-3 px-4">EMPRESA</th>
                  <th className="py-3 px-4">CONTATO WHATSAPP</th>
                  <th className="py-3 px-4">ASSINATURA SAAS</th>
                  <th className="py-3 px-4 text-center">COMPLIANCE (MENSALIDADE)</th>
                  <th className="py-3 px-4 text-center">SITUAÇÃO</th>
                  <th className="py-3 px-4 text-right">AÇÃO</th>
                </tr>
              </thead>
              <tbody>
                {reports && reports.companies.map((c: Company) => (
                  <tr key={c.id} className="border-b border-outline-variant/40 hover:bg-surface-container-low transition-colors font-medium">
                    <td className="py-4 px-4">
                      <p className="font-bold text-on-surface text-sm">{c.name}</p>
                      <span className="text-[10px] text-on-surface-variant font-semibold">SLUG: {c.slug} • ID: {c.id}</span>
                    </td>
                    <td className="py-4 px-4 text-xs">{c.whatsapp}</td>
                    <td className="py-4 px-4 font-bold text-primary">
                      {c.plan} ({c.plan === "Ouro" ? "R$ 499" : c.plan === "Prata" ? "R$ 299" : "R$ 149"})/mês
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`inline-block px-2.5 py-1 text-[10px] font-extrabold rounded-full ${
                        c.billingStatus === "Adimplente" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                      }`}>
                        {c.billingStatus || "Adimplente"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className="bg-surface-container-high px-2 py-1 rounded text-[10px] font-bold text-on-surface">
                        {c.status || "Ativo"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right space-x-1.5 leading-tight">
                      {/* Subscription change controls */}
                      <button
                        onClick={() => handleUpdateSubscriptionStatus(c.id, {
                          billingStatus: c.billingStatus === "Adimplente" ? "Atrasado" : "Adimplente"
                        })}
                        className="text-[10px] text-on-secondary-fixed bg-secondary-fixed/50 px-2 py-1 rounded hover:bg-secondary-fixed"
                      >
                        Cobrança
                      </button>
                      <button
                        onClick={() => handleUpdateSubscriptionStatus(c.id, {
                          plan: c.plan === "Ouro" ? "Prata" : c.plan === "Prata" ? "Bronze" : "Ouro"
                        })}
                        className="text-[10px] text-on-primary-fixed bg-primary-fixed/50 px-2 py-1 rounded hover:bg-primary-fixed"
                      >
                        Planos
                      </button>
                      <button
                        onClick={() => handleDeleteCompany(c.id)}
                        className="text-[10px] bg-red-100/40 text-red-700 px-2 py-1 rounded hover:bg-red-100"
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </main>
    </div>
  );
}
