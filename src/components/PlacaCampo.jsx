// Placa de una ficha del campo: el nombre arriba y, pegado debajo, su dato (puntos, media, valor o de quién es).

export function PlacaCampo({ nombre, dato }) {
  return (
    <span className="fc-placa">
      <span className="fc-n">{nombre}</span>
      <span className="fc-v">{typeof dato === "string" ? <span className="fc-texto">{dato}</span> : dato}</span>
    </span>
  );
}
