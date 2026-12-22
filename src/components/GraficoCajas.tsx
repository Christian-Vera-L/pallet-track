"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Columnas de cajas por día. Una sola serie: un color, sin leyenda.
// Colores: serie 1 de la paleta validada (azul) y tintas de texto para ejes y etiquetas.
const AZUL = "#257de0";
const TEXTO_SECUNDARIO = "#57534e"; // stone-600
const GRILLA = "#e7e5e4"; // stone-200, un paso sobre la superficie

export type PuntoDia = { dia: string; etiqueta: string; cajas: number };

const numero = (n: number) => n.toLocaleString("es-CL");

function Detalle({ active, payload }: { active?: boolean; payload?: { payload: PuntoDia }[] }) {
  if (!active || !payload?.length) return null;
  const punto = payload[0].payload;
  return (
    <div className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm shadow-sm">
      <p className="text-stone-600">{punto.etiqueta}</p>
      <p className="font-semibold tabular-nums text-stone-900">{numero(punto.cajas)} cajas</p>
    </div>
  );
}

export function GraficoCajas({ datos }: { datos: PuntoDia[] }) {
  const ultimo = datos.length - 1;
  return (
    <figure className="flex flex-col gap-3">
      <div className="h-56 w-full" role="img" aria-label={`Cajas producidas por día: ${datos.map((d) => `${d.etiqueta} ${d.cajas}`).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 20, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRILLA} strokeWidth={1} />
            <XAxis dataKey="etiqueta" tickLine={false} axisLine={{ stroke: GRILLA }} tick={{ fill: TEXTO_SECUNDARIO, fontSize: 12 }} />
            <YAxis
              width={44}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tick={{ fill: TEXTO_SECUNDARIO, fontSize: 12 }}
              tickFormatter={numero}
            />
            <Tooltip content={<Detalle />} cursor={{ fill: "#f5f5f4" }} />
            <Bar dataKey="cajas" fill={AZUL} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
              {/* Solo se rotula el día de hoy; el resto queda en el detalle y la tabla. */}
              <LabelList
                dataKey="cajas"
                position="top"
                content={({ x, y, width, value, index }) =>
                  index === ultimo ? (
                    <text
                      x={Number(x) + Number(width) / 2}
                      y={Number(y) - 6}
                      textAnchor="middle"
                      fill="#1c1917"
                      fontSize={12}
                      fontWeight={600}
                    >
                      {numero(Number(value))}
                    </text>
                  ) : null
                }
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-stone-600">Ver como tabla</summary>
        <table className="mt-2 w-full max-w-xs text-left">
          <thead className="text-stone-600">
            <tr>
              <th className="py-1 font-medium">Día</th>
              <th className="py-1 text-right font-medium">Cajas</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((d) => (
              <tr key={d.dia} className="border-t border-stone-100">
                <td className="py-1">{d.etiqueta}</td>
                <td className="py-1 text-right tabular-nums">{numero(d.cajas)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
