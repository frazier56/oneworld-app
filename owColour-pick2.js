// pick2: car colour names per language. Stored colours are free text in either language; unknown text is shown as typed.
const T = [
  [/blanc|white|perla|pearl/, "White", "Blanco"], [/negr|black/, "Black", "Negro"], [/plat|silver/, "Silver", "Plata"],
  [/gris|gray|grey|grafit|graphit|charcoal/, "Gray", "Gris"], [/beige|\btan\b|arena|champa|dorad|gold|crema|cream/, "Tan", "Beige"],
  [/caf|marr|brown|chocolate/, "Brown", "Café"], [/azul|blue/, "Blue", "Azul"], [/roj|\bred\b|vino|vinotinto/, "Red", "Rojo"],
  [/amarill|yellow/, "Yellow", "Amarillo"], [/verde|green/, "Green", "Verde"],
];
export function owColourName(lang, raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const x = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  for (const r of T) if (r[0].test(x)) return lang === "en" ? r[1] : r[2];
  return s;
}
