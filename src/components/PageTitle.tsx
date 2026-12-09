import { cn } from '@/lib/utils'

export function PageTitle({ title, className }: { title: string; className?: string }) {
  return <h1 className={cn('mb-6 text-[32px] leading-tight font-bold tracking-tight md:text-3xl', className)}>{title}</h1>
}
