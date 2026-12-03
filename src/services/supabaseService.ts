import { formatDenverStamp, getOrderGrandTotal, inferDenverZone } from '@/lib/orderHelpers'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { mapShipdayStateToStatus } from '@/services/shipdayService'
import type {
  AppSettings,
  AuditLogEntry,
  ClaimRecord,
  Courier,
  Customer,
  FaqItem,
  FleetGearItem,
  MenuItem,
  Order,
  OrderStatus,
  Partner,
  PayoutRecord,
  ReferralCampaign,
  SupportTicket,
  ZoneRate,
} from '@/types'

function formatAddressJson(raw: unknown): string {
  if (!raw) return 'No address provided'
  if (typeof raw === 'string') return raw
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    const parts = [
      obj.street,
      obj.line1,
      obj.address,
      obj.unit ? String(obj.unit) : undefined,
      obj.apt ? `#${obj.apt}` : undefined,
      obj.city,
      obj.state,
      obj.zip,
    ].filter((v) => typeof v === 'string' && v.trim().length > 0)
    if (parts.length > 0) return parts.join(', ')
    if (typeof obj.label === 'string' && obj.label.trim()) return obj.label
  }
  return 'Denver, CO'
}

function formatEpochMs(ms: number | string | null | undefined): string {
  const num = typeof ms === 'string' ? Number(ms) : ms
  if (!num || Number.isNaN(num)) return formatDenverStamp(Date.now())
  return formatDenverStamp(num)
}

function mapStagesToOrderStatus(
  restaurantStage?: string | null,
  courierStage?: string | null,
  shipdayStatus?: string | null
): OrderStatus {
  const rs = (restaurantStage ?? '').toLowerCase()
  const cs = (courierStage ?? '').toLowerCase()
  if (rs === 'cancelled' || cs === 'cancelled' || rs === 'rejected' || cs === 'rejected') {
    return 'Cancelled'
  }
  if (shipdayStatus) {
    return mapShipdayStateToStatus(shipdayStatus)
  }
  if (cs === 'delivered' || rs === 'completed' || rs === 'delivered') return 'Delivered'
  if (cs === 'in_transit' || cs === 'en_route' || cs === 'arriving') return 'In Transit'
  if (cs === 'picked_up') return 'Picked Up'
  if (cs === 'to_pickup' || cs === 'accepted' || cs === 'assigned' || rs === 'ready' || rs === 'preparing') {
    return 'Assigned'
  }
  return 'Pending'
}

/** Keeps stages 100% compatible with Ghost_App PostgreSQL CHECK constraints. */
function mapOrderStatusToStages(status: OrderStatus): {
  restaurant_stage: string
  courier_stage: string
} {
  switch (status) {
    case 'Pending':
      return { restaurant_stage: 'new', courier_stage: 'offered' }
    case 'Assigned':
      return { restaurant_stage: 'preparing', courier_stage: 'to_pickup' }
    case 'Picked Up':
      return { restaurant_stage: 'ready', courier_stage: 'picked_up' }
    case 'In Transit':
      return { restaurant_stage: 'ready', courier_stage: 'picked_up' }
    case 'Delivered':
      return { restaurant_stage: 'completed', courier_stage: 'delivered' }
    case 'Cancelled':
      return { restaurant_stage: 'rejected', courier_stage: 'offered' }
  }
}

function parseOrderItems(itemsRaw: unknown): {
  summary: string
  partnerName: string
  partnerId?: string
} {
  if (!Array.isArray(itemsRaw) || itemsRaw.length === 0) {
    return { summary: 'Order items', partnerName: 'Ghost Partner' }
  }
  const first = itemsRaw[0] as Record<string, unknown>
  const partnerName =
    (first.restaurantName as string) ||
    (first.restaurant_name as string) ||
    (first.restaurant as string) ||
    'Ghost Partner'
  const partnerId =
    (first.restaurantId as string) || (first.restaurant_id as string) || undefined

  const summary = itemsRaw
    .map((entry) => {
      const it = entry as Record<string, unknown>
      const qty = Number(it.qty ?? it.quantity ?? 1)
      const name = String(it.name ?? it.title ?? 'Item').trim()
      if (/^\d+x\s+/i.test(name)) return name
      return `${qty}x ${name}`
    })
    .join(', ')

  return { summary, partnerName, partnerId }
}

