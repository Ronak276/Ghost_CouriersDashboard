import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface TablePaginationProps {
  totalItems: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  itemLabel?: string
}

export function TablePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'items',
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(totalItems, page * pageSize)

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6a625a]">
      <div>
        Showing <span className="font-semibold text-[#211c18]">{start}</span> to{' '}
        <span className="font-semibold text-[#211c18]">{end}</span> of{' '}
        <span className="font-semibold text-[#211c18]">{totalItems}</span> {itemLabel}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              onPageSizeChange(Number(v))
              onPageChange(1)
            }}
          >
            <SelectTrigger className="h-8 w-[72px] rounded-md border-[#e6dfd6] bg-white text-xs text-[#211c18]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
              {[10, 20, 50].map((size) => (
                <SelectItem key={size} value={String(size)} className="text-xs">
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
            aria-label="First page"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6dfd6] bg-white text-[#6a625a] hover:bg-[#fffaf5] disabled:opacity-40"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6dfd6] bg-white text-[#6a625a] hover:bg-[#fffaf5] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
            .slice(Math.max(0, page - 2), Math.min(totalPages, page + 2))
            .map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-md border text-xs font-semibold transition-colors',
                  p === page
                    ? 'border-[#c83c14] bg-[#c83c14] text-white'
                    : 'border-[#e6dfd6] bg-white text-[#211c18] hover:bg-[#fffaf5]'
                )}
              >
                {p}
              </button>
            ))}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6dfd6] bg-white text-[#6a625a] hover:bg-[#fffaf5] disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(totalPages)}
            aria-label="Last page"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e6dfd6] bg-white text-[#6a625a] hover:bg-[#fffaf5] disabled:opacity-40"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
