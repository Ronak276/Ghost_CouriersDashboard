import { LayoutGrid, List, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export interface FilterOption {
  label: string
  value: string
}

interface DataToolbarProps {
  search: string
  onSearchChange: (val: string) => void
  searchPlaceholder?: string
  primaryFilterValue?: string
  onPrimaryFilterChange?: (val: string) => void
  primaryFilterOptions?: FilterOption[]
  secondaryFilterValue?: string
  onSecondaryFilterChange?: (val: string) => void
  secondaryFilterOptions?: FilterOption[]
  viewMode?: 'list' | 'grid'
  onViewModeChange?: (mode: 'list' | 'grid') => void
}

export function DataToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  primaryFilterValue,
  onPrimaryFilterChange,
  primaryFilterOptions,
  secondaryFilterValue,
  onSecondaryFilterChange,
  secondaryFilterOptions,
  viewMode,
  onViewModeChange,
}: DataToolbarProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6a625a]" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-9 rounded-md border-[#e6dfd6] bg-white pl-9 text-sm text-[#211c18] placeholder:text-[#6a625a]/70 focus-visible:border-[#c83c14] focus-visible:ring-[#c83c14]/20"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {primaryFilterOptions && onPrimaryFilterChange && (
          <Select value={primaryFilterValue} onValueChange={onPrimaryFilterChange}>
            <SelectTrigger className="h-9 min-w-[140px] rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
              {primaryFilterOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {secondaryFilterOptions && onSecondaryFilterChange && (
          <Select value={secondaryFilterValue} onValueChange={onSecondaryFilterChange}>
            <SelectTrigger className="h-9 min-w-[140px] rounded-md border-[#e6dfd6] bg-white text-xs font-medium text-[#211c18]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
              {secondaryFilterOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {viewMode && onViewModeChange && (
          <div className="flex items-center rounded-md border border-[#e6dfd6] bg-white p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="List view"
              className={cn(
                'rounded-sm p-1.5 transition-colors',
                viewMode === 'list'
                  ? 'bg-[#f5efe7] text-[#211c18]'
                  : 'text-[#6a625a] hover:text-[#211c18]'
              )}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Grid view"
              className={cn(
                'rounded-sm p-1.5 transition-colors',
                viewMode === 'grid'
                  ? 'bg-[#f5efe7] text-[#211c18]'
                  : 'text-[#6a625a] hover:text-[#211c18]'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
