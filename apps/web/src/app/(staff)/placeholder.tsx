export function Placeholder({
  title,
  stage,
  children,
}: {
  title: string;
  stage: number;
  children: string;
}) {
  return (
    <section>
      <h1 className="mb-2 text-3xl tracking-tight">{title}</h1>
      <p className="max-w-[70ch] text-mute">{children}</p>
      <p className="mt-6 inline-flex rounded-full bg-sunk px-2.5 py-1 text-xs font-semibold text-mute">
        Disponible en la etapa {stage}
      </p>
    </section>
  );
}
