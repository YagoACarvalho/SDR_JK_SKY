"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

type TimelineItem = {
  created_at: string;
  remotejid: string;
  intent: string;
  stage: string | null;
  lead_ready: boolean;
  handoff: boolean;
  parse_error: boolean;
  ai_summary: string | null;
  status_cliente: string;
};

type Lead = {
  remotejid: string;
  phone: string;
  first_contact_at: string;
  last_event_at: string;
  total_events: number;
  sent_to_sales: boolean;
  human_takeover: boolean;
  has_parse_error: boolean;
  last_intent: string;
  last_stage: string | null;
  lead_ready: boolean;
  handoff: boolean;
  ai_summary: string | null;
  status: string;
};

type LoadOptions = {
  from?: string;
  to?: string;
};

export default function Home() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  async function loadData(options?: LoadOptions) {
    setLoading(true);
    setError("");

    const from = options?.from ?? dateFrom;
    const to = options?.to ?? dateTo;

    let leadsQuery = supabase
      .from("sdr_client_leads")
      .select("*")
      .order("last_event_at", { ascending: false })
      .limit(100);

    let timelineQuery = supabase
      .from("sdr_client_timeline")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000);

    if (from) {
      leadsQuery = leadsQuery.gte("last_event_at", startOfDay(from));
      timelineQuery = timelineQuery.gte("created_at", startOfDay(from));
    }

    if (to) {
      leadsQuery = leadsQuery.lte("last_event_at", endOfDay(to));
      timelineQuery = timelineQuery.lte("created_at", endOfDay(to));
    }

    const leadsResult = await leadsQuery;

    if (leadsResult.error) {
      setError(leadsResult.error.message);
      setLoading(false);
      return;
    }

    const timelineResult = await timelineQuery;

    if (timelineResult.error) {
      setError(timelineResult.error.message);
      setLoading(false);
      return;
    }

    setLeads(leadsResult.data || []);
    setTimeline(timelineResult.data || []);
    setLastUpdated(new Date().toLocaleString("pt-BR"));
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredLeads = useMemo(() => {
    const searchNumbers = search.replace(/\D/g, "").trim();
    const searchText = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesStatus =
        statusFilter === "all" || lead.status === statusFilter;

      const matchesSearch =
        !search ||
        lead.phone.includes(searchNumbers) ||
        lead.status.toLowerCase().includes(searchText) ||
        (lead.ai_summary || "").toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [leads, search, statusFilter]);

  const metrics = useMemo(() => {
    return {
      totalEvents: timeline.length,
      firstContacts: timeline.filter((item) => item.intent === "new_lead")
        .length,
      qualifications: timeline.filter((item) => item.intent === "quote_request")
        .length,
      handoffs: timeline.filter((item) => item.intent === "closer_notified")
        .length,
      humanTakeovers: timeline.filter((item) => item.intent === "human_takeover")
        .length,
      parseErrors: timeline.filter((item) => item.parse_error).length,
      leads: leads.length,
    };
  }, [timeline, leads]);

  function clearFilters() {
    setDateFrom("");
    setDateTo("");
    setStatusFilter("all");
    setSearch("");
    loadData({ from: "", to: "" });
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-red-50 text-red-900">
        <div className="rounded-2xl border border-red-100 bg-white px-8 py-6 shadow-xl">
          <p className="text-lg font-semibold">Carregando dados...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-red-50 p-8 text-red-900">
        <div className="rounded-2xl border border-red-700 bg-white p-6 shadow-xl">
          <h1 className="text-2xl font-bold text-red-900">
            Erro ao carregar dados
          </h1>
          <p className="mt-4 text-red-700">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-red-50 p-6 text-red-950">
      <div className="mx-auto max-w-7xl">
        <header className="rounded-3xl bg-gradient-to-r from-red-700 to-red-900 p-8 shadow-2xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-medium uppercase tracking-widest text-white/80">
                Painel de Gestão Comercial
              </p>

              <h1 className="mt-3 text-4xl font-bold text-white">
                SDR IA - JK SKY
              </h1>

              <p className="mt-3 max-w-2xl text-white/80">
                Acompanhe leads, qualificações, encaminhamentos comerciais e
                atendimentos assumidos por humanos.
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 text-sm text-white backdrop-blur">
              <p className="text-white/70">Última atualização</p>
              <p className="mt-1 font-semibold">{lastUpdated || "-"}</p>
            </div>
          </div>
        </header>

        <section className="mt-6 rounded-2xl border border-red-100 bg-white p-5 shadow-xl">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <div>
              <label className="text-sm font-medium text-red-900">
                Data inicial
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="mt-2 w-full rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-red-950 outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-red-900">
                Data final
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="mt-2 w-full rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-red-950 outline-none focus:border-red-700"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-red-900">Status</label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="mt-2 w-full rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-red-950 outline-none focus:border-red-700"
              >
                <option value="all">Todos</option>
                <option value="Em atendimento pela IA">
                  Em atendimento pela IA
                </option>
                <option value="Lead qualificado">Lead qualificado</option>
                <option value="Enviado ao comercial">
                  Enviado ao comercial
                </option>
                <option value="Atendimento humano">Atendimento humano</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-red-900">
                Buscar lead
              </label>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Telefone ou resumo"
                className="mt-2 w-full rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-red-950 outline-none placeholder:text-red-300 focus:border-red-700"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={() => loadData()}
                className="w-full rounded-xl bg-red-700 px-4 py-2 font-semibold text-white shadow-md transition hover:bg-red-900"
              >
                Filtrar
              </button>

              <button
                onClick={clearFilters}
                className="w-full rounded-xl border border-red-100 bg-white px-4 py-2 font-semibold text-red-900 transition hover:bg-red-50"
              >
                Limpar
              </button>
            </div>
          </div>
        </section>

        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <MetricCard title="Leads únicos" value={metrics.leads} />
          <MetricCard title="Eventos no período" value={metrics.totalEvents} />
          <MetricCard title="Handoffs concluídos" value={metrics.handoffs} />
          <MetricCard
            title="Atendimento humano"
            value={metrics.humanTakeovers}
          />
          <MetricCard title="Primeiros contatos" value={metrics.firstContacts} />
          <MetricCard title="Qualificações" value={metrics.qualifications} />
          <MetricCard title="Erros de parse" value={metrics.parseErrors} />
          <MetricCard title="Leads filtrados" value={filteredLeads.length} />
        </section>

        <section className="mt-8 overflow-hidden rounded-2xl border border-red-100 bg-white shadow-xl">
          <div className="border-b border-red-100 p-6">
            <h2 className="text-xl font-semibold text-red-950">
              Gestão de Leads
            </h2>
            <p className="mt-1 text-sm text-red-700">
              Lista consolidada por telefone com status atual e resumo do
              atendimento.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-red-900 text-white">
                <tr>
                  <th className="px-6 py-4">Telefone</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Primeiro contato</th>
                  <th className="px-6 py-4">Último evento</th>
                  <th className="px-6 py-4">Eventos</th>
                  <th className="px-6 py-4">Resumo</th>
                  <th className="px-6 py-4">Ação</th>
                </tr>
              </thead>

              <tbody>
                {filteredLeads.length === 0 && (
                  <tr>
                    <td
                      className="px-6 py-8 text-center text-red-700"
                      colSpan={7}
                    >
                      Nenhum lead encontrado com os filtros atuais.
                    </td>
                  </tr>
                )}

                {filteredLeads.map((lead) => (
                  <tr
                    key={lead.remotejid}
                    className="border-t border-red-100 transition hover:bg-red-50"
                  >
                    <td className="px-6 py-4 font-semibold text-red-950">
                      {formatPhone(lead.phone)}
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge status={lead.status} />
                    </td>

                    <td className="px-6 py-4 text-red-900">
                      {formatDate(lead.first_contact_at)}
                    </td>

                    <td className="px-6 py-4 text-red-900">
                      {formatDate(lead.last_event_at)}
                    </td>

                    <td className="px-6 py-4 text-red-900">
                      {lead.total_events}
                    </td>

                    <td className="max-w-xl px-6 py-4 text-red-900">
                      {lead.ai_summary || "Sem resumo disponível."}
                    </td>

                    <td className="px-6 py-4">
                      <a
                        href={`https://wa.me/${lead.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-red-900 hover:shadow-lg"
                      >
                        <span>Chamar</span>
                        <span>WhatsApp</span>
                        <span>→</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 overflow-hidden rounded-2xl border border-red-100 bg-white shadow-xl">
          <div className="border-b border-red-100 p-6">
            <h2 className="text-xl font-semibold text-red-950">
              Últimos eventos
            </h2>
            <p className="mt-1 text-sm text-red-700">
              Histórico dos eventos mais recentes registrados pela automação.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-red-900 text-white">
                <tr>
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Lead</th>
                  <th className="px-6 py-4">Resumo</th>
                </tr>
              </thead>

              <tbody>
                {timeline.slice(0, 15).map((item, index) => (
                  <tr
                    key={index}
                    className="border-t border-red-100 transition hover:bg-red-50"
                  >
                    <td className="px-6 py-4 text-red-900">
                      {formatDate(item.created_at)}
                    </td>

                    <td className="px-6 py-4 font-semibold text-red-950">
                      {item.status_cliente}
                    </td>

                    <td className="px-6 py-4 text-red-900">
                      {formatPhone(item.remotejid.split("@")[0])}
                    </td>

                    <td className="px-6 py-4 text-red-900">
                      {item.ai_summary || "Sem resumo disponível."}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

function MetricCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-xl">
      <p className="text-sm font-medium text-red-700">{title}</p>
      <p className="mt-3 text-3xl font-bold text-red-950">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const style =
    status === "Atendimento humano"
      ? "border-red-900 bg-red-900 text-white"
      : status === "Enviado ao comercial"
      ? "border-red-700 bg-red-700 text-white"
      : status === "Lead qualificado"
      ? "border-red-700 bg-white text-red-700"
      : "border-red-100 bg-red-50 text-red-900";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
}

function formatDate(value: string) {
  if (!value) return "-";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatPhone(value: string) {
  if (!value) return "-";

  const digits = value.replace(/\D/g, "");

  if (digits.length === 13 && digits.startsWith("55")) {
    return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(
      9
    )}`;
  }

  if (digits.length === 12 && digits.startsWith("55")) {
    return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(
      8
    )}`;
  }

  return value;
}

function startOfDay(date: string) {
  return new Date(`${date}T00:00:00`).toISOString();
}

function endOfDay(date: string) {
  return new Date(`${date}T23:59:59`).toISOString();
}