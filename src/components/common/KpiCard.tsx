import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: string | number
  subtext: string
  className?: string
  action?: ReactNode
}

export function KpiCard({ label, value, subtext, className, action }: KpiCardProps) {
  return (
    <div
      className={cn(
        'ghost-card-hover group relative overflow-hidden rounded-md border border-[#e6dfd6] bg-white px-5 py-4',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#6a625a] transition-colors group-hover:text-[#211c18]">
          {label}
        </span>
        {action}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-[#211c18]">
        {value}
      </div>
      <p className="mt-1.5 text-xs text-[#6a625a]">{subtext}</p>

      {/* Smooth bottom border accent animation on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-[#c83c14] transition-transform duration-200 ease-out group-hover:scale-x-100"
      />
    </div>
  )
}
