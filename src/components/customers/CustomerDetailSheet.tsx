import { Mail, MapPin, Package, Pencil, Phone, Store, User } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useDashboard } from '@/context/DashboardContext'
import { getOrderGrandTotal } from '@/lib/orderHelpers'
import type { Customer } from '@/types'

interface CustomerDetailSheetProps {
  customer: Customer | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (customer: Customer) => void
}

export function CustomerDetailSheet({
  customer,
  open,
  onOpenChange,
  onEdit,
}: CustomerDetailSheetProps) {
  const { orders } = useDashboard()

  if (!customer) return null

  const customerOrders = orders.filter(
    (o) =>
      o.customerId === customer.id ||
      o.customerName.toLowerCase() === customer.fullName.toLowerCase()
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
        <SheetHeader className="pb-2">
          <div className="flex items-center justify-between pr-6">
            <SheetTitle className="flex items-center gap-2 text-lg font-bold text-[#211c18]">
              <User className="h-4 w-4 text-[#c83c14]" />
              {customer.fullName}
            </SheetTitle>
            <StatusBadge status={customer.status} />
          </div>
          <SheetDescription className="text-xs text-[#6a625a]">
            Client ID: <span className="font-mono">{customer.id}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3.5">
              <span className="text-[11px] font-medium text-[#6a625a]">
                Total Orders
              </span>
              <div className="mt-1 text-xl font-bold text-[#211c18]">
                {customer.totalOrders}
              </div>
            </div>
            <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3.5">
              <span className="text-[11px] font-medium text-[#6a625a]">
                Total Spend
              </span>
              <div className="mt-1 text-xl font-bold text-[#c83c14]">
                ${customer.totalSpend.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Contact & Address */}
          <div className="space-y-3 rounded-md border border-[#e6dfd6] p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Customer Details
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  onOpenChange(false)
                  onEdit(customer)
                }}
                className="rounded-md border-[#e6dfd6] text-xs"
              >
                <Pencil className="mr-1 h-3 w-3" />
                Edit
              </Button>
            </div>
            <Separator className="bg-[#e6dfd6]" />
            <div className="flex items-center gap-2 text-[#211c18]">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#6a625a]" />
              <span>{customer.email}</span>
            </div>
            <div className="flex items-center gap-2 text-[#211c18]">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#6a625a]" />
              <span>{customer.phone}</span>
            </div>
            <div className="flex items-start gap-2 text-[#211c18]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c83c14]" />
              <div>
                <div>{customer.defaultAddress}</div>
                <div className="text-[11px] text-[#6a625a]">
                  Zone: {customer.zone}
                </div>
              </div>
            </div>
          </div>

          {/* Customer Order History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#211c18]">
                <Package className="h-3.5 w-3.5 text-[#c83c14]" />
                Order History ({customerOrders.length})
              </span>
            </div>

            {customerOrders.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#e6dfd6] p-6 text-center text-xs text-[#6a625a]">
                No orders placed by this customer yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {customerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-md border border-[#e6dfd6] bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#211c18]">
                        {ord.orderNumber}
                      </span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 font-medium text-[#211c18]">
                      <Store className="h-3 w-3 text-[#c83c14]" />
                      {ord.partnerName}
                    </div>
                    <p className="mt-1 text-[11px] text-[#6a625a]">
                      {ord.itemsSummary}
                    </p>
                    <div className="mt-2 flex items-center justify-between border-t border-[#e6dfd6] pt-2 text-[11px] text-[#6a625a]">
                      <span>{ord.placedAt}</span>
                      <span className="font-bold text-[#211c18]">
                        ${getOrderGrandTotal(ord).toFixed(2)}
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
