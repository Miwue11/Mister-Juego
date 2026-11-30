// Esqueleto de carga: la forma de la pantalla mientras llegan los datos.
export function Esqueleto() {
  return (
    <div className="esq" aria-busy="true" aria-label="Cargando">
      <div className="esq-datos"><i /><i /><i /></div>
      <div className="card">
        {Array.from({ length: 7 }, (_, k) => (
          <div key={k} className="esq-fila"><i className="c" /><span><i className="l1" /><i className="l2" /></span><i className="r" /></div>
        ))}
      </div>
    </div>
  );
}
