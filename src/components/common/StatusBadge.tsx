import { cn } from '@/lib/utils'

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  Active: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },
  Delivered: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },
  Paid: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },
  Resolved: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },
  Good: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },
  VIP: { bg: 'bg-[#e7f4ed]', text: 'text-[#216446]', dot: 'bg-[#216446]' },

  'In Transit': { bg: 'bg-[#ffede4]', text: 'text-[#c83c14]', dot: 'bg-[#c83c14]' },
  'On Delivery': { bg: 'bg-[#ffede4]', text: 'text-[#c83c14]', dot: 'bg-[#c83c14]' },
  'Picked Up': { bg: 'bg-[#ffede4]', text: 'text-[#9f3213]', dot: 'bg-[#c83c14]' },
  Assigned: { bg: 'bg-[#fff3dc]', text: 'text-[#9a5b13]', dot: 'bg-[#d98219]' },
  Peak: { bg: 'bg-[#ffede4]', text: 'text-[#c83c14]', dot: 'bg-[#c83c14]' },
  Processing: { bg: 'bg-[#ffede4]', text: 'text-[#9f3213]', dot: 'bg-[#c83c14]' },
  'In Progress': { bg: 'bg-[#ffede4]', text: 'text-[#9f3213]', dot: 'bg-[#c83c14]' },
  Investigating: { bg: 'bg-[#fff3dc]', text: 'text-[#9a5b13]', dot: 'bg-[#d98219]' },
  Onboarding: { bg: 'bg-[#fff3dc]', text: 'text-[#9a5b13]', dot: 'bg-[#d98219]' },
  'Needs Check': { bg: 'bg-[#fff3dc]', text: 'text-[#9a5b13]', dot: 'bg-[#d98219]' },
  High: { bg: 'bg-[#ffede4]', text: 'text-[#c83c14]', dot: 'bg-[#c83c14]' },

  Cancelled: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  Suspended: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  Flagged: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  Rejected: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  Urgent: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  'In Repair': { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },
  Maintenance: { bg: 'bg-[#ffe5d9]', text: 'text-[#a3220d]', dot: 'bg-[#a3220d]' },

  Pending: { bg: 'bg-[#efe9e0]', text: 'text-[#6a625a]', dot: 'bg-[#6a625a]' },
  Offline: { bg: 'bg-[#efe9e0]', text: 'text-[#6a625a]', dot: 'bg-[#6a625a]' },
  Paused: { bg: 'bg-[#efe9e0]', text: 'text-[#6a625a]', dot: 'bg-[#6a625a]' },
  Available: { bg: 'bg-[#efe9e0]', text: 'text-[#211c18]', dot: 'bg-[#216446]' },
  Open: { bg: 'bg-[#fff3dc]', text: 'text-[#9a5b13]', dot: 'bg-[#d98219]' },
  Normal: { bg: 'bg-[#efe9e0]', text: 'text-[#6a625a]', dot: 'bg-[#6a625a]' },
  Expired: { bg: 'bg-[#efe9e0]', text: 'text-[#6a625a]', dot: 'bg-[#6a625a]' },
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STATUS_STYLES[status] ?? {
    bg: 'bg-[#efe9e0]',
    text: 'text-[#6a625a]',
    dot: 'bg-[#6a625a]',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        style.bg,
        style.text,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
      {status}
    </span>
  )
}
