import { useState } from 'react'
import { MapPin, Pencil, Plus } from 'lucide-react'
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
import type { ZoneRate } from '@/types'

export function ZonesPage() {
  const { zones, updateZoneRate, addZone } = useDashboard()
  const [editing, setEditing] = useState<ZoneRate | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const [newName, setNewName] = useState('')
  const [newNeighborhoods, setNewNeighborhoods] = useState('')
  const [newBaseFee, setNewBaseFee] = useState('5.50')
  const [newPerMile, setNewPerMile] = useState('1.75')

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    updateZoneRate(editing)
    setEditing(null)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    addZone({
      name: newName.trim(),
      neighborhoods: newNeighborhoods.trim() || 'Central Denver',
      baseFee: Number(newBaseFee) || 5.5,
      perMileRate: Number(newPerMile) || 1.75,
      surgeMultiplier: 1.0,
      activeCouriers: 2,
      status: 'Active',
    })
    setNewName('')
    setNewNeighborhoods('')
    setAddOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={MapPin}
        title="Delivery Zones & Rate Cards"
        actions={
          <Button
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Zone
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Denver Zones"
          value={`${zones.length} Zones`}
          subtext="Downtown, RiNo, Cap Hill, LoHi & Wash Park"
        />
        <KpiCard
          label="Avg Base Delivery Fee"
          value={`$${(
            zones.reduce((a, z) => a + z.baseFee, 0) / Math.max(1, zones.length)
          ).toFixed(2)}`}
          subtext="Point-to-point flat base"
        />
        <KpiCard
          label="Peak Surge Zones"
          value={`${zones.filter((z) => z.status === 'Peak').length} Active`}
          subtext="Dynamic lunch & dinner multiplier"
        />
        <KpiCard
          label="Zone Coverage Riders"
          value={zones.reduce((a, z) => a + z.activeCouriers, 0)}
          subtext="Assigned across active corridors"
        />
      </div>

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Zone Name
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Neighborhoods
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Base Fee
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Per Mile
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Surge
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Riders
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Edit
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {zones.map((z) => (
              <TableRow
                key={z.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-semibold text-[#211c18]">
                  {z.name}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {z.neighborhoods}
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#211c18]">
                  ${z.baseFee.toFixed(2)}
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  ${z.perMileRate.toFixed(2)}/mi
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#c83c14]">
                  {z.surgeMultiplier.toFixed(2)}x
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  {z.activeCouriers}
                </TableCell>
                <TableCell>
                  <StatusBadge status={z.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setEditing({ ...z })}
                    className="rounded-md text-[#6a625a] hover:text-[#c83c14]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Rate Sheet */}
      <Sheet open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-md">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              Edit Rate Card — {editing?.name}
            </SheetTitle>
          </SheetHeader>
          {editing && (
            <form onSubmit={handleSaveEdit} className="space-y-4 px-4 pb-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Base Fee ($)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    value={editing.baseFee}
                    onChange={(e) =>
                      setEditing({ ...editing, baseFee: Number(e.target.value) })
                    }
                    className="h-9 rounded-md border-[#e6dfd6]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Per Mile ($)</Label>
                  <Input
                    type="number"
                    step="0.05"
                    value={editing.perMileRate}
                    onChange={(e) =>
                      setEditing({ ...editing, perMileRate: Number(e.target.value) })
                    }
                    className="h-9 rounded-md border-[#e6dfd6]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Surge (x)</Label>
                  <Input
                    type="number"
                    step="0.05"
                    value={editing.surgeMultiplier}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        surgeMultiplier: Number(e.target.value),
                      })
                    }
                    className="h-9 rounded-md border-[#e6dfd6]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <Select
                  value={editing.status}
                  onValueChange={(v) =>
                    setEditing({ ...editing, status: v as ZoneRate['status'] })
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Active', 'Peak', 'Paused'] as ZoneRate['status'][]).map(
                      (s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          {s}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                  className="rounded-md border-[#e6dfd6]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
                >
                  Save Rate
                </Button>
              </SheetFooter>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Add Zone Sheet */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-md">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">
              Add Delivery Zone
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="space-y-1.5">
              <Label className="text-xs">Zone Name *</Label>
              <Input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Cherry Creek"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Neighborhoods Covered</Label>
              <Input
                value={newNeighborhoods}
                onChange={(e) => setNewNeighborhoods(e.target.value)}
                placeholder="Cherry Creek North, Congress Park"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Base Fee ($)</Label>
                <Input
                  type="number"
                  step="0.25"
                  value={newBaseFee}
                  onChange={(e) => setNewBaseFee(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Per Mile ($)</Label>
                <Input
                  type="number"
                  step="0.05"
                  value={newPerMile}
                  onChange={(e) => setNewPerMile(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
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
                Create Zone
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
