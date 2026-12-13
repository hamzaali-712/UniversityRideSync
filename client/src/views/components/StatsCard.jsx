export default function StatsCard({ title, value, subtitle, variant = 'light' }) {
  const styles = {
    dark: 'bg-[#141413] text-white border-[#141413]',
    lime: 'bg-[#C1F11D] text-[#141413] border-[#141413]/15',
    light: 'bg-white text-[#141413] border-[#DFDFD6]',
  };

  const subtitleColor = variant === 'dark' ? 'text-white/70' : 'text-[#52524C]';

  return (
    <div className={`rounded-2xl p-5 border ${styles[variant] || styles.light}`}>
      <p className={`text-xs font-bold uppercase tracking-wider mb-2 ${subtitleColor}`}>{title}</p>
      <p className="text-3xl font-extrabold num-tabular leading-none">{value}</p>
      {subtitle && <p className={`text-xs mt-2 ${subtitleColor}`}>{subtitle}</p>}
    </div>
  );
}
