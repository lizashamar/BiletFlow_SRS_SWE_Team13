import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ErrorBox, Eyebrow, H1, H2, H3, Muted, Page, Panel, SecondaryButton, PrimaryButton, Select, SuccessBox } from "../components/ui";
import { api, errorText, money } from "../lib/api";
import EditEventForm from "./EditEventForm";
import { C, SERIF } from "../theme";

type OrganizerEvent = {
  id: number; title: string; startTime: string; endTime?: string; status?: string;
  venueName?: string; venueAddress?: string; description?: string | null; capacity?: number; isPublished: boolean;
};
type EventStats = {
  event: { id: number; title: string; status: string };
  capacity: { eventCapacity: number; ticketCapacity: number; sold: number; remaining: number; percentSold: number };
  revenue: { grossSales: number; refunds: number; netRevenue: number; currency: string; simulated: boolean };
  byTicketType: { id: number; name: string; price: number; total: number; remaining: number; sold: number; revenue: number }[];
  salesOverTime: { date: string; orders: number; revenue: number }[];
  attendance: { checkedIn: number; absent: number; checkInPercent: number };
};
type Attendee = {
  ticketId: number; attendeeName: string; ticketType: string; status: string; buyerEmail: string;
  orderId: number; orderStatus: string; registeredAt: string; eventTitle: string;
};
type EventAnalytics = { event: OrganizerEvent; stats: EventStats; attendees: Attendee[] };
type DailySales = { date: string; orders: number; revenue: number };

