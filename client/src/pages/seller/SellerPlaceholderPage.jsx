export default function SellerPlaceholderPage({ title, phase, description }) {
  return (
    <div className="border border-neutral-200 bg-white p-10">
      <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
        {phase}
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">{title}</h1>
      <p className="mt-2 max-w-xl text-sm text-neutral-600">{description}</p>
    </div>
  );
}
