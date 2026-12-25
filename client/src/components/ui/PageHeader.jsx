/** Title row shared by the customer pages. `children` sits on the right. */
export default function PageHeader({ title, intro, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-line pb-6">
      <div className="min-w-0">
        <h1 className="display text-[2.75rem] break-words sm:text-6xl">{title}</h1>
        {intro && <p className="mt-3 max-w-[60ch] text-body">{intro}</p>}
      </div>
      {children}
    </div>
  );
}
