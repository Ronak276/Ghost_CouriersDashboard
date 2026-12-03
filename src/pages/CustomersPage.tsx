import { useId, useMemo, useState } from 'react'
import { Eye, MoreVertical, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { CustomerDetailSheet } from '@/components/customers/CustomerDetailSheet'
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  const customerFormId = useId()
  const {
    customers,
    zones,
    loadingDb,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  } = useDashboard()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [open, setOpen] = useState(false)
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null)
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
          <Button
            size="sm"
            onClick={openCreate}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Customer
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Customers"
          value={`${customers.length} Accounts`}
          subtext={`${customers.filter((c) => c.totalOrders > 0).length} with order history`}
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
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === 'list' ? (
        <div className="overflow-x-auto rounded-md border border-[#e6dfd6] bg-white">
          <Table className="w-full table-auto">
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent [&>th]:px-2.5">
                <TableHead className="w-10 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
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
                <TableHead className="w-12 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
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
                    onClick={() => setDetailCustomer(c)}
                    className="cursor-pointer border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5] [&>td]:px-2.5"
                  >
                    <TableCell className="text-xs text-[#6a625a]">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell className="max-w-[160px] truncate font-semibold text-[#211c18]" title={c.fullName}>
                      {c.fullName}
                    </TableCell>
                    <TableCell className="max-w-[190px]">
                      <div className="truncate text-xs text-[#211c18]" title={c.email}>
                        {c.email}
                      </div>
                      <div className="truncate text-[11px] text-[#6a625a]">
                        {c.phone}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-[#6a625a]" title={c.defaultAddress}>
                      {c.defaultAddress}
                    </TableCell>
                    <TableCell className="max-w-[115px] truncate text-xs font-medium text-[#211c18]" title={c.zone}>
                      {c.zone}
                    </TableCell>
                    <TableCell className="text-xs font-semibold tabular-nums text-[#211c18]">
                      {c.totalOrders}
                    </TableCell>
                    <TableCell className="text-xs font-semibold tabular-nums text-[#211c18]">
                      ${c.totalSpend.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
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
                          <DropdownMenuItem onClick={() => setDetailCustomer(c)}>
                            <Eye className="mr-2 h-3.5 w-3.5" />
                            View Customer
                          </DropdownMenuItem>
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
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {paginated.length === 0 ? (
            <div className="col-span-full rounded-md border border-[#e6dfd6] bg-white p-10 text-center text-sm text-[#6a625a]">
              {loadingDb
                ? 'Loading customers from Supabase...'
                : 'No customers in database yet.'}
            </div>
          ) : (
            paginated.map((c) => {
              const initials = c.fullName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() ?? '')
                .join('') || 'CU'

              return (
                <div
                  key={c.id}
                  onClick={() => setDetailCustomer(c)}
                  className="ghost-card-hover flex min-h-[215px] min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-md border border-[#e6dfd6] bg-white p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6dfd6] bg-[#faf7f2] text-xs font-bold text-[#211c18]">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#211c18]" title={c.fullName}>
                            {c.fullName}
                          </div>
                          <div className="truncate text-[11px] font-medium text-[#6a625a]">
                            {c.zone}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0">
                        <StatusBadge status={c.status} />
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-[#6a625a]">
                      <div className="truncate text-[#211c18]" title={c.email}>
                        {c.email}
                      </div>
                      <div className="truncate">{c.phone}</div>
                      <p className="line-clamp-2 text-[11px]" title={c.defaultAddress}>
                        {c.defaultAddress}
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between gap-2 border-t border-[#e6dfd6] pt-2.5 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-medium text-[#6a625a]">
                      {c.totalOrders} orders
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-bold tabular-nums text-[#0b6f86]">
                        ${c.totalSpend.toFixed(2)}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="rounded-md text-[#6a625a]"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-md border-[#e6dfd6] bg-white"
                        >
                          <DropdownMenuItem onClick={() => setDetailCustomer(c)}>
                            <Eye className="mr-2 h-3.5 w-3.5" />
                            View Customer
                          </DropdownMenuItem>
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
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      <TablePagination
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="customers"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-xl border-[#e6dfd6] bg-white p-0 shadow-xl"
        >
          <DialogHeader className="shrink-0 border-b border-[#e6dfd6] px-5 py-4 pr-12 text-left sm:px-6 sm:pr-12">
            <DialogTitle className="break-words text-lg font-semibold leading-snug">
              {editing ? `Edit ${editing.fullName}` : 'Add Customer'}
            </DialogTitle>
          </DialogHeader>
          <form id={customerFormId} onSubmit={handleSubmit} className="grid min-h-0 gap-4 overflow-y-auto px-5 py-5 sm:px-6">
            <div className="grid gap-2">
              <Label htmlFor={`${customerFormId}-name`}>Full Name *</Label>
              <Input
                id={`${customerFormId}-name`}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 border-[#e6dfd6]"
              />
            </div>
            <div className="grid gap-4 min-[420px]:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor={`${customerFormId}-email`}>Email</Label>
                <Input
                  id={`${customerFormId}-email`}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 border-[#e6dfd6]"
                />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor={`${customerFormId}-phone`}>Phone</Label>
                <Input
                  id={`${customerFormId}-phone`}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 border-[#e6dfd6]"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${customerFormId}-address`}>Default Dropoff Address</Label>
              <Input
                id={`${customerFormId}-address`}
                value={defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                className="h-10 border-[#e6dfd6]"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${customerFormId}-zone`}>Zone</Label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger id={`${customerFormId}-zone`} className="w-full border-[#e6dfd6] data-[size=default]:h-10">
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
          </form>
          <DialogFooter className="shrink-0 flex-row flex-wrap justify-end gap-2 border-t border-[#e6dfd6] bg-[#faf8f5] px-5 py-4 sm:px-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-10 border-[#e6dfd6] bg-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={customerFormId}
              className="h-10 bg-[#c83c14] text-white hover:bg-[#a92f0d]"
            >
              {editing ? 'Save Changes' : 'Save Customer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustomerDetailSheet
        customer={detailCustomer}
        open={Boolean(detailCustomer)}
        onOpenChange={(o) => !o && setDetailCustomer(null)}
        onEdit={(c) => openEdit(c)}
      />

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
