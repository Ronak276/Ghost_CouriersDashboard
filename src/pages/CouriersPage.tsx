import { useMemo, useState } from 'react'
import { Bike, Eye, MapPin, MoreVertical, Pencil, Plus, /* RefreshCw, */ Trash2, UserCheck, UserX } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { CourierDetailSheet } from '@/components/couriers/CourierDetailSheet'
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
    // loadingDb,
    // refreshFromDb,
    addCourier,
    updateCourier,
    deleteCourier,
    updateCourierStatus,
  } = useDashboard()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [activityFilter, setActivityFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Courier | null>(null)
  const [detailCourier, setDetailCourier] = useState<Courier | null>(null)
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
        c.id.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.vehicleLabel ?? '').toLowerCase().includes(q) ||
        c.assignedZone.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter
      const matchesActivity =
        activityFilter === 'ALL' ||
        (activityFilter === 'WITH_DELIVERIES' && c.completedDeliveries > 0) ||
        (activityFilter === 'HAS_GPS' && c.lat != null && c.lng != null) ||
        (activityFilter === 'NO_DELIVERIES' && c.completedDeliveries === 0)
      return matchesSearch && matchesStatus && matchesActivity
    })
  }, [couriers, search, statusFilter, activityFilter])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, pageSize])

  const onDeliveryCount = couriers.filter((c) => c.status === 'On Delivery').length
  const activeCount = couriers.filter(
    (c) => c.status === 'Active' || c.status === 'On Delivery' || c.isOnShift
  ).length
  const totalCompleted = couriers.reduce((sum, c) => sum + (c.completedDeliveries ?? 0), 0)
  const totalEarnings = couriers.reduce((sum, c) => sum + (c.totalEarnings ?? 0), 0)
  const totalMiles = couriers.reduce((sum, c) => sum + (c.totalDistanceMiles ?? 0), 0)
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
        title="Carriers Fleet Management"
        actions={
          <>
            {/* <Button
              variant="outline"
              size="sm"
              disabled={loadingDb}
              onClick={() => void refreshFromDb()}
              className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18] hover:bg-[#fffaf5]"
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loadingDb ? 'animate-spin' : ''}`} />
              Sync Shipday
            </Button> */}
            <Button
              size="sm"
              onClick={openCreate}
              className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Carrier
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Carriers"
          value={`${couriers.length} Carriers`}
          subtext={`${couriers.filter((c) => c.isActiveAccount !== false).length} active accounts`}
        />
        <KpiCard
          label="On-Shift / Live"
          value={`${activeCount} Online`}
          subtext={`${onDeliveryCount} on delivery • ${offlineCount} off-shift`}
        />
        <KpiCard
          label="Completed Deliveries"
          value={`${totalCompleted} Done`}
          subtext={`${couriers.filter((c) => c.completedDeliveries > 0).length} riders fulfilled orders`}
        />
        <KpiCard
          label="Shipday Driver Pay"
          value={`$${totalEarnings.toFixed(2)}`}
          subtext={`${totalMiles.toFixed(1)} total miles logged`}
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder="Search ID, name, email, phone, tag..."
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
        secondaryFilterValue={activityFilter}
        onSecondaryFilterChange={(v) => {
          setActivityFilter(v)
          setPage(1)
        }}
        secondaryFilterOptions={[
          { label: 'All Activity', value: 'ALL' },
          { label: 'With Deliveries', value: 'WITH_DELIVERIES' },
          { label: 'Live GPS Pin', value: 'HAS_GPS' },
          { label: 'Zero Deliveries', value: 'NO_DELIVERIES' },
        ]}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === 'list' ? (
        <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
          <Table className="w-full table-auto">
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent [&>th]:px-2.5">
                <TableHead className="w-9">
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
                <TableHead className="w-8 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  #
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Carrier
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Contact
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Area / Tag
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Deliveries
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Earnings
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  GPS / Shift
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
                  onClick={() => setDetailCourier(courier)}
                  className="cursor-pointer border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5] [&>td]:px-2.5"
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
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
                  <TableCell className="max-w-[165px]">
                    <div className="flex items-center gap-2 font-semibold text-[#211c18]">
                      {courier.photoUrl ? (
                        <img
                          src={courier.photoUrl}
                          alt={courier.fullName}
                          className="h-6 w-6 shrink-0 rounded-full border border-[#e6dfd6] object-cover"
                        />
                      ) : (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#e6dfd6] bg-[#fcfbfa] text-[10px] font-bold text-[#6a625a]">
                          {courier.fullName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#211c18]">
                          {courier.fullName}
                        </div>
                        <div className="font-mono text-[10px] font-normal text-[#6a625a]">
                          #{courier.id}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[190px]">
                    <div className="truncate text-xs text-[#211c18]" title={courier.email}>
                      {courier.email}
                    </div>
                    <div className="truncate text-[11px] text-[#6a625a]">
                      {courier.phone}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[120px]">
                    <div className="truncate text-xs text-[#211c18]">
                      {courier.assignedZone}
                    </div>
                    {(courier.vehicleLabel || !courier.isShipdaySynced) && (
                      <span className="mt-0.5 inline-flex rounded border border-[#e6dfd6] bg-[#fcfbfa] px-1.5 py-0 text-[10px] font-medium text-[#6a625a]">
                        {courier.vehicleLabel || courier.vehicleType}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    <div className="font-semibold text-[#211c18]">
                      {courier.completedDeliveries} done
                    </div>
                    <div className="text-[10px] text-[#6a625a]">
                      {(courier.totalDistanceMiles ?? 0).toFixed(1)} mi
                      {courier.activeOrders > 0 && (
                        <span className="ml-1 font-semibold text-[#c83c14]">
                          • {courier.activeOrders} live
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs font-semibold text-[#216446]">
                    ${(courier.totalEarnings ?? 0).toFixed(2)}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex whitespace-nowrap rounded border border-[#e6dfd6] bg-[#fcfbfa] px-1.5 py-0.5 text-[10px] font-semibold text-[#6a625a]">
                        {courier.isOnShift ? 'On Shift' : 'Off Shift'}
                      </span>
                      {courier.lat != null && courier.lng != null && (
                        <a
                          href={`https://maps.google.com/?q=${courier.lat},${courier.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          title={`${courier.lat.toFixed(4)}, ${courier.lng.toFixed(4)}`}
                          className="inline-flex items-center gap-0.5 rounded border border-[#f3c8b7] bg-[#ffede4] px-1.5 py-0.5 text-[10px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
                        >
                          <MapPin className="h-3 w-3" />
                          GPS
                        </a>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={courier.status} />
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
                        <DropdownMenuItem onClick={() => setDetailCourier(courier)}>
                          <Eye className="mr-2 h-3.5 w-3.5" />
                          View Carrier Details
                        </DropdownMenuItem>
                        {courier.lat != null && courier.lng != null && (
                          <DropdownMenuItem asChild>
                            <a
                              href={`https://maps.google.com/?q=${courier.lat},${courier.lng}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <MapPin className="mr-2 h-3.5 w-3.5 text-[#c83c14]" />
                              Open Live GPS Pin
                            </a>
                          </DropdownMenuItem>
                        )}
                        {!courier.isShipdaySynced && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => openEdit(courier)}>
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Edit Courier
                            </DropdownMenuItem>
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
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {paginated.map((courier) => (
            <div
              key={courier.id}
              onClick={() => setDetailCourier(courier)}
              className="ghost-card-hover flex min-h-[215px] min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-md border border-[#e6dfd6] bg-white p-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {courier.photoUrl ? (
                      <img
                        src={courier.photoUrl}
                        alt={courier.fullName}
                        className="h-9 w-9 shrink-0 rounded-full border border-[#e6dfd6] object-cover"
                      />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6dfd6] bg-[#fcfbfa] text-xs font-bold text-[#6a625a]">
                        {courier.fullName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#211c18]">{courier.fullName}</div>
                      <div className="font-mono text-[10px] text-[#6a625a]">#{courier.id}</div>
                    </div>
                  </div>
                  <StatusBadge status={courier.status} />
                </div>

                <div className="space-y-1 text-xs text-[#6a625a]">
                  <div className="truncate text-[#211c18]" title={courier.email}>
                    {courier.email}
                  </div>
                  <div className="truncate">{courier.phone}</div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="rounded border border-[#e6dfd6] bg-[#fcfbfa] px-2 py-0.5 text-[10px] font-medium text-[#211c18]">
                      {courier.isOnShift ? 'On Shift' : 'Off Shift'}
                    </span>
                    <span className="rounded border border-[#e6dfd6] px-2 py-0.5 text-[10px]">
                      {courier.assignedZone}
                    </span>
                    {courier.vehicleLabel && (
                      <span className="rounded border border-[#e6dfd6] bg-[#fffaf5] px-2 py-0.5 text-[10px] font-medium text-[#c83c14]">
                        {courier.vehicleLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#e6dfd6] pt-3 text-xs">
                <span className="text-[#6a625a]">
                  {courier.completedDeliveries} done • {(courier.totalDistanceMiles ?? 0).toFixed(1)} mi
                </span>
                <span className="font-bold text-[#216446]">
                  ${(courier.totalEarnings ?? 0).toFixed(2)}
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
        itemLabel="carriers"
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
      <CourierDetailSheet
        courier={detailCourier}
        open={Boolean(detailCourier)}
        onOpenChange={(o) => !o && setDetailCourier(null)}
      />
    </div>
  )
}