const dateLabel = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export default function DashboardScreen() {
  const [analytics, setAnalytics] = useState<EventAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [selectedEvent, setSelectedEvent] = useState("all");
  const [editing, setEditing] = useState<OrganizerEvent | null>(null);
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const events = await api<OrganizerEvent[]>("/events/mine");
      const result = await Promise.all(
        events.map(async (event) => {
          const [stats, attendeeResponse] = await Promise.all([
            api<EventStats>(`/events/${event.id}/stats`),
            api<{ attendees: Omit<Attendee, "eventTitle">[] }>(`/events/${event.id}/attendees`).catch(() => ({ attendees: [] })),
          ]);
          const attendees = attendeeResponse.attendees.map((a) => ({ ...a, eventTitle: event.title }));
          return { event, stats, attendees };
        })
      );
      setAnalytics(result);
    } catch (e) {
      setAnalytics([]);
      setError(errorText(e, "Could not load organizer analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const togglePublish = async (event: OrganizerEvent) => {
    try {
      await api(`/events/${event.id}`, { method: "PATCH", body: { isPublished: !event.isPublished } });
      await loadDashboard();
    } catch (err) {
      setError(errorText(err, "Could not update the event."));
    }
  };

  const doRefund = async (a: Attendee) => {
    setError("");
    setNotice("");
    try {
      const r = await api<{ tickets: number; amount: number }>(`/orders/${a.orderId}/refund`, { method: "POST" });
      setNotice(`Order #${a.orderId} refunded: ${r.tickets} ticket(s), ${money(r.amount)} returned (simulated).`);
      await loadDashboard();
    } catch (err) {
      setError(errorText(err, "Could not refund the order."));
    }
  };

  const refund = (a: Attendee) =>
    Alert.alert("Refund order", `Refund order #${a.orderId} (${a.buyerEmail})? All tickets in this order will be cancelled.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Refund", style: "destructive", onPress: () => void doRefund(a) },
    ]);

  const visible = useMemo(
    () => (selectedEvent === "all" ? analytics : analytics.filter((x) => String(x.event.id) === selectedEvent)),
    [analytics, selectedEvent]
  );
  const totals = useMemo(
    () =>
      visible.reduce(
        (a, x) => ({
          events: a.events + 1,
          tickets: a.tickets + x.stats.capacity.sold,
          revenue: a.revenue + x.stats.revenue.netRevenue,
          checkedIn: a.checkedIn + x.stats.attendance.checkedIn,
        }),
        { events: 0, tickets: 0, revenue: 0, checkedIn: 0 }
      ),
    [visible]
  );

  const dailySales = useMemo(() => {
    const combined = new Map<string, DailySales>();
    visible.forEach(({ stats }) =>
      stats.salesOverTime.forEach((day) => {
        const cur = combined.get(day.date) || { date: day.date, orders: 0, revenue: 0 };
        cur.orders += day.orders;
        cur.revenue += day.revenue;
        combined.set(day.date, cur);
      })
    );
    const all = [...combined.values()].sort((a, b) => a.date.localeCompare(b.date));
    if (period === "all") return all;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const first = new Date(today);
    first.setDate(today.getDate() - 6);
    return all.filter((day) => {
      const d = new Date(`${day.date}T00:00:00`);
      return d >= first && d <= today;
    });
  }, [visible, period]);

  const maxRevenue = Math.max(1, ...dailySales.map((x) => x.revenue));
  const attendees = visible.flatMap((x) => x.attendees);

  return (
    <Page>
      <Eyebrow>Organizer</Eyebrow>
      <H1>Dashboard</H1>
      <Muted>Track your events, ticket sales, revenue and attendees.</Muted>
      <View style={{ alignSelf: "flex-start", marginTop: 16 }}>
        <PrimaryButton onPress={() => void loadDashboard()} disabled={loading} label={loading ? "Refreshing..." : "Refresh"} />
      </View>

      {loading && <Muted style={{ marginTop: 16 }}>Loading your event analytics...</Muted>}
      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {notice ? (
        <SuccessBox>
          <Text style={{ color: "#166534" }}>{notice}</Text>
        </SuccessBox>
      ) : null}

      {editing && (
        <EditEventForm
          event={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setNotice(`“${editing.title}” updated.`);
            setEditing(null);
            void loadDashboard();
          }}
        />
      )}

      {!loading && !error && analytics.length === 0 && (
        <Panel>
          <H2 style={{ marginBottom: 8 }}>No events yet</H2>
          <Muted>Your event statistics will appear here after you create an event and receive orders.</Muted>
        </Panel>
      )}

      {!loading && analytics.length > 0 && (
        <>
          <View style={{ marginTop: 20, gap: 8 }}>
            <Text style={{ color: C.text, fontWeight: "500" }}>Show statistics for</Text>
            <Select
              value={selectedEvent}
              onChange={setSelectedEvent}
              title="Show statistics for"
              options={[{ value: "all", label: "All my events" }, ...analytics.map(({ event }) => ({ value: String(event.id), label: event.title }))]}
            />
          </View>

          <View style={st.cards}>
            <StatCard label="My Events" value={String(totals.events)} />
            <StatCard label="Tickets Sold" value={totals.tickets.toLocaleString()} />
            <StatCard label="Net Sales" value={money(totals.revenue)} />
            <StatCard label="Checked In" value={totals.checkedIn.toLocaleString()} />
          </View>

          <Panel style={{ marginTop: 8 }}>
            <H2>Sales Overview</H2>
            <Text style={{ color: "#64748b", marginTop: 4, marginBottom: 12 }}>Daily order revenue</Text>
            <Select
              value={period}
              onChange={setPeriod}
              title="Sales chart period"
              options={[{ value: "week", label: "Last 7 days" }, { value: "all", label: "All available data" }]}
            />
            {dailySales.length === 0 ? (
              <Text style={{ marginTop: 16, color: C.text }}>No sales activity for this period yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.chart} contentContainerStyle={{ alignItems: "flex-end", gap: 12, paddingTop: 24, paddingHorizontal: 8, paddingBottom: 8 }}>
                {dailySales.map((day) => (
                  <View key={day.date} style={st.barColumn}>
                    <Text style={{ fontSize: 11, color: "#374151" }}>{money(day.revenue)}</Text>
                    <View style={[st.bar, { height: Math.max(4, (day.revenue / maxRevenue) * 180) }]} />
                    <Text style={{ fontSize: 12, color: C.muted }}>{dateLabel(day.date)}</Text>
                    <Text style={st.small}>{day.orders} orders</Text>
                  </View>
                ))}
              </ScrollView>
            )}
            <Text style={[st.small, { marginTop: 12 }]}>Revenue is reported in KZT. The backend currently marks payment totals as simulated.</Text>
          </Panel>

          <Panel>
            <H2 style={{ marginBottom: 12 }}>My Events</H2>
            <Table
              widths={[200, 110, 100, 90, 120, 110, 190, 70]}
              head={["Event", "Date", "Tickets sold", "Capacity", "Net sales", "Check-in", "Visibility", ""]}
              rows={visible.map(({ event, stats }) => [
                <View key="e"><Text style={st.strong}>{event.title}</Text><Text style={st.small}>{event.venueName || ""}</Text></View>,
                <Text key="d" style={st.cell}>{dateLabel(event.startTime)}</Text>,
                <Text key="s" style={st.cell}>{stats.capacity.sold}</Text>,
                <Text key="c" style={st.cell}>{stats.capacity.ticketCapacity}</Text>,
                <Text key="n" style={st.cell}>{money(stats.revenue.netRevenue)}</Text>,
                <Text key="ch" style={st.cell}>{stats.attendance.checkedIn} ({stats.attendance.checkInPercent}%)</Text>,
                <View key="v" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={st.small}>{event.isPublished ? "Published" : "Draft"}</Text>
                  <Pill label={event.isPublished ? "Unpublish" : "Publish"} onPress={() => void togglePublish(event)} />
                </View>,
                <Pill key="ed" label="Edit" onPress={() => { setEditing(event); setError(""); setNotice(""); }} />,
              ])}
            />
          </Panel>

          <Panel>
            <H2 style={{ marginBottom: 12 }}>Ticket Type Performance</H2>
            {visible.map(({ event, stats }) => (
              <View key={event.id} style={{ marginBottom: 20 }}>
                <H3 style={{ marginBottom: 8 }}>{event.title}</H3>
                {stats.byTicketType.length === 0 ? (
                  <Text style={{ color: C.text }}>No ticket types available.</Text>
                ) : (
                  <Table
                    widths={[150, 110, 70, 100, 120]}
                    head={["Ticket type", "Price", "Sold", "Remaining", "Revenue"]}
                    rows={stats.byTicketType.map((t) => [
                      <Text key="n" style={st.cell}>{t.name}</Text>,
                      <Text key="p" style={st.cell}>{money(t.price)}</Text>,
                      <Text key="s" style={st.cell}>{t.sold}</Text>,
                      <Text key="r" style={st.cell}>{t.remaining}</Text>,
                      <Text key="v" style={st.cell}>{money(t.revenue)}</Text>,
                    ])}
                  />
                )}
              </View>
            ))}
          </Panel>

          <Panel>
            <H2 style={{ marginBottom: 12 }}>Attendee List</H2>
            {attendees.length === 0 ? (
              <Text style={{ color: C.text }}>No attendee records are available for these events yet.</Text>
            ) : (
              <Table
                widths={[140, 200, 160, 110, 100, 110, 150]}
                head={["Name", "Email", "Event", "Ticket type", "Status", "Registered", ""]}
                rows={attendees.map((a) => [
                  <Text key="n" style={st.cell}>{a.attendeeName}</Text>,
                  <Text key="e" style={st.cell}>{a.buyerEmail}</Text>,
                  <Text key="ev" style={st.cell}>{a.eventTitle}</Text>,
                  <Text key="t" style={st.cell}>{a.ticketType}</Text>,
                  <Text key="s" style={st.cell}>{a.status}</Text>,
                  <Text key="r" style={st.cell}>{dateLabel(a.registeredAt)}</Text>,
                  a.orderStatus === "COMPLETED" && a.status === "VALID" ? (
                    <Pill key="a" label={`Refund order #${a.orderId}`} onPress={() => refund(a)} />
                  ) : a.orderStatus === "REFUNDED" ? (
                    <Text key="a" style={st.small}>Refunded</Text>
                  ) : (
                    <View key="a" />
                  ),
                ])}
              />
            )}
          </Panel>
        </>
      )}
    </Page>
  );
}

