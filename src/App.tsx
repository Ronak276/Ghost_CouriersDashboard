import { BrowserRouter } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/context/AuthContext'
import { DashboardProvider } from '@/context/DashboardContext'
import { AppRoutes } from '@/routes/AppRoutes'

export function App() {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <AuthProvider>
          <DashboardProvider>
            <AppRoutes />
            <Toaster position="top-right" richColors closeButton />
          </DashboardProvider>
        </AuthProvider>
      </TooltipProvider>
    </BrowserRouter>
  )
}

export default App
