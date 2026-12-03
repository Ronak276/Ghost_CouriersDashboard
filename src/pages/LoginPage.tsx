import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LogIn, Shield } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'

export function LoginPage() {
  const navigate = useNavigate()
  const { login, loginAsDemo } = useAuth()

  const [email, setEmail] = useState('admin@ghostcouriers.com')
  const [password, setPassword] = useState('GhostAdmin@2026')
  const [showPassword, setShowPassword] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const ok = await login(email, password)
    setSubmitting(false)
    if (ok) navigate('/dashboard', { replace: true })
  }

  const handleDemo = () => {
    loginAsDemo()
    navigate('/dashboard', { replace: true })
  }

  return (
    <AuthLayout title="Sign in to Admin Dashboard">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="login-email" className="text-xs font-medium text-[#211c18]">
            Email Address
          </Label>
          <Input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@ghostcouriers.com"
            className="h-9 rounded-md border-[#e6dfd6] bg-white text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="login-password" className="text-xs font-medium text-[#211c18]">
            Password
          </Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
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
          <LogIn className="mr-1.5 h-3.5 w-3.5" />
          {submitting ? 'Signing In...' : 'Sign In'}
        </Button>

        <div className="relative py-0.5">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-[#e6dfd6]" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase">
            <span className="bg-white px-2 text-[#6a625a]">Or quick access</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleDemo}
          className="h-9 w-full rounded-md border-[#e6dfd6] bg-[#fcfbfa] text-xs font-semibold text-[#211c18] hover:bg-[#fffaf5]"
        >
          <Shield className="mr-1.5 h-3.5 w-3.5 text-[#c83c14]" />
          Quick Demo Admin Sign-In
        </Button>

        <div className="rounded-md border border-[#e6dfd6] bg-[#fcfbfa] px-3 py-2 text-[11px] text-[#6a625a]">
          <span className="font-semibold text-[#211c18]">Seeded Admin:</span>{' '}
          <code>admin@ghostcouriers.com</code> / <code>GhostAdmin@2026</code>
        </div>
      </form>

      <p className="mt-4 text-center text-xs text-[#6a625a]">
        Need a dispatcher account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[#c83c14] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
