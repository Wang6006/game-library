export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">{title}</h1>
        <span aria-hidden="true" className="candy-stripe block h-1.5 w-20 rounded-full" />
        {description ? (
          <p className="max-w-3xl pt-1 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
