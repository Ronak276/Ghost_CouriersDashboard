import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SHIPDAY_BASE = 'https://api.shipday.com'
const CACHE_BUCKET = 'shipday-cache'
const ORDERS_CACHE_PATH = 'orders.json'
const CARRIERS_CACHE_PATH = 'carriers.json'
const HISTORY_CACHE_TTL_MS = 3 * 60 * 1000 // 3 minutes prevents Shipday's 5 req/min /orders/query rate-limit

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function ensureCacheBucket(supabase: SupabaseClient) {
  const { data: buckets } = await supabase.storage.listBuckets()
  if (!buckets?.some((b) => b.name === CACHE_BUCKET)) {
    await supabase.storage.createBucket(CACHE_BUCKET, { public: false })
  }
}

async function readCacheFile<T>(
  supabase: SupabaseClient | null,
  path: string
): Promise<{ updatedAt: number; items: T[] } | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.storage.from(CACHE_BUCKET).download(path)
    if (error || !data) return null
    const parsed = JSON.parse(await data.text())
    if (parsed && Array.isArray(parsed.items)) {
      return parsed as { updatedAt: number; items: T[] }
    }
  } catch {
    // Ignore missing/invalid cache
  }
  return null
}

async function writeCacheFile<T>(
  supabase: SupabaseClient | null,
  path: string,
  items: T[]
): Promise<void> {
  if (!supabase || items.length === 0) return
  try {
    await ensureCacheBucket(supabase)
    const blob = new Blob([JSON.stringify({ updatedAt: Date.now(), items })], {
      type: 'application/json',
    })
    await supabase.storage.from(CACHE_BUCKET).upload(path, blob, {
      upsert: true,
      contentType: 'application/json',
    })
  } catch {
    // Non-fatal cache write error
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const shipdayKey = Deno.env.get('SHIPDAY_API_KEY')
  if (!shipdayKey) {
    return jsonResponse({ error: 'SHIPDAY_API_KEY secret is not configured' }, 500)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const supabase =
    supabaseUrl && serviceKey ? createClient(supabaseUrl, serviceKey) : null

  const shipdayHeaders = {
    Authorization: `Basic ${shipdayKey}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const action = String(body.action ?? 'fetch_orders')

    // 1. Fetch active orders live + 90-day historical orders cached in Supabase Storage (5 req/min safe)
    if (action === 'fetch_orders') {
      const forceHistory = Boolean(body.forceHistory)
      const [activeRes, cachedHist] = await Promise.all([
        fetch(`${SHIPDAY_BASE}/orders`, { headers: shipdayHeaders }),
        readCacheFile<Record<string, unknown>>(supabase, ORDERS_CACHE_PATH),
      ])

      const activeData = activeRes.ok ? await activeRes.json() : []
      const cacheAgeMs = cachedHist ? Date.now() - cachedHist.updatedAt : Infinity
      const shouldQueryHistory =
        forceHistory || !cachedHist || cachedHist.items.length === 0 || cacheAgeMs > HISTORY_CACHE_TTL_MS

      let histAll: Record<string, unknown>[] = cachedHist?.items ?? []
      let queriedFresh = false

      if (shouldQueryHistory) {
        const now = new Date()
        const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        const pageSize = 100
        const maxPages = 5 // Shipday /orders/query limit is 5 requests/minute

        const freshHist: Record<string, unknown>[] = []
        let startCursor = 0
        for (let page = 0; page < maxPages; page++) {
          const histRes = await fetch(`${SHIPDAY_BASE}/orders/query`, {
            method: 'POST',
            headers: shipdayHeaders,
            body: JSON.stringify({
              startTime: start.toISOString(),
              endTime: now.toISOString(),
              startCursor,
              endCursor: startCursor + pageSize,
            }),
          })
          if (!histRes.ok) break
          const batch = await histRes.json()
          if (!Array.isArray(batch) || batch.length === 0) break
          queriedFresh = true
          for (const item of batch) freshHist.push(item as Record<string, unknown>)
          if (batch.length < pageSize) break
          startCursor += pageSize
        }

        if (freshHist.length > 0) {
          // Merge fresh query results onto cached history so partial rate limits never drop older rows
          const mergedHist = new Map<string, Record<string, unknown>>()
          for (const rec of histAll) {
            const key = String(rec.orderId ?? rec.orderNumber ?? Math.random())
            mergedHist.set(key, rec)
          }
          for (const rec of freshHist) {
            const key = String(rec.orderId ?? rec.orderNumber ?? Math.random())
            mergedHist.set(key, rec)
          }
          histAll = Array.from(mergedHist.values())
        }
      }

      const byId = new Map<string, Record<string, unknown>>()
      for (const rec of histAll) {
        const key = String(rec.orderId ?? rec.orderNumber ?? Math.random())
        byId.set(key, rec)
      }
      for (const item of Array.isArray(activeData) ? activeData : []) {
        const rec = item as Record<string, unknown>
        const key = String(rec.orderId ?? rec.orderNumber ?? Math.random())
        const existing = byId.get(key) ?? {}
        byId.set(key, { ...existing, ...rec })
      }

      const finalOrders = Array.from(byId.values())
      if (queriedFresh || (Array.isArray(activeData) && activeData.length > 0 && cachedHist)) {
        await writeCacheFile(supabase, ORDERS_CACHE_PATH, finalOrders)
      }

      return jsonResponse({
        success: true,
        cached: !queriedFresh && Boolean(cachedHist),
        activeCount: Array.isArray(activeData) ? activeData.length : 0,
        orders: finalOrders,
      })
    }

    // 2. Fetch live carriers from Shipday with Supabase Storage backup
    if (action === 'fetch_carriers') {
      const res = await fetch(`${SHIPDAY_BASE}/carriers`, { headers: shipdayHeaders })
      if (res.ok) {
        const carriers = await res.json()
        if (Array.isArray(carriers) && carriers.length > 0) {
          await writeCacheFile(supabase, CARRIERS_CACHE_PATH, carriers)
          return jsonResponse({ success: true, carriers })
        }
      }
      const cached = await readCacheFile<Record<string, unknown>>(supabase, CARRIERS_CACHE_PATH)
      if (cached && cached.items.length > 0) {
        return jsonResponse({ success: true, cached: true, carriers: cached.items })
      }
      return jsonResponse({ error: await res.text() }, res.status)
    }

    // 3. Push an existing/manual order to Shipday and save shipday_order_id in Supabase
    if (action === 'create_order') {
      const orderPayload = (body.order ?? {}) as Record<string, unknown>
      const supabaseOrderId = String(body.supabaseOrderId ?? orderPayload.orderNumber ?? '')

      const res = await fetch(`${SHIPDAY_BASE}/orders`, {
        method: 'POST',
        headers: shipdayHeaders,
        body: JSON.stringify(orderPayload),
      })
      const data = await res.json()
      if (!res.ok || data.success === false) {
        return jsonResponse({ error: data.response ?? 'Shipday create_order failed', data }, 400)
      }

      const orderNumber = String(orderPayload.orderNumber ?? supabaseOrderId)
      let shipdayStatus = 'NOT_ASSIGNED'
      let trackingLink: string | null = null
      if (orderNumber) {
        try {
          const detailRes = await fetch(
            `${SHIPDAY_BASE}/orders/${encodeURIComponent(orderNumber)}`,
            { headers: shipdayHeaders }
          )
          if (detailRes.ok) {
            const list = await detailRes.json()
            const details = Array.isArray(list) && list.length > 0 ? list[0] : null
            if (details) {
              shipdayStatus = details.orderStatus?.orderState ?? shipdayStatus
              trackingLink = details.trackingLink ?? null
            }
          }
        } catch {
          // Non-fatal detail lookup
        }
      }

      const shipdayOrderId = data.orderId ? String(data.orderId) : null
      if (supabase && supabaseOrderId && shipdayOrderId) {
        await supabase
          .from('orders')
          .update({
            shipday_order_id: shipdayOrderId,
            shipday_status: shipdayStatus,
            tracking_url: trackingLink,
            tracking_link: trackingLink,
          })
          .eq('id', supabaseOrderId)
      }

      return jsonResponse({
        success: true,
        shipdayOrderId,
        shipdayStatus,
        trackingLink,
        response: data,
      })
    }

    // 4. Assign carrier in Shipday & update Supabase order
    if (action === 'assign_carrier') {
      const shipdayOrderId = String(body.shipdayOrderId ?? '')
      const carrierId = String(body.carrierId ?? '')
      const carrierName = String(body.carrierName ?? '')
      const carrierPhone = String(body.carrierPhone ?? '')
      const supabaseOrderId = String(body.supabaseOrderId ?? '')

      if (!shipdayOrderId || !carrierId) {
        return jsonResponse({ error: 'shipdayOrderId and carrierId are required' }, 400)
      }

      const res = await fetch(
        `${SHIPDAY_BASE}/orders/assign/${encodeURIComponent(shipdayOrderId)}/${encodeURIComponent(carrierId)}`,
        {
          method: 'PUT',
          headers: shipdayHeaders,
        }
      )
      if (!res.ok) {
        return jsonResponse({ error: await res.text() }, res.status)
      }

      if (supabase && supabaseOrderId) {
        await supabase
          .from('orders')
          .update({
            courier_stage: 'to_pickup',
            shipday_status: 'ASSIGNED',
            courier_name: carrierName || null,
            courier_phone: carrierPhone || null,
            shipday_driver_name: carrierName || null,
            shipday_driver_phone: carrierPhone || null,
          })
          .eq('id', supabaseOrderId)
      }

      return jsonResponse({ success: true })
    }

    return jsonResponse({ error: `Unknown action: ${action}` }, 400)
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      500
    )
  }
})
