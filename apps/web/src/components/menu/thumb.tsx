import Image from 'next/image';
import { cn } from '@/lib/utils';

/** Tono estable por nombre para que cada plato sin foto tenga su color. */
function hue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** Foto del producto o, si no tiene, un gradiente cálido con la inicial. */
export function Thumb({
  name,
  imageUrl,
  size,
  className,
  priority,
}: {
  name: string;
  imageUrl: string | null;
  size: number;
  className?: string;
  priority?: boolean;
}) {
  const style = { width: size, height: size };
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt=""
        width={size * 2}
        height={size * 2}
        priority={priority}
        className={cn('shrink-0 rounded-lg object-cover', className)}
        style={style}
      />
    );
  }
  const h = hue(name);
  return (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-lg font-semibold', className)}
      style={{
        ...style,
        background: `linear-gradient(135deg, hsl(${h} 70% 88%), hsl(${(h + 25) % 360} 55% 72%))`,
        color: `hsl(${h} 40% 30%)`,
        fontSize: Math.max(12, size * 0.34),
      }}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
