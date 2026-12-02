import { useMemo, useState } from 'react'
import { Bike, MoreVertical, Pencil, Plus, Trash2, UserCheck, UserX } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'
import type { Courier, CourierShift, CourierStatus, VehicleType } from '@/types'

export function CouriersPage() {
  const {
    couriers,
    zones,
    addCourier,
    updateCourier,
    deleteCourier,
    updateCourierStatus,
  } = useDashboard()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [vehicleFilter, setVehicleFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Courier | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Courier | null>(null)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [vehicleType, setVehicleType] = useState<VehicleType>('E-Bike')
  const [assignedZone, setAssignedZone] = useState(zones[0]?.name ?? 'Capitol Hill')
  const [shift, setShift] = useState<CourierShift>('ALL')

  const openCreate = () => {
    setEditing(null)
    setFullName('')
    setEmail('')
    setPhone('')
    setVehicleType('E-Bike')
    setAssignedZone(zones[0]?.name ?? 'Capitol Hill')
    setShift('ALL')
    setAddOpen(true)
  }

  const openEdit = (c: Courier) => {
    setEditing(c)
    setFullName(c.fullName)
    setEmail(c.email)
    setPhone(c.phone)
    setVehicleType(c.vehicleType)
    setAssignedZone(c.assignedZone)
    setShift(c.shift)
    setAddOpen(true)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return couriers.filter((c) => {
      const matchesSearch =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.assignedZone.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter
      const matchesVehicle = vehicleFilter === 'ALL' || c.vehicleType === vehicleFilter
      return matchesSearch && matchesStatus && matchesVehicle
    })
  }, [couriers, search, statusFilter, vehicleFilter])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, pageSize])

  const onDeliveryCount = couriers.filter((c) => c.status === 'On Delivery').length
  const activeCount = couriers.filter(
    (c) => c.status === 'Active' || c.status === 'On Delivery'
  ).length
  const offlineCount = couriers.filter(
    (c) => c.status === 'Offline' || c.status === 'Suspended'
  ).length

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim() || !email.trim()) return
    if (editing) {
      updateCourier({
        ...editing,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || editing.phone,
        vehicleType,
        assignedZone,
        shift,
      })
    } else {
      addCourier({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || '(720) 555-0190',
        vehicleType,
        assignedZone,
        shift,
        status: 'Active',
      })
    }
    setAddOpen(false)
    setEditing(null)
  }

  return (
    <div>
      <PageHeader
        icon={Bike}
        title="Courier Fleet Management"
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Courier
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Fleet Accounts"
          value={`${couriers.length} Couriers`}
          subtext={`Across ${zones.length} Denver delivery zones`}
        />
        <KpiCard
          label="Active On Delivery"
          value={`${onDeliveryCount} Riders`}
          subtext="Currently fulfilling live orders"
        />
        <KpiCard
          label="Active Accounts"
          value={`${activeCount} Active`}
          subtext="Full dispatch & mobile access"
        />
        <KpiCard
          label="Offline / Suspended"
          value={`${offlineCount} Inactive`}
          subtext="Off-shift or access suspended"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder="Search name, email, phone, zone..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={(v) => {
          setStatusFilter(v)
          setPage(1)
        }}
        primaryFilterOptions={[
          { label: `All Status (${couriers.length})`, value: 'ALL' },
          { label: 'Active', value: 'Active' },
          { label: 'On Delivery', value: 'On Delivery' },
          { label: 'Offline', value: 'Offline' },
          { label: 'Suspended', value: 'Suspended' },
        ]}
        secondaryFilterValue={vehicleFilter}
        onSecondaryFilterChange={(v) => {
          setVehicleFilter(v)
          setPage(1)
        }}
        secondaryFilterOptions={[
          { label: 'All Vehicles', value: 'ALL' },
          { label: 'E-Bike', value: 'E-Bike' },
          { label: 'Cargo Bike', value: 'Cargo Bike' },
          { label: 'Car', value: 'Car' },
          { label: 'Scooter', value: 'Scooter' },
        ]}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === 'list' ? (
        <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
          <Table>
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
                <TableHead className="w-10 px-4">
                  <Checkbox
                    checked={
                      paginated.length > 0 &&
                      paginated.every((c) => selectedIds.includes(c.id))
                    }
                    onCheckedChange={(checked) =>
                      setSelectedIds(checked ? paginated.map((c) => c.id) : [])
                    }
                  />
                </TableHead>
                <TableHead className="w-10 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  #
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Full Name
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Email Address
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Phone Number
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Vehicle
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Assigned Zone
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Shift
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Status
                </TableHead>
                <TableHead className="w-16 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((courier, idx) => (
                <TableRow
                  key={courier.id}
                  className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                >
                  <TableCell className="px-4">
                    <Checkbox
                      checked={selectedIds.includes(courier.id)}
                      onCheckedChange={(checked) =>
                        setSelectedIds((prev) =>
                          checked
                            ? [...prev, courier.id]
                            : prev.filter((i) => i !== courier.id)
                        )
                      }
                    />
                  </TableCell>
                  <TableCell className="text-xs text-[#6a625a]">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 font-semibold text-[#211c18]">
                      <span>{courier.fullName}</span>
                      {(courier.vehicleType === 'E-Bike' ||
                        courier.vehicleType === 'Cargo Bike') && (
                        <Bike className="h-3.5 w-3.5 text-[#c83c14]" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-[#6a625a]">
                    {courier.email}
                  </TableCell>
                  <TableCell className="text-xs text-[#211c18]">
                    {courier.phone}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded border border-[#e6dfd6] bg-white px-2.5 py-0.5 text-xs font-medium text-[#211c18]">
                      {courier.vehicleType}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-[#211c18]">
                    {courier.assignedZone}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded border border-[#e6dfd6] bg-[#fcfbfa] px-2 py-0.5 text-[11px] font-semibold text-[#6a625a]">
                      {courier.shift}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={courier.status} />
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
                        <DropdownMenuItem onClick={() => openEdit(courier)}>
                          <Pencil className="mr-2 h-3.5 w-3.5" />
                          Edit Courier
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {(['Active', 'On Delivery', 'Offline', 'Suspended'] as CourierStatus[]).map(
                          (st) => (
                            <DropdownMenuItem
                              key={st}
                              onClick={() => updateCourierStatus(courier.id, st)}
                            >
                              {st === 'Suspended' ? (
                                <UserX className="mr-2 h-3.5 w-3.5 text-[#a3220d]" />
                              ) : (
                                <UserCheck className="mr-2 h-3.5 w-3.5" />
                              )}
                              Mark {st}
                            </DropdownMenuItem>
                          )
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(courier)}
                          className="text-[#a3220d] focus:text-[#a3220d]"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Delete Courier
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((courier) => (
            <div
              key={courier.id}
              className="ghost-card-hover rounded-md border border-[#e6dfd6] bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#211c18]">{courier.fullName}</span>
                <StatusBadge status={courier.status} />
              </div>
              <p className="mt-1 text-xs text-[#6a625a]">{courier.email}</p>
              <div className="mt-3 flex items-center justify-between border-t border-[#e6dfd6] pt-2.5 text-xs">
                <span className="rounded border border-[#e6dfd6] px-2 py-0.5 font-medium">
                  {courier.vehicleType}
                </span>
                <span className="text-[#6a625a]">{courier.assignedZone}</span>
                <span className="font-semibold text-[#216446]">
                  ★ {courier.rating.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <TablePagination
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="couriers"
      />

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-lg">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              {editing ? `Edit ${editing.fullName}` : 'Add New Courier Rider'}
            </SheetTitle>
            <SheetDescription className="text-xs text-[#6a625a]">
              {editing
                ? 'Update rider contact, vehicle type, zone, or shift.'
                : 'Onboard a rider or driver to Ghost Couriers Denver fleet.'}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="space-y-1.5">
              <Label className="text-xs">Full Name *</Label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mateo Silva"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Email *</Label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mateo@ghostcouriers.com"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Phone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(720) 555-0123"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Vehicle</Label>
                <Select
                  value={vehicleType}
                  onValueChange={(v) => setVehicleType(v as VehicleType)}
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
              <div className="space-y-1.5">
                <Label className="text-xs">Zone</Label>
                <Select value={assignedZone} onValueChange={setAssignedZone}>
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
              <div className="space-y-1.5">
                <Label className="text-xs">Shift</Label>
                <Select
                  value={shift}
                  onValueChange={(v) => setShift(v as CourierShift)}
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['AM', 'PM', 'ALL'] as CourierShift[]).map((s) => (
                      <SelectItem key={s} value={s} className="text-xs">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                className="rounded-md border-[#e6dfd6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
              >
                {editing ? 'Save Changes' : 'Add Courier'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <DeleteConfirmSheet
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.fullName ?? 'Courier'}?`}
        description={`This will permanently remove "${deleteTarget?.fullName ?? ''}" from the courier fleet.`}
        confirmLabel="Delete Courier"
        onConfirm={() => {
          if (deleteTarget) deleteCourier(deleteTarget.id)
        }}
      />
    </div>
  )
}
