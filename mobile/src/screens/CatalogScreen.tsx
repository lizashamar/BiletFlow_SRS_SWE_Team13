import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "../components/Icon";
import EventCover, { GradientBox } from "../components/Cover";
import { Badge, Chip, ErrorBox, H1, H2, H3, MetaRow, Muted, Page, PrimaryButton, Select } from "../components/ui";
import { CATEGORIES, api, categoryOf, errorText, priceLabel, shortDate } from "../lib/api";
import type { Event } from "../lib/api";
import { C, RADIUS, SERIF, shadowCard } from "../theme";
import { StyleSheet } from "react-native";

const ticketsLeft = (e: Event) => e.ticketTypes.reduce((s, t) => s + t.remainingQuantity, 0);

type DateFilter = "any" | "now" | "today" | "week" | "month";
const DATE_FILTERS: { value: DateFilter; label: string }[] = [
  { value: "any", label: "Any date" },
  { value: "now", label: "Happening now" },
  { value: "today", label: "Today" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
];

function matchesDate(e: Event, filter: DateFilter) {
  if (filter === "any") return true;
  const now = new Date();
  const start = new Date(e.startTime);
  const end = new Date(e.endTime);
  if (filter === "now") return start <= now && end >= now;
  const limit = new Date(now);
  if (filter === "today") limit.setHours(23, 59, 59, 999);
  if (filter === "week") limit.setDate(limit.getDate() + 7);
  if (filter === "month") limit.setDate(limit.getDate() + 30);
  return start <= limit && end >= now;
}

export default function CatalogScreen({ onSelectEvent }: { onSelectEvent: (e: Event) => void }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [dateFilter, setDateFilter] = useState<DateFilter>("any");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const q = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : "";
        setEvents(await api<Event[]>(`/events?upcoming=true${q}`));
      } catch (err) {
        setError(errorText(err, "Could not load events."));
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, refreshKey]);

  const visible = useMemo(
    () => events.filter((e) => (category === "All" || categoryOf(e.title) === category) && matchesDate(e, dateFilter)),
    [events, category, dateFilter]
  );
  const presentCategories = CATEGORIES.filter((c) => events.some((e) => categoryOf(e.title) === c));
  const available = visible.filter((e) => ticketsLeft(e) > 0);
  const featured = available.find((e) => e.price > 0) ?? available[0];

  return (
    <Page>
      <View style={{ paddingTop: 0 }}>
        <H1>Find events in Kazakhstan</H1>
        <Muted>Concerts, conferences, festivals and more — Almaty, Astana, Shymkent and beyond.</Muted>

        <View style={{ marginTop: 24, gap: 10 }}>
          <View style={st.searchField}>
            <Icon name="search" color={C.muted} />
            <TextInput
              placeholder="Search events by title..."
              placeholderTextColor="#9ca3af"
              value={query}
              onChangeText={setQuery}
              accessibilityLabel="Search events"
              style={{ flex: 1, paddingVertical: 15, color: C.text, fontSize: 16 }}
            />
          </View>
          <Select
            variant="search"
            value={dateFilter}
            options={DATE_FILTERS}
            onChange={setDateFilter}
            title="Filter by date"
            icon={<Icon name="calendar" color={C.muted} />}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 20, paddingBottom: 4 }}>
          {["All", ...presentCategories].map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>
      </View>

      {loading && events.length === 0 && <Muted style={{ marginTop: 20 }}>Loading events...</Muted>}
      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {!loading && !error && visible.length === 0 && <Muted style={{ marginTop: 20 }}>No events match these filters.</Muted>}

      {featured && (
        <>
          <Text style={st.sectionTitle}>Featured Event</Text>
          <Pressable onPress={() => onSelectEvent(featured)}>
            <GradientBox title={featured.title} style={{ borderRadius: 20, minHeight: 300, justifyContent: "flex-end", padding: 24 }}>
              <LinearGradient
                colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.75)"]}
                locations={[0.3, 1]}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  <Badge label={categoryOf(featured.title)} />
                  {featured.status === "ACTIVE" && <Badge label="● Live now" live />}
                </View>
                <Text style={{ fontFamily: SERIF, fontWeight: "700", fontSize: 30, color: "#fff", marginTop: 10, marginBottom: 8, letterSpacing: -0.3 }}>
                  {featured.title}
                </Text>
                <View style={{ gap: 6 }}>
                  <WhiteMeta icon="calendar" text={shortDate(featured.startTime)} />
                  <WhiteMeta icon="pin" text={featured.venueName} />
                  <Text style={{ color: "rgba(255,255,255,0.9)", fontWeight: "700", fontSize: 14 }}>{priceLabel(featured)}</Text>
                </View>
              </View>
            </GradientBox>
          </Pressable>
        </>
      )}

      {visible.length > 0 && (
        <>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 36, marginBottom: 16 }}>
            <Text style={{ fontFamily: SERIF, fontWeight: "700", fontSize: 22, color: C.ink }}>Upcoming Events</Text>
            <Text style={{ fontSize: 15, color: C.muted }}>({visible.length})</Text>
          </View>
          <View style={{ gap: 24 }}>
            {visible.map((event) => {
              const left = ticketsLeft(event);
              return (
                <Pressable key={event.id} onPress={() => onSelectEvent(event)} style={st.card}>
                  <EventCover title={event.title} live={event.status === "ACTIVE"} />
                  <View style={{ padding: 18, gap: 10 }}>
                    <H3 style={{ marginBottom: 0 }}>{event.title}</H3>
                    <View style={{ gap: 6 }}>
                      <MetaRow icon="calendar">{shortDate(event.startTime)}</MetaRow>
                      <MetaRow icon="pin">{event.venueName}</MetaRow>
                    </View>
                    <View style={st.cardFooter}>
                      <View>
                        <Text style={{ color: C.muted, fontSize: 12 }}>{left > 0 ? `${left} tickets left` : "sold out"}</Text>
                        <Text style={{ fontSize: 20, fontWeight: "700", color: C.ink }}>{priceLabel(event)}</Text>
                      </View>
                      <PrimaryButton small label={left > 0 ? "Get Tickets" : "Sold out"} disabled={left === 0} onPress={() => onSelectEvent(event)} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <Pressable onPress={() => setRefreshKey((k) => k + 1)} style={{ alignSelf: "center", marginTop: 28 }}>
        <Text style={{ color: C.accent, fontWeight: "600" }}>Refresh</Text>
      </Pressable>
    </Page>
  );
}

function WhiteMeta({ icon, text }: { icon: "calendar" | "pin"; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name={icon} color="rgba(255,255,255,0.9)" />
      <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 14, flexShrink: 1 }}>{text}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  searchField: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white },
  sectionTitle: { fontFamily: SERIF, fontWeight: "700", fontSize: 22, color: C.ink, marginTop: 36, marginBottom: 16 },
  card: { borderWidth: 1, borderColor: C.line, borderRadius: RADIUS, overflow: "hidden", backgroundColor: C.white, ...shadowCard },
  cardFooter: { marginTop: 4, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
});
