import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#216446]" />,
        info: <InfoIcon className="size-4 text-[#c83c14]" />,
        warning: <TriangleAlertIcon className="size-4 text-[#a92f0d]" />,
        error: <OctagonXIcon className="size-4 text-[#a3220d]" />,
        loading: <Loader2Icon className="size-4 animate-spin text-[#c83c14]" />,
      }}
      style={
        {
          "--normal-bg": "#ffffff",
          "--normal-text": "#211c18",
          "--normal-border": "#e6dfd6",
          "--border-radius": "6px",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
