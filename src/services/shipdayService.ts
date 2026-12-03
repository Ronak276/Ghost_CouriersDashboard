import {
  formatDenverStamp,
  getOrderGrandTotal,
  getRestaurantMeta,
  inferDenverZone,
} from '@/lib/orderHelpers'
import { supabase } from '@/lib/supabase'
import type { Courier, Order, OrderStatus } from '@/types'

const SHIPDAY_SYNC_FN = 'shipday-admin-sync'

export interface ShipdayCarrierRaw {
  id: number | string
  personalId?: string | null
  name?: string
  codeName?: string | null
  phoneNumber?: string
  companyId?: number | string | null
  email?: string
  areaId?: number | string | null
  isOnShift?: boolean
  isActive?: boolean
  carrierPhoto?: string | null
  carrrierLocationLat?: number | null
  carrrierLocationLng?: number | null
}

export interface ShipdayOrderRaw {
  orderId?: number | string
  orderNumber?: string
  companyId?: number | string
  placementTime?: string
  requestedDeliveryTime?: string
  pickedupTime?: string
  pickedUpTime?: string
  deliveryTime?: string
  deliveryInstruction?: string
  deliveryNote?: string
  dispatcherNote?: string
  paymentMethod?: string | null
  orderSource?: string | null
  orderTotal?: number
  deliveryFee?: number
  tip?: number
  tax?: number
  discount?: number
  driverPayment?: number
  distance?: number
  trackingLink?: string | null
  // Historical (/orders/query) shape
  status?: string | { orderState?: string; incomplete?: boolean; accepted?: boolean }
  orderItem?:
    | Array<{ name?: string; quantity?: number; unitPrice?: number; detail?: string }>
    | string
    | null
  carrier?: {
    id?: number | string
    name?: string
    phone?: string
    phoneNumber?: string
    vehicleDescription?: string | null
    vehiclePlateNumber?: string | null
  } | null
  pickup?: { name?: string; address?: string; formattedAddress?: string; phone?: string }
  delivery?: { name?: string; address?: string; formattedAddress?: string; phone?: string; phoneNumber?: string; email?: string }
  // Active (GET /orders) shape
  orderStatus?: { orderState?: string; incomplete?: boolean; accepted?: boolean }
  orderItems?:
    | Array<{ name?: string; quantity?: number; unitPrice?: number; detail?: string }>
    | string
    | null
  assignedCarrier?: {
    id?: number | string
    name?: string
    phoneNumber?: string
    phone?: string
    vehicleDescription?: string | null
    vehiclePlateNumber?: string | null
  } | null
  assignedCarrierId?: number | string | null
  restaurant?: { name?: string; address?: string; phoneNumber?: string }
  customer?: { name?: string; address?: string; phoneNumber?: string; emailAddress?: string }
  costing?: { totalCost?: number; deliveryFee?: number; tip?: number; discountAmount?: number; tax?: number }
  activityLog?: {
    placementTime?: string
    expectedDeliveryDate?: string
    expectedDeliveryTime?: string
    pickedUpTime?: string
    deliveryTime?: string
  }
}

export function mapShipdayStateToStatus(orderState?: string | null): OrderStatus {
  const s = (orderState ?? '').toUpperCase().trim()
  if (!s) return 'Pending'
  if (s.includes('ALREADY_DELIVERED') || s.includes('DELIVERED') || s.includes('COMPLETED')) {
    return 'Delivered'
  }
  if (s.includes('FAILED') || s.includes('CANCEL') || s.includes('DELETED')) {
    return 'Cancelled'
  }
  if (s.includes('ONTHEWAY') || s.includes('ON_THE_WAY') || s.includes('IN_TRANSIT') || s.includes('READY_TO_DELIVER')) {
    return 'In Transit'
  }
  if (s.includes('PICKED_UP') || s.includes('PICKEDUP')) {
    return 'Picked Up'
  }
  if (
    s.includes('STARTED') ||
    s.includes('ACCEPTED') ||
    s.includes('ASSIGNED') && !s.includes('NOT_ASSIGNED') ||
    s.includes('NOT_STARTED_YET')
  ) {
    return 'Assigned'
  }
  return 'Pending'
}

function extractRawState(raw: ShipdayOrderRaw): string {
  if (raw.orderStatus?.orderState) return raw.orderStatus.orderState
  if (typeof raw.status === 'string') return raw.status
  if (raw.status && typeof raw.status === 'object' && raw.status.orderState) {
    return raw.status.orderState
  }
  return ''
}

