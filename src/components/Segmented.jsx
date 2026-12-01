export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div className={`seg ${className}`}>
      {options.map(o => (
        <button key={o.value} type="button" className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
