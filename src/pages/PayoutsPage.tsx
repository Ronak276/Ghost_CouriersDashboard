import { useMemo, useState } from 'react'
import { CheckCircle2, Download, Wallet } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'
import { exportCsv } from '@/lib/exportCsv'
import { toast } from 'sonner'

export function PayoutsPage() {
  const { payouts, processPayout } = useDashboard()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return payouts.filter((p) => {
      const mSearch =
        !q ||
        p.recipientName.toLowerCase().includes(q) ||
        p.referenceCode.toLowerCase().includes(q)
      const mStatus = statusFilter === 'ALL' || p.status === statusFilter
      return mSearch && mStatus
    })
  }, [payouts, search, statusFilter])

  const totalPaid = payouts
    .filter((p) => p.status === 'Paid')
    .reduce((a, p) => a + p.netPayout, 0)
  const pendingTotal = payouts
    .filter((p) => p.status !== 'Paid')
    .reduce((a, p) => a + p.netPayout, 0)

  return (
    <div>
      <PageHeader
        icon={Wallet}
        title="Payouts & Settlements"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              exportCsv(
                'ghost-couriers-payouts.csv',
                filtered.map((p) => ({ ...p }))
              )
              toast.success('Exported payout ledger')
            }}
            className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs font-medium"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export Ledger
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Highlight dark card using Ghost Couriers --bg-dark-card */}
        <div
          className="rounded-md p-4 text-white"
          style={{ background: 'linear-gradient(135deg, #211c18, #3a281e)' }}
        >
          <span className="text-xs font-medium text-[#e7d9ce]">
            Weekly Clearing Balance
          </span>
          <div className="mt-2 text-2xl font-bold">
            ${(totalPaid + pendingTotal).toLocaleString('en-US', {
              minimumFractionDigits: 2,
            })}
          </div>
          <p className="mt-1.5 text-xs text-[#f3c789]">
            Cycle: Nov 25 – Dec 01, 2026
          </p>
        </div>
        <KpiCard
          label="Settled (Paid)"
          value={`$${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext="ACH batches completed"
        />
        <KpiCard
          label="Pending Settlement"
          value={`$${pendingTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext="Scheduled for Tuesday batch"
        />
        <KpiCard
          label="Commission Retained"
          value={`$${payouts
            .reduce((a, p) => a + p.feesDeducted, 0)
            .toFixed(2)}`}
          subtext="Partner platform fees"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search recipient or payout ref..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={setStatusFilter}
        primaryFilterOptions={[
          { label: `All Status (${payouts.length})`, value: 'ALL' },
          { label: 'Paid', value: 'Paid' },
          { label: 'Processing', value: 'Processing' },
          { label: 'Pending', value: 'Pending' },
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Reference
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Recipient
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Type
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Period
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Gross
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Net Payout
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p) => (
              <TableRow
                key={p.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-mono text-xs font-semibold text-[#211c18]">
                  {p.referenceCode}
                </TableCell>
                <TableCell className="font-medium text-[#211c18]">
                  {p.recipientName}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {p.recipientType}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {p.periodLabel}
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  ${p.grossAmount.toFixed(2)}
                </TableCell>
                <TableCell className="text-xs font-bold text-[#211c18]">
                  ${p.netPayout.toFixed(2)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="text-right">
                  {p.status !== 'Paid' ? (
                    <Button
                      size="xs"
                      onClick={() => processPayout(p.id)}
                      className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
                    >
                      Settle Now
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-[#216446]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {p.paidAt}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
