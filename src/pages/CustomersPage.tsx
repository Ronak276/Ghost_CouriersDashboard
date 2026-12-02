import { useMemo, useState } from 'react'
import { MoreVertical, Pencil, Plus, RefreshCw, Trash2, Users } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { Button } from '@/components/ui/button'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'
import type { Customer } from '@/types'

export function CustomersPage() {
  const {
    customers,
    zones,
    loadingDb,
    refreshFromDb,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  } = useDashboard()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [defaultAddress, setDefaultAddress] = useState('')
  const [zone, setZone] = useState(zones[0]?.name ?? 'Capitol Hill')

  const openCreate = () => {
    setEditing(null)
    setFullName('')
    setEmail('')
    setPhone('')
    setDefaultAddress('')
    setZone(zones[0]?.name ?? 'Capitol Hill')
    setOpen(true)
  }

  const openEdit = (c: Customer) => {
    setEditing(c)
    setFullName(c.fullName)
    setEmail(c.email)
    setPhone(c.phone)
    setDefaultAddress(c.defaultAddress)
    setZone(c.zone)
    setOpen(true)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers.filter((c) => {
      const mSearch =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.defaultAddress.toLowerCase().includes(q)
      const mStatus = statusFilter === 'ALL' || c.status === statusFilter
      return mSearch && mStatus
    })
  }, [customers, search, statusFilter])

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim()) return

    if (editing) {
      updateCustomer({
        ...editing,
        fullName: fullName.trim(),
        email: email.trim() || editing.email,
        phone: phone.trim() || '—',
        defaultAddress: defaultAddress.trim() || 'Denver, CO',
        zone,
      })
    } else {
      addCustomer({
        fullName: fullName.trim(),
        email: email.trim() || 'customer@ghostcouriers.com',
        phone: phone.trim() || '(303) 555-0188',
        defaultAddress: defaultAddress.trim() || 'Denver, CO',
        zone,
        status: 'Active',
      })
    }
    setOpen(false)
    setEditing(null)
  }

  return (
    <div>
      <PageHeader
        icon={Users}
        title="Customers Directory"
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refreshFromDb()}
              disabled={loadingDb}
              className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18] hover:bg-[#fffaf5]"
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${loadingDb ? 'animate-spin' : ''}`}
              />
              Sync DB
            </Button>
            <Button
              size="sm"
              onClick={openCreate}
              className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Customer
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Customers"
          value={`${customers.length} Accounts`}
          subtext="Synced from Supabase customer_sessions"
        />
        <KpiCard
          label="VIP Subscribers"
          value={`${customers.filter((c) => c.status === 'VIP').length} VIP`}
          subtext="5+ lifetime deliveries"
        />
        <KpiCard
          label="Lifetime Orders"
          value={customers.reduce((a, c) => a + c.totalOrders, 0)}
          subtext="Across active customer base"
        />
        <KpiCard
          label="Total Customer Spend"
          value={`$${customers
            .reduce((a, c) => a + c.totalSpend, 0)
            .toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext="Computed from Supabase orders"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search customer name, email, address..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={setStatusFilter}
        primaryFilterOptions={[
          { label: `All Status (${customers.length})`, value: 'ALL' },
          { label: 'Active', value: 'Active' },
          { label: 'VIP', value: 'VIP' },
          { label: 'Flagged', value: 'Flagged' },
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
                Customer
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Contact
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Default Address
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Zone
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Orders
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Total Spend
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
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
                    ? 'Loading customers from Supabase...'
                    : 'No customers in database yet.'}
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((c, idx) => (
                <TableRow
                  key={c.id}
                  className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                >
                  <TableCell className="px-4 text-xs text-[#6a625a]">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell className="font-semibold text-[#211c18]">
                    {c.fullName}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-[#211c18]">{c.email}</div>
                    <div className="text-[11px] text-[#6a625a]">{c.phone}</div>
                  </TableCell>
                  <TableCell className="text-xs text-[#6a625a]">
                    {c.defaultAddress}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-[#211c18]">
                    {c.zone}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#211c18]">
                    {c.totalOrders}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#211c18]">
                    ${c.totalSpend.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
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
                        <DropdownMenuItem onClick={() => openEdit(c)}>
                          <Pencil className="mr-2 h-3.5 w-3.5" />
                          Edit Customer
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(c)}
                          className="text-[#a3220d] focus:text-[#a3220d]"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Delete Customer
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
        itemLabel="customers"
      />

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              {editing ? `Edit ${editing.fullName}` : 'Add Customer'}
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-4 pb-6">
            <div className="space-y-1.5">
              <Label className="text-xs">Full Name *</Label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Default Dropoff Address</Label>
              <Input
                value={defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Zone</Label>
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
            <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="rounded-md border-[#e6dfd6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
              >
                {editing ? 'Save Changes' : 'Save Customer'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <DeleteConfirmSheet
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.fullName ?? 'Customer'}?`}
        description={`This will permanently delete "${deleteTarget?.fullName ?? ''}" from Supabase customer_sessions.`}
        confirmLabel="Delete Customer"
        onConfirm={() => {
          if (deleteTarget) deleteCustomer(deleteTarget.id)
        }}
      />
    </div>
  )
}