/**
 * Live Supabase service mapped directly to the Ghost Couriers database tables:
 * `orders`, `restaurants`, `customer_sessions`, `courier_profiles`, `payout_records`.
 */
export const supabaseService = {
  isConnected: () => isSupabaseConfigured,

  async fetchOrders(): Promise<Order[]> {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    if (!data) return []

    return data.map((row) => {
      const addrObj =
        row.address && typeof row.address === 'object'
          ? (row.address as Record<string, unknown>)
          : {}
      const parsed = parseOrderItems(row.items)
      const status = mapStagesToOrderStatus(
        row.restaurant_stage,
        row.courier_stage,
        row.shipday_status
      )
      const totalDollars = Number(row.total ?? 0) / 100
      const tipDollars = Number(row.tip ?? 0) / 100
      const formattedDropoff = formatAddressJson(row.address)
      const trackingUrl =
        (row.tracking_url ? String(row.tracking_url) : '') ||
        (row.tracking_link ? String(row.tracking_link) : '') ||
        (addrObj.tracking_link as string) ||
        undefined
      const courierName =
        (row.courier_name ? String(row.courier_name) : '') ||
        (row.shipday_driver_name ? String(row.shipday_driver_name) : '') ||
        (addrObj.courier_name as string) ||
        null
      const courierPhone =
        (row.courier_phone ? String(row.courier_phone) : '') ||
        (row.shipday_driver_phone ? String(row.shipday_driver_phone) : '') ||
        null

      return {
        id: String(row.id),
        orderNumber: String(row.id).toUpperCase().startsWith('GC-')
          ? String(row.id)
          : `#${String(row.id).slice(0, 8).toUpperCase()}`,
        customerId: row.client_id ? String(row.client_id) : undefined,
        customerName:
          (addrObj.name as string) ||
          (row.email ? String(row.email).split('@')[0] : '') ||
          (row.client_id ? `Client ${String(row.client_id).slice(0, 6)}` : 'Customer'),
        customerPhone: (addrObj.phone as string) || (row.email as string) || '—',
        customerEmail:
          (row.email ? String(row.email) : '') ||
          (addrObj.email as string) ||
          undefined,
        partnerId: parsed.partnerId,
        partnerName: parsed.partnerName,
        pickupAddress: 'Denver Partner Kitchen',
        dropoffAddress: formattedDropoff,
        zone: inferDenverZone(
          formattedDropoff,
          (addrObj.neighborhood as string) || (addrObj.city as string) || 'Denver'
        ),
        courierId: (addrObj.courier_id as string) ?? null,
        courierName,
        courierPhone,
        vehicleTier: (addrObj.vehicle_tier as Order['vehicleTier']) || undefined,
        itemsSummary: parsed.summary,
        orderTotal: totalDollars,
        deliveryFee: 0,
        tipAmount: tipDollars,
        isGrandTotal: true,
        etaMinutes: status === 'Delivered' || status === 'Cancelled' ? 0 : 25,
        status,
        sourceOrigin: row.shipday_order_id ? 'Synced' : 'App Only',
        shipdayOrderId:
          (row.shipday_order_id ? String(row.shipday_order_id) : '') ||
          (addrObj.shipday_order_id as string) ||
          undefined,
        trackingLink: trackingUrl,
        paymentMethod: row.payment_method ? String(row.payment_method) : 'Card',
        deliveryInstruction:
          (addrObj.instructions as string) ||
          (addrObj.delivery_instruction as string) ||
          undefined,
        restaurantStage: row.restaurant_stage ? String(row.restaurant_stage) : 'new',
        courierStage: row.courier_stage ? String(row.courier_stage) : 'offered',
        expectedDeliveryTime:
          (row.expected_delivery_time as string) ||
          (addrObj.expected_delivery_time as string) ||
          undefined,
        placedAtMs: Number(row.created_at) || Date.now(),
        placedAt: formatEpochMs(row.created_at),
        updatedAt: formatEpochMs(row.created_at),
      }
    })
  },

  async createOrder(order: Order): Promise<void> {
    if (!supabase) return
    const stages = mapOrderStatusToStages(order.status)
    const totalCents = Math.round(getOrderGrandTotal(order) * 100)
    const tipCents = Math.round(order.tipAmount * 100)
    const structuredItems =
      order.orderItems && order.orderItems.length > 0
        ? order.orderItems.map((it) => ({
            name: it.name,
            qty: it.qty,
            price: Math.round(it.price * 100),
            restaurantId: order.partnerId ?? 'ghost',
            restaurantName: order.partnerName,
          }))
        : [
            {
              name: order.itemsSummary,
              qty: 1,
              price: Math.round(order.orderTotal * 100),
              restaurantId: order.partnerId ?? 'ghost',
              restaurantName: order.partnerName,
            },
          ]

    const resolvedEmail =
      order.customerEmail?.trim() ||
      (order.customerPhone.includes('@') ? order.customerPhone.trim() : '')

    const { error } = await supabase.from('orders').insert({
      id: order.orderNumber,
      client_id: order.customerId ?? `admin-${Date.now()}`,
      items: structuredItems,
      total: totalCents,
      tip: tipCents,
      address: {
        street: order.dropoffAddress,
        city: order.zone,
        name: order.customerName,
        phone: order.customerPhone,
        email: resolvedEmail || null,
        instructions: order.deliveryInstruction ?? '',
        courier_id: order.courierId ?? null,
        courier_name: order.courierName ?? null,
        shipday_order_id: order.shipdayOrderId ?? null,
        tracking_link: order.trackingLink ?? null,
        expected_delivery_time: order.expectedDeliveryTime ?? null,
      },
      email: resolvedEmail || null,
      payment_method: order.paymentMethod || 'Card',
      restaurant_stage: stages.restaurant_stage,
      courier_stage: stages.courier_stage,
      courier_name: order.courierName ?? null,
      shipday_driver_name: order.courierName ?? null,
      tracking_url: order.trackingLink ?? null,
      tracking_link: order.trackingLink ?? null,
      created_at: Date.now(),
    })
    if (error) throw error
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    existingAddress?: string,
    courierId?: string | null,
    courierName?: string | null,
    courierPhone?: string | null
  ): Promise<void> {
    if (!supabase) return
    const stages = mapOrderStatusToStages(status)
    const payload: Record<string, unknown> = {
      restaurant_stage: stages.restaurant_stage,
      courier_stage: stages.courier_stage,
    }
    if (courierId !== undefined || courierName !== undefined) {
      payload.courier_name = courierName ?? null
      payload.shipday_driver_name = courierName ?? null
      if (courierPhone !== undefined) {
        payload.courier_phone = courierPhone ?? null
        payload.shipday_driver_phone = courierPhone ?? null
      }
      const { data: current } = await supabase
        .from('orders')
        .select('address')
        .eq('id', orderId)
        .single()
      const currentAddr =
        current?.address && typeof current.address === 'object'
          ? (current.address as Record<string, unknown>)
          : {}
      payload.address = {
        ...currentAddr,
        street: (currentAddr.street as string) ?? existingAddress ?? 'Denver, CO',
        courier_id: courierId ?? null,
        courier_name: courierName ?? null,
      }
    }
    const { error } = await supabase.from('orders').update(payload).eq('id', orderId)
    if (error) throw error
  },

  async updateOrder(order: Order): Promise<void> {
    if (!supabase) return
    const stages = mapOrderStatusToStages(order.status)
    const totalCents = Math.round(getOrderGrandTotal(order) * 100)
    const tipCents = Math.round(order.tipAmount * 100)
    const { data: current } = await supabase
      .from('orders')
      .select('address')
      .eq('id', order.id)
      .single()
    const currentAddr =
      current?.address && typeof current.address === 'object'
        ? (current.address as Record<string, unknown>)
        : {}

    const { error } = await supabase
      .from('orders')
      .update({
        items: [
          {
            name: order.itemsSummary,
            quantity: 1,
            amount: Math.round(order.orderTotal * 100),
            restaurant: order.partnerName,
          },
        ],
        total: totalCents,
        tip: tipCents,
        address: {
          ...currentAddr,
          street: order.dropoffAddress,
          city: order.zone,
          name: order.customerName,
          phone: order.customerPhone,
          instructions: order.deliveryInstruction ?? '',
          courier_id: order.courierId ?? null,
          courier_name: order.courierName ?? null,
          shipday_order_id: order.shipdayOrderId ?? null,
          tracking_link: order.trackingLink ?? null,
          expected_delivery_time: order.expectedDeliveryTime ?? null,
        },
        email: order.customerPhone.includes('@') ? order.customerPhone : null,
        payment_method: order.paymentMethod || 'Card',
        restaurant_stage: stages.restaurant_stage,
        courier_stage: stages.courier_stage,
      })
      .eq('id', order.id)
    if (error) throw error
  },

  async deleteOrder(orderId: string): Promise<void> {
    if (!supabase) return
    const { error } = await supabase.from('orders').delete().eq('id', orderId)
    if (error) throw error
  },

  async fetchRestaurants(liveOrders: Order[] = []): Promise<Partner[]> {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .order('name', { ascending: true })
    if (error) throw error
    if (!data) return []

    return data.map((row) => {
      const matchingOrders = liveOrders.filter(
        (o) =>
          o.partnerId === row.id ||
          o.partnerName.toLowerCase() === String(row.name).toLowerCase()
      )
      const volume = matchingOrders.reduce((sum, o) => sum + o.orderTotal, 0)

      return {
        id: String(row.id),
        name: String(row.name),
        category: String(row.cuisine ?? 'Restaurant'),
        address: String(row.description ?? row.hours ?? 'Denver, CO'),
        zone: String(row.minutes ? `${row.minutes} min ETA` : 'Denver'),
        contactName: String(row.hours ?? 'Daily'),
        phone: `${row.opens ?? 9}:00 – ${row.closes ?? 21}:00`,
        email: `${String(row.id)}@ghostcouriers.com`,
        commissionRate: 16,
        ordersCount: matchingOrders.length,
        monthlyVolume: Math.round(volume),
        status: row.is_online ? 'Active' : 'Paused',
      }
    })
  },

  async createRestaurant(partner: Partner): Promise<void> {
    if (!supabase) return
    const slug = partner.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    const { error } = await supabase.from('restaurants').insert({
      id: slug || `rest-${Date.now()}`,
      name: partner.name,
      cuisine: partner.category || 'Local',
      description: partner.address || 'Local Denver partner restaurant',
      image: 'burger',
      minutes: '25–40',
      hours: 'Daily 9 AM–10 PM',
      days: [0, 1, 2, 3, 4, 5, 6],
      opens: 9,
      closes: 22,
      is_online: partner.status === 'Active',
    })
    if (error) throw error
  },

  async toggleRestaurantOnline(id: string, isOnline: boolean): Promise<void> {
    if (!supabase) return
    const { error } = await supabase
      .from('restaurants')
      .update({ is_online: isOnline })
      .eq('id', id)
    if (error) throw error
  },

  async updateRestaurant(partner: Partner): Promise<void> {
    if (!supabase) return
    const { error } = await supabase
      .from('restaurants')
      .update({
        name: partner.name,
        cuisine: partner.category,
        description: partner.address,
        hours: partner.contactName || 'Daily 9 AM–10 PM',
        is_online: partner.status === 'Active',
      })
      .eq('id', partner.id)
    if (error) throw error
  },

  async deleteRestaurant(id: string): Promise<void> {
    if (!supabase) return
    const { error } = await supabase.from('restaurants').delete().eq('id', id)
    if (error) throw error
  },

  async createMenuItem(item: Omit<MenuItem, 'id' | 'available'>): Promise<MenuItem> {
    if (!supabase) throw new Error('Database connection is unavailable')
    const { data, error } = await supabase
      .from('menu_items')
      .insert({
        restaurant_id: item.restaurantId,
        name: item.name,
        price: Math.round(item.price * 100),
        category: item.category,
        available: true,
      })
      .select('id')
      .single()
    if (error) throw new Error(error.message)
    return { ...item, id: String(data.id), available: true }
  },

  async fetchMenuItems(): Promise<MenuItem[]> {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .eq('available', true)
      .order('name', { ascending: true })
    if (error || !data) return []
    return data.map((row) => ({
      id: String(row.id),
      restaurantId: String(row.restaurant_id),
      name: String(row.name),
      price: Number(row.price ?? 0) / 100,
      category: String(row.category ?? 'Mains'),
      available: Boolean(row.available ?? true),
    }))
  },

  async fetchCustomers(liveOrders: Order[] = []): Promise<Customer[]> {
    if (!supabase) return []
    const { data, error } = await supabase
      .from('customer_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
    if (error) throw error

    const sessions = data ?? []
    const seenIds = new Set<string>()
    const result: Customer[] = []

    for (const row of sessions) {
      const clientId = String(row.client_id)
      seenIds.add(clientId)
      const addrObj =
        row.address && typeof row.address === 'object'
          ? (row.address as Record<string, unknown>)
          : {}
      const matchingOrders = liveOrders.filter((o) => o.customerId === clientId)
      const totalSpend = matchingOrders.reduce(
        (sum, o) => sum + o.orderTotal + o.deliveryFee + o.tipAmount,
        0
      )

      result.push({
        id: clientId,
        fullName:
          (addrObj.name as string) ||
          (addrObj.label as string) ||
          matchingOrders[0]?.customerName ||
          `Customer ${clientId.slice(0, 8)}`,
        email:
          matchingOrders[0]?.customerPhone.includes('@')
            ? matchingOrders[0].customerPhone
            : `${clientId.slice(0, 10)}@client.ghost`,
        phone: (addrObj.phone as string) || '—',
        defaultAddress: formatAddressJson(row.address),
        zone: (addrObj.neighborhood as string) || (addrObj.city as string) || 'Denver',
        totalOrders: matchingOrders.length,
        totalSpend,
        status: matchingOrders.length >= 5 ? 'VIP' : 'Active',
      })
    }

    // Also surface unique customers found in `orders` whose client_id isn't in `customer_sessions`
    for (const ord of liveOrders) {
      const cid = ord.customerId || ord.customerName
      if (!cid || seenIds.has(cid)) continue
      seenIds.add(cid)
      const clientOrders = liveOrders.filter(
        (o) => (o.customerId || o.customerName) === cid
      )
      const spend = clientOrders.reduce(
        (sum, o) => sum + o.orderTotal + o.deliveryFee + o.tipAmount,
        0
      )
      result.push({
        id: cid,
        fullName: ord.customerName,
        email: ord.customerPhone.includes('@') ? ord.customerPhone : '—',
        phone: ord.customerPhone.includes('@') ? '—' : ord.customerPhone,
        defaultAddress: ord.dropoffAddress,
        zone: ord.zone,
        totalOrders: clientOrders.length,
        totalSpend: spend,
        status: clientOrders.length >= 5 ? 'VIP' : 'Active',
      })
    }

    return result
  },

  async createCustomer(customer: Customer): Promise<void> {
    if (!supabase) return
    const clientId = customer.id || `cust-${Date.now()}`
    const { error } = await supabase.from('customer_sessions').insert({
      client_id: clientId,
      address: {
        name: customer.fullName,
        phone: customer.phone,
        street: customer.defaultAddress,
        city: customer.zone,
      },
      saved_addresses: [
        {
          label: 'Primary',
          street: customer.defaultAddress,
          city: customer.zone,
        },
      ],
      favorites: [],
      hidden_restaurants: [],
      cart: [],
      onboarded: true,
      notifications: true,
    })
    if (error) throw error
  },

  async updateCustomer(customer: Customer): Promise<void> {
    if (!supabase) return
    const { error } = await supabase
      .from('customer_sessions')
      .update({
        address: {
          name: customer.fullName,
          phone: customer.phone,
          street: customer.defaultAddress,
          city: customer.zone,
        },
      })
      .eq('client_id', customer.id)
    if (error) throw error
  },

  async deleteCustomer(clientId: string): Promise<void> {
    if (!supabase) return
    const { error } = await supabase
      .from('customer_sessions')
      .delete()
      .eq('client_id', clientId)
    if (error) throw error
  },

  async fetchCouriers(): Promise<Courier[] | null> {
    if (!supabase) return null
    const { data, error } = await supabase
      .from('courier_profiles')
      .select('*')
      .order('name')
    if (error || !data || data.length === 0) return null
    return data.map((row) => ({
      id: String(row.id),
      fullName: String(row.name),
      email: `${String(row.id)}@ghostcouriers.com`,
      phone: String(row.phone ?? '—'),
      vehicleType: String(row.vehicle ?? '').toLowerCase().includes('cargo')
        ? 'Cargo Bike'
        : String(row.vehicle ?? '').toLowerCase().includes('car')
        ? 'Car'
        : String(row.vehicle ?? '').toLowerCase().includes('scooter')
        ? 'Scooter'
        : 'E-Bike',
      assignedZone: 'Denver Central',
      shift: 'ALL',
      rating: 4.95,
      completedDeliveries: 0,
      activeOrders: 0,
      status: row.is_online ? 'Active' : 'Offline',
    }))
  },

  async upsertCourier(courier: Courier): Promise<void> {
    if (!supabase) return
    const { error } = await supabase.from('courier_profiles').upsert({
      id: courier.id,
      name: courier.fullName,
      phone: courier.phone,
      vehicle: courier.vehicleType,
      plate: 'DENVER',
      verified: true,
      is_online: courier.status === 'Active' || courier.status === 'On Delivery',
    })
    if (error) throw error
  },

  async deleteCourier(courierId: string): Promise<void> {
    if (!supabase) return
    const { error } = await supabase
      .from('courier_profiles')
      .delete()
      .eq('id', courierId)
    if (error) throw error
  },

  async upsertZone(_zone: ZoneRate): Promise<void> {},
  async upsertFleetItem(_item: FleetGearItem): Promise<void> {},
  async upsertPayout(payout: PayoutRecord): Promise<void> {
    if (!supabase) return
    await supabase.from('payout_records').upsert({
      id: payout.id,
      role: payout.recipientType.toLowerCase(),
      amount: Math.round(payout.netPayout * 100),
      method: 'ACH',
      status: payout.status,
      created_at: Date.now(),
    })
  },
  async upsertClaim(_claim: ClaimRecord): Promise<void> {},
  async upsertReferral(_ref: ReferralCampaign): Promise<void> {},
  async upsertFaq(_faq: FaqItem): Promise<void> {},
  async upsertTicket(_ticket: SupportTicket): Promise<void> {},
  async insertAuditLog(_log: AuditLogEntry): Promise<void> {},
  async saveSettings(_settings: AppSettings): Promise<void> {},
}
