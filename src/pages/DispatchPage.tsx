import { useState } from 'react'
import { Bike, CheckCircle2, Clock, MapPin, Navigation, Store } from 'lucide-react'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useDashboard } from '@/context/DashboardContext'

export function DispatchPage() {
  const { orders, couriers, assignCourierToOrder, updateOrderStatus } =
    useDashboard()
  const [selectedCouriers, setSelectedCouriers] = useState<Record<string, string>>(
    {}
  )

  const pendingOrders = orders.filter((o) => o.status === 'Pending')
  const activeOrders = orders.filter((o) =>
    ['Assigned', 'Picked Up', 'In Transit'].includes(o.status)
  )
  const onlineCouriers = couriers.filter(
    (c) => c.status === 'Active' || c.status === 'On Delivery'
  )

  return (
    <div>
      <PageHeader
        icon={Navigation}
        title="Live Dispatch Console"
        subtitle="Match pending Denver orders to available E-Bikes, Cargo Bikes & Cars"
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Unassigned Queue"
          value={`${pendingOrders.length} Orders`}
          subtext="Awaiting courier assignment"
        />
        <KpiCard
          label="Active En Route"
          value={`${activeOrders.length} Deliveries`}
          subtext="Picked up or in transit"
        />
        <KpiCard
          label="Available Riders"
          value={`${couriers.filter((c) => c.status === 'Active').length} Idle`}
          subtext={`${onlineCouriers.length} total online`}
        />
        <KpiCard
          label="Dispatch Target"
          value="< 4 Mins"
          subtext="Avg assignment turnaround"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Unassigned Orders Queue */}
        <div className="rounded-md border border-[#e6dfd6] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#211c18]">
                Unassigned Orders ({pendingOrders.length})
              </h2>
              <p className="text-xs text-[#6a625a]">
                Select an active courier and click Dispatch
              </p>
            </div>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#e6dfd6] py-12 text-center">
              <CheckCircle2 className="h-8 w-8 text-[#216446]" />
              <p className="mt-2 text-sm font-semibold text-[#211c18]">
                All orders dispatched!
              </p>
              <p className="text-xs text-[#6a625a]">
                No pending orders waiting in the queue.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#211c18]">
                      {ord.orderNumber} — {ord.partnerName}
                    </span>
                    <StatusBadge status={ord.status} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6a625a]">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#c83c14]" />
                      {ord.zone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Target {ord.etaMinutes}m
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#211c18]">
                    Dropoff: {ord.dropoffAddress} ({ord.customerName})
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Select
                      value={selectedCouriers[ord.id] ?? ''}
                      onValueChange={(val) =>
                        setSelectedCouriers((prev) => ({ ...prev, [ord.id]: val }))
                      }
                    >
                      <SelectTrigger className="h-8 flex-1 rounded-md border-[#e6dfd6] bg-white text-xs">
                        <SelectValue placeholder="Choose rider..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                        {onlineCouriers.map((c) => (
                          <SelectItem key={c.id} value={c.id} className="text-xs">
                            {c.fullName} — {c.vehicleType} ({c.assignedZone})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      disabled={!selectedCouriers[ord.id]}
                      onClick={() =>
                        assignCourierToOrder(ord.id, selectedCouriers[ord.id])
                      }
                      className="h-8 rounded-md bg-[#c83c14] px-3 text-xs font-semibold text-white hover:bg-[#a92f0d]"
                    >
                      Dispatch
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Deliveries & Online Riders */}
        <div className="space-y-5">
          <div className="rounded-md border border-[#e6dfd6] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#211c18]">
              Live Active Deliveries ({activeOrders.length})
            </h2>
            <div className="space-y-2.5">
              {activeOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e6dfd6] p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#211c18]">
                        {ord.orderNumber}
                      </span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#6a625a]">
                      <Store className="h-3 w-3" />
                      <span>{ord.partnerName}</span>
                      <span>•</span>
                      <Bike className="h-3 w-3 text-[#c83c14]" />
                      <span className="font-medium text-[#211c18]">
                        {ord.courierName}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => updateOrderStatus(ord.id, 'Delivered')}
                    className="rounded-md border-[#e6dfd6] text-xs font-medium text-[#216446] hover:bg-[#e7f4ed]"
                  >
                    Complete
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-[#e6dfd6] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#211c18]">
              Online Fleet Roster ({onlineCouriers.length})
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onlineCouriers.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-md border border-[#e6dfd6] px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#211c18]">{c.fullName}</div>
                    <div className="text-[11px] text-[#6a625a]">
                      {c.vehicleType} • {c.assignedZone}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
