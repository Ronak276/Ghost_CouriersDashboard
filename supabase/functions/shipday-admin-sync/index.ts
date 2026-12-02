import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SHIPDAY_BASE = 'https://api.shipday.com'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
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

    // 1. Fetch active + recent historical orders from Shipday (read-only)
    if (action === 'fetch_orders') {
      const now = new Date()
      const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)

      const [activeRes, histRes] = await Promise.all([
        fetch(`${SHIPDAY_BASE}/orders`, { headers: shipdayHeaders }),
        fetch(`${SHIPDAY_BASE}/orders/query`, {
          method: 'POST',
          headers: shipdayHeaders,
          body: JSON.stringify({
            startTime: start.toISOString(),
            endTime: now.toISOString(),
            startCursor: 0,
            endCursor: 50,
          }),
        }),
      ])

      const activeData = activeRes.ok ? await activeRes.json() : []
      const histData = histRes.ok ? await histRes.json() : []

      const byId = new Map<string, Record<string, unknown>>()
      for (const item of [...(Array.isArray(activeData) ? activeData : []), ...(Array.isArray(histData) ? histData : [])]) {
        const rec = item as Record<string, unknown>
        const key = String(rec.orderId ?? rec.orderNumber ?? Math.random())
        if (!byId.has(key)) byId.set(key, rec)
      }

      return jsonResponse({
        success: true,
        activeCount: Array.isArray(activeData) ? activeData.length : 0,
        orders: Array.from(byId.values()),
      })
    }

    // 2. Fetch live carriers from Shipday (read-only)
    if (action === 'fetch_carriers') {
      const res = await fetch(`${SHIPDAY_BASE}/carriers`, { headers: shipdayHeaders })
      if (!res.ok) {
        return jsonResponse({ error: await res.text() }, res.status)
      }
      const carriers = await res.json()
      return jsonResponse({ success: true, carriers })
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

      const shipdayOrderId = data.orderId ? String(data.orderId) : null
      if (supabase && supabaseOrderId && shipdayOrderId) {
        await supabase
          .from('orders')
          .update({
            shipday_order_id: shipdayOrderId,
            shipday_status: 'ACTIVE',
          })
          .eq('id', supabaseOrderId)
      }

      return jsonResponse({ success: true, shipdayOrderId, response: data })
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
            courier_stage: 'accepted',
            shipday_status: 'ASSIGNED',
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
