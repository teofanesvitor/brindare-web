import { BarChart3, CalendarDays, CircleDollarSign, MapPin, TrendingUp, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDateOnly } from "@/lib/timezone";

const money = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n / 100);

type Filters = Promise<{ inicio?: string; fim?: string }>;

export default async function AnalyticsPage({ searchParams }: { searchParams: Filters }) {
  const filters = await searchParams;
  const db = await createClient();
  const start = filters.inicio || "";
  const end = filters.fim || "";
  let query = db.from("events").select("id,client_name,ceremony_contact,event_date,venue,package_name,total_cents,status,payment_status,event_payments(amount_cents)").neq("status", "Cancelado").order("event_date");
  if (start) query = query.gte("event_date", start);
  if (end) query = query.lte("event_date", end);
  const { data, error } = await query.limit(1000);
  const events = data ?? [];
  const revenue = events.reduce((s, e) => s + Number(e.total_cents || 0), 0);
  const received = events.reduce((s, e) => s + ((e.event_payments ?? []) as { amount_cents: number }[]).reduce((a, p) => a + Number(p.amount_cents), 0), 0);
  const count = events.length;
  const completed = events.filter(e => e.status === "Realizado").length;
  const avg = count ? revenue / count : 0;
  const locations = new Map<string, { count: number; value: number }>();
  const clients = new Map<string, { count: number; value: number }>();
  const months = new Map<string, { count: number; value: number }>();
  for (const e of events) {
    const loc = e.venue?.trim() || "Não informado";
    const cl = e.ceremony_contact?.trim() || e.client_name?.trim() || "Cliente não informado";
    const m = e.event_date.slice(0, 7);
    const update = (map: Map<string, { count: number; value: number }>, key: string) => {
      const item = map.get(key) ?? { count: 0, value: 0 };
      item.count += 1; item.value += Number(e.total_cents || 0); map.set(key, item);
    };
    update(locations, loc); update(clients, cl); update(months, m);
  }
  const topLocations = [...locations.entries()].sort((a,b)=>b[1].count-a[1].count).slice(0,6);
  const topClients = [...clients.entries()].sort((a,b)=>b[1].value-a[1].value).slice(0,6);
  const monthly = [...months.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-12);
  const maxMonth = Math.max(1, ...monthly.map(([,v])=>v.value));
  return <main className="content">
    <div className="page-heading"><div><h1>Análise de eventos</h1><p>Indicadores comerciais do período selecionado.</p></div></div>
    <form method="get" className="operation-panel agenda-filters">
      <label className="agenda-filter-field">De<input type="date" name="inicio" defaultValue={start}/></label>
      <label className="agenda-filter-field">Até<input type="date" name="fim" defaultValue={end}/></label>
      <button type="submit">Aplicar período</button><a href="/analise" className="agenda-filter-clear">Limpar</a>
    </form>
    {error && <p className="operation-empty">Não foi possível carregar os eventos para análise. Verifique as permissões do Supabase.</p>}
    <section className="stats-grid" aria-label="Indicadores comerciais">
      <article className="stat-card"><span className="stat-label">Ticket médio</span><div className="stat-value">{money(avg)}</div><div className="stat-note">Valor contratado por evento</div></article>
      <article className="stat-card"><span className="stat-label">Eventos no período</span><div className="stat-value">{count}</div><div className="stat-note">{completed} realizados</div></article>
      <article className="stat-card"><span className="stat-label">Valor contratado</span><div className="stat-value">{money(revenue)}</div><div className="stat-note">Soma dos valores dos eventos</div></article>
      <article className="stat-card"><span className="stat-label">Recebido</span><div className="stat-value">{money(received)}</div><div className="stat-note">Pagamentos vinculados aos eventos</div></article>
      <article className="stat-card"><span className="stat-label">Saldo a receber</span><div className="stat-value">{money(Math.max(0,revenue-received))}</div><div className="stat-note">Contratado menos recebido</div></article>
      <article className="stat-card"><span className="stat-label">Taxa de realização</span><div className="stat-value">{count ? (completed/count*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%" : "0%"}</div><div className="stat-note">Eventos marcados como realizados</div></article>
    </section>
    <section className="section-grid">
      <article className="panel"><div className="dashboard-panel-heading"><h3><TrendingUp size={17}/> Evolução mensal</h3></div>
        {!monthly.length ? <p className="operation-empty">Sem eventos no período.</p> : <div className="dashboard-list">{monthly.map(([month,v])=><div className="dashboard-list-row" key={month}><div className="dashboard-list-content"><strong>{new Date(month+"-15T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong><span>{v.count} evento(s) · {money(v.value)}</span><div style={{height:7,background:"#eee8d7",borderRadius:8,marginTop:7}}><div style={{height:7,width:(v.value/maxMonth*100)+"%",background:"#b18c19",borderRadius:8}}/></div></div></div>)}</div>}
      </article>
      <article className="panel"><div className="dashboard-panel-heading"><h3><MapPin size={17}/> Locais mais frequentes</h3></div>{!topLocations.length?<p className="operation-empty">Sem dados de local.</p>:<div className="dashboard-list">{topLocations.map(([name,v])=><div className="dashboard-list-row" key={name}><div className="dashboard-list-content"><strong>{name}</strong><span>{v.count} evento(s) · {money(v.value)}</span></div></div>)}</div>}</article>
    </section>
    <section className="panel"><div className="dashboard-panel-heading"><h3><Users size={17}/> Clientes e cerimoniais</h3></div>{!topClients.length?<p className="operation-empty">Sem dados de clientes.</p>:<div className="dashboard-list">{topClients.map(([name,v])=><div className="dashboard-list-row" key={name}><div className="dashboard-list-content"><strong>{name}</strong><span>{v.count} evento(s) · {money(v.value)}</span></div></div>)}</div>}</section>
    <p className="stat-note">Os indicadores usam eventos não cancelados e valores contratados. O ticket médio considera todos os eventos no período, inclusive eventos sem cobrança.</p>
  </main>;
}
