import { useEffect, useMemo, useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'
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
import { useDashboard } from '@/context/DashboardContext'
import { getRestaurantMeta } from '@/lib/orderHelpers'
import type { Order, VehicleType } from '@/types'

interface SelectedMenuItem {
  id: string
  name: string
  price: number
  qty: number
}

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
  const { partners, menuItems, customers, zones, couriers, addOrder, updateOrder } =
    useDashboard()

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('custom')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [partnerName, setPartnerName] = useState(partners[0]?.name ?? '')
  const [dropoffAddress, setDropoffAddress] = useState('')
  const [zone, setZone] = useState(zones[0]?.name ?? 'Capitol Hill')
  const [vehicleTier, setVehicleTier] = useState<VehicleType>('E-Bike')
  const [courierId, setCourierId] = useState<string>('unassigned')
  const [selectedItems, setSelectedItems] = useState<SelectedMenuItem[]>([])
  const [itemsSummary, setItemsSummary] = useState('')
  const [pickerValue, setPickerValue] = useState('')
  const [orderTotal, setOrderTotal] = useState('0.00')
  const [deliveryFee, setDeliveryFee] = useState('5.50')
  const [tipAmount, setTipAmount] = useState('6.00')
  const [taxAmount, setTaxAmount] = useState('0.00')
  const [paymentMethod, setPaymentMethod] = useState('Card')
  const [deliveryInstruction, setDeliveryInstruction] = useState('')
  const [shipdayOrderId, setShipdayOrderId] = useState('')
  const [trackingLink, setTrackingLink] = useState('')

  const selectedPartner = partners.find((p) => p.name === partnerName)
  const selectedCourier = couriers.find((c) => c.id === courierId)

  const restaurantMenu = useMemo(() => {
    if (!selectedPartner) return menuItems
    const matched = menuItems.filter((m) => m.restaurantId === selectedPartner.id)
    return matched.length > 0 ? matched : menuItems
  }, [menuItems, selectedPartner])

  useEffect(() => {
    if (!open) return
    if (editOrder) {
      setSelectedCustomerId(editOrder.customerId ?? 'custom')
      setCustomerName(editOrder.customerName)
      setCustomerPhone(editOrder.customerPhone)
      setCustomerEmail(editOrder.customerEmail ?? '')
      setPartnerName(editOrder.partnerName)
      setDropoffAddress(editOrder.dropoffAddress)
      setZone(editOrder.zone)
      setVehicleTier(editOrder.vehicleTier ?? 'E-Bike')
      setCourierId(editOrder.courierId ?? 'unassigned')
      setSelectedItems([])
      setItemsSummary(editOrder.itemsSummary)
      setPickerValue('')
      setOrderTotal(editOrder.orderTotal.toFixed(2))
      setDeliveryFee(editOrder.deliveryFee.toFixed(2))
      setTipAmount(editOrder.tipAmount.toFixed(2))
      setTaxAmount((editOrder.taxAmount ?? 0).toFixed(2))
      setPaymentMethod(editOrder.paymentMethod ?? 'Card')
      setDeliveryInstruction(editOrder.deliveryInstruction ?? '')
      setShipdayOrderId(editOrder.shipdayOrderId ?? '')
      setTrackingLink(editOrder.trackingLink ?? '')
    } else {
      setSelectedCustomerId('custom')
      setCustomerName('')
      setCustomerPhone('')
      setCustomerEmail('')
      setPartnerName(partners[0]?.name ?? '')
      setDropoffAddress('')
      setZone(zones[0]?.name ?? 'Capitol Hill')
      setVehicleTier('E-Bike')
      setCourierId('unassigned')
      setSelectedItems([])
      setItemsSummary('')
      setPickerValue('')
      setOrderTotal('0.00')
      setDeliveryFee('5.50')
      setTipAmount('6.00')
      setTaxAmount('0.00')
      setPaymentMethod('Card')
      setDeliveryInstruction('')
      setShipdayOrderId('')
      setTrackingLink('')
    }
  }, [open, editOrder, partners, zones])

  const syncSummaryAndTotal = (next: SelectedMenuItem[]) => {
    setSelectedItems(next)
    if (next.length > 0) {
      setItemsSummary(next.map((it) => `${it.qty}x ${it.name}`).join(', '))
      const sum = next.reduce((acc, it) => acc + it.price * it.qty, 0)
      setOrderTotal(sum.toFixed(2))
      setTaxAmount((sum * 0.08).toFixed(2))
    } else if (!editOrder) {
      setItemsSummary('')
      setOrderTotal('0.00')
      setTaxAmount('0.00')
    }
  }

  const handleSelectMenuItem = (itemId: string) => {
    const found = menuItems.find((m) => m.id === itemId)
    if (!found) return
    const existing = selectedItems.find((s) => s.id === found.id)
    const next = existing
      ? selectedItems.map((s) =>
          s.id === found.id ? { ...s, qty: s.qty + 1 } : s
        )
      : [...selectedItems, { id: found.id, name: found.name, price: found.price, qty: 1 }]
    syncSummaryAndTotal(next)
    setPickerValue('')
  }

  const updateItemQty = (id: string, delta: number) => {
    const next = selectedItems
      .map((it) => (it.id === id ? { ...it, qty: it.qty + delta } : it))
      .filter((it) => it.qty > 0)
    syncSummaryAndTotal(next)
  }

  const handleCustomerSelect = (val: string) => {
    setSelectedCustomerId(val)
    if (val === 'custom') {
      setCustomerName('')
      setCustomerPhone('')
      setCustomerEmail('')
      setDropoffAddress('')
      return
    }
    const found = customers.find((c) => c.id === val)
    if (found) {
      setCustomerName(found.fullName)
      setCustomerPhone(found.phone && found.phone !== '—' ? found.phone : '')
      setCustomerEmail(found.email && found.email !== '—' ? found.email : '')
      setDropoffAddress(found.defaultAddress)
      if (zones.some((z) => z.name === found.zone)) {
        setZone(found.zone)
      }
    }
  }

  const handlePartnerChange = (nextPartnerName: string) => {
    setPartnerName(nextPartnerName)
    if (!editOrder) {
      setSelectedItems([])
      setItemsSummary('')
      setOrderTotal('0.00')
      setTaxAmount('0.00')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customerName.trim() || !dropoffAddress.trim() || !itemsSummary.trim()) return

    const restMeta = getRestaurantMeta(
      partnerName || editOrder?.partnerName,
      selectedPartner?.address ?? editOrder?.pickupAddress,
      selectedPartner?.phone ?? editOrder?.pickupPhone
    )

    if (editOrder) {
      updateOrder({
        ...editOrder,
        customerId:
          selectedCustomerId !== 'custom'
            ? selectedCustomerId
            : editOrder.customerId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || '—',
        customerEmail: customerEmail.trim() || undefined,
        partnerId: selectedPartner?.id ?? editOrder.partnerId,
        partnerName: partnerName || editOrder.partnerName,
        pickupAddress: restMeta.address,
        pickupPhone: restMeta.phone,
        dropoffAddress: dropoffAddress.trim(),
        zone,
        courierId: selectedCourier ? selectedCourier.id : null,
        courierName: selectedCourier ? selectedCourier.fullName : null,
        courierPhone: selectedCourier ? selectedCourier.phone : null,
        vehicleTier: selectedCourier ? selectedCourier.vehicleType : vehicleTier,
        itemsSummary: itemsSummary.trim(),
        orderItems:
          selectedItems.length > 0
            ? selectedItems.map((it) => ({
                id: it.id,
                name: it.name,
                price: it.price,
                qty: it.qty,
              }))
            : editOrder.orderItems,
        orderTotal: Number(orderTotal) || 0,
        deliveryFee: Number(deliveryFee) || 0,
        tipAmount: Number(tipAmount) || 0,
        taxAmount: Number(taxAmount) || 0,
        paymentMethod: paymentMethod.trim() || 'Card',
        deliveryInstruction: deliveryInstruction.trim() || undefined,
        shipdayOrderId: shipdayOrderId.trim() || undefined,
        trackingLink: trackingLink.trim() || undefined,
      })
    } else {
      addOrder(
        {
          customerId:
            selectedCustomerId !== 'custom' ? selectedCustomerId : undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim() || '+17204293989',
          customerEmail: customerEmail.trim() || undefined,
          partnerId: selectedPartner?.id,
          partnerName,
          pickupAddress: restMeta.address,
          pickupPhone: restMeta.phone,
          dropoffAddress: dropoffAddress.trim(),
          zone,
          courierId: selectedCourier ? selectedCourier.id : null,
          courierName: selectedCourier ? selectedCourier.fullName : null,
          courierPhone: selectedCourier ? selectedCourier.phone : null,
          vehicleTier: selectedCourier ? selectedCourier.vehicleType : vehicleTier,
          itemsSummary: itemsSummary.trim(),
          orderItems:
            selectedItems.length > 0
              ? selectedItems.map((it) => ({
                  id: it.id,
                  name: it.name,
                  price: it.price,
                  qty: it.qty,
                }))
              : undefined,
          orderTotal: Number(orderTotal) || 0,
          deliveryFee: Number(deliveryFee) || 5.5,
          tipAmount: Number(tipAmount) || 0,
          taxAmount: Number(taxAmount) || 0,
          paymentMethod: paymentMethod.trim() || 'Card',
          deliveryInstruction: deliveryInstruction.trim() || undefined,
          etaMinutes: 25,
          status: selectedCourier ? 'Assigned' : 'Pending',
        },
        { pushToShipday: true }
      )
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
              : 'Enter customer, restaurant, items, and delivery details to dispatch.'}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-6">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">
              Select Existing Customer
            </Label>
            <Select value={selectedCustomerId} onValueChange={handleCustomerSelect}>
              <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] bg-white text-xs">
                <SelectValue placeholder="Choose saved customer or new..." />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                <SelectItem value="custom" className="text-xs font-medium text-[#c83c14]">
                  + New / Custom Customer
                </SelectItem>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    {c.fullName} — {c.email !== '—' ? c.email : c.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Customer Phone *</Label>
              <Input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. (720) 555-0199"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Customer Email</Label>
              <Input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@ghostcouriers.com"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Restaurant Partner</Label>
              <Select value={partnerName} onValueChange={handlePartnerChange}>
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

          {/* Menu Items Dropdown */}
          <div className="space-y-2">
            <Label className="text-xs font-medium text-[#211c18]">Order Items *</Label>
            <Select value={pickerValue} onValueChange={handleSelectMenuItem}>
              <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] bg-white text-xs">
                <SelectValue placeholder="Select menu item to add..." />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                {restaurantMenu.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {item.name} — ${item.price.toFixed(2)} ({item.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedItems.length > 0 && (
              <div className="space-y-1.5 rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-2.5">
                {selectedItems.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between gap-2 rounded border border-[#e6dfd6] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-[#211c18]">{it.name}</span>
                      <span className="ml-2 text-[#6a625a]">
                        ${(it.price * it.qty).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateItemQty(it.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[#e6dfd6] text-[#6a625a] hover:bg-[#f5efe7]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-semibold text-[#211c18]">
                        {it.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty(it.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded border border-[#e6dfd6] text-[#6a625a] hover:bg-[#f5efe7]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateItemQty(it.id, -it.qty)}
                        className="ml-1 flex h-6 w-6 items-center justify-center rounded text-[#a3220d] hover:bg-[#ffe5d9]"
                        aria-label="Remove item"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Input
              required
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder="Selected items summary appears here..."
              className="h-9 rounded-md border-[#e6dfd6] text-xs"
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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Subtotal ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={orderTotal}
                onChange={(e) => setOrderTotal(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Delivery ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Tax ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#211c18]">Tip ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-[#211c18]">Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                <SelectItem value="Card" className="text-xs">
                  Card
                </SelectItem>
                <SelectItem value="Cash on Delivery" className="text-xs">
                  Cash on Delivery
                </SelectItem>
                <SelectItem value="Stripe Online" className="text-xs">
                  Stripe Online
                </SelectItem>
              </SelectContent>
            </Select>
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

          {editOrder && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-[#211c18]">Shipday Order ID</Label>
                <Input
                  value={shipdayOrderId}
                  onChange={(e) => setShipdayOrderId(e.target.value)}
                  placeholder="Auto-generated by Shipday"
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
            </div>
          )}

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
