// Tarjeta con título opcional y el mensaje de «vacío» para listas sin elementos.
export const Card = ({ title, children, className = "" }) => (
  <section className={`card ${className}`}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);

// Mensaje de lista vacía, con el mismo aspecto que una tarjeta.
export const Empty = ({ children }) => <div className="card empty">{children}</div>;
