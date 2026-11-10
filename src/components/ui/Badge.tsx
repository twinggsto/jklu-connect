import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#D94E28] focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-zinc-100 text-zinc-800 border border-zinc-200/80',
        secondary: 'bg-zinc-100 text-zinc-700 border-transparent',
        destructive: 'bg-red-50 text-red-700 border border-red-200',
        outline: 'text-zinc-700 border border-zinc-300/80',
        success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        warning: 'bg-amber-50 text-amber-700 border border-amber-200',
        terracotta: 'bg-orange-50 text-[#D94E28] border border-orange-200/80 font-semibold',
        mono: 'font-mono text-[11px] bg-zinc-100 text-zinc-800 border border-zinc-200/80 tracking-tight',
        // Legacy compatibility mappings
        orange: 'bg-orange-50 text-[#D94E28] border border-orange-200/80 font-semibold',
        blue: 'bg-sky-50 text-sky-700 border border-sky-200 font-semibold',
        purple: 'bg-purple-50 text-[#994073] border border-purple-200 font-semibold',
        plum: 'bg-purple-50 text-[#994073] border border-purple-200 font-semibold',
        navy: 'bg-indigo-50 text-[#0036A1] border border-indigo-200 font-semibold',
        neutral: 'bg-zinc-100 text-zinc-700 border border-zinc-200',
      },
      size: {
        default: 'text-xs px-2.5 py-0.5',
        sm: 'text-[10px] px-2 py-0.5',
        md: 'text-xs px-2.5 py-0.5',
        lg: 'text-sm px-3 py-1',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
export default Badge;
