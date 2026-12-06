import { type VariantProps, cva } from 'class-variance-authority';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        plain: 'bg-sunk text-mute',
        acc: 'bg-acc-soft text-acc',
        ok: 'bg-ok/12 text-ok',
        bad: 'bg-bad/12 text-bad',
        warn: 'bg-warn/15 text-warn',
        info: 'bg-info/14 text-info',
      },
    },
    defaultVariants: { tone: 'plain' },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
