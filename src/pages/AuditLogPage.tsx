import { useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { DataToolbar } from '@/components/common/DataToolbar'
import { PageHeader } from '@/components/common/PageHeader'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'

export function AuditLogPage() {
  const { auditLogs } = useDashboard()
  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('ALL')

  const modules = Array.from(new Set(auditLogs.map((l) => l.module)))

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return auditLogs.filter((l) => {
      const mSearch =
        !q ||
        l.action.toLowerCase().includes(q) ||
        l.targetRef.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
      const mModule = moduleFilter === 'ALL' || l.module === moduleFilter
      return mSearch && mModule
    })
  }, [auditLogs, search, moduleFilter])

  return (
    <div>
      <PageHeader
        icon={ShieldCheck}
        title="System Audit Log"
        subtitle="Chronological trace of dispatch, courier, and payout actions"
      />

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search action, reference ID, details..."
        primaryFilterValue={moduleFilter}
        onPrimaryFilterChange={setModuleFilter}
        primaryFilterOptions={[
          { label: `All Modules (${auditLogs.length})`, value: 'ALL' },
          ...modules.map((m) => ({ label: m, value: m })),
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Timestamp
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Actor
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Module
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Action
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Target
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Details
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((log) => (
              <TableRow
                key={log.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-mono text-xs text-[#6a625a]">
                  {log.createdAt}
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#211c18]">
                  {log.actor}
                </TableCell>
                <TableCell>
                  <span className="rounded border border-[#e6dfd6] bg-[#fcfbfa] px-2 py-0.5 text-[11px] font-medium text-[#211c18]">
                    {log.module}
                  </span>
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#c83c14]">
                  {log.action}
                </TableCell>
                <TableCell className="font-mono text-xs text-[#211c18]">
                  {log.targetRef}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {log.details}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
