export default function FAQSection({ faqs = [], title = 'Frequently Asked Questions' }) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-ink mb-5">{title}</h2>
      <div className="divide-y divide-line rounded-card border border-line bg-bg">
        {faqs.map((item, idx) => (
          <details key={idx} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium text-ink">
              <span>{item.q}</span>
              <span className="font-mono text-[18px] text-ink-muted group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-3 text-[15px] text-ink-secondary leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
