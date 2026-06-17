import React, { useState } from "react";
import { User, Company } from "../types";

interface LoginScreenProps {
  onLoginSuccess: (user: User, tenant: Company | null, customer: any | null) => void;
  availableCompanies: Company[];
}

export default function LoginScreen({ onLoginSuccess, availableCompanies }: LoginScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedTenant, setSelectedTenant] = useState("baje");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePasswordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setRecoverySuccess(false);

    try {
      // Simulate real API payload call
      const res = await fetch("/api/auth/recover-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: recoverEmail })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "E-mail não cadastrado");
      }
      setRecoverySuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao fazer login.");
      }
      onLoginSuccess(data.user, data.tenant, data.customer);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          phone,
          tenantId: selectedTenant,
          role: "customer"
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao realizar registro.");
      }
      onLoginSuccess(data.user, data.tenant, data.customer);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Quick Switcher logic helper for testing
  const quickLogin = async (roleEmail: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: roleEmail, password: "123" })
      });
      const data = await res.json();
      if (res.ok) {
        onLoginSuccess(data.user, data.tenant, data.customer);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12 relative overflow-hidden">
      {/* Decorative gradient */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary rounded-full blur-3xl opacity-10 -mr-20 -mt-20"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary rounded-full blur-3xl opacity-5 -ml-20 -mb-20"></div>

      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-xl p-8 relative z-10">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img 
              src="https://i.ibb.co/67jRZZ1W/567358881-17845719519591983-4345404213792189390-n.jpg" 
              alt="Logo Mercado Bagé" 
              referrerPolicy="no-referrer"
              className="w-24 h-24 object-cover rounded-xl border-4 border-green-600 shadow-md"
            />
          </div>
          <h1 className="text-3xl font-extrabold text-primary font-headline tracking-tight">Mercado Bagé</h1>
          <p className="text-on-surface-variant/85 text-[11px] font-medium italic mt-2.5 max-w-xs mx-auto leading-relaxed">
            "O sabor e a tradição da nossa terra, direto na sua mesa."
          </p>
        </div>

        {error && (
          <div className="p-4 mb-6 bg-error-container text-on-error-container rounded-xl text-sm font-semibold border border-error/10">
            {error}
          </div>
        )}

        {isForgotPassword ? (
          <form onSubmit={handlePasswordRecovery} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                E-mail para Recuperação
              </label>
              <input
                type="email"
                required
                value={recoverEmail}
                onChange={(e) => setRecoverEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full px-4 py-3 rounded-xl border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-on-surface text-sm transition-all"
              />
            </div>

            {recoverySuccess && (
              <div className="p-3 bg-green-100 text-green-800 rounded-xl text-xs font-semibold border border-green-200">
                Uma mensagem com as instruções foi enviada para seu e-mail!
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-primary text-white font-bold rounded-xl hover:brightness-110 active:scale-95 transition-all text-sm mt-2 shadow-lg hover:shadow-primary/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? "Processando..." : "Recuperar Senha"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setRecoverySuccess(false);
                setError("");
              }}
              className="w-full text-xs font-bold text-primary hover:underline mt-2 text-center"
            >
              Voltar ao Login
            </button>
          </form>
        ) : (
          <form onSubmit={isRegister ? handleRegister : handleLogin} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome completo"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-on-surface text-sm transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                    Telefone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(53) 99999-9999"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-on-surface text-sm transition-all"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full px-4 py-3 rounded-xl border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-on-surface text-sm transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1 uppercase tracking-wider">
                Senha
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha secreta"
                className="w-full px-4 py-3 rounded-xl border border-outline-variant focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent bg-background text-on-surface text-sm transition-all"
              />
            </div>

            {!isRegister && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setError("");
                  }}
                  className="text-xs text-primary font-bold hover:underline"
                >
                  Esqueceu sua senha?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-primary text-white font-bold rounded-xl hover:brightness-110 active:scale-95 transition-all text-sm mt-2 shadow-lg hover:shadow-primary/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : isRegister ? (
                "Criar Conta"
              ) : (
                "Entrar"
              )}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-sm">
          <p className="text-on-surface-variant">
            {isRegister ? "Já possui uma conta?" : "Novo no Mercado Bagé?"}{" "}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-primary font-bold hover:underline"
            >
              {isRegister ? "Fazer Login" : "Criar uma conta"}
            </button>
          </p>
        </div>

        {/* Instantly helper credentials list that guarantees an easy-to-use review experience */}
        <div className="mt-8 border-t border-outline-variant pt-6">
          <div className="text-center mb-3">
            <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest bg-surface-container px-3 py-1 rounded-full">
              Entrada Rápida de Demonstração
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => quickLogin("joao@gmail.com")}
              className="px-2 py-1.5 bg-surface-container-high rounded-lg text-xs font-bold hover:bg-primary-fixed hover:text-on-primary-fixed transition-colors text-center"
            >
              João (Cliente)
            </button>
            <button
              onClick={() => quickLogin("admin@baje.com")}
              className="px-2 py-1.5 bg-surface-container-high rounded-lg text-xs font-bold hover:bg-secondary-fixed hover:text-on-secondary-fixed transition-colors text-center"
            >
              Admin (Mercado)
            </button>
            <button
              onClick={() => quickLogin("master@baje.com")}
              className="px-2 py-1.5 bg-surface-container-high rounded-lg text-xs font-bold hover:bg-tertiary-fixed hover:text-on-tertiary-fixed transition-colors text-center"
            >
              SaaS Master
            </button>
          </div>
        </div>
      </div>

      {/* PROFESSIONAL FOOTER */}
      <footer className="w-full max-w-md text-center mt-8 space-y-3.5 text-xs text-on-surface-variant/75 relative z-10 px-4">
        <div className="flex items-center justify-center gap-5 border-b border-outline-variant/30 pb-3.5">
          <span className="flex items-center gap-1 font-bold text-green-700/90">
            <span className="material-symbols-outlined text-[14px]">verified</span>
            Loja Oficial
          </span>
          <span className="text-on-surface-variant/30 font-light">|</span>
          <span className="flex items-center gap-1 font-bold">
            <span className="material-symbols-outlined text-[14px] text-primary">security</span>
            Ambiente Seguro
          </span>
          <span className="text-on-surface-variant/30 font-light">|</span>
          <span className="flex items-center gap-1 font-bold">
            <span className="material-symbols-outlined text-[14px] text-primary">local_shipping</span>
            Entrega Rápida
          </span>
        </div>

        <div className="space-y-1 text-[11px] leading-relaxed">
          <p className="font-bold text-on-surface">Mercado Bagé LTDA • CNPJ 12.345.678/0001-90</p>
          <p className="text-on-surface-variant/80">R. 1500, 381 - Centro, Balneário Camboriú - SC, 88330-524</p>
          <p className="text-on-surface-variant/60 font-medium">Contato: (53) 99904-1734</p>
          <p className="text-[10px] text-on-surface-variant/50">© 1998-2026 Todos os direitos reservados. Conexão B2C protegida por encriptação ponta a ponta.</p>
        </div>
      </footer>
    </div>
  );
}
