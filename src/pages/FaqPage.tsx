import { useState } from 'react'
import { HelpCircle, Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useDashboard } from '@/context/DashboardContext'
import type { FaqItem } from '@/types'

export function FaqPage() {
  const { faqs, addFaq, toggleFaqPublished } = useDashboard()
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [category, setCategory] = useState<FaqItem['category']>('Orders')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim() || !answer.trim()) return
    addFaq({
      question: question.trim(),
      answer: answer.trim(),
      category,
      published: true,
    })
    setQuestion('')
    setAnswer('')
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={HelpCircle}
        title="Help & FAQ Manager"
        subtitle="Manage public customer, courier, and restaurant partner FAQs"
        actions={
          <Button
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 rounded-md bg-[#c83c14] px-3.5 text-xs font-semibold text-white hover:bg-[#a92f0d]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add FAQ
          </Button>
        }
      />

      <div className="space-y-3">
        {faqs.map((faq) => (
          <div
            key={faq.id}
            className="rounded-md border border-[#e6dfd6] bg-white p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[#f3c8b7] bg-[#ffede4] px-2 py-0.5 text-[10px] font-bold uppercase text-[#9f3213]">
                    {faq.category}
                  </span>
                  <span className="text-[11px] text-[#6a625a]">
                    Updated {faq.updatedAt}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#211c18]">
                  {faq.question}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6a625a]">
                  {faq.answer}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#6a625a]">
                  {faq.published ? 'Published' : 'Draft'}
                </span>
                <Switch
                  checked={faq.published}
                  onCheckedChange={() => toggleFaqPublished(faq.id)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto border-l border-[#e6dfd6] bg-white sm:max-w-md">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-base font-bold">Add FAQ Entry</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleAdd} className="space-y-4 px-4 pb-6">
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as FaqItem['category'])}
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
                  {(['Orders', 'Couriers', 'Partners', 'Billing'] as FaqItem['category'][]).map(
                    (c) => (
                      <SelectItem key={c} value={c} className="text-xs">
                        {c}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Question *</Label>
              <Input
                required
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="h-9 rounded-md border-[#e6dfd6]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Answer *</Label>
              <Textarea
                required
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="min-h-[110px] rounded-md border-[#e6dfd6]"
              />
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t border-[#e6dfd6] px-0 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="rounded-md border-[#e6dfd6]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#c83c14] text-white hover:bg-[#a92f0d]"
              >
                Publish FAQ
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
