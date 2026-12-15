import { classifyVenueArea, commercialSegment, mean, median, priceBand, splitVenue } from "@/lib/analytics";

describe("analytics calculations", () => {
  it("calculates average and median correctly including even sample sizes", () => {
    expect(mean([500, 700, 900])).toBe(700);
    expect(median([900, 500, 700])).toBe(700);
    expect(median([500, 600, 700, 900])).toBe(650);
    expect(median([])).toBe(0);
  });

  it("segments contract values into the dashboard bands", () => {
    expect(priceBand(49900)).toBe("Até R$ 499");
    expect(priceBand(50000)).toBe("R$ 500–699");
    expect(priceBand(70000)).toBe("R$ 700–899");
    expect(priceBand(90000)).toBe("R$ 900 ou mais");
    expect(commercialSegment(65000)).toBe("Público intermediário");
    expect(commercialSegment(100000)).toBe("Ticket premium");
  });

  it("splits a long venue string into useful location fragments", () => {
    expect(splitVenue("Sítio Guaruçá, Marechal Deodoro - AL")).toContain("guaruca");
    expect(splitVenue("Sítio Guaruçá, Marechal Deodoro - AL")).toContain("marechal");
  });

  it("recognizes Maceió and neighboring municipalities from venue text", () => {
    expect(classifyVenueArea("Sítio Guaruçá, Marechal Deodoro").municipality).toBe("Marechal Deodoro");
    expect(classifyVenueArea("Pontal do Coruripe").municipality).toBe("Coruripe");
    expect(classifyVenueArea("Villa Del Mare, Ipioca").locality).toContain("Ipioca");
    expect(classifyVenueArea("Espaço desconhecido").confidence).toBe("low");
  });
});
