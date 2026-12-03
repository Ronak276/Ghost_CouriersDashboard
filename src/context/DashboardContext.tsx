import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CLAIMS,
  INITIAL_COURIERS,
  INITIAL_FAQS,
  INITIAL_FLEET,
  INITIAL_PAYOUTS,
  INITIAL_REFERRALS,
  INITIAL_SETTINGS,
  INITIAL_TICKETS,
  INITIAL_ZONES,
} from '@/data/mockData'
import {
  loadCachedShipdayCarriers,
  loadCachedShipdayOrders,
  mergeShipdayOrderLists,
  mergeUnifiedOrders,
  saveCachedShipdayCarriers,
  saveCachedShipdayOrders,
} from '@/lib/orderHelpers'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { shipdayService } from '@/services/shipdayService'
import { supabaseService } from '@/services/supabaseService'
import type {
  AppSettings,
  AuditLogEntry,
  ClaimRecord,
  Courier,
  CourierStatus,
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

interface DashboardContextValue {
  supabaseConnected: boolean
  loadingDb: boolean
  refreshFromDb: () => Promise<void>
  orders: Order[]
  shipdayOrders: Order[]
  couriers: Courier[]
  partners: Partner[]
  menuItems: MenuItem[]
  addMenuItem: (item: Omit<MenuItem, 'id' | 'available'>) => Promise<void>
  customers: Customer[]
  zones: ZoneRate[]
  fleet: FleetGearItem[]
  payouts: PayoutRecord[]
  claims: ClaimRecord[]
  referrals: ReferralCampaign[]
  faqs: FaqItem[]
  tickets: SupportTicket[]
  auditLogs: AuditLogEntry[]
  settings: AppSettings

  // Order actions
  addOrder: (
    order: Omit<Order, 'id' | 'orderNumber' | 'placedAt' | 'updatedAt'>,
    options?: { pushToShipday?: boolean }
  ) => void
  updateOrder: (order: Order) => void
  deleteOrder: (orderId: string) => void
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  assignCourierToOrder: (orderId: string, courierId: string) => void
  pushOrderToShipday: (orderId: string) => Promise<void>
  bulkUpdateOrderStatus: (orderIds: string[], status: OrderStatus) => void

  // Courier actions
  addCourier: (courier: Omit<Courier, 'id' | 'rating' | 'completedDeliveries' | 'activeOrders'>) => void
  updateCourier: (courier: Courier) => void
  deleteCourier: (courierId: string) => void
  updateCourierStatus: (courierId: string, status: CourierStatus) => void

  // Partner (Restaurant) actions
  addPartner: (partner: Omit<Partner, 'id' | 'ordersCount' | 'monthlyVolume'>) => void
  updatePartner: (partner: Partner) => void
  deletePartner: (partnerId: string) => void
  togglePartnerStatus: (partnerId: string) => void

  // Customer actions
  addCustomer: (customer: Omit<Customer, 'id' | 'totalOrders' | 'totalSpend'>) => void
  updateCustomer: (customer: Customer) => void
  deleteCustomer: (customerId: string) => void

  // Zone actions
  updateZoneRate: (zone: ZoneRate) => void
  addZone: (zone: Omit<ZoneRate, 'id'>) => void

  // Fleet actions
  addFleetItem: (item: Omit<FleetGearItem, 'id'>) => void
  updateFleetStatus: (itemId: string, status: FleetGearItem['status']) => void

  // Payout actions
  processPayout: (payoutId: string) => void

  // Claim actions
  updateClaimStatus: (claimId: string, status: ClaimRecord['status']) => void
  addClaim: (claim: Omit<ClaimRecord, 'id' | 'claimNumber' | 'reportedAt'>) => void

  // Referral actions
  addReferral: (ref: Omit<ReferralCampaign, 'id' | 'usesCount'>) => void
  toggleReferralStatus: (refId: string) => void

  // FAQ actions
  addFaq: (faq: Omit<FaqItem, 'id' | 'updatedAt'>) => void
  toggleFaqPublished: (faqId: string) => void

  // Support actions
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void
  addTicket: (ticket: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt'>) => void

  // Settings
  saveSettings: (next: AppSettings) => void
}

const globalRef = globalThis as unknown as {
  __ghostDashboardContext?: React.Context<DashboardContextValue | null>
}
const DashboardContext =
  globalRef.__ghostDashboardContext ??
  (globalRef.__ghostDashboardContext = createContext<DashboardContextValue | null>(null))

function nowStamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  // Orders, Restaurants (Partners), and Customers are fetched strictly from Supabase DB (zero hardcoded mock rows)
  const [loadingDb, setLoadingDb] = useState<boolean>(isSupabaseConfigured)
  const [orders, setOrders] = useState<Order[]>([])
  const [shipdayOrders, setShipdayOrders] = useState<Order[]>([])
  const [partners, setPartners] = useState<Partner[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])

  const [couriers, setCouriers] = useState<Courier[]>(INITIAL_COURIERS)
  const [zones, setZones] = useState<ZoneRate[]>(INITIAL_ZONES)
  const [fleet, setFleet] = useState<FleetGearItem[]>(INITIAL_FLEET)
  const [payouts, setPayouts] = useState<PayoutRecord[]>(INITIAL_PAYOUTS)
  const [claims, setClaims] = useState<ClaimRecord[]>(INITIAL_CLAIMS)
  const [referrals, setReferrals] = useState<ReferralCampaign[]>(INITIAL_REFERRALS)
  const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS)
  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_TICKETS)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS)
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS)

  const refreshFromDb = useCallback(async () => {
    if (!isSupabaseConfigured) return
    setLoadingDb(true)
    const cachedSdOrders = loadCachedShipdayOrders()
    const cachedSdCarriers = loadCachedShipdayCarriers()

    try {
      const liveOrders = await supabaseService.fetchOrders()
      const [liveRestaurants, liveMenuItems, liveCustomers, liveCouriers] =
        await Promise.all([
          supabaseService.fetchRestaurants(liveOrders),
          supabaseService.fetchMenuItems(),
          supabaseService.fetchCustomers(liveOrders),
          supabaseService.fetchCouriers(),
        ])
      setPartners(liveRestaurants)
      setMenuItems(liveMenuItems)
      setCustomers(liveCustomers)

      // Hydrate immediately with cached Shipday orders so rate-limits never drop history back down
      let effectiveSdOrders = cachedSdOrders
      let unifiedOrders: Order[] = mergeUnifiedOrders(liveOrders, effectiveSdOrders)
      setOrders(unifiedOrders)

      try {
        const freshSdOrders = await shipdayService.fetchLiveOrders()
        effectiveSdOrders = mergeShipdayOrderLists(cachedSdOrders, freshSdOrders)
        if (effectiveSdOrders.length > 0) {
          saveCachedShipdayOrders(effectiveSdOrders)
        }
        setShipdayOrders(effectiveSdOrders)
        unifiedOrders = mergeUnifiedOrders(liveOrders, effectiveSdOrders)
      } catch (sdOrderErr) {
        if (cachedSdOrders.length === 0) {
          const msg = sdOrderErr instanceof Error ? sdOrderErr.message : 'Shipday orders sync skipped'
          toast.warning('Could not sync Shipday orders', { description: msg })
        }
      }
      setOrders(unifiedOrders)

      try {
        const sdCarriers = await shipdayService.fetchCarriers(unifiedOrders)
        if (sdCarriers.length > 0) {
          saveCachedShipdayCarriers(sdCarriers)
          setCouriers(sdCarriers)
        } else if (cachedSdCarriers.length > 0) {
          setCouriers(cachedSdCarriers)
        } else if (liveCouriers && liveCouriers.length > 0) {
          setCouriers(liveCouriers)
        }
      } catch (sdCarrierErr) {
        if (cachedSdCarriers.length > 0) {
          setCouriers(cachedSdCarriers)
        } else if (liveCouriers && liveCouriers.length > 0) {
          setCouriers(liveCouriers)
        } else {
          const msg = sdCarrierErr instanceof Error ? sdCarrierErr.message : 'Shipday carriers sync skipped'
          toast.warning('Could not sync Shipday couriers', { description: msg })
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch from Supabase'
      toast.error('Database fetch error', { description: msg })
    } finally {
      setLoadingDb(false)
    }
  }, [])

  useEffect(() => {
    void refreshFromDb()
  }, [refreshFromDb])

  // Real-time sync when orders, restaurants, or customer_sessions change in Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    const channel = supabase
      .channel('ghost-admin-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        void refreshFromDb()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurants' }, () => {
        void refreshFromDb()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_sessions' }, () => {
        void refreshFromDb()
      })
      .subscribe()

    return () => {
      void supabase?.removeChannel(channel)
    }
  }, [refreshFromDb])

  const recordLog = (action: string, module: string, targetRef: string, details: string) => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}`,
      actor: 'Super Admin',
      action,
      module,
      targetRef,
      details,
      createdAt: nowStamp(),
    }
    setAuditLogs((prev) => [entry, ...prev])
    void supabaseService.insertAuditLog(entry)
  }

  const addOrder: DashboardContextValue['addOrder'] = (input, options) => {
    const maxGcNum = orders.reduce((max, o) => {
      const m = /^GC-(\d+)$/i.exec(o.orderNumber)
      return m ? Math.max(max, Number(m[1])) : max
    }, 4800 + orders.length)
    const nextNum = maxGcNum + 1
    const stamp = nowStamp()
    const newOrder: Order = {
      ...input,
      id: `GC-${nextNum}`,
      orderNumber: `GC-${nextNum}`,
      placedAt: stamp,
      updatedAt: stamp,
    }
    setOrders((prev) => [newOrder, ...prev])
    const shouldPushToShipday = options?.pushToShipday !== false

    void (async () => {
      await supabaseService.createOrder(newOrder)
      recordLog(
        'Created Order',
        'Orders',
        newOrder.orderNumber,
        `Created order for ${newOrder.customerName} (${newOrder.partnerName})`
      )

      if (shouldPushToShipday && !newOrder.shipdayOrderId) {
        try {
          const sdResult = await shipdayService.pushOrderToShipday(newOrder)
          if (sdResult.shipdayOrderId) {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === newOrder.id
                  ? {
                      ...o,
                      shipdayOrderId: sdResult.shipdayOrderId ?? undefined,
                      trackingLink: sdResult.trackingLink ?? o.trackingLink,
                      sourceOrigin: 'Synced',
                      restaurantStage: 'preparing',
                    }
                  : o
              )
            )
            if (newOrder.courierId && newOrder.courierName) {
              await shipdayService.assignCarrierInShipday({
                shipdayOrderId: sdResult.shipdayOrderId,
                carrierId: newOrder.courierId,
                carrierName: newOrder.courierName,
                carrierPhone: newOrder.courierPhone ?? '',
                supabaseOrderId: newOrder.id,
              })
            }
            recordLog(
              'Pushed to Shipday',
              'Orders',
              newOrder.orderNumber,
              `Shipday Order ID #${sdResult.shipdayOrderId}`
            )
            toast.success(
              `Order ${newOrder.orderNumber} created & sent to Shipday (#${sdResult.shipdayOrderId})`,
              {
                description: `${newOrder.partnerName} → ${newOrder.customerName}`,
              }
            )
            return
          }
        } catch (sdErr) {
          toast.warning(`Order ${newOrder.orderNumber} saved in Supabase, Shipday push failed`, {
            description: sdErr instanceof Error ? sdErr.message : undefined,
          })
          return
        }
      }

      toast.success(`Order ${newOrder.orderNumber} saved to database`, {
        description: `${newOrder.partnerName} → ${newOrder.customerName}`,
      })
    })().catch((err) => {
      toast.error('Failed to save order to Supabase', {
        description: err instanceof Error ? err.message : undefined,
      })
    })
  }

  const updateOrder: DashboardContextValue['updateOrder'] = (updated) => {
    const nextOrder: Order = { ...updated, updatedAt: nowStamp() }
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? nextOrder : o)))
    if (updated.id.startsWith('sd-')) {
      toast.info('Shipday POS order updated locally')
      return
    }
    void supabaseService
      .updateOrder(nextOrder)
      .then(() => {
        recordLog('Edited Order', 'Orders', nextOrder.orderNumber, `Updated details for ${nextOrder.customerName}`)
        toast.success(`Order ${nextOrder.orderNumber} updated`)
      })
      .catch((err) => {
        toast.error('Failed to update order in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const deleteOrder: DashboardContextValue['deleteOrder'] = (orderId) => {
    if (orderId.startsWith('sd-')) {
      toast.error('Shipday POS orders cannot be deleted from the admin dashboard')
      return
    }
    const target = orders.find((o) => o.id === orderId)
    setOrders((prev) => prev.filter((o) => o.id !== orderId))
    void supabaseService
      .deleteOrder(orderId)
      .then(() => {
        recordLog('Deleted Order', 'Orders', target?.orderNumber ?? orderId, 'Deleted order record')
        toast.success(`Order ${target?.orderNumber ?? ''} deleted`)
      })
      .catch((err) => {
        toast.error('Failed to delete order in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const updateOrderStatus: DashboardContextValue['updateOrderStatus'] = (orderId, status) => {
    const target = orders.find((o) => o.id === orderId)
    if (!target) return
    if (orderId.startsWith('sd-')) {
      toast.info('Status for Shipday-origin orders syncs directly from Shipday driver updates')
      return
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              etaMinutes: status === 'Delivered' || status === 'Cancelled' ? 0 : o.etaMinutes,
              updatedAt: nowStamp(),
            }
          : o
      )
    )
    void supabaseService
      .updateOrderStatus(orderId, status, target.dropoffAddress)
      .then(() => {
        recordLog('Updated Order Status', 'Orders', target.orderNumber, `Changed status from ${target.status} to ${status}`)
        toast.success(`Order ${target.orderNumber} → ${status}`)
      })
      .catch((err) => {
        toast.error('Failed to update order in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const assignCourierToOrder: DashboardContextValue['assignCourierToOrder'] = (orderId, courierId) => {
    const order = orders.find((o) => o.id === orderId)
    const courier = couriers.find((c) => c.id === courierId)
    if (!order || !courier) return

    const isShipdayOnly = order.id.startsWith('sd-')
    const nextStatus: OrderStatus = order.status === 'Pending' ? 'Assigned' : order.status
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              courierId: courier.id,
              courierName: courier.fullName,
              courierPhone: courier.phone,
              vehicleTier: courier.isShipdaySynced ? undefined : courier.vehicleType,
              vehicleLabel: courier.vehicleLabel,
              status: nextStatus,
              updatedAt: nowStamp(),
            }
          : o
      )
    )
    setCouriers((prev) =>
      prev.map((c) =>
        c.id === courierId
          ? { ...c, activeOrders: c.activeOrders + 1, status: 'On Delivery' }
          : c
      )
    )

    void (async () => {
      if (!isShipdayOnly) {
        await supabaseService.updateOrderStatus(
          orderId,
          nextStatus,
          order.dropoffAddress,
          courier.id,
          courier.fullName,
          courier.phone
        )
      }
      if (order.shipdayOrderId) {
        await shipdayService.assignCarrierInShipday({
          shipdayOrderId: order.shipdayOrderId,
          carrierId: courier.id,
          carrierName: courier.fullName,
          carrierPhone: courier.phone,
          supabaseOrderId: isShipdayOnly ? undefined : order.id,
        })
      }
    })()
      .then(() => {
        recordLog('Dispatched Courier', 'Live Dispatch', order.orderNumber, `Assigned ${courier.fullName} (${courier.vehicleType})`)
        toast.success(`${courier.fullName} assigned to ${order.orderNumber}`)
      })
      .catch((err) => {
        toast.error('Failed to dispatch courier', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const pushOrderToShipday: DashboardContextValue['pushOrderToShipday'] = async (orderId) => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return
    try {
      const sdResult = await shipdayService.pushOrderToShipday(order)
      if (sdResult.shipdayOrderId) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  shipdayOrderId: sdResult.shipdayOrderId ?? undefined,
                  trackingLink: sdResult.trackingLink ?? o.trackingLink,
                  sourceOrigin: 'Synced',
                  restaurantStage: 'preparing',
                }
              : o
          )
        )
        recordLog('Pushed to Shipday', 'Orders', order.orderNumber, `Shipday Order ID #${sdResult.shipdayOrderId}`)
        toast.success(`Order ${order.orderNumber} pushed to Shipday (#${sdResult.shipdayOrderId})`)
      }
    } catch (err) {
      toast.error('Could not push to Shipday', {
        description:
          err instanceof Error
            ? err.message
            : 'Deploy Supabase Edge Function shipday-admin-sync and set SHIPDAY_API_KEY secret.',
      })
    }
  }

  const bulkUpdateOrderStatus: DashboardContextValue['bulkUpdateOrderStatus'] = (orderIds, status) => {
    const dbIds = orderIds.filter((id) => !id.startsWith('sd-'))
    if (dbIds.length === 0) {
      toast.info('Bulk Supabase status updates only apply to App / Synced orders')
      return
    }
    setOrders((prev) =>
      prev.map((o) =>
        dbIds.includes(o.id)
          ? {
              ...o,
              status,
              etaMinutes: status === 'Delivered' || status === 'Cancelled' ? 0 : o.etaMinutes,
              updatedAt: nowStamp(),
            }
          : o
      )
    )
    void Promise.all(
      dbIds.map((id) => supabaseService.updateOrderStatus(id, status))
    ).then(() => {
      recordLog('Bulk Status Update', 'Orders', `${dbIds.length} orders`, `Updated selected orders to ${status}`)
      toast.success(`${dbIds.length} orders updated to ${status}`)
    })
  }

  const addCourier: DashboardContextValue['addCourier'] = (input) => {
    const newCourier: Courier = {
      ...input,
      id: `cr-${Date.now()}`,
      rating: 5.0,
      completedDeliveries: 0,
      activeOrders: 0,
    }
    setCouriers((prev) => [newCourier, ...prev])
    void supabaseService.upsertCourier(newCourier)
    recordLog('Added Courier', 'Couriers', newCourier.fullName, `Onboarded ${newCourier.vehicleType} rider`)
    toast.success(`Courier ${newCourier.fullName} added`)
  }

  const updateCourier: DashboardContextValue['updateCourier'] = (updated) => {
    setCouriers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    void supabaseService
      .upsertCourier(updated)
      .then(() => {
        recordLog('Edited Courier', 'Couriers', updated.fullName, `Updated ${updated.vehicleType} profile`)
        toast.success(`Courier ${updated.fullName} updated`)
      })
      .catch((err) => {
        toast.error('Failed to update courier in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const deleteCourier: DashboardContextValue['deleteCourier'] = (courierId) => {
    const target = couriers.find((c) => c.id === courierId)
    setCouriers((prev) => prev.filter((c) => c.id !== courierId))
    void supabaseService
      .deleteCourier(courierId)
      .then(() => {
        recordLog('Deleted Courier', 'Couriers', target?.fullName ?? courierId, 'Removed courier profile')
        toast.success(`Courier ${target?.fullName ?? ''} deleted`)
      })
      .catch((err) => {
        toast.error('Failed to delete courier in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const updateCourierStatus: DashboardContextValue['updateCourierStatus'] = (courierId, status) => {
    const target = couriers.find((c) => c.id === courierId)
    if (!target) return
    const updated = { ...target, status }
    setCouriers((prev) => prev.map((c) => (c.id === courierId ? updated : c)))
    void supabaseService.upsertCourier(updated)
    recordLog('Updated Courier Status', 'Couriers', target.fullName, `Status changed to ${status}`)
    toast.success(`${target.fullName} marked as ${status}`)
  }

  const addMenuItem: DashboardContextValue['addMenuItem'] = async (input) => {
    const item = await supabaseService.createMenuItem(input)
    setMenuItems((previous) => [...previous.filter(({ id }) => id !== item.id), item])
  }

  const addPartner: DashboardContextValue['addPartner'] = (input) => {
    const newPartner: Partner = {
      ...input,
      id: `pt-${Date.now()}`,
      ordersCount: 0,
      monthlyVolume: 0,
    }
    setPartners((prev) => [newPartner, ...prev])
    void supabaseService
      .createRestaurant(newPartner)
      .then(() => {
        recordLog('Added Partner', 'Partners', newPartner.name, `Added ${newPartner.category} restaurant`)
        toast.success(`Restaurant ${newPartner.name} saved to Supabase`)
        void refreshFromDb()
      })
      .catch((err) => {
        toast.error('Failed to add restaurant to Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const updatePartner: DashboardContextValue['updatePartner'] = (updated) => {
    setPartners((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    void supabaseService
      .updateRestaurant(updated)
      .then(() => {
        recordLog('Edited Restaurant', 'Partners', updated.name, `Updated ${updated.category}`)
        toast.success(`Restaurant ${updated.name} updated`)
      })
      .catch((err) => {
        toast.error('Failed to update restaurant in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const deletePartner: DashboardContextValue['deletePartner'] = (partnerId) => {
    const target = partners.find((p) => p.id === partnerId)
    setPartners((prev) => prev.filter((p) => p.id !== partnerId))
    void supabaseService
      .deleteRestaurant(partnerId)
      .then(() => {
        recordLog('Deleted Restaurant', 'Partners', target?.name ?? partnerId, 'Removed restaurant partner')
        toast.success(`Restaurant ${target?.name ?? ''} deleted`)
      })
      .catch((err) => {
        toast.error('Failed to delete restaurant in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const togglePartnerStatus: DashboardContextValue['togglePartnerStatus'] = (partnerId) => {
    const target = partners.find((p) => p.id === partnerId)
    if (!target) return
    const isOnline = target.status !== 'Active'
    const nextStatus: Partner['status'] = isOnline ? 'Active' : 'Paused'
    setPartners((prev) =>
      prev.map((p) => (p.id === partnerId ? { ...p, status: nextStatus } : p))
    )
    void supabaseService
      .toggleRestaurantOnline(partnerId, isOnline)
      .then(() => {
        recordLog('Toggled Partner', 'Partners', target.name, `Set restaurant online=${String(isOnline)}`)
        toast.success(`${target.name} is now ${nextStatus}`)
      })
      .catch((err) => {
        toast.error('Failed to update restaurant status', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const addCustomer: DashboardContextValue['addCustomer'] = (input) => {
    const newCustomer: Customer = {
      ...input,
      id: `cust-${Date.now()}`,
      totalOrders: 0,
      totalSpend: 0,
    }
    setCustomers((prev) => [newCustomer, ...prev])
    void supabaseService
      .createCustomer(newCustomer)
      .then(() => {
        recordLog('Added Customer', 'Customers', newCustomer.fullName, `Added customer in ${newCustomer.zone}`)
        toast.success(`Customer ${newCustomer.fullName} saved to Supabase`)
        void refreshFromDb()
      })
      .catch((err) => {
        toast.error('Failed to save customer to Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const updateCustomer: DashboardContextValue['updateCustomer'] = (updated) => {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    void supabaseService
      .updateCustomer(updated)
      .then(() => {
        recordLog('Edited Customer', 'Customers', updated.fullName, `Updated address & contact`)
        toast.success(`Customer ${updated.fullName} updated`)
      })
      .catch((err) => {
        toast.error('Failed to update customer in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const deleteCustomer: DashboardContextValue['deleteCustomer'] = (customerId) => {
    const target = customers.find((c) => c.id === customerId)
    setCustomers((prev) => prev.filter((c) => c.id !== customerId))
    void supabaseService
      .deleteCustomer(customerId)
      .then(() => {
        recordLog('Deleted Customer', 'Customers', target?.fullName ?? customerId, 'Removed customer record')
        toast.success(`Customer ${target?.fullName ?? ''} deleted`)
      })
      .catch((err) => {
        toast.error('Failed to delete customer in Supabase', {
          description: err instanceof Error ? err.message : undefined,
        })
      })
  }

  const updateZoneRate: DashboardContextValue['updateZoneRate'] = (zone) => {
    setZones((prev) => prev.map((z) => (z.id === zone.id ? zone : z)))
    void supabaseService.upsertZone(zone)
    toast.success(`Zone ${zone.name} updated`)
  }

  const addZone: DashboardContextValue['addZone'] = (input) => {
    const newZone: ZoneRate = { ...input, id: `zn-${Date.now()}` }
    setZones((prev) => [newZone, ...prev])
    void supabaseService.upsertZone(newZone)
    toast.success(`Zone ${newZone.name} created`)
  }

  const addFleetItem: DashboardContextValue['addFleetItem'] = (input) => {
    const newItem: FleetGearItem = { ...input, id: `fl-${Date.now()}` }
    setFleet((prev) => [newItem, ...prev])
    void supabaseService.upsertFleetItem(newItem)
    toast.success(`Asset ${newItem.assetTag} registered`)
  }

  const updateFleetStatus: DashboardContextValue['updateFleetStatus'] = (itemId, status) => {
    const target = fleet.find((f) => f.id === itemId)
    if (!target) return
    const updated = { ...target, status }
    setFleet((prev) => prev.map((f) => (f.id === itemId ? updated : f)))
    void supabaseService.upsertFleetItem(updated)
    toast.success(`${target.assetTag} marked as ${status}`)
  }

  const processPayout: DashboardContextValue['processPayout'] = (payoutId) => {
    const target = payouts.find((p) => p.id === payoutId)
    if (!target) return
    const updated: PayoutRecord = {
      ...target,
      status: 'Paid',
      paidAt: nowStamp().slice(0, 10),
    }
    setPayouts((prev) => prev.map((p) => (p.id === payoutId ? updated : p)))
    void supabaseService.upsertPayout(updated)
    toast.success(`Payout ${target.referenceCode} settled`)
  }

  const updateClaimStatus: DashboardContextValue['updateClaimStatus'] = (claimId, status) => {
    const target = claims.find((c) => c.id === claimId)
    if (!target) return
    setClaims((prev) => prev.map((c) => (c.id === claimId ? { ...c, status } : c)))
    toast.success(`Claim ${target.claimNumber} → ${status}`)
  }

  const addClaim: DashboardContextValue['addClaim'] = (input) => {
    const newClaim: ClaimRecord = {
      ...input,
      id: `cl-${Date.now()}`,
      claimNumber: `CLM-${905 + claims.length}`,
      reportedAt: nowStamp(),
    }
    setClaims((prev) => [newClaim, ...prev])
    toast.success(`Claim ${newClaim.claimNumber} logged`)
  }

  const addReferral: DashboardContextValue['addReferral'] = (input) => {
    const newRef: ReferralCampaign = { ...input, id: `rf-${Date.now()}`, usesCount: 0 }
    setReferrals((prev) => [newRef, ...prev])
    toast.success(`Promo ${newRef.code} created`)
  }

  const toggleReferralStatus: DashboardContextValue['toggleReferralStatus'] = (refId) => {
    const target = referrals.find((r) => r.id === refId)
    if (!target) return
    const nextStatus: ReferralCampaign['status'] = target.status === 'Active' ? 'Paused' : 'Active'
    setReferrals((prev) =>
      prev.map((r) => (r.id === refId ? { ...r, status: nextStatus } : r))
    )
    toast.success(`${target.code} is now ${nextStatus}`)
  }

  const addFaq: DashboardContextValue['addFaq'] = (input) => {
    const newFaq: FaqItem = {
      ...input,
      id: `fq-${Date.now()}`,
      updatedAt: nowStamp().slice(0, 10),
    }
    setFaqs((prev) => [newFaq, ...prev])
    toast.success('FAQ entry published')
  }

  const toggleFaqPublished: DashboardContextValue['toggleFaqPublished'] = (faqId) => {
    const target = faqs.find((f) => f.id === faqId)
    if (!target) return
    const nextPub = !target.published
    setFaqs((prev) =>
      prev.map((f) => (f.id === faqId ? { ...f, published: nextPub } : f))
    )
    toast.success(nextPub ? 'FAQ published' : 'FAQ unpublished')
  }

  const updateTicketStatus: DashboardContextValue['updateTicketStatus'] = (ticketId, status) => {
    const target = tickets.find((t) => t.id === ticketId)
    if (!target) return
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)))
    toast.success(`Ticket ${target.ticketNumber} → ${status}`)
  }

  const addTicket: DashboardContextValue['addTicket'] = (input) => {
    const newTicket: SupportTicket = {
      ...input,
      id: `tk-${Date.now()}`,
      ticketNumber: `TKT-${3113 + tickets.length}`,
      createdAt: nowStamp(),
    }
    setTickets((prev) => [newTicket, ...prev])
    toast.success(`Ticket ${newTicket.ticketNumber} opened`)
  }

  const saveSettings: DashboardContextValue['saveSettings'] = (next) => {
    setSettings(next)
    toast.success('Operational settings saved')
  }

  return (
    <DashboardContext.Provider
      value={{
        supabaseConnected: isSupabaseConfigured,
        loadingDb,
        refreshFromDb,
        orders,
        shipdayOrders,
        couriers,
        partners,
        menuItems,
        addMenuItem,
        customers,
        zones,
        fleet,
        payouts,
        claims,
        referrals,
        faqs,
        tickets,
        auditLogs,
        settings,
        addOrder,
        updateOrder,
        deleteOrder,
        updateOrderStatus,
        assignCourierToOrder,
        pushOrderToShipday,
        bulkUpdateOrderStatus,
        addCourier,
        updateCourier,
        deleteCourier,
        updateCourierStatus,
        addPartner,
        updatePartner,
        deletePartner,
        togglePartnerStatus,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        updateZoneRate,
        addZone,
        addFleetItem,
        updateFleetStatus,
        processPayout,
        updateClaimStatus,
        addClaim,
        addReferral,
        toggleReferralStatus,
        addFaq,
        toggleFaqPublished,
        updateTicketStatus,
        addTicket,
        saveSettings,
      }}
    >
      {children}
    </DashboardContext.Provider>
  )
}

export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider')
  return ctx
}
