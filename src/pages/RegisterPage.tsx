import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, UserPlus } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/context/AuthContext'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('DISPATCH ADMIN')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const ok = await register(fullName, email, password, role)
    setSubmitting(false)
    if (ok) navigate('/dashboard', { replace: true })
  }

  return (
    <AuthLayout
      title="Create Dispatcher Account"
      subtitle="Register an admin or dispatcher profile for Ghost Couriers."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="reg-name" className="text-xs font-medium text-[#211c18]">
            Full Name
          </Label>
          <Input
            id="reg-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Alex Rivera"
            className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="reg-email" className="text-xs font-medium text-[#211c18]">
            Work Email
          </Label>
          <Input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@ghostcouriers.com"
            className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-medium text-[#211c18]">Role</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-9 w-full rounded-md border-[#e6dfd6] bg-white text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#e6dfd6] bg-white">
              <SelectItem value="DISPATCH ADMIN" className="text-xs">
                Dispatch Admin
              </SelectItem>
              <SelectItem value="FLEET MANAGER" className="text-xs">
                Fleet Manager
              </SelectItem>
              <SelectItem value="PARTNER OPS" className="text-xs">
                Partner Operations
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="reg-password" className="text-xs font-medium text-[#211c18]">
            Password (min 6 characters)
          </Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="h-9 rounded-md border-[#e6dfd6] bg-white pr-9 text-xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#6a625a] hover:text-[#211c18]"
            >
              {showPassword ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="h-9 w-full rounded-md bg-[#c83c14] text-xs font-semibold text-white hover:bg-[#a92f0d]"
        >
          <UserPlus className="mr-1.5 h-3.5 w-3.5" />
          {submitting ? 'Creating Account...' : 'Create Account'}
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-[#6a625a]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#c83c14] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