const StatCard = ({ label, value }: { label: string; value: string }) => (
  <View style={st.card}>
    <Text style={{ color: C.muted, fontSize: 14 }}>{label}</Text>
    <Text style={{ fontFamily: SERIF, fontWeight: "700", fontSize: 30, color: C.ink, marginTop: 6 }}>{value}</Text>
  </View>
);

const Pill = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={st.pill}>
    <Text style={{ color: C.text, fontSize: 13 }}>{label}</Text>
  </Pressable>
);

function Table({ widths, head, rows }: { widths: number[]; head: string[]; rows: ReactNode[][] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View>
        <View style={{ flexDirection: "row" }}>
          {head.map((h, i) => (
            <View key={i} style={[st.td, { width: widths[i] }]}>
              <Text style={st.th}>{h.toUpperCase()}</Text>
            </View>
          ))}
        </View>
        {rows.map((r, ri) => (
          <View key={ri} style={{ flexDirection: "row" }}>
            {r.map((c, ci) => (
              <View key={ci} style={[st.td, { width: widths[ci], justifyContent: "center" }]}>{c}</View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  cards: { gap: 16, marginTop: 24, marginBottom: 8 },
  card: { backgroundColor: C.white, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: C.line },
  chart: { marginTop: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  barColumn: { width: 90, alignItems: "center", justifyContent: "flex-end", gap: 7, height: 250 },
  bar: { width: 44, backgroundColor: C.ink, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  small: { color: C.muted, fontSize: 12 },
  strong: { fontWeight: "700", color: C.text },
  cell: { color: C.text },
  th: { fontSize: 12, letterSpacing: 0.72, color: C.muted, fontWeight: "600" },
  td: { padding: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  pill: { paddingVertical: 4, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: 999, backgroundColor: C.white },
});
