import { useMemo, useState } from 'react'
import { AlertTriangle, Plus } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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
import type { ClaimRecord } from '@/types'

export function ClaimsPage() {
  const { claims, partners, couriers, updateClaimStatus, addClaim } = useDashboard()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [open, setOpen] = useState(false)

  const [orderNumber, setOrderNumber] = useState('GC-4821')
  const [partnerName, setPartnerName] = useState(partners[0]?.name ?? 'Watercourse Foods')
  const [courierName, setCourierName] = useState(couriers[0]?.fullName ?? 'Diego Morales')
  const [issueType, setIssueType] = useState<ClaimRecord['issueType']>('Damaged Item')
  const [claimAmount, setClaimAmount] = useState('15.00')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return claims.filter((c) => {
      const mSearch =
        !q ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.orderNumber.toLowerCase().includes(q) ||
        c.partnerName.toLowerCase().includes(q)
      const mStatus = statusFilter === 'ALL' || c.status === statusFilter
      return mSearch && mStatus
    })
  }, [claims, search, statusFilter])

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    addClaim({
      orderNumber: orderNumber.trim(),
      partnerName,
      courierName,
      issueType,
      claimAmount: Number(claimAmount) || 0,
      status: 'Open',
    })
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={AlertTriangle}
        title="Claims & Delivery Incidents"
        actions={
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Log Claim
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Claims"
          value={claims.length}
          subtext="Last 30 days incident log"
        />
        <KpiCard
          label="Open / Investigating"
          value={
            claims.filter(
              (c) => c.status === 'Open' || c.status === 'Investigating'
            ).length
          }
          subtext="Requires dispatch review"
        />
        <KpiCard
          label="Resolved Claims"
          value={claims.filter((c) => c.status === 'Resolved').length}
          subtext="Credited or closed"
        />
        <KpiCard
          label="Total Claim Value"
          value={`$${claims.reduce((a, c) => a + c.claimAmount, 0).toFixed(2)}`}
          subtext="0.4% of gross volume"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search claim #, order #, partner..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={setStatusFilter}
        primaryFilterOptions={[
          { label: `All Status (${claims.length})`, value: 'ALL' },
          { label: 'Open', value: 'Open' },
          { label: 'Investigating', value: 'Investigating' },
          { label: 'Resolved', value: 'Resolved' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Claim #
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Order #
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Partner
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Courier
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Issue Type
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Amount
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Update
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((c) => (
              <TableRow
                key={c.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-semibold text-[#211c18]">
                  {c.claimNumber}
                </TableCell>
                <TableCell className="font-mono text-xs text-[#c83c14]">
                  {c.orderNumber}
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  {c.partnerName}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {c.courierName}
                </TableCell>
                <TableCell className="text-xs font-medium text-[#211c18]">
                  {c.issueType}
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#211c18]">
                  ${c.claimAmount.toFixed(2)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={c.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Select
                    value={c.status}
                    onValueChange={(v) =>
                      updateClaimStatus(c.id, v as ClaimRecord['status'])
                    }
                  >
                    <SelectTrigger className="ml-auto h-7 w-[124px] rounded-md border-[#e6dfd6] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                      {(['Open', 'Investigating', 'Resolved', 'Rejected'] as ClaimRecord['status'][]).map(
                        (s) => (
                          <SelectItem key={s} value={s} className="text-xs">
                            {s}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-md">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              Log Delivery Claim
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleCreate} className="space-y-4 px-4 pb-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Order Number *</Label>
                <Input
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Claim Amount ($)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={claimAmount}
                  onChange={(e) => setClaimAmount(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Issue Type</Label>
              <Select
                value={issueType}
                onValueChange={(v) => setIssueType(v as ClaimRecord['issueType'])}
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  {(['Damaged Item', 'Missing Item', 'Late Delivery', 'Spill'] as ClaimRecord['issueType'][]).map(
                    (it) => (
                      <SelectItem key={it} value={it} className="text-xs">
                        {it}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Partner</Label>
                <Select value={partnerName} onValueChange={setPartnerName}>
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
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
                <Label className="text-xs">Courier</Label>
                <Select value={courierName} onValueChange={setCourierName}>
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {couriers.map((c) => (
                      <SelectItem key={c.id} value={c.fullName} className="text-xs">
                        {c.fullName}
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
                onClick={() => setOpen(false)}
                className="rounded-md border-[#e6dfd6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
              >
                Submit Claim
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
