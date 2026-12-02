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
        'rounded-md border border-[#e6dfd6] bg-white px-5 py-4 transition-colors hover:border-[#dec9b9]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#6a625a]">{label}</span>
        {action}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-[#211c18]">
        {value}
      </div>
      <p className="mt-1.5 text-xs text-[#6a625a]">{subtext}</p>
    </div>
  )
}
