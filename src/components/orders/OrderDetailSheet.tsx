import {
  Bike,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  MapPin,
  Package,
  Phone,
  Store,
  Truck,
  User,
} from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useDashboard } from '@/context/DashboardContext'
import { getOrderGrandTotal, getOrderSubtotal } from '@/lib/orderHelpers'
import { cn } from '@/lib/utils'
import type { Order, OrderStatus } from '@/types'

const STEPS: OrderStatus[] = ['Pending', 'Assigned', 'Picked Up', 'In Transit', 'Delivered']

interface OrderDetailSheetProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenAssign: (order: Order) => void
}

export function OrderDetailSheet({
  order,
  open,
  onOpenChange,
  onOpenAssign,
}: OrderDetailSheetProps) {
  const { updateOrderStatus, pushOrderToShipday } = useDashboard()

  if (!order) return null

  const activeIdx = STEPS.indexOf(order.status)
  const isShipdayOnly = order.id.startsWith('sd-')
  const subtotal = getOrderSubtotal(order)
  const grandTotal = getOrderGrandTotal(order)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
        <SheetHeader className="pb-2">
          <div className="flex items-center justify-between pr-6">
            <SheetTitle className="text-lg font-bold text-[#211c18]">
              {order.orderNumber}
            </SheetTitle>
            <StatusBadge status={order.status} />
          </div>
          <SheetDescription className="text-xs text-[#6a625a]">
            Placed {order.placedAt} • Last updated {order.updatedAt}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {/* Status Stepper */}
          {order.status !== 'Cancelled' && (
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3.5">
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#211c18]">
                <span>Delivery Progress</span>
                {order.etaMinutes > 0 && (
                  <span className="flex items-center gap-1 text-[#c83c14]">
                    <Clock className="h-3.5 w-3.5" />
                    ETA {order.etaMinutes} min
                  </span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {STEPS.map((step, idx) => {
                  const completed = activeIdx >= idx
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={cn(
                          'h-1.5 w-full rounded-sm',
                          completed ? 'bg-[#c83c14]' : 'bg-[#e6dfd6]'
                        )}
                      />
                      <span
                        className={cn(
                          'block truncate text-[10px] font-medium',
                          completed ? 'text-[#211c18]' : 'text-[#6a625a]'
                        )}
                      >
                        {step}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Quick Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                {isShipdayOnly ? 'Order Status (Shipday)' : 'Update Status'}
              </span>
              {isShipdayOnly ? (
                <div className="flex h-9 items-center justify-between rounded-md border border-[#e6dfd6] bg-[#fcfbfa] px-3 text-xs font-medium text-[#211c18]">
                  <span>{order.status}</span>
                  <span className="text-[10px] text-[#6a625a]">Auto-sync</span>
                </div>
              ) : (
                <Select
                  value={order.status}
                  onValueChange={(v) => updateOrderStatus(order.id, v as OrderStatus)}
                >
                  <SelectTrigger className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Pending', 'Assigned', 'Picked Up', 'In Transit', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                      (st) => (
                        <SelectItem key={st} value={st} className="text-xs">
                          {st}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Assigned Courier
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenAssign(order)}
                className="h-9 w-full justify-start rounded-md border-[#e6dfd6] text-xs font-medium text-[#211c18]"
              >
                <Bike className="mr-2 h-3.5 w-3.5 text-[#c83c14]" />
                {order.courierName ?? 'Assign Courier...'}
              </Button>
            </div>
          </div>

          {/* Shipday & Fulfillment Telemetry Card */}
          <div className="space-y-2.5 rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[#211c18]">
                <Truck className="h-3.5 w-3.5 text-[#c83c14]" />
                Shipday Fulfillment
                {(order.orderSource || order.sourceOrigin) && (
                  <span className="rounded border border-[#e6dfd6] bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#6a625a]">
                    {order.orderSource || order.sourceOrigin}
                  </span>
                )}
              </span>
              {order.shipdayOrderId ? (
                <span className="rounded border border-[#e6dfd6] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#211c18]">
                  SD #{order.shipdayOrderId}
                </span>
              ) : (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => void pushOrderToShipday(order.id)}
                  className="h-6 rounded border-[#f3c8b7] bg-[#ffede4] px-2 text-[11px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
                >
                  Push to Shipday
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                <span className="text-[#6a625a]">Restaurant Stage:</span>{' '}
                <span className="font-semibold uppercase text-[#211c18]">
                  {order.restaurantStage ?? 'new'}
                </span>
              </div>
              <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                <span className="text-[#6a625a]">Courier Stage:</span>{' '}
                <span className="font-semibold uppercase text-[#c83c14]">
                  {order.courierStage ?? 'offered'}
                </span>
              </div>
              {order.distanceMiles != null && (
                <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                  <span className="text-[#6a625a]">Distance:</span>{' '}
                  <span className="font-semibold text-[#211c18]">
                    {order.distanceMiles.toFixed(2)} mi
                  </span>
                </div>
              )}
              {order.driverPayment != null && (
                <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                  <span className="text-[#6a625a]">Driver Pay:</span>{' '}
                  <span className="font-semibold text-[#216446]">
                    ${order.driverPayment.toFixed(2)}
                  </span>
                </div>
              )}
              {order.pickedUpAt && (
                <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                  <span className="text-[#6a625a]">Picked Up:</span>{' '}
                  <span className="font-semibold text-[#211c18]">
                    {order.pickedUpAt}
                  </span>
                </div>
              )}
              {(order.deliveredAt || order.expectedDeliveryTime) && (
                <div className="rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5">
                  <span className="text-[#6a625a]">
                    {order.deliveredAt ? 'Delivered:' : 'Expected:'}
                  </span>{' '}
                  <span className="font-semibold text-[#211c18]">
                    {order.deliveredAt ?? order.expectedDeliveryTime}
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="flex items-center gap-1.5 text-[#6a625a]">
                <CreditCard className="h-3.5 w-3.5" />
                {order.paymentMethod ?? 'Card'}
              </span>
              {order.trackingLink && (
                <a
                  href={order.trackingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#c83c14] hover:underline"
                >
                  Live Tracking <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {order.deliveryInstruction && (
              <div className="flex items-start gap-1.5 border-t border-[#e6dfd6] pt-2 text-[#211c18]">
                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c83c14]" />
                <span>
                  <span className="font-semibold">Instructions:</span>{' '}
                  {order.deliveryInstruction}
                </span>
              </div>
            )}
          </div>

          <Separator className="bg-[#e6dfd6]" />

          {/* Pickup & Dropoff */}
          <div className="space-y-3 rounded-md border border-[#e6dfd6] p-4">
            <div className="flex items-start gap-2.5">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#c83c14]" />
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  Pickup — {order.partnerName}
                </div>
                <div className="text-xs text-[#6a625a]">{order.pickupAddress}</div>
                {order.pickupPhone && (
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6a625a]">
                    <Phone className="h-3 w-3" />
                    {order.pickupPhone}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#216446]" />
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  Dropoff — {order.zone}
                </div>
                <div className="text-xs text-[#6a625a]">{order.dropoffAddress}</div>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="flex items-center justify-between rounded-md border border-[#e6dfd6] p-3.5">
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-[#6a625a]" />
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  {order.customerName}
                </div>
                <div className="flex items-center gap-1 text-xs text-[#6a625a]">
                  <Phone className="h-3 w-3" />
                  {order.customerPhone}
                </div>
              </div>
            </div>
            {(order.vehicleLabel || order.vehicleTier) && (
              <span className="rounded border border-[#e6dfd6] bg-[#f8f6f2] px-2 py-0.5 text-[11px] font-medium text-[#211c18]">
                {order.vehicleLabel || order.vehicleTier}
              </span>
            )}
          </div>

          {/* Items & Pricing */}
          <div className="space-y-3 rounded-md border border-[#e6dfd6] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#211c18]">
              <Package className="h-4 w-4 text-[#c83c14]" />
              Order Manifest
            </div>
            <p className="text-xs leading-relaxed text-[#6a625a]">
              {order.itemsSummary}
            </p>
            <Separator className="bg-[#e6dfd6]" />
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6a625a]">
                <span>Items Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#6a625a]">
                <span>Delivery Fee</span>
                <span>${order.deliveryFee.toFixed(2)}</span>
              </div>
              {(order.taxAmount ?? 0) > 0 && (
                <div className="flex justify-between text-[#6a625a]">
                  <span>Tax</span>
                  <span>${(order.taxAmount ?? 0).toFixed(2)}</span>
                </div>
              )}
              {(order.discountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-[#216446]">
                  <span>Discount</span>
                  <span>-${(order.discountAmount ?? 0).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6a625a]">
                <span>Courier Tip</span>
                <span>${order.tipAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-[#e6dfd6] pt-1.5 font-bold text-[#211c18]">
                <span>Total Charged</span>
                <span>${grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
