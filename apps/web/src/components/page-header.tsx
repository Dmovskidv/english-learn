import type { ReactNode } from 'react';

/** Consistent page heading row: title on the left, optional actions on the right. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h1 className="font-display text-xl font-semibold">{title}</h1>
      {actions}
    </div>
  );
}
