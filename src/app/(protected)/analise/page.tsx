import { BarChart3, MapPin, Package, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { classifyVenueArea, commercialSegment, mean, median, priceBand, splitVenue, normalizeText } from "@/lib/analytics";
import { RefreshAnalyticsButton } from "./refresh-button";

const money = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);
const percent = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
type SearchParams = Promise<{ inicio?: string; fim?: string; pacote?: string; local?: string }>;
type EventRow = { id: string; client_name: string | null; ceremony_contact: string | null; event_date: string; venue: string | null; package_name: string | null; total_cents: number | null; status: string | null };

function BarList({ items, valueMax, format = (n: number) => n.toLocaleString("pt-BR") }: { items: { label: string; value: number; detail?: string }[]; valueMax?: number; format?: (value: number) => string }) {
  const max = Math.max(1, valueMax ?? ...items.map((item) => item.value));
  if (!items.length) return <p className="operation-empty">Sem dados para exibir.</p>;
  return <div className="dashboard-list">{items.map((item) => <div className="dashboard-list-row" key={item.label}>
    <div className="dashboard-list-content">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}><strong>{item.label}</strong><span>{format(item.value)}</span></div>
      {item.detail && <span>{item.detail}</span>}
      <div style={{ height: 8, background: "#eee8d7", borderRadius: 8, marginTop: 7, overflow: "hidden" }}><div style={{ height: 8, width: Math.max(2, item.value / max * 100) + "%", background: "#b18c19", borderRadius: 8 }} /></div>
    </div>
  </div>)}</div>;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = await searchParams;
  const start = filters.inicio || "", end = filters.fim || "", packageFilter = filters.pacote || "";
  const venueFilter = filters.local?.trim() || "";
  const db = await createClient();
  const allEvents: EventRow[] = [];
  let queryError: string | null = null;

  // Pagina os resultados para não truncar silenciosamente acima do limite padrão do Supabase.
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from("events").select("id,client_name,ceremony_contact,event_date,venue,package_name,total_cents,status")
      .neq("status", "Cancelado").order("event_date", { ascending: true }).range(offset, offset + 999);
    if (error) { queryError = error.message; break; }
    const page = (data ?? []) as EventRow[];
    allEvents.push(...page);
    if (page.length < 1000) break;
  }

  const packageOptions = [...new Set(allEvents.map((e) => e.package_name?.trim()).filter(Boolean))] as string[];
  const normalizedVenueFilter = normalizeText(venueFilter);
  const events = allEvents.filter((event) => {
    if (start && event.event_date < start) return false;
    if (end && event.event_date > end) return false;
    if (packageFilter && event.package_name !== packageFilter) return false;
    if (normalizedVenueFilter && !normalizeText(event.venue || "").includes(normalizedVenueFilter) && !splitVenue(event.venue).some((token) => token.includes(normalizedVenueFilter))) return false;
    return true;
  });

  const values = events.map((event) => Number(event.total_cents || 0));
  const total = values.reduce((sum, value) => sum + value, 0);
  const avg = mean(values), med = median(values);
  const completed = events.filter((event) => event.status === "Realizado").length;
  const packageMap = new Map<string, number[]>(), priceMap = new Map<string, number>(), areaMap = new Map<string, { count: number; total: number; municipality: string }>(), venueMap = new Map<string, { count: number; total: number; tokens: string[] }>(), segmentMap = new Map<string, number>();

  for (const event of events) {
    const cents = Number(event.total_cents || 0), packageName = event.package_name?.trim() || "Pacote não informado";
    packageMap.set(packageName, [...(packageMap.get(packageName) || []), cents]);
    const band = priceBand(cents); priceMap.set(band, (priceMap.get(band) || 0) + 1);
    const segment = commercialSegment(cents); segmentMap.set(segment, (segmentMap.get(segment) || 0) + 1);
    const area = classifyVenueArea(event.venue);
    const areaEntry = areaMap.get(area.locality) || { count: 0, total: 0, municipality: area.municipality };
    areaEntry.count += 1; areaEntry.total += cents; areaMap.set(area.locality, areaEntry);
    const venue = event.venue?.trim() || "Local não informado";
    const venueEntry = venueMap.get(venue) || { count: 0, total: 0, tokens: splitVenue(venue) };
    venueEntry.count += 1; venueEntry.total += cents; venueMap.set(venue, venueEntry);
  }

  const packages = [...packageMap.entries()].map(([name, packageValues]) => ({ name, count: packageValues.length, avg: mean(packageValues), med: median(packageValues) })).sort((a, b) => b.count - a.count || b.avg - a.avg);
  const priceBands = ["Até R$ 499", "R$ 500–699", "R$ 700–899", "R$ 900 ou mais"].map((label) => ({ label, value: priceMap.get(label) || 0, detail: percent(events.length ? (priceMap.get(label) || 0) / events.length * 100 : 0) }));
  const segments = ["Faixa de entrada", "Público intermediário", "Intermediário superior", "Ticket premium"].map((label) => ({ label, value: segmentMap.get(label) || 0, detail: percent(events.length ? (segmentMap.get(label) || 0) / events.length * 100 : 0) }));
  const areas = [...areaMap.entries()].map(([label, item]) => ({ label, value: item.count, detail: item.municipality + " · " + money(item.total) })).sort((a, b) => b.value - a.value).slice(0, 12);
  const venues = [...venueMap.entries()].map(([label, item]) => ({ label, value: item.count, detail: money(item.total) + (item.tokens.length ? " · termos: " + item.tokens.slice(0, 5).join(", ") : "") })).sort((a, b) => b.value - a.value).slice(0, 10);

  return <main className="content">
    <div className="page-heading"><div><h1>Análise de eventos</h1><p>Indicadores atualizados a partir dos registros do Supabase.</p></div><RefreshAnalyticsButton /></div>
    <form method="get" className="operation-panel agenda-filters">
      <label className="agenda-filter-field">De<input type="date" name="inicio" defaultValue={start}/></label>
      <label className="agenda-filter-field">Até<input type="date" name="fim" defaultValue={end}/></label>
      <label className="agenda-filter-field">Pacote<select name="pacote" defaultValue={packageFilter}><option value="">Todos</option>{packageOptions.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <label className="agenda-filter-field">Local / cidade / bairro<input name="local" list="analytics-venues" defaultValue={venueFilter} placeholder="Ex.: Ipioca, Marechal Deodoro"/><datalist id="analytics-venues">{[...new Set(allEvents.flatMap((event) => splitVenue(event.venue)))].sort().map((value) => <option key={value} value={value}/>)}</datalist></label>
      <button type="submit">Filtrar análise</button><a href="/analise" className="agenda-filter-clear">Limpar</a>
    </form>
    {queryError && <p className="operation-empty">Falha ao consultar eventos: {queryError}</p>}
    <section className="stats-grid" aria-label="Indicadores de análise">
      <article className="stat-card"><span className="stat-label">Ticket médio</span><div className="stat-value">{money(avg)}</div><div className="stat-note">Média de todos os eventos filtrados</div></article>
      <article className="stat-card"><span className="stat-label">Ticket mediano</span><div className="stat-value">{money(med)}</div><div className="stat-note">Valor central, menos sensível a extremos</div></article>
      <article className="stat-card"><span className="stat-label">Eventos analisados</span><div className="stat-value">{events.length}</div><div className="stat-note">{completed} realizados · parcerias incluídas</div></article>
      <article className="stat-card"><span className="stat-label">Valor contratado</span><div className="stat-value">{money(total)}</div><div className="stat-note">Soma de todos os eventos filtrados</div></article>
    </section>
    <section className="section-grid">
      <article className="panel"><div className="dashboard-panel-heading"><h3><Package size={17}/> Média e mediana por pacote</h3></div>
        {!packages.length ? <p className="operation-empty">Sem eventos no período.</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Pacote</th><th>Eventos</th><th>Média</th><th>Mediana</th></tr></thead><tbody>{packages.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.count}</td><td>{money(item.avg)}</td><td>{money(item.med)}</td></tr>)}</tbody></table></div>}
      </article>
      <article className="panel"><div className="dashboard-panel-heading"><h3><BarChart3 size={17}/> Faixas de preço</h3></div><BarList items={priceBands} valueMax={events.length} format={(n) => n + " evento(s)"} /></article>
    </section>
    <section className="section-grid">
      <article className="panel"><div className="dashboard-panel-heading"><h3><Users size={17}/> Segmento comercial estimado</h3></div><BarList items={segments} valueMax={events.length} format={(n) => n + " evento(s)"} /><p className="stat-note">Classificação pelo valor contratado, não por renda familiar. Faixas: abaixo de R$ 500; R$ 500–699; R$ 700–899; R$ 900 ou mais.</p></article>
      <article className="panel"><div className="dashboard-panel-heading"><h3><MapPin size={17}/> Distribuição por região</h3></div><BarList items={areas} valueMax={events.length} format={(n) => n + " evento(s)"} /></article>
    </section>
    <section className="panel"><div className="dashboard-panel-heading"><h3><MapPin size={17}/> Espaços mais frequentes e termos de localização</h3></div><BarList items={venues} valueMax={Math.max(1, ...venues.map((item) => item.value))} format={(n) => n + " evento(s)"} /><p className="stat-note">O nome do local é dividido em palavras e fragmentos (espaço, bairro, município). A classificação usa aliases de Maceió e municípios próximos; sem correspondência confiável, o registro fica como não identificado, sem inventar coordenadas.</p></section>
    <p className="stat-note">Atualização consulta todos os eventos não cancelados, paginando resultados para não limitar a análise aos primeiros 1.000 registros. Média e mediana incluem eventos de parceria.</p>
  </main>;
}