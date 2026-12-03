import { useMemo, useState } from 'react'
import {
  Bike,
  Download,
  ExternalLink,
  Eye,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  // RefreshCw,
  Send,
  Store,
  Trash2,
  Truck,
} from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { DeleteConfirmSheet } from '@/components/common/DeleteConfirmSheet'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TablePagination } from '@/components/common/TablePagination'
import { AssignCourierDialog } from '@/components/orders/AssignCourierDialog'
import { CreateOrderDialog } from '@/components/orders/CreateOrderDialog'
import { OrderDetailSheet } from '@/components/orders/OrderDetailSheet'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
// import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDashboard } from '@/context/DashboardContext'
import { exportCsv } from '@/lib/exportCsv'
import { getOrderGrandTotal } from '@/lib/orderHelpers'
import type { Order, OrderStatus } from '@/types'
import { toast } from 'sonner'

export function OrdersPage() {
  const {
    orders,
    partners,
    zones,
    // loadingDb,
    // refreshFromDb,
    deleteOrder,
    pushOrderToShipday,
    updateOrderStatus,
    bulkUpdateOrderStatus,
  } = useDashboard()

  // const [sourceFilter, setSourceFilter] = useState<'all' | 'shipday' | 'app'>('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [createOpen, setCreateOpen] = useState(false)
  const [editOrder, setEditOrder] = useState<Order | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null)
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)
  const [assignOrder, setAssignOrder] = useState<Order | null>(null)

  // const isShipdayOrder = (o: Order) =>
  //   o.sourceOrigin === 'Shipday' || o.sourceOrigin === 'Synced' || o.id.startsWith('sd-')
  // const shipdayOrSyncedCount = orders.filter(isShipdayOrder).length
  // const appOnlyCount = orders.filter((o) => !isShipdayOrder(o)).length

  const sourceScoped = orders

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sourceScoped.filter((o) => {
      const matchesSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.partnerName.toLowerCase().includes(q) ||
        (o.courierName ?? '').toLowerCase().includes(q) ||
        (o.shipdayOrderId ?? '').toLowerCase().includes(q) ||
        (o.orderSource ?? '').toLowerCase().includes(q) ||
        o.zone.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter
      const matchesZone = zoneFilter === 'ALL' || o.zone === zoneFilter
      return matchesSearch && matchesStatus && matchesZone
    })
  }, [sourceScoped, search, statusFilter, zoneFilter])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, pageSize])

  const pendingCount = sourceScoped.filter((o) => o.status === 'Pending').length
  const liveCount = sourceScoped.filter((o) =>
    ['Assigned', 'Picked Up', 'In Transit'].includes(o.status)
  ).length
  const deliveredCount = sourceScoped.filter((o) => o.status === 'Delivered').length
  const cancelledCount = sourceScoped.filter((o) => o.status === 'Cancelled').length

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? paginated.map((o) => o.id) : [])
  }

  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    )
  }

  const handleExport = () => {
    exportCsv(
      'ghost-couriers-orders.csv',
      filtered.map((o) => ({
        OrderNumber: o.orderNumber,
        ShipdayId: o.shipdayOrderId ?? '',
        Source: o.orderSource || o.sourceOrigin || 'App',
        Customer: o.customerName,
        Phone: o.customerPhone,
        Partner: o.partnerName,
        Zone: o.zone,
        Courier: o.courierName ?? 'Unassigned',
        Total: getOrderGrandTotal(o).toFixed(2),
        DeliveryFee: o.deliveryFee.toFixed(2),
        Tip: o.tipAmount.toFixed(2),
        Status: o.status,
        PlacedAt: o.placedAt,
      }))
    )
    toast.success(`Exported ${filtered.length} orders to CSV`)
  }

  // Keep detailOrder synced with latest order state
  const liveDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id) ?? detailOrder
    : null

  return (
    <div>
      <PageHeader
        icon={Package}
        title="Orders Management"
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
              variant="outline"
              size="sm"
              onClick={handleExport}
              className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18] hover:bg-[#fffaf5]"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Order
            </Button>
          </>
        }
      />

      {/* 4 KPI Cards */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Orders"
          value={`${sourceScoped.length} Orders`}
          subtext={`${partners.length} restaurants`}
        />
        <KpiCard
          label="Pending Dispatch"
          value={`${pendingCount} Awaiting`}
          subtext="Requires courier assignment"
        />
        <KpiCard
          label="Active In Transit"
          value={`${liveCount} Live`}
          subtext="Assigned, picked up & en route"
        />
        <KpiCard
          label="Delivered / Cancelled"
          value={`${deliveredCount} Delivered`}
          subtext={`${cancelledCount} cancelled / rejected`}
        />
      </div>

      {/* Unified Source Filter */}
      {/* <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={sourceFilter}
          onValueChange={(v) => {
            setSourceFilter(v as 'all' | 'shipday' | 'app')
            setPage(1)
            setSelectedIds([])
          }}
        >
          <TabsList className="h-9 rounded-md border border-[#e6dfd6] bg-[#f8f6f2] p-0.5">
            <TabsTrigger
              value="all"
              className="rounded-sm px-3 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
            >
              All Orders ({orders.length})
            </TabsTrigger>
            <TabsTrigger
              value="shipday"
              className="rounded-sm px-3 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
            >
              Shipday & Synced ({shipdayOrSyncedCount})
            </TabsTrigger>
            <TabsTrigger
              value="app"
              className="rounded-sm px-3 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
            >
              App Only ({appOnlyCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div> */}

      {/* Filter Toolbar */}
      <DataToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder="Search order ID, Shipday ID, customer, partner, source..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={(v) => {
          setStatusFilter(v)
          setPage(1)
        }}
        primaryFilterOptions={[
          { label: `All Status (${sourceScoped.length})`, value: 'ALL' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Assigned', value: 'Assigned' },
          { label: 'Picked Up', value: 'Picked Up' },
          { label: 'In Transit', value: 'In Transit' },
          { label: 'Delivered', value: 'Delivered' },
          { label: 'Cancelled', value: 'Cancelled' },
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
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#f3c8b7] bg-[#ffede4] px-4 py-2 text-xs">
          <span className="font-semibold text-[#9f3213]">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                bulkUpdateOrderStatus(selectedIds, 'In Transit')
                setSelectedIds([])
              }}
              className="rounded-md border-[#f3c8b7] bg-white text-[#211c18]"
            >
              Mark In Transit
            </Button>
            <Button
              size="xs"
              onClick={() => {
                bulkUpdateOrderStatus(selectedIds, 'Delivered')
                setSelectedIds([])
              }}
              className="rounded-md bg-[#216446] text-white hover:bg-[#194e36]"
            >
              Mark Delivered
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setSelectedIds([])}
              className="text-[#9f3213]"
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* List View: Bordered Data Table */}
      {viewMode === 'list' ? (
        <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
          <Table className="w-full table-auto">
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent [&>th]:px-2.5">
                <TableHead className="w-9">
                  <Checkbox
                    checked={
                      paginated.length > 0 &&
                      paginated.every((o) => selectedIds.includes(o.id))
                    }
                    onCheckedChange={(c) => toggleAll(Boolean(c))}
                    aria-label="Select all orders"
                  />
                </TableHead>
                <TableHead className="w-8 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  #
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Order / ID
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Customer
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Restaurant
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Total
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Carrier
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Tracking
                </TableHead>
                <TableHead className="w-16 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="h-28 text-center text-sm text-[#6a625a]"
                  >
                    No orders match your current filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((order, idx) => (
                  <TableRow
                    key={order.id}
                    onClick={() => setDetailOrder(order)}
                    className="cursor-pointer border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5] [&>td]:px-2.5"
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedIds.includes(order.id)}
                        onCheckedChange={(c) => toggleOne(order.id, Boolean(c))}
                        aria-label={`Select ${order.orderNumber}`}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-[#6a625a]">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell className="max-w-[160px]">
                      <button
                        type="button"
                        onClick={() => setDetailOrder(order)}
                        title={order.orderNumber}
                        className="block max-w-full truncate font-semibold text-[#211c18] hover:text-[#c83c14] hover:underline"
                      >
                        {order.orderNumber}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#6a625a]">
                        <span>{order.placedAt.slice(5)}</span>
                        <span>•</span>
                        <span className="font-mono">
                          {order.shipdayOrderId
                            ? `SD:${order.shipdayOrderId}`
                            : 'App'}
                        </span>
                        {(order.orderSource || order.sourceOrigin === 'Synced') && (
                          <span className="rounded border border-[#e6dfd6] bg-[#f8f6f2] px-1 py-0 text-[9px] font-semibold uppercase text-[#211c18]">
                            {order.orderSource || order.sourceOrigin}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[170px]">
                      <div className="truncate font-medium text-[#211c18]" title={order.customerName}>
                        {order.customerName}
                      </div>
                      <div className="truncate text-[11px] text-[#6a625a]" title={order.dropoffAddress}>
                        {order.dropoffAddress}
                      </div>
                      {order.deliveryInstruction && (
                        <div className="truncate text-[10px] font-medium text-[#9f3213]" title={order.deliveryInstruction}>
                          Note: {order.deliveryInstruction}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[175px]">
                      <div className="flex items-center gap-1 font-medium text-[#211c18]" title={order.partnerName}>
                        <Store className="h-3.5 w-3.5 shrink-0 text-[#c83c14]" />
                        <span className="truncate">{order.partnerName}</span>
                      </div>
                      <div className="truncate text-[11px] text-[#6a625a]" title={order.itemsSummary}>
                        {order.itemsSummary}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[105px]">
                      <div className="font-semibold text-[#211c18]">
                        ${getOrderGrandTotal(order).toFixed(2)}
                      </div>
                      <div className="truncate text-[11px] text-[#6a625a]" title={order.paymentMethod ?? 'Card'}>
                        {order.paymentMethod ?? 'Card'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[115px]" onClick={(e) => e.stopPropagation()}>
                      {order.courierName ? (
                        <div>
                          <div className="truncate text-xs font-medium text-[#211c18]" title={order.courierName}>
                            {order.courierName}
                          </div>
                          {(order.vehicleLabel || order.vehicleTier) && (
                            <div className="text-[10px] text-[#6a625a]">
                              {order.vehicleLabel || order.vehicleTier}
                            </div>
                          )}
                        </div>
                      ) : (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setAssignOrder(order)}
                          className="h-6 rounded border-[#f3c8b7] bg-[#ffede4] text-[11px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
                        >
                          Assign
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[140px]">
                      <StatusBadge status={order.status} />
                      <div
                        className="mt-1 truncate text-[10px] text-[#6a625a]"
                        title={`R:${order.restaurantStage ?? 'new'} • C:${order.courierStage ?? 'offered'}`}
                      >
                        R:{order.restaurantStage ?? 'new'} • C:{order.courierStage ?? 'offered'}
                      </div>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {order.trackingLink ? (
                        <a
                          href={order.trackingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#f3c8b7] bg-[#ffede4] px-1.5 py-0.5 text-[11px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
                        >
                          Track <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#6a625a]">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="rounded-md text-[#6a625a] hover:bg-[#f5efe7]"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-md border-[#e6dfd6] bg-white"
                        >
                          <DropdownMenuLabel className="text-xs">
                            {order.orderNumber}
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setDetailOrder(order)}>
                            <Eye className="mr-2 h-3.5 w-3.5" />
                            View Order Details
                          </DropdownMenuItem>
                          {!order.id.startsWith('sd-') && (
                            <DropdownMenuItem onClick={() => setEditOrder(order)}>
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Edit Order
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => setAssignOrder(order)}>
                            <Bike className="mr-2 h-3.5 w-3.5" />
                            {order.courierName ? 'Reassign Courier' : 'Assign Courier'}
                          </DropdownMenuItem>
                          {!order.shipdayOrderId && !order.id.startsWith('sd-') && (
                            <DropdownMenuItem
                              onClick={() => void pushOrderToShipday(order.id)}
                            >
                              <Send className="mr-2 h-3.5 w-3.5 text-[#c83c14]" />
                              Push to Shipday
                            </DropdownMenuItem>
                          )}
                          {!order.id.startsWith('sd-') && (
                            <>
                              <DropdownMenuSeparator />
                              {(['Picked Up', 'In Transit', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                                (st) => (
                                  <DropdownMenuItem
                                    key={st}
                                    onClick={() => updateOrderStatus(order.id, st)}
                                  >
                                    <Truck className="mr-2 h-3.5 w-3.5" />
                                    Mark {st}
                                  </DropdownMenuItem>
                                )
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteTarget(order)}
                                className="text-[#a3220d] focus:text-[#a3220d]"
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                                Delete Order
                              </DropdownMenuItem>
                            </>
                          )}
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
        /* Grid View: Compact Square Cards */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {paginated.map((order) => (
            <div
              key={order.id}
              onClick={() => setDetailOrder(order)}
              className="ghost-card-hover group relative flex min-h-[215px] min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-md border border-[#e6dfd6] bg-white p-4"
            >
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDetailOrder(order)
                      }}
                      className="block max-w-full truncate text-left text-sm font-bold text-[#211c18] hover:text-[#c83c14]"
                    >
                      {order.orderNumber}
                    </button>
                    <p className="truncate text-[11px] font-medium text-[#6a625a]">
                      {order.partnerName}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={order.status} />
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs">
                  <div className="truncate font-semibold text-[#211c18]">
                    {order.customerName}
                  </div>
                  <p className="line-clamp-2 text-[#6a625a]">
                    {order.itemsSummary}
                  </p>
                  <div className="truncate text-[11px] text-[#6a625a]">
                    {order.zone} ·{' '}
                    {order.courierName
                      ? `Carrier: ${order.courierName}`
                      : 'Unassigned'}
                  </div>
                </div>
              </div>

              <div
                className="mt-3 flex items-center justify-between gap-2 border-t border-[#e6dfd6] pt-2.5 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="font-bold tabular-nums text-[#211c18]">
                  ${getOrderGrandTotal(order).toFixed(2)}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setDetailOrder(order)}
                    className="rounded-md border-[#e6dfd6]"
                  >
                    Inspect
                  </Button>
                  {!order.courierName && (
                    <Button
                      size="xs"
                      onClick={() => setAssignOrder(order)}
                      className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
                    >
                      Dispatch
                    </Button>
                  )}
                </div>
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
        itemLabel="orders"
      />

      <CreateOrderDialog
        open={createOpen || Boolean(editOrder)}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false)
            setEditOrder(null)
          }
        }}
        editOrder={editOrder}
      />
      <DeleteConfirmSheet
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete Order ${deleteTarget?.orderNumber ?? ''}?`}
        description={`Are you sure you want to delete order ${deleteTarget?.orderNumber ?? ''} for ${deleteTarget?.customerName ?? ''}?`}
        confirmLabel="Delete Order"
        onConfirm={() => {
          if (deleteTarget) deleteOrder(deleteTarget.id)
        }}
      />
      <OrderDetailSheet
        order={liveDetailOrder}
        open={Boolean(detailOrder)}
        onOpenChange={(open) => !open && setDetailOrder(null)}
        onOpenAssign={(ord) => setAssignOrder(ord)}
      />
      <AssignCourierDialog
        order={assignOrder}
        open={Boolean(assignOrder)}
        onOpenChange={(open) => !open && setAssignOrder(null)}
      />
    </div>
  )
}
