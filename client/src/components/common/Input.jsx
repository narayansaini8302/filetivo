export default function Input({ label, id, error, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-[13px] font-medium text-ink mb-1.5">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-btn border border-line bg-bg px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-[12px] text-danger">{error}</p>}
    </div>
  );
}
