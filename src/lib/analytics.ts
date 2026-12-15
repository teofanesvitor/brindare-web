export type AreaMatch = {
  municipality: string;
  locality: string;
  confidence: "high" | "medium" | "low";
  matchedToken: string;
};

export const normalizeText = (value: string) =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, " ").trim();

export const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const mean = (values: number[]): number =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export const splitVenue = (venue: string | null | undefined): string[] => {
  if (!venue?.trim()) return [];
  const fragments = venue.split(/[|,;\/\-–—]+|\s+\b(?:em|no|na|de|do|da)\b\s+/i)
    .map(normalizeText)
    .filter((part) => part.length >= 3);
  const stopWords = new Set(["espaco", "sitio", "chacara", "salao", "eventos", "event", "buffet", "residencia"]);
  return [...new Set(fragments.flatMap((part) => part.split(/\s+/)).filter((token) => token.length >= 3 && !stopWords.has(token)))];
};

const LOCALITIES: Array<{ municipality: string; locality: string; aliases: string[] }> = [
  { municipality: "Maceió", locality: "Maceió — Ipioca / litoral norte", aliases: ["ipioca", "praia de ipioca", "villa del mare"] },
  { municipality: "Maceió", locality: "Maceió — Pajuçara", aliases: ["pajucara"] },
  { municipality: "Maceió", locality: "Maceió — Ponta Verde", aliases: ["ponta verde"] },
  { municipality: "Maceió", locality: "Maceió — Jatiúca", aliases: ["jatiuca"] },
  { municipality: "Maceió", locality: "Maceió — Cruz das Almas", aliases: ["cruz das almas"] },
  { municipality: "Maceió", locality: "Maceió — Jacarecica", aliases: ["jacarecica"] },
  { municipality: "Maceió", locality: "Maceió — Garça Torta / Riacho Doce", aliases: ["garca torta", "riacho doce"] },
  { municipality: "Maceió", locality: "Maceió — Guaxuma", aliases: ["guaxuma"] },
  { municipality: "Maceió", locality: "Maceió — Benedito Bentes", aliases: ["benedito bentes"] },
  { municipality: "Maceió", locality: "Maceió — Antares", aliases: ["antares"] },
  { municipality: "Maceió", locality: "Maceió — Serraria", aliases: ["serraria"] },
  { municipality: "Maceió", locality: "Maceió — Tabuleiro", aliases: ["tabuleiro", "tabuleiro dos martins"] },
  { municipality: "Maceió", locality: "Maceió — Farol / Pitanguinha", aliases: ["farol", "pitanguinha"] },
  { municipality: "Maceió", locality: "Maceió — Ponta da Terra / Poço", aliases: ["ponta da terra", "poco"] },
  { municipality: "Maceió", locality: "Maceió — Mangabeiras", aliases: ["mangabeiras"] },
  { municipality: "Maceió", locality: "Maceió — Gruta de Lourdes", aliases: ["gruta de lourdes"] },
  { municipality: "Maceió", locality: "Maceió — Pinheiro", aliases: ["pinheiro"] },
  { municipality: "Maceió", locality: "Maceió — Jacintinho / Feitosa", aliases: ["jacintinho", "feitosa"] },
  { municipality: "Maceió", locality: "Maceió — Prado / Trapiche", aliases: ["prado", "trapiche da barra"] },
  { municipality: "Maceió", locality: "Maceió — Pontal da Barra", aliases: ["pontal da barra"] },
  { municipality: "Maceió", locality: "Maceió — Vergel / Levada", aliases: ["vergel", "levada"] },
  { municipality: "Maceió", locality: "Maceió — Bom Parto / Bebedouro", aliases: ["bom parto", "bebedouro"] },
  { municipality: "Maceió", locality: "Maceió — Santa Amélia / Clima Bom", aliases: ["santa amelia", "clima bom"] },
  { municipality: "Maceió", locality: "Maceió — Cidade Universitária", aliases: ["cidade universitaria"] },
  { municipality: "Maceió", locality: "Maceió — Ouro Preto / Canaã", aliases: ["ouro preto", "canaa"] },
  { municipality: "Maceió", locality: "Maceió — Jardim Petrópolis", aliases: ["jardim petropolis"] },
  { municipality: "Maceió", locality: "Maceió — Centro", aliases: ["centro de maceio", "centro maceio"] },
  { municipality: "Marechal Deodoro", locality: "Marechal Deodoro — Massagueira", aliases: ["massagueira"] },
  { municipality: "Marechal Deodoro", locality: "Marechal Deodoro — Francês / Barra Nova", aliases: ["praia do frances", "frances", "barra nova"] },
  { municipality: "Marechal Deodoro", locality: "Marechal Deodoro — sede / zona rural", aliases: ["marechal deodoro"] },
  { municipality: "Barra de São Miguel", locality: "Barra de São Miguel", aliases: ["barra de sao miguel", "barra sao miguel"] },
  { municipality: "Coruripe", locality: "Coruripe — Pontal", aliases: ["pontal do coruripe", "coruripe"] },
  { municipality: "Satuba", locality: "Satuba", aliases: ["satuba"] },
  { municipality: "Rio Largo", locality: "Rio Largo", aliases: ["rio largo"] },
  { municipality: "Pilar", locality: "Pilar", aliases: ["pilar alagoas"] },
  { municipality: "Paripueira", locality: "Paripueira", aliases: ["paripueira"] },
  { municipality: "Barra de Santo Antônio", locality: "Barra de Santo Antônio", aliases: ["barra de santo antonio"] },
  { municipality: "São Miguel dos Campos", locality: "São Miguel dos Campos", aliases: ["sao miguel dos campos"] },
  { municipality: "Matriz de Camaragibe", locality: "Matriz de Camaragibe", aliases: ["matriz de camaragibe"] },
  { municipality: "Passo de Camaragibe", locality: "Passo de Camaragibe", aliases: ["passo de camaragibe"] },
  { municipality: "União dos Palmares", locality: "União dos Palmares", aliases: ["uniao dos palmares"] },
  { municipality: "Atalaia", locality: "Atalaia", aliases: ["atalaia"] },
  { municipality: "Messias", locality: "Messias", aliases: ["messias"] },
  { municipality: "Flexeiras", locality: "Flexeiras", aliases: ["flexeiras"] },
  { municipality: "São Luís do Quitunde", locality: "São Luís do Quitunde", aliases: ["sao luis do quitunde"] },
  { municipality: "Coqueiro Seco", locality: "Coqueiro Seco", aliases: ["coqueiro seco"] },
  { municipality: "Boca da Mata", locality: "Boca da Mata", aliases: ["boca da mata"] },
  { municipality: "Roteiro", locality: "Roteiro", aliases: ["roteiro"] },
  { municipality: "Jequiá da Praia", locality: "Jequiá da Praia", aliases: ["jequia da praia"] },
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
  const cities = ["maceio", "marechal deodoro", "barra de sao miguel", "coruripe", "satuba", "rio largo", "pilar", "paripueira", "uniao dos palmares", "matriz de camaragibe"];
  const matched = cities.find((name) => normalized.includes(name));
  if (matched) {
    const municipality = matched === "maceio" ? "Maceió" : matched;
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
