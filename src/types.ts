export type UserRole = 'master_admin' | 'store_admin' | 'customer';

export interface Company {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  whatsapp: string;
  address: string;
  plan: 'Bronze' | 'Prata' | 'Ouro' | 'Master';
  billingStatus: 'Adimplente' | 'Atrasado';
  status: 'Ativo' | 'Inativo';
  workingHours: {
    weekday: string;
    weekend: string;
    isOpen: boolean;
  };
  loyaltyPointsPerReal: number;
  deliveryFee: number;
  minFreeDelivery: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId?: string; // Company ID
  password?: string;
}

export interface Address {
  id: string;
  title: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  isDefault: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  tenantId: string;
  addresses: Address[];
  loyaltyPoints: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string; // Lucide icon name
  imageUrl?: string;
  tenantId: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  promoPrice?: number;
  description: string;
  unit: string; // e.g. "Unidade", "Kg", "Saco 1kg"
  weight?: string; // e.g. "250g approx."
  stock: number;
  imageUrl: string;
  tenantId: string;
  featured?: boolean;
  isOrganic?: boolean;
  lowStockLimit: number;
}

export type OrderStatus = 'novo' | 'separando' | 'saiu_entrega' | 'entregue';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface OrderStatusHistory {
  status: OrderStatus;
  updatedAt: string;
}

export interface Order {
  id: string;
  number: string; // e.g. "#9402"
  tenantId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: Address;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
  statusHistory: OrderStatusHistory[];
}

export interface Coupon {
  id: string;
  code: string;
  discountValue: number;
  discountType: 'value' | 'percent'; // R$ or %
  minPurchase: number;
  expiresAt: string;
  active: boolean;
  tenantId: string;
}

export interface Banner {
  id: string;
  title: string;
  imageUrl: string;
  active: boolean;
  tenantId: string;
}

export interface StoreSettings {
  whatsapp: string;
  workingHours: string;
  deliveryFee: number;
  minFreeDelivery: number;
}
