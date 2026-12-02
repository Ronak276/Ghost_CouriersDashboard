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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDashboard } from '@/context/DashboardContext'
import { exportCsv } from '@/lib/exportCsv'
import type { Order, OrderStatus } from '@/types'
import { toast } from 'sonner'

export function OrdersPage() {
  const {
    orders,
    shipdayOrders,
    partners,
    zones,
    deleteOrder,
    pushOrderToShipday,
    updateOrderStatus,
    bulkUpdateOrderStatus,
  } = useDashboard()

  const [sourceTab, setSourceTab] = useState<'supabase' | 'shipday'>('supabase')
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

  const activeDataset = sourceTab === 'shipday' ? shipdayOrders : orders

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activeDataset.filter((o) => {
      const matchesSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.partnerName.toLowerCase().includes(q) ||
        (o.courierName ?? '').toLowerCase().includes(q) ||
        (o.shipdayOrderId ?? '').toLowerCase().includes(q) ||
        o.zone.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter
      const matchesZone = zoneFilter === 'ALL' || o.zone === zoneFilter
      return matchesSearch && matchesStatus && matchesZone
    })
  }, [activeDataset, search, statusFilter, zoneFilter])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page, pageSize])

  const pendingCount = activeDataset.filter((o) => o.status === 'Pending').length
  const liveCount = activeDataset.filter((o) =>
    ['Assigned', 'Picked Up', 'In Transit'].includes(o.status)
  ).length
  const deliveredCount = activeDataset.filter((o) => o.status === 'Delivered').length
  const cancelledCount = activeDataset.filter((o) => o.status === 'Cancelled').length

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
        Customer: o.customerName,
        Partner: o.partnerName,
        Zone: o.zone,
        Courier: o.courierName ?? 'Unassigned',
        Vehicle: o.vehicleTier,
        Total: o.orderTotal.toFixed(2),
        DeliveryFee: o.deliveryFee.toFixed(2),
        Status: o.status,
        PlacedAt: o.placedAt,
      }))
    )
    toast.success(`Exported ${filtered.length} orders to CSV`)
  }

  // Keep detailOrder synced with latest order state
  const liveDetailOrder = detailOrder
    ? activeDataset.find((o) => o.id === detailOrder.id) ?? detailOrder
    : null

  return (
    <div>
      <PageHeader
        icon={Package}
        title="Orders Management"
        actions={
          <>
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
          value={`${activeDataset.length} Orders`}
          subtext={
            sourceTab === 'shipday'
              ? 'Synced from Shipday API (server proxy)'
              : `Live from Supabase • ${partners.length} restaurants`
          }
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
          subtext={`${cancelledCount} cancelled today`}
        />
      </div>

      {/* Source Tabs: Supabase Orders vs Shipday Live Feed */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={sourceTab}
          onValueChange={(v) => {
            setSourceTab(v as 'supabase' | 'shipday')
            setPage(1)
            setSelectedIds([])
          }}
        >
          <TabsList className="h-9 rounded-md border border-[#e6dfd6] bg-[#f8f6f2] p-0.5">
            <TabsTrigger
              value="supabase"
              className="rounded-sm px-3 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
            >
              Supabase Orders ({orders.length})
            </TabsTrigger>
            <TabsTrigger
              value="shipday"
              className="rounded-sm px-3 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
            >
              Shipday Feed ({shipdayOrders.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Filter Toolbar */}
      <DataToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder="Search order ID, customer, partner, courier..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={(v) => {
          setStatusFilter(v)
          setPage(1)
        }}
        primaryFilterOptions={[
          { label: `All Status (${activeDataset.length})`, value: 'ALL' },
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
          <Table>
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
                <TableHead className="w-10 px-4">
                  <Checkbox
                    checked={
                      paginated.length > 0 &&
                      paginated.every((o) => selectedIds.includes(o.id))
                    }
                    onCheckedChange={(c) => toggleAll(Boolean(c))}
                    aria-label="Select all orders"
                  />
                </TableHead>
                <TableHead className="w-10 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  #
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Order / Shipday ID
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Customer & Dropoff
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Restaurant (Pickup)
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Payment & Total
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Carrier
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Stages & Status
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
                    className="cursor-pointer border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                  >
                    <TableCell className="px-4" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedIds.includes(order.id)}
                        onCheckedChange={(c) => toggleOne(order.id, Boolean(c))}
                        aria-label={`Select ${order.orderNumber}`}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-[#6a625a]">
                      {(page - 1) * pageSize + idx + 1}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => setDetailOrder(order)}
                        className="font-semibold text-[#211c18] hover:text-[#c83c14] hover:underline"
                      >
                        {order.orderNumber}
                      </button>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6a625a]">
                        <span>{order.placedAt.slice(11)}</span>
                        <span>•</span>
                        <span className="font-mono text-[10px]">
                          {order.shipdayOrderId
                            ? `SD:${order.shipdayOrderId}`
                            : 'SD:Pending'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-[#211c18]">
                        {order.customerName}
                      </div>
                      <div className="max-w-[210px] truncate text-[11px] text-[#6a625a]">
                        {order.dropoffAddress}
                      </div>
                      {order.deliveryInstruction && (
                        <div className="max-w-[210px] truncate text-[10px] font-medium text-[#9f3213]">
                          Note: {order.deliveryInstruction}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 font-medium text-[#211c18]">
                        <Store className="h-3.5 w-3.5 text-[#c83c14]" />
                        {order.partnerName}
                      </div>
                      <div className="max-w-[190px] truncate text-[11px] text-[#6a625a]">
                        {order.itemsSummary}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-[#211c18]">
                        ${(order.orderTotal + order.deliveryFee + order.tipAmount).toFixed(2)}
                      </div>
                      <div className="max-w-[140px] truncate text-[11px] text-[#6a625a]">
                        {order.paymentMethod ?? 'Card'}
                      </div>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {order.courierName ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-[#211c18]">
                            {order.courierName}
                          </span>
                          <span className="rounded border border-[#e6dfd6] bg-[#fcfbfa] px-1.5 py-0.5 text-[10px] text-[#6a625a]">
                            {order.vehicleTier}
                          </span>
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
                    <TableCell>
                      <StatusBadge status={order.status} />
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-[#6a625a]">
                        <span>R:{order.restaurantStage ?? 'new'}</span>
                        <span>•</span>
                        <span>C:{order.courierStage ?? 'offered'}</span>
                      </div>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {order.trackingLink ? (
                        <a
                          href={order.trackingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#f3c8b7] bg-[#ffede4] px-2 py-0.5 text-[11px] font-semibold text-[#c83c14] hover:bg-[#c83c14] hover:text-white"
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
                          <DropdownMenuItem onClick={() => setEditOrder(order)}>
                            <Pencil className="mr-2 h-3.5 w-3.5" />
                            Edit Order
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setAssignOrder(order)}>
                            <Bike className="mr-2 h-3.5 w-3.5" />
                            {order.courierName ? 'Reassign Courier' : 'Assign Courier'}
                          </DropdownMenuItem>
                          {!order.shipdayOrderId && sourceTab === 'supabase' && (
                            <DropdownMenuItem
                              onClick={() => void pushOrderToShipday(order.id)}
                            >
                              <Send className="mr-2 h-3.5 w-3.5 text-[#c83c14]" />
                              Push to Shipday
                            </DropdownMenuItem>
                          )}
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
        /* Grid View: Crisp Bordered Cards */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((order) => (
            <div
              key={order.id}
              className="ghost-card-hover group relative flex flex-col justify-between overflow-hidden rounded-md border border-[#e6dfd6] bg-white p-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setDetailOrder(order)}
                    className="text-sm font-bold text-[#211c18] hover:text-[#c83c14]"
                  >
                    {order.orderNumber}
                  </button>
                  <StatusBadge status={order.status} />
                </div>
                <div className="mt-2 text-xs font-semibold text-[#211c18]">
                  {order.partnerName} → {order.customerName}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[#6a625a]">
                  {order.itemsSummary}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#e6dfd6] pt-2.5 text-xs">
                  <span className="text-[#6a625a]">{order.zone}</span>
                  <span className="font-bold text-[#211c18]">
                    ${(order.orderTotal + order.deliveryFee + order.tipAmount).toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-[#6a625a]">
                  {order.courierName ? `Courier: ${order.courierName}` : 'Unassigned'}
                </span>
                <div className="flex gap-1.5">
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
