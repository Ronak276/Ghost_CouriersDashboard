import { supabase } from '@/lib/supabase'
import type { Courier, Order, OrderStatus } from '@/types'

const SHIPDAY_SYNC_FN = 'shipday-admin-sync'

export interface ShipdayCarrierRaw {
  id: number | string
  name?: string
  phoneNumber?: string
  email?: string
  isOnShift?: boolean
  isActive?: boolean
}

export interface ShipdayOrderRaw {
  orderId?: number | string
  orderNumber?: string
  placementTime?: string
  requestedDeliveryTime?: string
  deliveryInstruction?: string
  paymentMethod?: string
  orderTotal?: number
  deliveryFee?: number
  tip?: number
  orderItem?: Array<{ name?: string; quantity?: number; unitPrice?: number }>
  carrier?: { id?: number | string; name?: string; phoneNumber?: string } | null
  pickup?: { name?: string; address?: string }
  delivery?: { name?: string; address?: string; phoneNumber?: string; email?: string }
  status?: { orderState?: string; incomplete?: boolean; accepted?: boolean }
  trackingLink?: string
}

function mapShipdayStateToStatus(orderState?: string): OrderStatus {
  const s = (orderState ?? '').toUpperCase()
  if (s.includes('DELIVERED') || s.includes('COMPLETED')) return 'Delivered'
  if (s.includes('FAILED') || s.includes('CANCEL')) return 'Cancelled'
  if (s.includes('ONTHEWAY') || s.includes('IN_TRANSIT') || s.includes('READY_TO_DELIVER')) {
    return 'In Transit'
  }
  if (s.includes('PICKED_UP') || s.includes('PICKEDUP')) return 'Picked Up'
  if (s.includes('ACCEPTED') || s.includes('ASSIGNED') || s.includes('STARTED')) return 'Assigned'
  return 'Pending'
}

export const shipdayService = {
  async fetchLiveOrders(): Promise<Order[]> {
    if (!supabase) return []
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: { action: 'fetch_orders' },
    })
    if (error || !data?.success || !Array.isArray(data.orders)) return []

    return (data.orders as ShipdayOrderRaw[]).map((raw) => {
      const items = Array.isArray(raw.orderItem) ? raw.orderItem : []
      const summary =
        items.length > 0
          ? items.map((it) => `${it.quantity ?? 1}x ${it.name ?? 'Item'}`).join(', ')
          : 'Shipday Delivery'
      const orderState = raw.status?.orderState
      const status = mapShipdayStateToStatus(orderState)
      const orderNum = String(raw.orderNumber || raw.orderId || 'SD-ORDER')

      return {
        id: `sd-${String(raw.orderId ?? orderNum)}`,
        orderNumber: orderNum,
        customerName: raw.delivery?.name || 'Shipday Customer',
        customerPhone: raw.delivery?.phoneNumber || raw.delivery?.email || '—',
        partnerName: raw.pickup?.name || 'Restaurant Partner',
        pickupAddress: raw.pickup?.address || 'Denver, CO',
        dropoffAddress: raw.delivery?.address || 'Denver, CO',
        zone: 'Denver',
        courierId: raw.carrier?.id ? String(raw.carrier.id) : null,
        courierName: raw.carrier?.name || null,
        vehicleTier: 'E-Bike',
        itemsSummary: summary,
        orderTotal: Number(raw.orderTotal ?? 0),
        deliveryFee: Number(raw.deliveryFee ?? 0),
        tipAmount: Number(raw.tip ?? 0),
        etaMinutes: status === 'Delivered' || status === 'Cancelled' ? 0 : 25,
        status,
        shipdayOrderId: raw.orderId ? String(raw.orderId) : undefined,
        trackingLink: raw.trackingLink,
        paymentMethod: raw.paymentMethod || 'Card',
        deliveryInstruction: raw.deliveryInstruction || undefined,
        restaurantStage: orderState || 'shipday',
        courierStage: raw.carrier?.name ? 'accepted' : 'offered',
        expectedDeliveryTime: raw.requestedDeliveryTime,
        placedAt: (raw.placementTime ?? '').slice(0, 16).replace('T', ' ') || 'Recent',
        updatedAt: (raw.placementTime ?? '').slice(0, 16).replace('T', ' ') || 'Recent',
      }
    })
  },

  async fetchCarriers(): Promise<Courier[]> {
    if (!supabase) return []
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: { action: 'fetch_carriers' },
    })
    if (error || !data?.success || !Array.isArray(data.carriers)) return []

    return (data.carriers as ShipdayCarrierRaw[]).map((c) => ({
      id: String(c.id),
      fullName: c.name || `Driver ${c.id}`,
      email: c.email || `driver.${c.id}@ghostcouriers.com`,
      phone: c.phoneNumber || '—',
      vehicleType: 'E-Bike',
      assignedZone: 'Denver Central',
      shift: 'ALL',
      rating: 4.95,
      completedDeliveries: 0,
      activeOrders: 0,
      status: c.isOnShift ? 'Active' : c.isActive ? 'Offline' : 'Suspended',
    }))
  },

  async pushOrderToShipday(order: Order): Promise<string | null> {
    if (!supabase) throw new Error('Supabase is not configured')
    const { data, error } = await supabase.functions.invoke(SHIPDAY_SYNC_FN, {
      body: {
        action: 'create_order',
        supabaseOrderId: order.id,
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerAddress: order.dropoffAddress,
          customerEmail: order.customerPhone.includes('@') ? order.customerPhone : undefined,
          customerPhoneNumber: order.customerPhone.includes('@')
            ? '+17204293989'
            : order.customerPhone,
          restaurantName: order.partnerName,
          restaurantAddress: order.pickupAddress,
          orderItems: [
            {
              name: order.itemsSummary,
              unitPrice: Number(order.orderTotal.toFixed(2)),
              quantity: 1,
            },
          ],
          paymentMethod: order.paymentMethod?.toLowerCase().includes('cash')
            ? 'cash'
            : 'credit_card',
          deliveryInstruction: order.deliveryInstruction,
          tips: Number(order.tipAmount.toFixed(2)),
          deliveryFee: Number(order.deliveryFee.toFixed(2)),
          totalOrderCost: Number(
            (order.orderTotal + order.deliveryFee + order.tipAmount).toFixed(2)
          ),
        },
      },
    })
    if (error) throw error
    if (!data?.success) throw new Error(data?.error || 'Shipday push failed')
    return data.shipdayOrderId ? String(data.shipdayOrderId) : null
  },

  async assignCarrierInShipday(params: {
    shipdayOrderId: string
    carrierId: string
    carrierName: string
    carrierPhone: string
    supabaseOrderId: string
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
