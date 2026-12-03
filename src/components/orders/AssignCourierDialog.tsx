import { useState } from 'react'
import { Bike, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useDashboard } from '@/context/DashboardContext'
import { cn } from '@/lib/utils'
import type { Order } from '@/types'

interface AssignCourierDialogProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AssignCourierDialog({
  order,
  open,
  onOpenChange,
}: AssignCourierDialogProps) {
  const { couriers, assignCourierToOrder } = useDashboard()
  const [selectedId, setSelectedId] = useState<string>('')

  if (!order) return null

  const available = [...couriers]
    .filter((c) => c.status !== 'Suspended')
    .sort((a, b) => Number(Boolean(b.isOnShift)) - Number(Boolean(a.isOnShift)))

  const handleAssign = () => {
    if (!selectedId) return
    assignCourierToOrder(order.id, selectedId)
    setSelectedId('')
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-md">
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base font-bold text-[#211c18]">
            Assign Carrier — {order.orderNumber}
          </SheetTitle>
          <SheetDescription className="text-xs text-[#6a625a]">
            {order.partnerName} → {order.customerName} ({order.zone})
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col justify-between px-4 pb-6">
          <div className="space-y-2 py-1">
            {available.map((courier) => {
              const isSelected = selectedId === courier.id
              return (
                <button
                  key={courier.id}
                  type="button"
                  onClick={() => setSelectedId(courier.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md border p-3 text-left transition-colors',
                    isSelected
                      ? 'border-[#c83c14] bg-[#ffede4]/60'
                      : 'border-[#e6dfd6] bg-white hover:bg-[#fffaf5]'
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#211c18]">
                        {courier.fullName}
                      </span>
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          courier.isOnShift
                            ? 'border-[#b8dec8] bg-[#edf9f2] text-[#216446]'
                            : 'border-[#e6dfd6] bg-[#f8f6f2] text-[#6a625a]'
                        )}
                      >
                        {courier.isOnShift
                          ? 'On Shift'
                          : courier.vehicleLabel || (courier.isShipdaySynced ? `ID #${courier.id}` : courier.vehicleType)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-[#6a625a]">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {courier.completedDeliveries} done
                      </span>
                      <span className="flex items-center gap-1">
                        <Bike className="h-3 w-3" />
                        {courier.activeOrders} active
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#216446]">
                    ${(courier.totalEarnings ?? 0).toFixed(0)}
                  </span>
                </button>
              )
            })}
          </div>

          <SheetFooter className="mt-4 flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-md border-[#e6dfd6]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!selectedId}
              onClick={handleAssign}
              className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
            >
              Confirm Dispatch
            </Button>
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  )
}
