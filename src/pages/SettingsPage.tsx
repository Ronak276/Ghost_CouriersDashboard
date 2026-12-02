import { useState } from 'react'
import { Database, Save, Settings } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useDashboard } from '@/context/DashboardContext'

export function SettingsPage() {
  const { settings, saveSettings, supabaseConnected } = useDashboard()
  const [form, setForm] = useState(settings)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    saveSettings(form)
  }

  return (
    <div>
      <PageHeader
        icon={Settings}
        title="Operations & Dispatch Settings"
        subtitle="Configure Ghost Couriers Denver HQ, operating hours, and Supabase sync"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-md border border-[#e6dfd6] bg-white p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-bold text-[#211c18]">
              Company & Dispatch HQ
            </h2>
            <p className="text-xs text-[#6a625a]">
              Public contact details and operating schedule
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Company Name</Label>
              <Input
                value={form.companyName}
                onChange={(e) =>
                  setForm({ ...form, companyName: e.target.value })
                }
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">HQ Address</Label>
              <Input
                value={form.hqAddress}
                onChange={(e) => setForm({ ...form, hqAddress: e.target.value })}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Dispatch Phone / Text</Label>
              <Input
                value={form.supportPhone}
                onChange={(e) =>
                  setForm({ ...form, supportPhone: e.target.value })
                }
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Support Email</Label>
              <Input
                value={form.supportEmail}
                onChange={(e) =>
                  setForm({ ...form, supportEmail: e.target.value })
                }
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Sun – Thu Hours</Label>
              <Input
                value={form.weekdayHours}
                onChange={(e) =>
                  setForm({ ...form, weekdayHours: e.target.value })
                }
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Fri – Sat Hours</Label>
              <Input
                value={form.weekendHours}
                onChange={(e) =>
                  setForm({ ...form, weekendHours: e.target.value })
                }
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#e6dfd6] pt-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  Auto-Dispatch Matching
                </div>
                <div className="text-xs text-[#6a625a]">
                  Automatically suggest nearest available rider by zone
                </div>
              </div>
              <Switch
                checked={form.autoDispatch}
                onCheckedChange={(v) => setForm({ ...form, autoDispatch: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  SMS Customer ETA Alerts
                </div>
                <div className="text-xs text-[#6a625a]">
                  Send live pickup & arrival texts via 720.429.3989
                </div>
              </div>
              <Switch
                checked={form.smsNotifications}
                onCheckedChange={(v) =>
                  setForm({ ...form, smsNotifications: v })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-[#211c18]">
                  Dynamic Peak Surge Pricing
                </div>
                <div className="text-xs text-[#6a625a]">
                  Apply zone surge multipliers during peak lunch/dinner rush
                </div>
              </div>
              <Switch
                checked={form.surgePricingEnabled}
                onCheckedChange={(v) =>
                  setForm({ ...form, surgePricingEnabled: v })
                }
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#e6dfd6] pt-4">
            <Button
              type="submit"
              className="h-9 rounded-md bg-[#c83c14] px-4 text-xs font-semibold text-white hover:bg-[#a92f0d]"
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save Settings
            </Button>
          </div>
        </form>

        {/* Supabase Integration Card */}
        <div className="space-y-4 rounded-md border border-[#e6dfd6] bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#c83c14]" />
              <h2 className="text-sm font-bold text-[#211c18]">
                Supabase Integration
              </h2>
            </div>
            <StatusBadge
              status={supabaseConnected ? 'Active' : 'Pending'}
            />
          </div>
          <p className="text-xs leading-relaxed text-[#6a625a]">
            {supabaseConnected
              ? 'Supabase client is active. Orders, couriers, partners, and audit logs sync directly with your PostgreSQL database.'
              : 'Currently running in local interactive mode. To persist live data in Supabase, configure your project environment variables and run the provided schema.'}
          </p>
          <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3 font-mono text-[11px] text-[#211c18]">
            <div>VITE_SUPABASE_URL=...</div>
            <div>VITE_SUPABASE_ANON_KEY=...</div>
          </div>
          <div className="text-xs text-[#6a625a]">
            SQL schema ready at:{' '}
            <code className="rounded bg-[#f5efe7] px-1.5 py-0.5 font-mono text-[11px] text-[#211c18]">
              supabase/schema.sql
            </code>
          </div>
        </div>
      </div>
    </div>
  )
}
