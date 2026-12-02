import type { ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white lg:h-screen lg:overflow-hidden lg:grid-cols-2">
      {/* Left Side: Clean White Form Panel */}
      <div className="flex flex-col justify-between overflow-y-auto px-6 py-6 sm:px-12 lg:px-16">
        <div className="my-auto mx-auto w-full max-w-[340px]">
          <div className="mb-5 flex flex-col items-center text-center">
            <img
              src="/ghost-logo.png"
              alt="Ghost Couriers"
              className="mb-4 h-10 w-auto object-contain dark:invert"
            />
            <h1 className="text-lg font-bold tracking-tight text-[#211c18]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs text-[#6a625a]">{subtitle}</p>
            )}
          </div>
          {children}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6dfd6] pt-3 text-xs text-[#6a625a]">
          <span>Ghost Couriers • 2525 Washington St., Denver, CO</span>
          <span>Dispatch Support: 720.429.3989</span>
        </div>
      </div>

      {/* Right Side: Clean Full-Bleed Restaurant Delivery Visual */}
      <div className="relative hidden h-screen overflow-hidden border-l border-[#e6dfd6] bg-[#f8f6f2] lg:block">
        <img
          src="/auth-hero.jpg"
          alt="Ghost Couriers Restaurant Delivery"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </div>
    </div>
  )
}
