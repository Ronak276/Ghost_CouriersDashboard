import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { useDashboard } from '@/context/DashboardContext'
import type { Order, VehicleType } from '@/types'

interface CreateOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editOrder?: Order | null
}

export function CreateOrderDialog({
  open,
  onOpenChange,
  editOrder = null,
}: CreateOrderDialogProps) {
  const { partners, zones, couriers, addOrder, updateOrder } = useDashboard()

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('(720) 555-')
  const [partnerName, setPartnerName] = useState(partners[0]?.name ?? '')
  const [dropoffAddress, setDropoffAddress] = useState('')
  const [zone, setZone] = useState(zones[0]?.name ?? 'Capitol Hill')
  const [vehicleTier, setVehicleTier] = useState<VehicleType>('E-Bike')
  const [courierId, setCourierId] = useState<string>('unassigned')
  const [itemsSummary, setItemsSummary] = useState('')
  const [orderTotal, setOrderTotal] = useState('38.50')
  const [deliveryFee, setDeliveryFee] = useState('5.50')
  const [tipAmount, setTipAmount] = useState('6.00')
  const [paymentMethod, setPaymentMethod] = useState('Card')
  const [deliveryInstruction, setDeliveryInstruction] = useState('')
  const [shipdayOrderId, setShipdayOrderId] = useState('')
  const [trackingLink, setTrackingLink] = useState('')

  useEffect(() => {
    if (!open) return
    if (editOrder) {
      setCustomerName(editOrder.customerName)
      setCustomerPhone(editOrder.customerPhone)
      setPartnerName(editOrder.partnerName)
      setDropoffAddress(editOrder.dropoffAddress)
      setZone(editOrder.zone)
      setVehicleTier(editOrder.vehicleTier)
      setCourierId(editOrder.courierId ?? 'unassigned')
      setItemsSummary(editOrder.itemsSummary)
      setOrderTotal(editOrder.orderTotal.toFixed(2))
      setDeliveryFee(editOrder.deliveryFee.toFixed(2))
      setTipAmount(editOrder.tipAmount.toFixed(2))
      setPaymentMethod(editOrder.paymentMethod ?? 'Card')
      setDeliveryInstruction(editOrder.deliveryInstruction ?? '')
      setShipdayOrderId(editOrder.shipdayOrderId ?? '')
      setTrackingLink(editOrder.trackingLink ?? '')
    } else {
      setCustomerName('')
      setCustomerPhone('(720) 555-')
      setPartnerName(partners[0]?.name ?? '')
      setDropoffAddress('')
      setZone(zones[0]?.name ?? 'Capitol Hill')
      setVehicleTier('E-Bike')
      setCourierId('unassigned')
      setItemsSummary('')
      setOrderTotal('38.50')
      setDeliveryFee('5.50')
      setTipAmount('6.00')
      setPaymentMethod('Card')
      setDeliveryInstruction('')
      setShipdayOrderId('')
      setTrackingLink('')
    }
  }, [open, editOrder, partners, zones])

  const selectedPartner = partners.find((p) => p.name === partnerName)
  const selectedCourier = couriers.find((c) => c.id === courierId)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customerName.trim() || !dropoffAddress.trim() || !itemsSummary.trim()) return

    if (editOrder) {
      updateOrder({
        ...editOrder,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || '—',
        partnerId: selectedPartner?.id ?? editOrder.partnerId,
        partnerName: partnerName || editOrder.partnerName,
        pickupAddress: selectedPartner?.address ?? editOrder.pickupAddress,
        dropoffAddress: dropoffAddress.trim(),
        zone,
        courierId: selectedCourier ? selectedCourier.id : null,
        courierName: selectedCourier ? selectedCourier.fullName : null,
        vehicleTier: selectedCourier ? selectedCourier.vehicleType : vehicleTier,
        itemsSummary: itemsSummary.trim(),
        orderTotal: Number(orderTotal) || 0,
        deliveryFee: Number(deliveryFee) || 0,
        tipAmount: Number(tipAmount) || 0,
        paymentMethod: paymentMethod.trim() || 'Card',
        deliveryInstruction: deliveryInstruction.trim() || undefined,
        shipdayOrderId: shipdayOrderId.trim() || undefined,
        trackingLink: trackingLink.trim() || undefined,
      })
    } else {
      addOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || '(720) 555-0100',
        partnerId: selectedPartner?.id,
        partnerName,
        pickupAddress: selectedPartner?.address ?? '2525 Washington St, Denver, CO 80205',
        dropoffAddress: dropoffAddress.trim(),
        zone,
        courierId: selectedCourier ? selectedCourier.id : null,
        courierName: selectedCourier ? selectedCourier.fullName : null,
        vehicleTier: selectedCourier ? selectedCourier.vehicleType : vehicleTier,
        itemsSummary: itemsSummary.trim(),
        orderTotal: Number(orderTotal) || 0,
        deliveryFee: Number(deliveryFee) || 5.5,
        tipAmount: Number(tipAmount) || 0,
        paymentMethod: paymentMethod.trim() || 'Card',
        deliveryInstruction: deliveryInstruction.trim() || undefined,
        shipdayOrderId: shipdayOrderId.trim() || undefined,
        trackingLink: trackingLink.trim() || undefined,
        etaMinutes: 25,
        status: selectedCourier ? 'Assigned' : 'Pending',
      })
    }

    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base font-bold text-[#211c18]">
            {editOrder
              ? `Edit Order — ${editOrder.orderNumber}`
              : 'Create New Delivery Order'}
          </SheetTitle>
          <SheetDescription className="text-xs text-[#6a625a]">
            {editOrder
              ? 'Update customer, items, dropoff address, or pricing for this order.'
              : 'Log a manual phone or partner dispatch order into the Denver queue.'}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Customer Name *</Label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Jordan Hayes"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Customer Phone</Label>
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="(720) 555-0199"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Restaurant Partner</Label>
              <Select value={partnerName} onValueChange={setPartnerName}>
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue placeholder="Select restaurant" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  {partners.map((p) => (
                    <SelectItem key={p.id} value={p.name} className="text-xs">
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Delivery Zone</Label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.name} className="text-xs">
                      {z.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">Dropoff Address *</Label>
            <Input
              required
              value={dropoffAddress}
              onChange={(e) => setDropoffAddress(e.target.value)}
              placeholder="e.g. 1420 Blake St #302, Denver, CO 80202"
              className="h-9 rounded-md border-[#e6dfd6]"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">Order Items *</Label>
            <Textarea
              required
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder="e.g. 2x Seitan Wings, 1x Margherita Pizza"
              className="min-h-[84px] rounded-md border-[#e6dfd6] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Assign Courier</Label>
              <Select value={courierId} onValueChange={setCourierId}>
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  <SelectItem value="unassigned" className="text-xs">
                    Leave Pending (Queue)
                  </SelectItem>
                  {couriers
                    .filter((c) => c.status !== 'Suspended')
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        {c.fullName} ({c.vehicleType})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Vehicle Tier</Label>
              <Select
                value={vehicleTier}
                onValueChange={(v) => setVehicleTier(v as VehicleType)}
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  {(['E-Bike', 'Cargo Bike', 'Car', 'Scooter'] as VehicleType[]).map(
                    (vt) => (
                      <SelectItem key={vt} value={vt} className="text-xs">
                        {vt}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Order Total ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={orderTotal}
                onChange={(e) => setOrderTotal(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Delivery Fee ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Courier Tip ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Payment Method</Label>
              <Input
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Card / Cash on Delivery"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Shipday Order ID</Label>
              <Input
                value={shipdayOrderId}
                onChange={(e) => setShipdayOrderId(e.target.value)}
                placeholder="e.g. 6355523"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">Delivery Instructions</Label>
            <Input
              value={deliveryInstruction}
              onChange={(e) => setDeliveryInstruction(e.target.value)}
              placeholder="e.g. Leave at the front door, 2nd floor"
              className="h-9 rounded-md border-[#e6dfd6]"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">Shipday Tracking Link</Label>
            <Input
              value={trackingLink}
              onChange={(e) => setTrackingLink(e.target.value)}
              placeholder="https://track.shipday.com/..."
              className="h-9 rounded-md border-[#e6dfd6]"
            />
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-md border-[#e6dfd6]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
            >
              {editOrder ? 'Save Changes' : 'Create Order'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
