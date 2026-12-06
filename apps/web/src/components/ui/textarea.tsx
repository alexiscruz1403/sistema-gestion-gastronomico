import { type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'block min-h-20 w-full resize-y rounded-md bg-panel px-3 py-2 text-base text-ink shadow-[inset_0_0_0_1px_var(--line2)] transition-shadow duration-150 placeholder:text-faint focus:shadow-[inset_0_0_0_1px_var(--acc),0_0_0_3px_color-mix(in_srgb,var(--acc)_18%,transparent)] focus:outline-none aria-invalid:shadow-[inset_0_0_0_1px_var(--bad)] md:text-[14.5px]',
        className,
      )}
      {...props}
    />
  );
}
