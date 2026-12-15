export type EventAnalyticsRow = {
  id: string;
  client_name: string | null;
  ceremony_contact: string | null;
  event_date: string;
  venue: string | null;
  package_name: string | null;
  total_cents: number | null;
  status: string | null;
};

export type AreaMatch = {
  municipality: string;
  locality: string;
  confidence: "high" | "medium" | "low";
  matchedToken: string;
};

export const normalizeText = (value: string) =>
  value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, " ").trim();

export const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const mean = (values: number[]): number =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

/**
 * Split venue text into searchable fragments. Removes common event-space words,
 * keeps municipality/neighborhood/address fragments, and normalizes accents.
 */
export const splitVenue = (venue: string | null | undefined): string[] => {
  if (!venue?.trim()) return [];
  const fragments = venue.split(/[|,;\\/\\-–—]+|\\s+\\b(?:em|no|na|de|do|da)\\b\\s+/i)
    .map((part) => normalizeText(part))
    .filter((part) => part.length >= 3);
  const stopWords = new Set(["espaco", "sitio", "chacara", "salão", "salao", "eventos", "event", "buffet", "residencia"]);
  return [...new Set(fragments.flatMap((part) => part.split(/\\s+/)).filter((token) => token.length >= 3 && !stopWords.has(token)))];
};

const LOCALITIES: Array<{ municipality: string; locality: string; aliases: string[] }> = [
  { municipality: "Maceió", locality: "Maceió — Ipioca / litoral norte", aliases: ["ipioca", "praia de ipioca"] },
  { municipality: "Maceió", locality: "Maceió — Pajuçara", aliases: ["pajucara"] },
  { municipality: "Maceió", locality: "Maceió — Ponta Verde", aliases: ["ponta verde"] },
  { municipality: "Maceió", locality: "Maceió — Jatiúca", aliases: ["jatiuca"] },
  { municipality: "Maceió", locality: "Maceió — Cruz das Almas", aliases: ["cruz das almas"] },
  { municipality: "Maceió", locality: "Maceió — Jacarecica", aliases: ["jacarecica"] },
  { municipality: "Maceió", locality: "Maceió — Garça Torta / Riacho Doce", aliases: ["garca torta", "riacho doce"] },
  { municipality: "Maceió", locality: "Maceió — Benedito Bentes", aliases: ["benedito bentes"] },
  { municipality: "Maceió", locality: "Maceió — Antares", aliases: ["antares"] },
  { municipality: "Maceió", locality: "Maceió — Serraria", aliases: ["serraria"] },
  { municipality: "Maceió", locality: "Maceió — Tabuleiro", aliases: ["tabuleiro", "tabuleiro dos martins"] },
  { municipality: "Maceió", locality: "Maceió — Farol", aliases: ["farol"] },
  { municipality: "Maceió", locality: "Maceió — Centro", aliases: ["centro de maceio", "centro maceio"] },
  { municipality: "Maceió", locality: "Maceió — Massagueira (limite urbano)", aliases: ["massagueira"] },
  { municipality: "Marechal Deodoro", locality: "Marechal Deodoro — Francês / Barra Nova", aliases: ["praia do frances", "frances", "barra nova"] },
  { municipality: "Marechal Deodoro", locality: "Marechal Deodoro — sede / zona rural", aliases: ["marechal deodor", "marechal deodoro", "md"] },
  { municipality: "Barra de São Miguel", locality: "Barra de São Miguel", aliases: ["barra de sao miguel", "barra sao miguel"] },
  { municipality: "Coruripe", locality: "Coruripe — Pontal", aliases: ["pontal do coruripe", "coruripe"] },
  { municipality: "Satuba", locality: "Satuba", aliases: ["satuba"] },
  { municipality: "Rio Largo", locality: "Rio Largo", aliases: ["rio largo"] },
  { municipality: "Pilar", locality: "Pilar", aliases: ["pilar alagoas"] },
  { municipality: "Paripueira", locality: "Paripueira", aliases: ["paripueira"] },
  { municipality: "São Miguel dos Campos", locality: "São Miguel dos Campos", aliases: ["sao miguel dos campos"] },
  { municipality: "Matriz de Camaragibe", locality: "Matriz de Camaragibe", aliases: ["matriz de camaragibe"] },
  { municipality: "União dos Palmares", locality: "União dos Palmares", aliases: ["uniao dos palmares"] },
  { municipality: "Atalaia", locality: "Atalaia", aliases: ["atalaia"] },
  { municipality: "Messias", locality: "Messias", aliases: ["messias"] },
  { municipality: "Japaratinga", locality: "Japaratinga", aliases: ["japaratinga"] },
  { municipality: "Maragogi", locality: "Maragogi", aliases: ["maragogi"] },
];

export const classifyVenueArea = (venue: string | null | undefined): AreaMatch => {
  const normalized = normalizeText(venue || "");
  const tokens = splitVenue(venue);
  for (const item of LOCALITIES) {
    const alias = item.aliases.find((candidate) =>
      normalized.includes(candidate) || tokens.some((token) => token === candidate || token.includes(candidate))
    );
    if (alias) return { municipality: item.municipality, locality: item.locality, confidence: "high", matchedToken: alias };
  }
  // Recognize known local city/venue suffixes even when the venue name is long.
  const city = ["maceio", "marechal deodoro", "barra de sao miguel", "coruripe", "satuba", "rio largo", "pilar", "paripueira", "uniao dos palmares", "matriz de camaragibe"];
  const matched = city.find((name) => normalized.includes(name));
  if (matched) {
    const municipality = matched === "maceio" ? "Maceió" : matched.replace(/\\b\\w/g, (c) => c.toUpperCase());
    return { municipality, locality: municipality + " — localidade não especificada", confidence: "medium", matchedToken: matched };
  }
  return { municipality: "Não identificado", locality: "Local sem município identificado", confidence: "low", matchedToken: tokens.slice(-2).join(" ") || normalized || "sem local" };
};

export const priceBand = (cents: number): string => {
  const value = cents / 100;
  if (value < 500) return "Até R$ 499";
  if (value < 700) return "R$ 500–699";
  if (value < 900) return "R$ 700–899";
  return "R$ 900 ou mais";
};

export const commercialSegment = (cents: number): string => {
  const value = cents / 100;
  if (value < 500) return "Faixa de entrada";
  if (value < 700) return "Público intermediário";
  if (value < 900) return "Intermediário superior";
  return "Ticket premium";
};
