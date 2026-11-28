import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import QRCode from "react-native-qrcode-svg";
import Icon from "../components/Icon";
import EventCover from "../components/Cover";
import { ErrorBox, Eyebrow, H1, H2, LinkButton, Muted, Page, Panel, H3, SecondaryButton, StatusBadge } from "../components/ui";
import { api, calendarUrl, errorText, shortDate } from "../lib/api";
import { C, SERIF } from "../theme";

type Ticket = {
  id: number;
  status: "VALID" | "CHECKED_IN" | "CANCELLED" | "REFUNDED";
  attendeeName: string;
  qrCodeHash: string;
  ticketType: { name: string; price: number | string };
  order: { id: number; event: { id: number; title: string; venueName: string; venueAddress: string; startTime: string } };
};

export default function TicketsScreen() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTickets(await api<Ticket[]>("/tickets"));
    } catch (err) {
      setError(errorText(err, "Could not load your tickets."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copy = async (t: Ticket) => {
    await Clipboard.setStringAsync(t.qrCodeHash).catch(() => undefined);
    setCopied(t.id);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <Page>
      <Eyebrow>Wallet</Eyebrow>
      <H1>My Tickets</H1>
      <Muted>Show the QR code at the entrance.</Muted>
      <View style={{ alignSelf: "flex-start", marginTop: 16 }}>
        <SecondaryButton onPress={() => void load()} disabled={loading} label={loading ? "Refreshing..." : "Refresh"} />
      </View>

      {loading && tickets.length === 0 && <Muted style={{ marginTop: 20 }}>Loading your tickets...</Muted>}
      {error ? <ErrorBox>{error}</ErrorBox> : null}
      {!loading && !error && tickets.length === 0 && (
        <Panel>
          <H3 style={{ marginBottom: 8 }}>No tickets yet</H3>
          <Muted>Buy a ticket on the Discover page and it will appear here with its QR code.</Muted>
        </Panel>
      )}

      {tickets.map((t) => (
        <View key={t.id} style={st.card}>
          <EventCover title={t.order.event.title} height={90} />
          <View style={{ padding: 20, paddingBottom: 24 }}>
            <H2 style={{ marginBottom: 14 }}>{t.order.event.title}</H2>
            <View style={st.fields}>
              <Field2 label="Attendee" value={t.attendeeName} />
              <Field2 label="Ticket" value={`BF-${t.id} · ${t.ticketType.name}`} />
              <Field2 label="Date" value={shortDate(t.order.event.startTime)} />
              <Field2 label="Venue" value={t.order.event.venueName} />
              <View>
                <Text style={st.fieldLabel}>STATUS</Text>
                <StatusBadge status={t.status} />
              </View>
              <Field2 label="Order" value={`#${t.order.id}`} />
            </View>
            <Pressable onPress={() => void Linking.openURL(calendarUrl(t.order.event.id))} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16 }}>
              <Icon name="calendar" color={C.accent} />
              <Text style={{ color: C.accent, fontWeight: "600" }}>Add to calendar</Text>
            </Pressable>
          </View>
          <View style={st.qr}>
            {t.status === "VALID" || t.status === "CHECKED_IN" ? (
              <View style={{ backgroundColor: "#fff", padding: 10, borderRadius: 12 }}>
                <QRCode value={t.qrCodeHash} size={172} backgroundColor="#ffffff" />
              </View>
            ) : (
              <Muted>QR disabled</Muted>
            )}
            <LinkButton label={copied === t.id ? "Copied!" : "Copy code"} onPress={() => void copy(t)} />
          </View>
        </View>
      ))}
    </Page>
  );
}

const Field2 = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text style={st.fieldLabel}>{label.toUpperCase()}</Text>
    <Text style={{ color: C.text, fontSize: 15 }}>{value}</Text>
  </View>
);

const st = StyleSheet.create({
  card: {
    marginTop: 24, borderWidth: 1, borderColor: C.line, borderRadius: 20, backgroundColor: C.white, overflow: "hidden",
    shadowColor: "#0f172a", shadowOpacity: 0.06, shadowRadius: 15, shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  fields: { gap: 14 },
  fieldLabel: { fontSize: 12, letterSpacing: 0.72, color: C.muted, marginBottom: 2 },
  qr: { borderTopWidth: 2, borderTopColor: C.line, borderStyle: "dashed", padding: 24, alignItems: "center", gap: 10, backgroundColor: C.bgSoft },
});
