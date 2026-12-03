import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, token',
}

function mapShipdayEventToStages(eventRaw: string): {
  restaurant_stage: string
  courier_stage: string
  shipday_status: string
} {
  const ev = eventRaw.toUpperCase()
  if (ev.includes('DELIVERED') || ev.includes('COMPLETED')) {
    return { restaurant_stage: 'completed', courier_stage: 'delivered', shipday_status: ev }
  }
  if (ev.includes('ONTHEWAY') || ev.includes('IN_TRANSIT') || ev.includes('READY_TO_DELIVER')) {
    return { restaurant_stage: 'ready', courier_stage: 'picked_up', shipday_status: ev }
  }
  if (ev.includes('PICKED_UP') || ev.includes('PICKEDUP')) {
    return { restaurant_stage: 'ready', courier_stage: 'picked_up', shipday_status: ev }
  }
  if (ev.includes('STARTED') || ev.includes('ACCEPTED') || (ev.includes('ASSIGNED') && !ev.includes('NOT_ASSIGNED')) || ev.includes('NOT_STARTED')) {
    return { restaurant_stage: 'preparing', courier_stage: 'to_pickup', shipday_status: ev }
  }
  if (ev.includes('FAILED') || ev.includes('CANCEL') || ev.includes('DELETED')) {
    return { restaurant_stage: 'rejected', courier_stage: 'offered', shipday_status: ev }
  }
  return { restaurant_stage: 'new', courier_stage: 'offered', shipday_status: ev || 'UPDATED' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const expectedToken = Deno.env.get('SHIPDAY_WEBHOOK_TOKEN')
  const incomingToken = req.headers.get('token')
  if (expectedToken && incomingToken !== expectedToken) {
    return new Response(JSON.stringify({ error: 'Invalid webhook token' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Supabase env missing' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabase = createClient(supabaseUrl, serviceKey)

  try {
    const payload = (await req.json()) as Record<string, unknown>
    const order = (payload.order ?? payload) as Record<string, unknown>
    const carrier = (payload.carrier ?? order.assignedCarrier ?? {}) as Record<string, unknown>

    const shipdayOrderId = order.id ? String(order.id) : payload.orderId ? String(payload.orderId) : ''
    const orderNumber = order.order_number
      ? String(order.order_number)
      : order.orderNumber
      ? String(order.orderNumber)
      : ''
    const eventName = String(payload.event ?? payload.orderState ?? order.order_state ?? '')
    const trackingUrl = String(payload.trackingUrl ?? order.trackingUrl ?? order.trackingLink ?? '')

    const stages = mapShipdayEventToStages(eventName)

    const updatePayload: Record<string, unknown> = {
      restaurant_stage: stages.restaurant_stage,
      courier_stage: stages.courier_stage,
      shipday_status: stages.shipday_status,
    }
    if (shipdayOrderId) updatePayload.shipday_order_id = shipdayOrderId
    if (trackingUrl) {
      updatePayload.tracking_url = trackingUrl
      updatePayload.tracking_link = trackingUrl
    }
    if (carrier.name) {
      updatePayload.courier_name = String(carrier.name)
      updatePayload.shipday_driver_name = String(carrier.name)
    }
    if (carrier.phoneNumber || carrier.phone) {
      const phone = String(carrier.phoneNumber ?? carrier.phone)
      updatePayload.courier_phone = phone
      updatePayload.shipday_driver_phone = phone
    }

    if (shipdayOrderId) {
      const { data: byShipdayId } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('shipday_order_id', shipdayOrderId)
        .select('id')
      if (byShipdayId && byShipdayId.length > 0) {
        return new Response(JSON.stringify({ success: true, matchedBy: 'shipday_order_id' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    }

    if (orderNumber) {
      await supabase.from('orders').update(updatePayload).eq('id', orderNumber)
    }

    return new Response(JSON.stringify({ success: true, matchedBy: 'order_number' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Webhook error' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
