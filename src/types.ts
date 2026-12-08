export type ProductCategory =
  | 'Headboards'
  | 'Beds'
  | 'Lounge Furniture'
  | 'Dining Furniture'
  | 'Accessories';

export interface ProductColor {
  name: string;
  hex: string;
  fabric: string;
}

export interface ProductSize {
  label: string;
  dimensions: string;
  priceDelta: number;
}

export interface ProductSpecs {
  dimensions: string;
  materials: string;
  weight: string;
  warranty: string;
  leadTime: string;
  customSpecs?: Array<{ label: string; value: string }>;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  craftsmanshipStory?: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  madeToOrder?: boolean;
  available: boolean;
  featured: boolean;
  isNew?: boolean;
  popularity?: number;
  images: string[];
  colors: ProductColor[];
  sizes: ProductSize[];
  specs?: ProductSpecs;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  category: ProductCategory;
  sizeLabel: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  quantity: number;
}

export type DeliveryMethod = 'collection' | 'delivery';

export type PaymentMethod = 'manual_eft' | 'card' | 'instant_eft' | 'pay_on_collection';

export type PaymentStatus =
  | 'Pending'
  | 'Pending Verification'
  | 'Paid'
  | 'Expired'
  | 'Failed'
  | 'Pay on Collection';

export type OrderStatus =
  | 'Order Placed'
  | 'Payment Pending'
  | 'Payment Confirmed'
  | 'Processing'
  | 'Preparing for Dispatch'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Ready for Collection'
  | 'Completed'
  | 'Expired'
  | 'Cancelled';

export const ORDER_TRACKING_STAGES: OrderStatus[] = [
  'Order Placed',
  'Payment Pending',
  'Payment Confirmed',
  'Processing',
  'Preparing for Dispatch',
  'Dispatched',
  'Out for Delivery',
  'Ready for Collection',
  'Completed',
];

export interface DeliveryAddress {
  street: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
  instructions?: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  category: ProductCategory;
  image: string;
  sizeLabel: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderRef: string;
  userId?: string | null;
  customerName: string;
  email: string;
  phone: string;
  whatsapp?: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: DeliveryAddress | null;
  items: OrderLineItem[];
  promoCode?: string | null;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paymentReference?: string;
  paymentGatewayNote?: string;
  proofOfPaymentName?: string;
  proofOfPaymentData?: string;
  proofOfPaymentType?: 'image' | 'pdf' | '';
  paymentSubmittedAt?: string;
  paymentVerifiedAt?: string;
  paymentDeadlineAt?: string;
  latestUpdate?: string;
  estimatedDelivery?: string;
  paymentSecret: string;
  clientVerificationToken?: string;
  emailTrackingHash: string;
  phoneTrackingHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderTrackingDoc {
  orderId: string;
  orderRef: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  latestUpdate?: string;
  estimatedDelivery?: string;
  paymentDeadlineAt?: string;
  paymentSubmittedAt?: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  itemsSummary: Array<{
    name: string;
    sizeLabel: string;
    colorName: string;
    quantity: number;
    lineTotal: number;
  }>;
  clientVerificationToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount?: number;
  active: boolean;
  expiresAt?: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  customerName: string;
  location?: string;
  productName?: string;
  rating: number;
  quote: string;
  createdAt?: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  status: 'New' | 'Replied' | 'Resolved';
  createdAt: string;
}

export interface StoreSettings {
  businessName: string;
  slogan: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  localDeliveryFee: number;
  freeDeliveryThreshold: number;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchCode: string;
  operatingHours: string;
  instagramUrl?: string;
  facebookUrl?: string;
  updatedAt?: string;
}

export type AnalyticsEventType =
  | 'product_view'
  | 'quick_view'
  | 'add_to_cart'
  | 'checkout_start'
  | 'purchase'
  | 'whatsapp_click';

export interface AnalyticsEvent {
  id: string;
  eventType: AnalyticsEventType;
  productId?: string;
  productName?: string;
  category?: string;
  value?: number;
  createdAt: string;
}

export interface CustomOrder {
  id: string;
  customRef: string;
  customerName: string;
  email: string;
  phone: string;
  pieceType: string;
  sizeMode: 'standard' | 'custom';
  dimensions: string;
  upholsteryStyle: string;
  fabricAndColor: string;
  timberFinish: string;
  deliveryMethod: DeliveryMethod;
  notes?: string;
  referenceImage?: string | null;
  estimatedPrice: number;
  status: 'Requested' | 'Quoted' | 'In Production' | 'Completed';
  createdAt: string;
  updatedAt: string;
}

export type RoutePage =
  | 'home'
  | 'shop'
  | 'product'
  | 'custom-order'
  | 'cart'
  | 'checkout'
  | 'payment'
  | 'order-confirmation'
  | 'track-order'
  | 'about'
  | 'contact'
  | 'admin';

export interface AppRoute {
  page: RoutePage;
  slug?: string;
  category?: ProductCategory | 'All';
  orderRef?: string;
}
