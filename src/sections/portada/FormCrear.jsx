// Formulario «Crear liga»: nombre de la liga, tu nombre y tu PIN.
import { CampoPin } from "../../components/CampoPin.jsx";
import { pinValido } from "../../services/ligas.js";

export function FormCrear({ nombreLiga, setNombreLiga, nombre, setNombre, pin, setPin, crear, volver }) {
  return (
    <div className="card form-liga">
      <h2>Crear liga</h2>
      <label htmlFor="nl">Nombre de la liga</label>
      <input id="nl" value={nombreLiga} onChange={e => setNombreLiga(e.target.value)} maxLength={30} placeholder="Liga de los domingos" autoFocus />
      <label htmlFor="tn">Tu nombre en la liga</label>
      <input id="tn" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={18} placeholder="Tu nombre" autoComplete="username" />
      <CampoPin id="pn" valor={pin} cambiar={setPin} nuevo />
      <button className="btn confirma cta" disabled={!nombreLiga.trim() || !nombre.trim() || !pinValido(pin)} onClick={crear}>Crear y obtener código</button>
      <button className="btn ghost cta2" onClick={volver}>Volver</button>
    </div>
  );
}
