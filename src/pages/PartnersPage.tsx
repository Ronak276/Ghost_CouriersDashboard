import { useMemo, useState } from 'react'
import { MoreVertical, Pencil, Plus, Store, Trash2 } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'
import type { Partner } from '@/types'

export function PartnersPage() {
  const {
    partners,
    zones,
    loadingDb,
    addPartner,
    addMenuItem,
    updatePartner,
    deletePartner,
    togglePartnerStatus,
  } = useDashboard()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Partner | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Partner | null>(null)
  const [menuPartner, setMenuPartner] = useState<Partner | null>(null)
  const [menuError, setMenuError] = useState('')
  const [savingMenuItem, setSavingMenuItem] = useState(false)

  const handleMenuSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!menuPartner || savingMenuItem) return

    const form = new FormData(event.currentTarget)
    const itemName = String(form.get('name') ?? '').trim()
    const itemCategory = String(form.get('category') ?? '').trim()
    const price = Number(form.get('price'))
    if (!itemName || !itemCategory || !Number.isFinite(price) || price < 0) {
      setMenuError('Enter an item name, category, and valid price.')
      return
    }

    setMenuError('')
    setSavingMenuItem(true)
    try {
      await addMenuItem({ restaurantId: menuPartner.id, name: itemName, category: itemCategory, price })
      setMenuPartner(null)
    } catch (error) {
      setMenuError(error instanceof Error ? error.message : 'Could not save the menu item.')
    } finally {
      setSavingMenuItem(false)
    }
  }

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Restaurant')
  const [address, setAddress] = useState('')
  const [zone, setZone] = useState(zones[0]?.name ?? 'Capitol Hill')
  const [contactName, setContactName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [commissionRate, setCommissionRate] = useState('16')

  const openCreate = () => {
    setEditing(null)
    setName('')
    setCategory('Restaurant')
    setAddress('')
    setZone(zones[0]?.name ?? 'Capitol Hill')
    setContactName('')
    setPhone('')
    setEmail('')
    setCommissionRate('16')
    setSheetOpen(true)
  }

  const openEdit = (p: Partner) => {
    setEditing(p)
    setName(p.name)
    setCategory(p.category)
    setAddress(p.address)
    setZone(p.zone)
    setContactName(p.contactName)
    setPhone(p.phone)
    setEmail(p.email)
    setCommissionRate(String(p.commissionRate))
    setSheetOpen(true)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return partners.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter
      const matchesZone = zoneFilter === 'ALL' || p.zone === zoneFilter
      return matchesSearch && matchesStatus && matchesZone
    })
  }, [partners, search, statusFilter, zoneFilter])

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  const totalVolume = partners.reduce((acc, p) => acc + p.monthlyVolume, 0)
  const totalOrders = partners.reduce((acc, p) => acc + p.ordersCount, 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !address.trim()) return

    if (editing) {
      updatePartner({
        ...editing,
        name: name.trim(),
        category: category.trim() || 'Restaurant',
        address: address.trim(),
        zone,
        contactName: contactName.trim() || editing.contactName,
        phone: phone.trim() || editing.phone,
        email: email.trim() || editing.email,
        commissionRate: Number(commissionRate) || 16,
      })
    } else {
      addPartner({
        name: name.trim(),
        category: category.trim(),
        address: address.trim(),
        zone,
        contactName: contactName.trim() || 'Daily 9 AM–10 PM',
        phone: phone.trim() || '(303) 555-0140',
        email: email.trim() || 'orders@partner.com',
        commissionRate: Number(commissionRate) || 16,
        status: 'Active',
      })
    }
    setSheetOpen(false)
    setEditing(null)
  }

  return (
    <div>
      <PageHeader
        icon={Store}
        title="Restaurant Partners"
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Restaurant
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Partners"
          value={`${partners.length} Merchants`}
          subtext="Synced from Supabase restaurants"
        />
        <KpiCard
          label="Active Integrations"
          value={`${partners.filter((p) => p.status === 'Active').length} Active`}
          subtext="Online & accepting orders"
        />
        <KpiCard
          label="Total Partner Orders"
          value={totalOrders.toLocaleString()}
          subtext="Across active orders table"
        />
        <KpiCard
          label="Order Volume"
          value={`$${totalVolume.toLocaleString()}`}
          subtext="Computed from Supabase orders"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder="Search restaurant, cuisine, description..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={(v) => {
          setStatusFilter(v)
          setPage(1)
        }}
        primaryFilterOptions={[
          { label: `All Status (${partners.length})`, value: 'ALL' },
          { label: 'Active', value: 'Active' },
          { label: 'Onboarding', value: 'Onboarding' },
          { label: 'Paused', value: 'Paused' },
        ]}
        secondaryFilterValue={zoneFilter}
        onSecondaryFilterChange={(v) => {
          setZoneFilter(v)
          setPage(1)
        }}
        secondaryFilterOptions={[
          { label: 'All Zones', value: 'ALL' },
          ...zones.map((z) => ({ label: z.name, value: z.name })),
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="w-10 px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                #
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Restaurant
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Description / Address
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Hours / ETA
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Orders
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Volume
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
              </TableHead>
              <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Online
              </TableHead>
              <TableHead className="w-14 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-28 text-center text-sm text-[#6a625a]"
                >
                  {loadingDb
                    ? 'Loading restaurants from Supabase...'
                    : 'No restaurants found in database.'}
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((partner, idx) => (
                <TableRow
                  key={partner.id}
                  className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                >
                  <TableCell className="px-4 text-xs text-[#6a625a]">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-[#211c18]">
                      {partner.name}
                    </div>
                    <div className="text-[11px] text-[#6a625a]">
                      {partner.category}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-[#6a625a]">
                    {partner.address}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium text-[#211c18]">
                      {partner.contactName}
                    </div>
                    <div className="text-[11px] text-[#6a625a]">
                      {partner.zone}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#211c18]">
                    {partner.ordersCount}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#211c18]">
                    ${partner.monthlyVolume.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={partner.status} />
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={partner.status === 'Active'}
                      onCheckedChange={() => togglePartnerStatus(partner.id)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-md text-[#6a625a]"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="rounded-md border-[#e6dfd6] bg-white"
                      >
                        <DropdownMenuItem onSelect={() => {
                          setMenuError('')
                          setMenuPartner(partner)
                        }}>
                          <Plus className="size-4" />
                          Add Menu Item
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openEdit(partner)}>
                          <Pencil className="mr-2 h-3.5 w-3.5" />
                          Edit Restaurant
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(partner)}
                          className="text-[#a3220d] focus:text-[#a3220d]"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Delete Restaurant
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="restaurants"
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              {editing ? `Edit ${editing.name}` : 'Onboard Restaurant Partner'}
            </SheetTitle>
            <SheetDescription className="text-xs text-[#6a625a]">
              {editing
                ? 'Update restaurant details in Supabase.'
                : 'Add a Denver restaurant or business to Ghost Couriers.'}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Business Name *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Poke Club"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Cuisine / Category</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description / Pickup Address *</Label>
              <Input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="1500 Wazee St, Denver, CO 80202"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Operating Hours</Label>
                <Input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Daily 9 AM–10 PM"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Commission %</Label>
                <Input
                  type="number"
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSheetOpen(false)}
                className="rounded-md border-[#e6dfd6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
              >
                {editing ? 'Save Changes' : 'Add Restaurant'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <Dialog open={Boolean(menuPartner)} onOpenChange={(open) => {
        if (!open && !savingMenuItem) setMenuPartner(null)
      }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl sm:max-w-md" showCloseButton={!savingMenuItem}>
          <DialogHeader className="pr-6 text-left">
            <DialogTitle>Add Menu Item</DialogTitle>
            <DialogDescription>{menuPartner?.name}</DialogDescription>
          </DialogHeader>
          {menuPartner && (
            <form className="grid gap-4" onSubmit={handleMenuSubmit}>
              <div className="grid gap-2">
                <Label htmlFor="partner-menu-name">Item Name</Label>
                <Input id="partner-menu-name" name="name" required disabled={savingMenuItem} />
              </div>
              <div className="grid gap-4 min-[420px]:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="partner-menu-category">Category</Label>
                  <Input id="partner-menu-category" name="category" defaultValue="Mains" required disabled={savingMenuItem} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="partner-menu-price">Price (USD)</Label>
                  <Input id="partner-menu-price" name="price" type="number" min="0" step="0.01" required disabled={savingMenuItem} />
                </div>
              </div>
              {menuError && <p role="alert" className="text-sm text-destructive">{menuError}</p>}
              <DialogFooter className="border-t pt-4">
                <Button type="button" variant="outline" disabled={savingMenuItem} onClick={() => setMenuPartner(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingMenuItem}>
                  {savingMenuItem ? 'Saving…' : 'Save Menu Item'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <DeleteConfirmSheet
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? 'Restaurant'}?`}
        description={`This will permanently remove "${deleteTarget?.name ?? ''}" from the Supabase restaurants table.`}
        confirmLabel="Delete Restaurant"
        onConfirm={() => {
          if (deleteTarget) deletePartner(deleteTarget.id)
        }}
      />
    </div>
  )
}