function formatExpectedTime(raw: ShipdayOrderRaw): string | undefined {
  if (raw.requestedDeliveryTime) return formatDenverStamp(raw.requestedDeliveryTime)
  if (raw.activityLog?.expectedDeliveryDate && raw.activityLog?.expectedDeliveryTime) {
    return `${raw.activityLog.expectedDeliveryDate} ${raw.activityLog.expectedDeliveryTime.slice(0, 5)}`
  }
  return undefined
}

type ShipdayItemEntry = { name?: string; quantity?: number; unitPrice?: number; detail?: string }

function parseShipdayItemList(raw: ShipdayOrderRaw): ShipdayItemEntry[] {
  const candidate = raw.orderItems ?? raw.orderItem
  if (Array.isArray(candidate) && candidate.length > 0) return candidate
  if (typeof candidate === 'string' && candidate.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(candidate)
      if (Array.isArray(parsed)) return parsed as ShipdayItemEntry[]
    } catch {
      // Ignore malformed JSON string
    }
  }
  if (typeof raw.orderItem === 'string' && raw.orderItem.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw.orderItem)
      if (Array.isArray(parsed)) return parsed as ShipdayItemEntry[]
    } catch {
      // Ignore malformed JSON string
    }
  }
  return []
}

function mapStatusToCourierStage(status: OrderStatus, hasCarrier: boolean): string {
  switch (status) {
    case 'Delivered':
      return 'delivered'
    case 'Picked Up':
    case 'In Transit':
      return 'picked_up'
    case 'Assigned':
      return 'to_pickup'
    case 'Cancelled':
      return 'cancelled'
    case 'Pending':
    default:
      return hasCarrier ? 'to_pickup' : 'offered'
  }
}

export function normalizeShipdayOrder(raw: ShipdayOrderRaw): Order {
  const items = parseShipdayItemList(raw)

  const sourceLabel = raw.orderSource ? String(raw.orderSource).trim() : ''
  const summary =
    items.length > 0
      ? items.map((it) => `${it.quantity ?? 1}x ${(it.name ?? 'Item').trim()}`).join(', ')
      : sourceLabel
      ? `${sourceLabel} Delivery`
      : raw.deliveryNote || raw.dispatcherNote || 'Shipday Delivery'

  const orderState = extractRawState(raw)
  const status = mapShipdayStateToStatus(orderState)
  const orderNum = String(raw.orderNumber || raw.orderId || 'SD-ORDER')

  const pickupName = raw.restaurant?.name || raw.pickup?.name || 'Restaurant Partner'
  const pickupAddress = raw.restaurant?.address || raw.pickup?.formattedAddress || raw.pickup?.address || 'Denver, CO'
  const pickupPhone = raw.restaurant?.phoneNumber || raw.pickup?.phone || undefined
  const dropoffAddress = raw.customer?.address || raw.delivery?.formattedAddress || raw.delivery?.address || 'Denver, CO'

  const carrierObj = raw.assignedCarrier ?? raw.carrier ?? null
  const carrierId = carrierObj?.id ?? raw.assignedCarrierId ?? null
  const carrierName = carrierObj?.name ? carrierObj.name.trim() : null
  const courierPhone = carrierObj?.phoneNumber || carrierObj?.phone || null
  const vehicleDesc =
    carrierObj?.vehicleDescription?.trim() ||
    carrierObj?.vehiclePlateNumber?.trim() ||
    undefined

  const customerName = raw.customer?.name || raw.delivery?.name || 'Shipday Customer'
  const customerPhone =
    raw.customer?.phoneNumber ||
    raw.delivery?.phone ||
    raw.delivery?.phoneNumber ||
    raw.customer?.emailAddress ||
    raw.delivery?.email ||
    '—'

  const grandTotal = Number(raw.costing?.totalCost ?? raw.orderTotal ?? 0)
  const deliveryFee = Number(raw.costing?.deliveryFee ?? raw.deliveryFee ?? 0)
  const tipAmount = Number(raw.costing?.tip ?? raw.tip ?? 0)
  const taxAmount = Number(raw.costing?.tax ?? raw.tax ?? 0)
  const discountAmount = Number(raw.costing?.discountAmount ?? raw.discount ?? 0)

  const placedIso = raw.activityLog?.placementTime || raw.placementTime
  const placedAtMs = placedIso ? Date.parse(placedIso) : Date.now()
  const pickedUpIso = raw.activityLog?.pickedUpTime || raw.pickedUpTime || raw.pickedupTime
  const deliveredIso = raw.activityLog?.deliveryTime || raw.deliveryTime

  return {
    id: `sd-${String(raw.orderId ?? orderNum)}`,
    orderNumber: orderNum,
    customerName,
    customerPhone,
    partnerName: pickupName,
    pickupAddress,
    pickupPhone,
    dropoffAddress,
    zone: inferDenverZone(dropoffAddress, inferDenverZone(pickupAddress, 'Denver')),
    courierId: carrierId ? String(carrierId) : null,
    courierName: carrierName,
    courierPhone,
    vehicleTier: undefined,
    vehicleLabel: vehicleDesc,
    itemsSummary: summary,
    orderTotal: grandTotal,
    deliveryFee,
    tipAmount,
    taxAmount: taxAmount || undefined,
    discountAmount: discountAmount || undefined,
    driverPayment: raw.driverPayment != null ? Number(raw.driverPayment) : undefined,
    distanceMiles: raw.distance != null ? Number(raw.distance) : undefined,
    isGrandTotal: true,
    etaMinutes: status === 'Delivered' || status === 'Cancelled' ? 0 : 25,
    status,
    sourceOrigin: 'Shipday',
    orderSource: sourceLabel || undefined,
    shipdayOrderId: raw.orderId ? String(raw.orderId) : undefined,
    trackingLink: raw.trackingLink ?? undefined,
    paymentMethod: raw.paymentMethod || 'Card',
    deliveryInstruction: raw.deliveryInstruction || raw.deliveryNote || undefined,
    dispatcherNote: raw.dispatcherNote || undefined,
    restaurantStage: orderState || 'shipday',
    courierStage: mapStatusToCourierStage(status, Boolean(carrierName)),
    expectedDeliveryTime: formatExpectedTime(raw),
    pickedUpAt: pickedUpIso ? formatDenverStamp(pickedUpIso) : undefined,
    deliveredAt: deliveredIso ? formatDenverStamp(deliveredIso) : undefined,
    placedAtMs: Number.isNaN(placedAtMs) ? Date.now() : placedAtMs,
    placedAt: formatDenverStamp(placedIso),
    updatedAt: formatDenverStamp(deliveredIso || pickedUpIso || placedIso),
  }
}

