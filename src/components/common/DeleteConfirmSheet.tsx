import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface DeleteConfirmSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  onConfirm: () => void
}

export function DeleteConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
}: DeleteConfirmSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full border-l border-[#e6dfd6] bg-white sm:max-w-md">
        <SheetHeader className="pb-2">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md border border-[#f3c8b7] bg-[#ffe5d9] text-[#a3220d]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <SheetTitle className="text-base font-bold text-[#211c18]">
            {title}
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-[#6a625a]">
            {description}
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 py-2">
          <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] p-3 text-xs text-[#6a625a]">
            This action will permanently remove the record from the dashboard and
            sync the deletion with Supabase.
          </div>
        </div>

        <SheetFooter className="mt-auto flex-row justify-end gap-2 border-t border-[#e6dfd6] px-4 pt-4 pb-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-md border-[#e6dfd6]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
            className="rounded-md bg-[#a3220d] text-white hover:bg-[#821a09]"
          >
            {confirmLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
