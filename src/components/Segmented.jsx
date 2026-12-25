// Selector de pestañas en una sola fila (por ejemplo Mercado | Rivales).
export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div className={`seg ${className}`}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
