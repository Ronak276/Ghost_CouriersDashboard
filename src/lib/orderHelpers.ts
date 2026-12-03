import type { Courier, Order } from '@/types'

const SD_ORDERS_CACHE_KEY = 'ghost_shipday_orders_cache_v1'
const SD_CARRIERS_CACHE_KEY = 'ghost_shipday_carriers_cache_v1'

export function loadCachedShipdayOrders(): Order[] {
  try {
    const raw = localStorage.getItem(SD_ORDERS_CACHE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as Order[]) : []
  } catch {
    return []
  }
}

export function saveCachedShipdayOrders(list: Order[]): void {
  try {
    localStorage.setItem(SD_ORDERS_CACHE_KEY, JSON.stringify(list))
  } catch {
    // Ignore quota errors
  }
}

export function loadCachedShipdayCarriers(): Courier[] {
  try {
    const raw = localStorage.getItem(SD_CARRIERS_CACHE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as Courier[]) : []
  } catch {
    return []
  }
}

export function saveCachedShipdayCarriers(list: Courier[]): void {
  try {
    localStorage.setItem(SD_CARRIERS_CACHE_KEY, JSON.stringify(list))
  } catch {
    // Ignore quota errors
  }
}

/** Merges fresh Shipday orders onto previously cached Shipday orders without losing history on API rate limits. */
export function mergeShipdayOrderLists(cached: Order[], incoming: Order[]): Order[] {
  const byKey = new Map<string, Order>()
  for (const ord of cached) {
    byKey.set(ord.shipdayOrderId ?? ord.id, ord)
  }
  for (const ord of incoming) {
    byKey.set(ord.shipdayOrderId ?? ord.id, ord)
  }
  return Array.from(byKey.values()).sort((a, b) => (b.placedAtMs ?? 0) - (a.placedAtMs ?? 0))
}

/** Returns accurate grand total without double-counting fees/tips on Shipday/Supabase totals. */
export function getOrderGrandTotal(order: Pick<Order, 'orderTotal' | 'deliveryFee' | 'tipAmount' | 'isGrandTotal'>): number {
  if (order.isGrandTotal) return order.orderTotal
  return order.orderTotal + order.deliveryFee + order.tipAmount
}

/** Returns items subtotal when total already includes fee, tip, and tax. */
export function getOrderSubtotal(order: Pick<Order, 'orderTotal' | 'deliveryFee' | 'tipAmount' | 'taxAmount' | 'isGrandTotal'>): number {
  if (!order.isGrandTotal) return order.orderTotal
  return Math.max(0, order.orderTotal - order.deliveryFee - order.tipAmount - (order.taxAmount ?? 0))
}

/** Infers a Denver delivery zone from street/zip/city metadata cleanly. */
export function inferDenverZone(address?: string, fallback?: string): string {
  const text = `${address ?? ''} ${fallback ?? ''}`.toLowerCase()
  if (text.includes('80205') || text.includes('rino') || text.includes('larimer') || text.includes('blake') || text.includes('washington')) {
    return 'RiNo / Five Points'
  }
  if (text.includes('80203') || text.includes('80218') || text.includes('capitol') || text.includes('colfax') || text.includes('17th')) {
    return 'Capitol Hill'
  }
  if (text.includes('80202') || text.includes('16th') || text.includes('lodo') || text.includes('union')) {
    return 'LoDo / Union'
  }
  if (text.includes('80206') || text.includes('cherry creek')) {
    return 'Cherry Creek'
  }
  if (text.includes('80211') || text.includes('highlands') || text.includes('lohi')) {
    return 'Highlands / LoHi'
  }
  return fallback && fallback.trim() ? fallback : 'Denver'
}

const DENVER_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Denver',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function formatDenverStamp(value?: string | number | null): string {
  if (!value) return 'Recent'
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 16).replace('T', ' ')
  return DENVER_FORMATTER.format(date).replace(',', '')
}

