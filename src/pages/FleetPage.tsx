import { useMemo, useState } from 'react'
import { Plus, Wrench } from 'lucide-react'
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
import type { FleetGearItem } from '@/types'

export function FleetPage() {
  const { fleet, couriers, addFleetItem, updateFleetStatus } = useDashboard()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [open, setOpen] = useState(false)

  const [assetTag, setAssetTag] = useState('')
  const [itemName, setItemName] = useState('')
  const [category, setCategory] = useState<FleetGearItem['category']>('E-Bike')
  const [assignedTo, setAssignedTo] = useState('Unassigned')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return fleet.filter((f) => {
      const mSearch =
        !q ||
        f.assetTag.toLowerCase().includes(q) ||
        f.itemName.toLowerCase().includes(q) ||
        f.assignedTo.toLowerCase().includes(q)
      const mStatus = statusFilter === 'ALL' || f.status === statusFilter
      return mSearch && mStatus
    })
  }, [fleet, search, statusFilter])

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!assetTag.trim() || !itemName.trim()) return
    addFleetItem({
      assetTag: assetTag.trim().toUpperCase(),
      itemName: itemName.trim(),
      category,
      assignedTo,
      condition: 'Good',
      status: assignedTo === 'Unassigned' ? 'Available' : 'Assigned',
      lastInspected: new Date().toISOString().slice(0, 10),
    })
    setAssetTag('')
    setItemName('')
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={Wrench}
        title="Fleet & Courier Gear"
        actions={
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Register Asset
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Tracked Assets"
          value={`${fleet.length} Items`}
          subtext="E-bikes, cargo bikes & thermal bags"
        />
        <KpiCard
          label="Currently Assigned"
          value={fleet.filter((f) => f.status === 'Assigned').length}
          subtext="Checked out to active couriers"
        />
        <KpiCard
          label="Ready at HQ"
          value={fleet.filter((f) => f.status === 'Available').length}
          subtext="2525 Washington St depot"
        />
        <KpiCard
          label="In Maintenance"
          value={fleet.filter((f) => f.status === 'In Repair').length}
          subtext="Scheduled for workshop check"
        />
      </div>

      <DataToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search asset tag, equipment, courier..."
        primaryFilterValue={statusFilter}
        onPrimaryFilterChange={setStatusFilter}
        primaryFilterOptions={[
          { label: `All Status (${fleet.length})`, value: 'ALL' },
          { label: 'Assigned', value: 'Assigned' },
          { label: 'Available', value: 'Available' },
          { label: 'In Repair', value: 'In Repair' },
        ]}
      />

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Asset Tag
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Equipment
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Category
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Assigned Courier
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Condition
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Last Inspected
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
            {filtered.map((item) => (
              <TableRow
                key={item.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-mono text-xs font-semibold text-[#211c18]">
                  {item.assetTag}
                </TableCell>
                <TableCell className="font-medium text-[#211c18]">
                  {item.itemName}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {item.category}
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  {item.assignedTo}
                </TableCell>
                <TableCell>
                  <StatusBadge status={item.condition} />
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {item.lastInspected}
                </TableCell>
                <TableCell>
                  <StatusBadge status={item.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Select
                    value={item.status}
                    onValueChange={(v) =>
                      updateFleetStatus(item.id, v as FleetGearItem['status'])
                    }
                  >
                    <SelectTrigger className="ml-auto h-7 w-[112px] rounded-md border-[#e6dfd6] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                      {(['Assigned', 'Available', 'In Repair'] as FleetGearItem['status'][]).map(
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
              Register Fleet Asset
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Asset Tag *</Label>
                <Input
                  required
                  value={assetTag}
                  onChange={(e) => setAssetTag(e.target.value)}
                  placeholder="GC-EB-025"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) =>
                    setCategory(v as FleetGearItem['category'])
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(
                      [
                        'E-Bike',
                        'Cargo Bike',
                        'Insulated Bag',
                        'Safety Gear',
                        'GPS Tracker',
                      ] as FleetGearItem['category'][]
                    ).map((cat) => (
                      <SelectItem key={cat} value={cat} className="text-xs">
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Equipment Name *</Label>
              <Input
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Thermal Bag 60L"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Assign To Courier</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  <SelectItem value="Unassigned" className="text-xs">
                    Unassigned (Depot)
                  </SelectItem>
                  {couriers.map((c) => (
                    <SelectItem key={c.id} value={c.fullName} className="text-xs">
                      {c.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                Save Asset
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
