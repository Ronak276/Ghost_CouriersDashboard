import { useState } from 'react'
import { Gift, Plus } from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDashboard } from '@/context/DashboardContext'
import type { ReferralCampaign } from '@/types'

export function ReferralsPage() {
  const { referrals, addReferral, toggleReferralStatus } = useDashboard()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [audience, setAudience] = useState<ReferralCampaign['audience']>('Customer')
  const [rewardLabel, setRewardLabel] = useState('$5.00 Off Delivery')
  const [maxUses, setMaxUses] = useState('250')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !campaignName.trim()) return
    addReferral({
      code: code.trim().toUpperCase(),
      campaignName: campaignName.trim(),
      audience,
      rewardLabel,
      maxUses: Number(maxUses) || 250,
      status: 'Active',
    })
    setCode('')
    setCampaignName('')
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={Gift}
        title="Referrals & Promo Codes"
        actions={
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Create Promo
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Campaigns"
          value={referrals.filter((r) => r.status === 'Active').length}
          subtext="Customer, courier & partner incentives"
        />
        <KpiCard
          label="Total Redemptions"
          value={referrals.reduce((a, r) => a + r.usesCount, 0)}
          subtext="Across active promo codes"
        />
        <KpiCard
          label="Courier Referrals"
          value={referrals
            .filter((r) => r.audience === 'Courier')
            .reduce((a, r) => a + r.usesCount, 0)}
          subtext="New riders onboarded via referral"
        />
        <KpiCard
          label="Partner Launches"
          value={referrals
            .filter((r) => r.audience === 'Partner')
            .reduce((a, r) => a + r.usesCount, 0)}
          subtext="Local Denver restaurants onboarded"
        />
      </div>

      <div className="overflow-hidden rounded-md border border-[#e6dfd6] bg-white">
        <Table>
          <TableHeader className="bg-[#fcfbfa]">
            <TableRow className="border-b border-[#e6dfd6] hover:bg-transparent">
              <TableHead className="px-4 text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Code
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Campaign
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Audience
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Reward
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Usage
              </TableHead>
              <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Status
              </TableHead>
              <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#6a625a]">
                Active
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {referrals.map((r) => (
              <TableRow
                key={r.id}
                className="border-b border-[#e6dfd6] last:border-b-0 hover:bg-[#fffaf5]"
              >
                <TableCell className="px-4 font-mono text-xs font-bold text-[#c83c14]">
                  {r.code}
                </TableCell>
                <TableCell className="font-medium text-[#211c18]">
                  {r.campaignName}
                </TableCell>
                <TableCell className="text-xs text-[#6a625a]">
                  {r.audience}
                </TableCell>
                <TableCell className="text-xs text-[#211c18]">
                  {r.rewardLabel}
                </TableCell>
                <TableCell className="text-xs font-semibold text-[#211c18]">
                  {r.usesCount} / {r.maxUses}
                </TableCell>
                <TableCell>
                  <StatusBadge status={r.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={r.status === 'Active'}
                    onCheckedChange={() => toggleReferralStatus(r.id)}
                  />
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
              Create Promo / Referral Campaign
            </SheetTitle>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Promo Code *</Label>
                <Input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="GHOSTFREE"
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Audience</Label>
                <Select
                  value={audience}
                  onValueChange={(v) =>
                    setAudience(v as ReferralCampaign['audience'])
                  }
                >
                  <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                    {(['Customer', 'Courier', 'Partner'] as ReferralCampaign['audience'][]).map(
                      (a) => (
                        <SelectItem key={a} value={a} className="text-xs">
                          {a}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Campaign Name *</Label>
              <Input
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="Winter E-Bike Launch Promo"
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Reward Label</Label>
                <Input
                  value={rewardLabel}
                  onChange={(e) => setRewardLabel(e.target.value)}
                  className="h-9 rounded-md border-[#e6dfd6]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Max Redemptions</Label>
                <Input
                  type="number"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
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
                Create Campaign
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
