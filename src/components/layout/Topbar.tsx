import { useEffect, useState } from 'react'
import { Bell, Moon, PanelLeft, Sun } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { NAV_ITEMS } from '@/components/layout/Sidebar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useDashboard } from '@/context/DashboardContext'
import { toast } from 'sonner'

interface TopbarProps {
  collapsed: boolean
  onToggleCollapse: () => void
}

export function Topbar({ collapsed, onToggleCollapse }: TopbarProps) {
  const location = useLocation()
  const { orders } = useDashboard()

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light'
    return localStorage.getItem('ghost-theme') === 'dark' ? 'dark' : 'light'
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('ghost-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    toast.success(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} theme`)
  }

  const currentNav =
    NAV_ITEMS.find((n) => n.path === location.pathname) ?? NAV_ITEMS[0]
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length
  const isDashboard = currentNav.path === '/dashboard'

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[#e6dfd6] bg-white px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-md text-[#6a625a] hover:bg-[#f5efe7] hover:text-[#211c18]"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>
        <Separator orientation="vertical" className="h-4 bg-[#e6dfd6]" />

        <Breadcrumb>
          <BreadcrumbList className="text-xs sm:gap-1.5">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link
                  to="/dashboard"
                  className="font-medium text-[#6a625a] hover:text-[#c83c14]"
                >
                  Ghost Couriers
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[#6a625a]" />
            {isDashboard ? (
              <BreadcrumbItem>
                <BreadcrumbPage className="font-semibold text-[#211c18]">
                  Dashboard
                </BreadcrumbPage>
              </BreadcrumbItem>
            ) : (
              <>
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <BreadcrumbLink asChild>
                    <Link
                      to="/dashboard"
                      className="font-medium text-[#6a625a] hover:text-[#c83c14]"
                    >
                      Dashboard
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden text-[#6a625a] sm:inline-flex" />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-semibold text-[#211c18]">
                    {currentNav.label}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label={
                theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
              }
              className="rounded-md border-[#e6dfd6] bg-[#fffaf5] text-[#c83c14] hover:bg-[#ffede4]"
            >
              {theme === 'light' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </TooltipContent>
        </Tooltip>

        <Button
          variant="outline"
          size="icon-sm"
          onClick={() =>
            toast.info(`${pendingOrders} pending orders awaiting courier dispatch`)
          }
          className="relative rounded-md border-[#e6dfd6] bg-[#fffaf5] text-[#c83c14] hover:bg-[#ffede4]"
          aria-label="Dispatch alerts"
        >
          <Bell className="h-4 w-4" />
          {pendingOrders > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#c83c14] text-[10px] font-bold text-white">
              {pendingOrders}
            </span>
          )}
        </Button>
      </div>
    </header>
  )
}
