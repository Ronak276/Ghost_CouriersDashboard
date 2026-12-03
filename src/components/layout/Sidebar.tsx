import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  // AlertTriangle,
  Bike,
  // Gift,
  // HelpCircle,
  LayoutGrid,
  // LifeBuoy,
  LogOut,
  MapPin,
  MoreVertical,
  Navigation,
  Package,
  // Settings,
  // ShieldCheck,
  Store,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/context/AuthContext'
import { useDashboard } from '@/context/DashboardContext'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutGrid },
  { label: 'Customers', path: '/customers', icon: Users },
  { label: 'Orders', path: '/orders', icon: Package },
  { label: 'Partners', path: '/partners', icon: Store },
  { label: 'Live Dispatch', path: '/dispatch', icon: Navigation },
  { label: 'Carriers', path: '/couriers', icon: Bike },
  { label: 'Zones & Rates', path: '/zones', icon: MapPin },
  { label: 'Fleet & Gear', path: '/fleet', icon: Wrench },
  { label: 'Payouts', path: '/payouts', icon: Wallet },
  // { label: 'Claims', path: '/claims', icon: AlertTriangle },
  // { label: 'Referrals', path: '/referrals', icon: Gift },
  // { label: 'FAQ', path: '/faq', icon: HelpCircle },
  // { label: 'Support', path: '/support', icon: LifeBuoy },
  // { label: 'Settings', path: '/settings', icon: Settings },
  // { label: 'Audit Log', path: '/logs', icon: ShieldCheck },
] as const

interface SidebarProps {
  collapsed: boolean
}

export function Sidebar({ collapsed }: SidebarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { supabaseConnected, orders } = useDashboard()
  const pendingCount = orders.filter((o) => o.status === 'Pending').length

  const initials = (user?.fullName ?? 'SA')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside
      className={cn(
        'flex h-screen shrink-0 flex-col border-r border-[#e6dfd6] bg-white transition-all duration-200',
        collapsed ? 'w-[64px]' : 'w-[208px]'
      )}
    >
      {/* Top Logo */}
      <div className="flex h-14 items-center border-b border-[#e6dfd6] px-4">
        <Link
          to="/dashboard"
          className="flex w-full items-center justify-start overflow-hidden"
        >
          {collapsed ? (
            <img
              src="/ghost-logo.png"
              alt="Ghost Couriers"
              className="h-6 w-10 object-contain object-left dark:invert"
            />
          ) : (
            <img
              src="/ghost-logo.png"
              alt="Ghost Couriers"
              className="h-8 w-auto max-w-[156px] object-contain dark:invert"
            />
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive =
            location.pathname === item.path ||
            (item.path === '/dashboard' && location.pathname === '/')

          const linkContent = (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center justify-between rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
                isActive
                  ? 'bg-[#c83c14] text-white'
                  : 'text-[#211c18] hover:bg-[#fffaf5] hover:text-[#211c18] dark:text-[#e7d9ce] dark:hover:bg-[#2c241e] dark:hover:text-white'
              )}
            >
              <span className="flex items-center gap-2.5 overflow-hidden">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-white' : 'text-[#6a625a]'
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.path === '/orders' && pendingCount > 0 && (
                <span
                  className={cn(
                    'ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#ffede4] text-[#9f3213]'
                  )}
                >
                  {pendingCount}
                </span>
              )}
            </Link>
          )

          if (collapsed) {
            return (
              <Tooltip key={item.path} delayDuration={100}>
                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            )
          }

          return linkContent
        })}
      </nav>

      {/* Bottom User Footer + Logout */}
      <div className="border-t border-[#e6dfd6] p-3">
        <div
          className={cn(
            'flex items-center gap-2.5',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="h-8 w-8 shrink-0 rounded-full border border-[#e6dfd6]">
              <AvatarFallback className="bg-[#efe9e0] text-xs font-semibold text-[#211c18]">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-[#211c18]">
                    {user?.fullName ?? 'Super Admin'}
                  </span>
                  <span className="rounded bg-[#ffede4] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#c83c14]">
                    {user?.role ?? 'ADMIN'}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#6a625a]">
                  {user?.email ?? 'admin@ghostcouriers.com'}
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-md p-1 text-[#6a625a] hover:bg-[#f5efe7] hover:text-[#211c18]"
                  aria-label="Account options"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 rounded-md">
                <DropdownMenuLabel className="text-xs">
                  Ghost Couriers HQ
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    toast.info(
                      supabaseConnected
                        ? 'Supabase connected and syncing live'
                        : 'Running in Local Demo mode — add .env credentials to enable Supabase'
                    )
                  }
                >
                  Database: {supabaseConnected ? 'Supabase Live' : 'Local Demo'}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    toast.info('2525 Washington St., Denver, CO 80205 • 720.429.3989')
                  }
                >
                  HQ Dispatch Info
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#a3220d] focus:text-[#a3220d]"
                >
                  <LogOut className="mr-2 h-3.5 w-3.5" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'mt-2.5 flex w-full items-center gap-2 rounded-md border border-[#e6dfd6] bg-[#fcfbfa] px-3 py-1.5 text-xs font-medium text-[#a3220d] transition-colors hover:bg-[#ffe5d9]',
            collapsed ? 'justify-center px-0' : 'justify-center'
          )}
          title="Logout"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
