import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PageHeaderProps {
  icon: LucideIcon
  title: string
  subtitle?: string
  actions?: ReactNode
}

export function PageHeader({ icon: Icon, title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <Icon className="h-5 w-5 text-[#c83c14]" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#211c18]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-[#6a625a]">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
