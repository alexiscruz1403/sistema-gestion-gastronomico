import { Slot } from '@radix-ui/react-slot';
import { type VariantProps, cva } from 'class-variance-authority';
import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-[transform,background-color,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-acc text-on-acc hover:bg-[color-mix(in_srgb,var(--acc)_90%,#000)]',
        dark: 'bg-ink text-panel',
        secondary: 'bg-sunk text-ink hover:bg-[color-mix(in_srgb,var(--sunk)_70%,var(--ink)_7%)]',
        outline: 'shadow-[inset_0_0_0_1px_var(--line2)] hover:bg-sunk',
        ghost: 'text-mute hover:bg-sunk hover:text-ink',
        danger: 'text-bad hover:bg-sunk',
      },
      size: {
        sm: 'min-h-8 px-2.5 text-[13px] rounded-sm',
        md: 'min-h-10 px-3.5 text-sm',
        lg: 'min-h-12 px-[18px] text-[15px] rounded-lg',
        icon: 'size-10 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