/** Merges Supabase & Shipday feeds into one deduplicated, newest-first order list. */
export function mergeUnifiedOrders(dbOrders: Order[], sdOrders: Order[]): Order[] {
  const matchedSdIds = new Set<string>()

  const mergedFromDb = dbOrders.map((dbOrd): Order => {
    const dbNumUpper = dbOrd.orderNumber.toUpperCase()
    const sdMatch = sdOrders.find(
      (sd) =>
        (dbOrd.shipdayOrderId && sd.shipdayOrderId === dbOrd.shipdayOrderId) ||
        sd.orderNumber.toUpperCase() === dbNumUpper
    )
    if (!sdMatch) {
      return { ...dbOrd, sourceOrigin: 'App Only' }
    }

    matchedSdIds.add(sdMatch.id)
    return {
      ...dbOrd,
      sourceOrigin: 'Synced',
      orderSource: sdMatch.orderSource ?? dbOrd.orderSource,
      shipdayOrderId: sdMatch.shipdayOrderId ?? dbOrd.shipdayOrderId,
      trackingLink: sdMatch.trackingLink ?? dbOrd.trackingLink,
      courierId: sdMatch.courierId ?? dbOrd.courierId,
      courierName: sdMatch.courierName ?? dbOrd.courierName,
      courierPhone: sdMatch.courierPhone ?? dbOrd.courierPhone,
      pickupAddress:
        sdMatch.pickupAddress && sdMatch.pickupAddress !== 'Denver, CO'
          ? sdMatch.pickupAddress
          : dbOrd.pickupAddress,
      pickupPhone: sdMatch.pickupPhone ?? dbOrd.pickupPhone,
      vehicleTier: sdMatch.vehicleTier ?? undefined,
      vehicleLabel: sdMatch.vehicleLabel ?? dbOrd.vehicleLabel,
      dropoffAddress:
        sdMatch.dropoffAddress && sdMatch.dropoffAddress !== 'Denver, CO'
          ? sdMatch.dropoffAddress
          : dbOrd.dropoffAddress,
      zone: sdMatch.zone !== 'Denver' ? sdMatch.zone : dbOrd.zone,
      itemsSummary:
        dbOrd.itemsSummary && dbOrd.itemsSummary !== 'Order items'
          ? dbOrd.itemsSummary
          : sdMatch.itemsSummary,
      orderTotal: sdMatch.orderTotal > 0 ? sdMatch.orderTotal : dbOrd.orderTotal,
      deliveryFee: sdMatch.deliveryFee || dbOrd.deliveryFee,
      tipAmount: sdMatch.tipAmount || dbOrd.tipAmount,
      taxAmount: sdMatch.taxAmount ?? dbOrd.taxAmount,
      discountAmount: sdMatch.discountAmount ?? dbOrd.discountAmount,
      driverPayment: sdMatch.driverPayment ?? dbOrd.driverPayment,
      distanceMiles: sdMatch.distanceMiles ?? dbOrd.distanceMiles,
      isGrandTotal: true,
      status: sdMatch.status,
      restaurantStage: sdMatch.restaurantStage ?? dbOrd.restaurantStage,
      courierStage: sdMatch.courierStage ?? dbOrd.courierStage,
      expectedDeliveryTime: sdMatch.expectedDeliveryTime ?? dbOrd.expectedDeliveryTime,
      pickedUpAt: sdMatch.pickedUpAt ?? dbOrd.pickedUpAt,
      deliveredAt: sdMatch.deliveredAt ?? dbOrd.deliveredAt,
      etaMinutes: sdMatch.etaMinutes,
      placedAtMs: Math.max(dbOrd.placedAtMs ?? 0, sdMatch.placedAtMs ?? 0),
      updatedAt: sdMatch.updatedAt || dbOrd.updatedAt,
    }
  })

  const remainingShipday = sdOrders
    .filter((sd) => !matchedSdIds.has(sd.id))
    .map((sd): Order => ({ ...sd, sourceOrigin: 'Shipday' }))

  return [...mergedFromDb, ...remainingShipday].sort(
    (a, b) => (b.placedAtMs ?? 0) - (a.placedAtMs ?? 0)
  )
}
