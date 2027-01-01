// Formulario «Unirse a una liga»: código (o la invitación ya abierta), vista previa de la liga, tu nombre
// y tu PIN. Si el nombre ya está en la liga es entrar desde otro móvil con su PIN.
import { BotonCopiarCodigo, esAppInstalada } from "../../components/BotonCopiarCodigo.jsx";
import { BotonPegarCodigo } from "../../components/BotonPegarCodigo.jsx";
import { CampoPin } from "../../components/CampoPin.jsx";
import { useCuentaAtras } from "../../hooks/useCuentaAtras.js";
import { normalizarCodigo, pinValido, pinValidoEntrada } from "../../services/ligas.js";
import { limpiarNombre, nombreEnLiga } from "../../../shared/reglas.js";

// Línea con el nombre de la liga y quiénes juegan.
function Previa({ previa }) {
  const nombres = Object.keys(previa.miembros || {});
  return <p className="note ok">{previa.nombre}, {nombres.length} jugador{nombres.length === 1 ? "" : "es"}: {nombres.join(", ")}</p>;
}

export function FormUnirse({ codigo, setCodigo, porEnlace, invit, ficha, previa, nombre, setNombre, pin, setPin, unirse, volver }) {
  const yaEsta = nombreEnLiga(previa?.miembros, nombre);
  const existe = !!yaEsta;
  const quien = yaEsta || limpiarNombre(nombre);
  const quedan = useCuentaAtras(codigo, quien);
  const espera = existe ? quedan : 0;
  return (
    <div className="card form-liga">
      <h2>Unirse a una liga</h2>
      {porEnlace ? <p className="note">{previa ? "Te han invitado a esta liga:" : "Abriendo la invitación…"}</p> : (
        <>
          <label htmlFor="cod">Código</label>
          <div className="pin-campo">
            <input id="cod" className="input-codigo" value={codigo} onChange={e => setCodigo(normalizarCodigo(e.target.value))} placeholder="K7P2QX" autoCapitalize="characters" autoComplete="off" autoFocus={!invit} />
            <BotonPegarCodigo alCodigo={setCodigo} />
          </div>
        </>
      )}
      {previa && <Previa previa={previa} />}
      {porEnlace && previa && !esAppInstalada() && <BotonCopiarCodigo codigo={codigo} />}
      {previa === false && <p className="note warn">{ficha ? "Esta invitación no es válida. Pide otra o escribe el código." : "No hay ninguna liga con ese código."}</p>}
      <label htmlFor="tn2">Tu nombre en la liga</label>
      <input id="tn2" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={18} placeholder="Tu nombre" autoFocus={!!(invit || ficha)} autoComplete="username" />
      {existe && <p className="note">Ya hay un {quien} en esta liga. Si eres tú desde otro móvil, pon tu PIN; si no, usa otro nombre.</p>}
      <CampoPin id="pn2" valor={pin} cambiar={setPin} nuevo={!existe} />
      <button className="btn confirma cta" disabled={espera > 0 || !previa || !nombre.trim() || !(existe ? pinValidoEntrada(pin) : pinValido(pin))} onClick={unirse}>{espera > 0 ? `Espera ${espera} s` : existe ? `Entrar como ${quien}` : "Unirme"}</button>
      <button className="btn ghost cta2" onClick={volver}>Volver</button>
    </div>
  );
}
