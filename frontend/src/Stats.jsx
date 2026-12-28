import Compare from "./Compare.jsx";
import Evolution from "./Evolution.jsx";

export default function Stats({ colors, list, defTipo, etipo, onEtipo, rev }) {
  return (
    <>
      <header><p className="crumb">Elecciones / Estadístiques</p><h1>Estadístiques</h1><p>Compara elecciones y consulta la evolución del voto en el tiempo.</p></header>
      <Compare colors={colors} list={list} defTipo={defTipo} rev={rev} />
      <Evolution colors={colors} tipo={etipo} onTipo={onEtipo} rev={rev} />
    </>
  );
}
