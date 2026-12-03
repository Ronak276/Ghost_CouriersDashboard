import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Bike,
  Clock,
  LayoutGrid,
  Navigation,
  Package,
  Plus,
  Store,
} from 'lucide-react'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { CreateOrderDialog } from '@/components/orders/CreateOrderDialog'
import { OrderDetailSheet } from '@/components/orders/OrderDetailSheet'
import { AssignCourierDialog } from '@/components/orders/AssignCourierDialog'
import { Button } from '@/components/ui/button'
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
import { getOrderGrandTotal } from '@/lib/orderHelpers'
import { HOURLY_DELIVERY_VOLUME, WEEKLY_ORDER_METRICS } from '@/data/mockData'
import type { Order } from '@/types'

export function DashboardPage() {
  const navigate = useNavigate()
  const { orders, couriers, partners } = useDashboard()

  const [metricTab, setMetricTab] = useState<'orders' | 'revenue'>('orders')
  const [createOpen, setCreateOpen] = useState(false)
  const [detailOrder, setDetailOrder] = useState<Order | null>(null)
  const [assignOrder, setAssignOrder] = useState<Order | null>(null)

  const activeDeliveries = orders.filter((o) =>
    ['Pending', 'Assigned', 'Picked Up', 'In Transit'].includes(o.status)
  ).length
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((acc, o) => acc + getOrderGrandTotal(o), 0)
  const onlineCouriers = couriers.filter(
    (c) => c.status === 'Active' || c.status === 'On Delivery'
  ).length

  const statusBreakdown = [
    { label: 'Delivered', count: orders.filter((o) => o.status === 'Delivered').length, color: '#216446' },
    { label: 'In Transit', count: orders.filter((o) => o.status === 'In Transit').length, color: '#c83c14' },
    { label: 'Picked Up', count: orders.filter((o) => o.status === 'Picked Up').length, color: '#e07a38' },
    { label: 'Assigned', count: orders.filter((o) => o.status === 'Assigned').length, color: '#d98219' },
    { label: 'Pending', count: orders.filter((o) => o.status === 'Pending').length, color: '#6a625a' },
    { label: 'Cancelled', count: orders.filter((o) => o.status === 'Cancelled').length, color: '#a3220d' },
  ]

  const topPartners = [...partners]
    .sort((a, b) => b.ordersCount - a.ordersCount)
    .slice(0, 5)

  const liveDetailOrder = detailOrder
    ? orders.find((o) => o.id === detailOrder.id) ?? detailOrder
    : null

  return (
    <div>
      <PageHeader
        icon={LayoutGrid}
        title="Dispatch Dashboard"
        subtitle="Ghost Couriers • Denver, CO Operations"
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/dispatch')}
              className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18] hover:bg-[#fffaf5]"
            >
              <Navigation className="mr-1.5 h-3.5 w-3.5 text-[#c83c14]" />
              Live Dispatch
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

      {/* Top 4 KPI Cards */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active & Today's Orders"
          value={`${orders.length} Orders`}
          subtext={`${activeDeliveries} active in dispatch pipeline`}
          action={<Package className="h-4 w-4 text-[#c83c14]" />}
        />
        <KpiCard
          label="Gross Order Volume"
          value={`$${(4285.5 + totalRevenue).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtext="+14.2% vs prior 7-day avg"
          action={<Store className="h-4 w-4 text-[#216446]" />}
        />
        <KpiCard
          label="On-Shift Couriers"
          value={`${onlineCouriers} / ${couriers.length} Riders`}
          subtext="E-Bikes, Cargo Bikes & Cars online"
          action={<Bike className="h-4 w-4 text-[#c83c14]" />}
        />
        <KpiCard
          label="On-Time SLA Rate"
          value="96.4%"
          subtext="Avg 24 min pickup-to-door"
          action={<Clock className="h-4 w-4 text-[#216446]" />}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Weekly Orders & Revenue Area Chart */}
        <div className="ghost-card-hover rounded-md border border-[#e6dfd6] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#211c18]">
                Weekly Delivery Performance
              </h2>
              <p className="text-xs text-[#6a625a]">
                7-day Denver order volume & gross delivery revenue
              </p>
            </div>
            <Tabs
              value={metricTab}
              onValueChange={(v) => setMetricTab(v as 'orders' | 'revenue')}
            >
              <TabsList className="h-8 rounded-md border border-[#e6dfd6] bg-[#f8f6f2] p-0.5">
                <TabsTrigger
                  value="orders"
                  className="rounded-sm px-2.5 text-xs data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
                >
                  Orders
                </TabsTrigger>
                <TabsTrigger
                  value="revenue"
                  className="rounded-sm px-2.5 text-xs data-[state=active]:bg-white data-[state=active]:text-[#c83c14]"
                >
                  Revenue ($)
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={WEEKLY_ORDER_METRICS}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="ghostBrandFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c83c14" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#c83c14" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd6" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#6a625a', fontSize: 11 }}
                  axisLine={{ stroke: '#e6dfd6' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6a625a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e6dfd6',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#211c18',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metricTab}
                  stroke="#c83c14"
                  strokeWidth={2}
                  fill="url(#ghostBrandFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Peak Delivery Hours Bar Chart */}
        <div className="ghost-card-hover rounded-md border border-[#e6dfd6] bg-white p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#211c18]">
              Peak Delivery Hours
            </h2>
            <p className="text-xs text-[#6a625a]">
              Operating 7:00 AM – 11:00 PM
            </p>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={HOURLY_DELIVERY_VOLUME}
                margin={{ top: 8, right: 4, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd6" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: '#6a625a', fontSize: 11 }}
                  axisLine={{ stroke: '#e6dfd6' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6a625a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e6dfd6',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#211c18',
                  }}
                />
                <Bar
                  dataKey="deliveries"
                  fill="#c83c14"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Analytics Row 2: Order Pipeline + Top Partners */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-md border border-[#e6dfd6] bg-white p-5">
          <h2 className="text-sm font-bold text-[#211c18]">
            Order Pipeline Breakdown
          </h2>
          <p className="mb-4 text-xs text-[#6a625a]">
            Live distribution across fulfillment stages
          </p>
          <div className="space-y-3">
            {statusBreakdown.map((row) => {
              const pct = orders.length
                ? Math.round((row.count / orders.length) * 100)
                : 0
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#211c18]">{row.label}</span>
                    <span className="text-[#6a625a]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-[#f5efe7]">
                    <div
                      className="h-full rounded-sm transition-all"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-md border border-[#e6dfd6] bg-white p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#211c18]">
                Top Denver Restaurant Partners
              </h2>
              <p className="text-xs text-[#6a625a]">
                Monthly fulfillment volume & active partner rates
              </p>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => navigate('/partners')}
              className="text-xs font-semibold text-[#c83c14] hover:bg-[#ffede4]"
            >
              View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="overflow-hidden rounded-md border border-[#e6dfd6]">
            <Table>
              <TableHeader className="bg-[#fcfbfa]">
                <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                    Partner
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                    Zone
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                    Orders
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                    Monthly Vol
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topPartners.map((p) => (
                  <TableRow
                    key={p.id}
                    className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                  >
                    <TableCell className="font-medium text-[#211c18]">
                      {p.name}
                    </TableCell>
                    <TableCell className="text-xs text-[#6a625a]">{p.zone}</TableCell>
                    <TableCell className="text-xs font-semibold text-[#211c18]">
                      {p.ordersCount}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-[#211c18]">
                      ${p.monthlyVolume.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Recent Live Orders Listing */}
      <div className="rounded-md border border-[#e6dfd6] bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#211c18]">Recent Orders Queue</h2>
            <p className="text-xs text-[#6a625a]">
              Click any order number to open its manifest and dispatch controls
            </p>
          </div>
          <Button
            variant="outline"
            size="xs"
            onClick={() => navigate('/orders')}
            className="rounded-md border-[#e6dfd6] text-xs font-medium text-[#211c18]"
          >
            All Orders <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="overflow-hidden rounded-md border border-[#e6dfd6]">
          <Table>
            <TableHeader className="bg-[#fcfbfa]">
              <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Order
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Customer
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Partner
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Courier
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Total
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.slice(0, 6).map((ord) => (
                <TableRow
                  key={ord.id}
                  onClick={() => setDetailOrder(ord)}
                  className="cursor-pointer border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
                >
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => setDetailOrder(ord)}
                      className="font-semibold text-[#211c18] hover:text-[#c83c14] hover:underline"
                    >
                      {ord.orderNumber}
                    </button>
                  </TableCell>
                  <TableCell className="text-xs text-[#211c18]">
                    {ord.customerName}
                  </TableCell>
                  <TableCell className="text-xs text-[#6a625a]">
                    {ord.partnerName}
                  </TableCell>
                  <TableCell
                    className="text-xs text-[#211c18]"
                    onClick={(e) => {
                      if (!ord.courierName) e.stopPropagation()
                    }}
                  >
                    {ord.courierName ?? (
                      <button
                        type="button"
                        onClick={() => setAssignOrder(ord)}
                        className="font-semibold text-[#c83c14] hover:underline"
                      >
                        + Assign Courier
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-[#211c18]">
                    ${getOrderGrandTotal(ord).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={ord.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <CreateOrderDialog open={createOpen} onOpenChange={setCreateOpen} />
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
