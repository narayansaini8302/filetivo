export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-btn transition-colors focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed text-[14px]';

  const variants = {
    primary: 'bg-brand text-white hover:bg-brand-hover',
    secondary: 'bg-surface text-ink border border-line hover:bg-elevated',
    ghost: 'text-ink-secondary hover:text-ink hover:bg-surface',
    danger: 'bg-danger text-white hover:opacity-90',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-[13px]',
    md: 'px-4 py-2.5',
    lg: 'px-6 py-3 text-[15px]',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
