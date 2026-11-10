import * as React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  hoverEffect?: boolean;
  variant?: 'default' | 'elevated' | 'outline' | 'flat';
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hover = false, hoverEffect = false, variant = 'default', children, ...props }, ref) => {
    const isInteractive = hover || hoverEffect;
    
    const variants = {
      default: 'bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
      elevated: 'bg-white border-zinc-200/90 shadow-md',
      outline: 'bg-transparent border-zinc-200',
      flat: 'bg-zinc-50/80 border-zinc-200/60',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-xl border p-6 text-zinc-900 transition-all duration-150 ease-spring',
          variants[variant],
          isInteractive && 'hover:border-zinc-300 hover:shadow-md cursor-pointer active:scale-[0.99]',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1.5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn('font-heading text-lg font-semibold leading-none tracking-tight text-zinc-900', className)}
      {...props}
    />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('font-sans text-sm text-zinc-500', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('pt-4', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center pt-4 border-t border-zinc-100 mt-4', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
export default Card;