export const shipdayService = {
  async fetchLiveOrders(): Promise<Order[]> {
    if (!supabase) return []
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: { action: 'fetch_orders', maxPages: 10 },
    })
    if (error) throw new Error(error.message || 'Failed to invoke shipday-admin-sync')
    if (!data?.success || !Array.isArray(data.orders)) {
      throw new Error(data?.error || 'Invalid Shipday orders response')
    }
    return (data.orders as ShipdayOrderRaw[]).map(normalizeShipdayOrder)
  },

  async fetchCarriers(referenceOrders: Order[] = []): Promise<Courier[]> {
    if (!supabase) return []
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: { action: 'fetch_carriers' },
    })
    if (error) throw new Error(error.message || 'Failed to invoke shipday-admin-sync')
    if (!data?.success || !Array.isArray(data.carriers)) {
      throw new Error(data?.error || 'Invalid Shipday carriers response')
    }

    type CarrierStats = {
      completed: number
      active: number
      earnings: number
      miles: number
      vehicleLabel?: string
    }
    const statsByKey = new Map<string, CarrierStats>()
    const addStat = (key: string, ord: Order) => {
      if (!key) return
      const cur = statsByKey.get(key) ?? { completed: 0, active: 0, earnings: 0, miles: 0 }
      if (ord.status === 'Delivered') cur.completed += 1
      if (['Assigned', 'Picked Up', 'In Transit'].includes(ord.status)) cur.active += 1
      if (ord.driverPayment != null) cur.earnings += Number(ord.driverPayment)
      if (ord.distanceMiles != null) cur.miles += Number(ord.distanceMiles)
      if (!cur.vehicleLabel && ord.vehicleLabel) cur.vehicleLabel = ord.vehicleLabel
      statsByKey.set(key, cur)
    }

    for (const ord of referenceOrders) {
      const keyId = ord.courierId ? String(ord.courierId) : ''
      const keyName = ord.courierName ? ord.courierName.toLowerCase().trim() : ''
      if (keyId) addStat(`id:${keyId}`, ord)
      else if (keyName) addStat(`name:${keyName}`, ord)
    }

    return (data.carriers as ShipdayCarrierRaw[])
      .map((c) => {
        const idStr = String(c.id)
        const cleanName = (c.name ?? '').trim() || `Driver ${c.id}`
        const nameKey = cleanName.toLowerCase()
        const stById = statsByKey.get(`id:${idStr}`)
        const stByName = statsByKey.get(`name:${nameKey}`)
        const activeOrders = (stById?.active ?? 0) + (stByName?.active ?? 0)
        const completedDeliveries = (stById?.completed ?? 0) + (stByName?.completed ?? 0)
        const totalEarnings = Number(((stById?.earnings ?? 0) + (stByName?.earnings ?? 0)).toFixed(2))
        const totalDistanceMiles = Number(((stById?.miles ?? 0) + (stByName?.miles ?? 0)).toFixed(1))
        const vehicleLabel = stById?.vehicleLabel ?? stByName?.vehicleLabel

        const isActiveAccount = c.isActive !== false
        const status: Courier['status'] = !isActiveAccount
          ? 'Suspended'
          : activeOrders > 0
          ? 'On Delivery'
          : c.isOnShift
          ? 'Active'
          : 'Offline'

        return {
          id: idStr,
          fullName: cleanName,
          email: c.email || `driver.${c.id}@ghostcouriers.com`,
          phone: c.phoneNumber || '—',
          vehicleType: 'E-Bike' as const,
          vehicleLabel,
          assignedZone: c.areaId ? `Area ${c.areaId}` : 'Denver',
          shift: c.isOnShift ? ('ALL' as const) : ('PM' as const),
          rating: 5.0,
          completedDeliveries,
          activeOrders,
          totalEarnings,
          totalDistanceMiles,
          status,
          photoUrl: c.carrierPhoto ?? undefined,
          codeName: c.codeName?.trim() || undefined,
          areaId: c.areaId != null ? String(c.areaId) : undefined,
          companyId: c.companyId != null ? String(c.companyId) : undefined,
          isOnShift: Boolean(c.isOnShift),
          isActiveAccount,
          isShipdaySynced: true,
          lat: typeof c.carrrierLocationLat === 'number' ? c.carrrierLocationLat : undefined,
          lng: typeof c.carrrierLocationLng === 'number' ? c.carrrierLocationLng : undefined,
        }
      })
      .sort((a, b) => {
        if (b.activeOrders !== a.activeOrders) return b.activeOrders - a.activeOrders
        if (Boolean(b.isOnShift) !== Boolean(a.isOnShift)) return b.isOnShift ? 1 : -1
        return b.completedDeliveries - a.completedDeliveries
      })
  },

  async pushOrderToShipday(order: Order): Promise<{
    shipdayOrderId: string | null
    trackingLink?: string
    shipdayStatus?: string
  }> {
    if (!supabase) throw new Error('Supabase is not configured')
    const restMeta = getRestaurantMeta(
      order.partnerName,
      order.pickupAddress,
      order.pickupPhone
    )
    const emailAddress =
      order.customerEmail?.trim() ||
      (order.customerPhone.includes('@')
        ? order.customerPhone.trim()
        : 'customer@ghostcouriers.com')
    const phoneNumber =
      order.customerPhone &&
      !order.customerPhone.includes('@') &&
      order.customerPhone !== '—'
        ? order.customerPhone.trim()
        : '+17204293989'

    const orderItem =
      order.orderItems && order.orderItems.length > 0
        ? order.orderItems.map((it) => ({
            name: it.name,
            detail: it.detail ?? '',
            unitPrice: Number(it.price.toFixed(2)),
            quantity: it.qty,
          }))
        : [
            {
              name: order.itemsSummary,
              unitPrice: Number(order.orderTotal.toFixed(2)),
              quantity: 1,
            },
          ]

    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: {
        action: 'create_order',
        supabaseOrderId: order.id,
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerAddress: order.dropoffAddress,
          customerEmailAddress: emailAddress,
          customerPhoneNumber: phoneNumber,
          restaurantName: order.partnerName,
          restaurantAddress: restMeta.address,
          restaurantPhoneNumber: restMeta.phone,
          orderItem,
          paymentMethod: order.paymentMethod?.toLowerCase().includes('cash')
            ? 'CASH'
            : 'CARD',
          deliveryInstruction: order.deliveryInstruction || '',
          tips: Number(order.tipAmount.toFixed(2)),
          deliveryFee: Number(order.deliveryFee.toFixed(2)),
          tax: Number((order.taxAmount ?? 0).toFixed(2)),
          totalOrderCost: Number(getOrderGrandTotal(order).toFixed(2)),
        },
      },
    })
    if (error) throw error
    if (!data?.success) throw new Error(data?.error || 'Shipday push failed')
    return {
      shipdayOrderId: data.shipdayOrderId ? String(data.shipdayOrderId) : null,
      trackingLink: data.trackingLink ? String(data.trackingLink) : undefined,
      shipdayStatus: data.shipdayStatus ? String(data.shipdayStatus) : undefined,
    }
  },

  async assignCarrierInShipday(params: {
    shipdayOrderId: string
    carrierId: string
    carrierName: string
    carrierPhone: string
    supabaseOrderId?: string
  }): Promise<void> {
    if (!supabase) return
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: {
        action: 'assign_carrier',
        ...params,
      },
    })
    if (error) throw error
    if (data && !data.success) throw new Error(data.error || 'Shipday assign failed')
  },
}
