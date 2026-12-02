export type OrderStatus =
  | 'Pending'
  | 'Assigned'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled'

export type VehicleType = 'E-Bike' | 'Cargo Bike' | 'Car' | 'Scooter'
export type CourierStatus = 'Active' | 'On Delivery' | 'Offline' | 'Suspended'
export type CourierShift = 'AM' | 'PM' | 'ALL'

export interface Order {
  id: string
  orderNumber: string
  customerId?: string
  customerName: string
  customerPhone: string
  partnerId?: string
  partnerName: string
  pickupAddress: string
  dropoffAddress: string
  zone: string
  courierId?: string | null
  courierName?: string | null
  vehicleTier: VehicleType
  itemsSummary: string
  orderTotal: number
  deliveryFee: number
  tipAmount: number
  etaMinutes: number
  status: OrderStatus
  // Shipday & Live Fulfillment Fields
  shipdayOrderId?: string
  trackingLink?: string
  paymentMethod?: string
  deliveryInstruction?: string
  restaurantStage?: string
  courierStage?: string
  expectedDeliveryTime?: string
  placedAt: string
  updatedAt: string
}

export interface MenuItem {
  id: string
  restaurantId: string
  name: string
  price: number
  category: string
  available: boolean
}

export interface Courier {
  id: string
  fullName: string
  email: string
  phone: string
  vehicleType: VehicleType
  assignedZone: string
  shift: CourierShift
  rating: number
  completedDeliveries: number
  activeOrders: number
  status: CourierStatus
}

export interface Partner {
  id: string
  name: string
  category: string
  address: string
  zone: string
  contactName: string
  phone: string
  email: string
  commissionRate: number
  ordersCount: number
  monthlyVolume: number
  status: 'Active' | 'Paused' | 'Onboarding'
}

export interface Customer {
  id: string
  fullName: string
  email: string
  phone: string
  defaultAddress: string
  zone: string
  totalOrders: number
  totalSpend: number
  status: 'Active' | 'VIP' | 'Flagged'
}

export interface ZoneRate {
  id: string
  name: string
  neighborhoods: string
  baseFee: number
  perMileRate: number
  surgeMultiplier: number
  activeCouriers: number
  status: 'Active' | 'Paused' | 'Peak'
}

export interface FleetGearItem {
  id: string
  assetTag: string
  itemName: string
  category: 'E-Bike' | 'Cargo Bike' | 'Insulated Bag' | 'Safety Gear' | 'GPS Tracker'
  assignedTo: string
  condition: 'Good' | 'Needs Check' | 'Maintenance'
  status: 'Assigned' | 'Available' | 'In Repair'
  lastInspected: string
}

export interface PayoutRecord {
  id: string
  referenceCode: string
  recipientName: string
  recipientType: 'Courier' | 'Partner'
  periodLabel: string
  deliveriesCount: number
  grossAmount: number
  feesDeducted: number
  netPayout: number
  status: 'Paid' | 'Processing' | 'Pending'
  paidAt: string
}

export interface ClaimRecord {
  id: string
  claimNumber: string
  orderNumber: string
  partnerName: string
  courierName: string
  issueType: 'Damaged Item' | 'Missing Item' | 'Late Delivery' | 'Spill'
  claimAmount: number
  status: 'Open' | 'Investigating' | 'Resolved' | 'Rejected'
  reportedAt: string
}

export interface ReferralCampaign {
  id: string
  code: string
  campaignName: string
  audience: 'Customer' | 'Courier' | 'Partner'
  rewardLabel: string
  usesCount: number
  maxUses: number
  status: 'Active' | 'Paused' | 'Expired'
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  category: 'Orders' | 'Couriers' | 'Partners' | 'Billing'
  published: boolean
  updatedAt: string
}

export interface SupportTicket {
  id: string
  ticketNumber: string
  requesterName: string
  requesterType: 'Customer' | 'Courier' | 'Partner'
  channel: 'Phone/Text' | 'Email' | 'App'
  subject: string
  orderNumber: string
  priority: 'Urgent' | 'High' | 'Normal'
  status: 'Open' | 'In Progress' | 'Resolved'
  createdAt: string
}

export interface AuditLogEntry {
  id: string
  actor: string
  action: string
  module: string
  targetRef: string
  details: string
  createdAt: string
}

export interface AppSettings {
  companyName: string
  hqAddress: string
  supportPhone: string
  supportEmail: string
  weekdayHours: string
  weekendHours: string
  autoDispatch: boolean
  slaAlertMinutes: number
  smsNotifications: boolean
  surgePricingEnabled: boolean
}
