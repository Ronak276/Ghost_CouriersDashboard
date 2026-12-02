import { useMemo, useState } from 'react'
import { LifeBuoy, Plus } from 'lucide-react'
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
import type { SupportTicket } from '@/types'

export function SupportPage() {
  const { tickets, updateTicketStatus, addTicket } = useDashboard()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [open, setOpen] = useState(false)

  const [requesterName, setRequesterName] = useState('')
  const [requesterType, setRequesterType] =
    useState<SupportTicket['requesterType']>('Customer')
  const [channel, setChannel] =
    useState<SupportTicket['channel']>('Phone/Text')
  const [subject, setSubject] = useState('')
  const [orderNumber, setOrderNumber] = useState('GC-4821')
  const [priority, setPriority] = useState<SupportTicket['priority']>('High')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      const mSearch =
        !q ||
        t.ticketNumber.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q)
      const mStatus = statusFilter === 'ALL' || t.status === statusFilter
      return mSearch && mStatus
    })
  }, [tickets, search, statusFilter])

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!requesterName.trim() || !subject.trim()) return
    addTicket({
      requesterName: requesterName.trim(),
      requesterType,
      channel,
      subject: subject.trim(),
      orderNumber: orderNumber.trim() || 'N/A',
      priority,
      status: 'Open',
    })
    setRequesterName('')
    setSubject('')
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={LifeBuoy}
        title="Support Desk"
        subtitle="Phone/Text: 720.429.3989 • Email: info@ghostcouriers.com"
        actions={
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Ticket
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Tickets"
          value={tickets.length}
          subtext="Customer, partner & courier support"
        />
        <KpiCard
          label="Open Queue"
          value={tickets.filter((t) => t.status === 'Open').length}
          subtext="Awaiting dispatcher response"
        />
        <KpiCard
          label="In Progress"
          value={tickets.filter((t) => t.status === 'In Progress').length}
          subtext="Actively being handled"
        />
        <KpiCard
          label="Resolved"
          value={tickets.filter((t) => t.status === 'Resolved').length}
          subtext="Avg 6 min first response"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ticket #, requester, subject..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={setStatusFilter}
        primaryFilterOptions={[
          { label: `All Status (${tickets.length})`, value: 'ALL' },
          { label: 'Open', value: 'Open' },
          { label: 'In Progress', value: 'In Progress' },
          { label: 'Resolved', value: 'Resolved' },
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Ticket
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Requester
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Channel
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Subject
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Order
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Priority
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
            {filtered.map((t) => (
              <TableRow
                key={t.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-mono text-xs font-bold text-[#211c18]">
                  {t.ticketNumber}
                </TableCell>
                <TableCell>
                  <div className="font-medium text-[#211c18]">
                    {t.requesterName}
                  </div>
                  <div className="text-[11px] text-[#6a625a]">
                    {t.requesterType}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {t.channel}
                </TableCell>
                <TableCell className="max-w-xs truncate text-xs text-[#211c18]">
                  {t.subject}
                </TableCell>
                <TableCell className="font-mono text-xs text-[#c83c14]">
                  {t.orderNumber}
                </TableCell>
                <TableCell>
                  <StatusBadge status={t.priority} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={t.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Select
                    value={t.status}
                    onValueChange={(v) =>
                      updateTicketStatus(t.id, v as SupportTicket['status'])
                    }
                  >
                    <SelectTrigger className="ml-auto h-7 w-[118px] rounded-md border-[#e6dfd6] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                      {(['Open', 'In Progress', 'Resolved'] as SupportTicket['status'][]).map(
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
              Open Support Ticket
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Requester *</Label>
                <Input
                  required
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Type</Label>
                <Select
                  value={requesterType}
                  onValueChange={(v) =>
                    setRequesterType(v as SupportTicket['requesterType'])
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Customer', 'Courier', 'Partner'] as SupportTicket['requesterType'][]).map(
                      (rt) => (
                        <SelectItem key={rt} value={rt} className="text-xs">
                          {rt}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Subject *</Label>
              <Input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Channel</Label>
                <Select
                  value={channel}
                  onValueChange={(v) =>
                    setChannel(v as SupportTicket['channel'])
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Phone/Text', 'Email', 'App'] as SupportTicket['channel'][]).map(
                      (ch) => (
                        <SelectItem key={ch} value={ch} className="text-xs">
                          {ch}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Priority</Label>
                <Select
                  value={priority}
                  onValueChange={(v) =>
                    setPriority(v as SupportTicket['priority'])
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Urgent', 'High', 'Normal'] as SupportTicket['priority'][]).map(
                      (pr) => (
                        <SelectItem key={pr} value={pr} className="text-xs">
                          {pr}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Order #</Label>
                <Input
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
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
                Create Ticket
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
