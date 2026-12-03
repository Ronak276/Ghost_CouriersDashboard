import {
  Bike,
  DollarSign,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useDashboard } from '@/context/DashboardContext'
import type { Courier } from '@/types'

interface CourierDetailSheetProps {
  courier: Courier | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CourierDetailSheet({
  courier,
  open,
  onOpenChange,
}: CourierDetailSheetProps) {
  const { orders } = useDashboard()

  if (!courier) return null

  const driverOrders = orders
    .filter(
      (o) =>
        o.courierId === courier.id ||
        (o.courierName ?? '').trim().toLowerCase() === courier.fullName.trim().toLowerCase()
    )
    .slice(0, 10)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
        <SheetHeader className="pb-2">
          <div className="flex items-center justify-between pr-6">
            <div className="flex items-center gap-2.5">
              {courier.photoUrl ? (
                <img
                  src={courier.photoUrl}
                  alt={courier.fullName}
                  className="h-9 w-9 rounded-full border border-[#e6dfd6] object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6dfd6] bg-[#fcfbfa] text-xs font-bold text-[#c83c14]">
                  {courier.fullName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div>
                <SheetTitle className="text-base font-bold text-[#211c18]">
                  {courier.fullName}
                </SheetTitle>
                <SheetDescription className="font-mono text-[11px] text-[#6a625a]">
                  Shipday ID #{courier.id}
                  {courier.areaId ? ` • Area ${courier.areaId}` : ''}
                </SheetDescription>
              </div>
            </div>
            <StatusBadge status={courier.status} />
          </div>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-6">
          {/* Performance Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6a625a]">
                <Package className="h-3 w-3 text-[#c83c14]" />
                Delivered
              </div>
              <div className="mt-1 text-base font-bold text-[#211c18]">
                {courier.completedDeliveries}
              </div>
            </div>
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6a625a]">
                <DollarSign className="h-3 w-3 text-[#216446]" />
                Earnings
              </div>
              <div className="mt-1 text-base font-bold text-[#216446]">
                ${(courier.totalEarnings ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6a625a]">
                <Navigation className="h-3 w-3 text-[#c83c14]" />
                Distance
              </div>
              <div className="mt-1 text-base font-bold text-[#211c18]">
                {(courier.totalDistanceMiles ?? 0).toFixed(1)} mi
              </div>
            </div>
          </div>

          {/* Contact & Live Telemetry */}
          <div className="space-y-2.5 rounded-md border border-[#e6dfd6] bg-white p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#6a625a]">
                <Mail className="h-3.5 w-3.5" />
                {courier.email}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#211c18]">
                <Phone className="h-3.5 w-3.5 text-[#6a625a]" />
                {courier.phone}
              </span>
              {courier.vehicleLabel && (
                <span className="inline-flex items-center gap-1 rounded border border-[#e6dfd6] bg-[#fcfbfa] px-2 py-0.5 text-[11px] font-medium text-[#211c18]">
                  <Bike className="h-3 w-3 text-[#c83c14]" />
                  {courier.vehicleLabel}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6dfd6] pt-2.5">
              <span className="flex items-center gap-1.5 text-[#6a625a]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#216446]" />
                {courier.isActiveAccount !== false ? 'Active Shipday Account' : 'Inactive'} •{' '}
                {courier.isOnShift ? 'On Shift' : 'Off Shift'}
              </span>
              {courier.lat != null && courier.lng != null ? (
                <a
                  href={`https://maps.google.com/?q=${courier.lat},${courier.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-[#f3c8b7] bg-[#ffede4] px-2 py-0.5 text-[11px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
                >
                  <MapPin className="h-3 w-3" />
                  {courier.lat.toFixed(4)}, {courier.lng.toFixed(4)}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-[11px] text-[#6a625a]">No GPS pin yet</span>
              )}
            </div>
          </div>

          <Separator className="bg-[#e6dfd6]" />

          {/* Recent Orders Fulfilled */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#211c18]">
              <span>Recent Shipday Deliveries ({driverOrders.length})</span>
              {courier.activeOrders > 0 && (
                <span className="rounded bg-[#ffede4] px-2 py-0.5 text-[10px] text-[#c83c14]">
                  {courier.activeOrders} active now
                </span>
              )}
            </div>
            {driverOrders.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#e6dfd6] p-6 text-center text-xs text-[#6a625a]">
                No recent orders logged for this driver in the loaded Shipday history.
              </div>
            ) : (
              <div className="space-y-2">
                {driverOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#211c18]">
                        {ord.orderNumber} • {ord.partnerName}
                      </span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <div className="mt-1 truncate text-[11px] text-[#6a625a]">
                      {ord.customerName} — {ord.dropoffAddress}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6a625a]">
                      <span>{ord.placedAt}</span>
                      <span className="font-semibold text-[#216446]">
                        {ord.driverPayment != null ? `Pay: $${ord.driverPayment.toFixed(2)}` : ''}
                        {ord.distanceMiles != null ? ` • ${ord.distanceMiles.toFixed(2)} mi` : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
