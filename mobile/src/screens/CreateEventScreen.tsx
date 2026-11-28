import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View, StyleSheet } from "react-native";
import { Checkbox, ErrorBox, Eyebrow, Field, H1, H3, Muted, Page, Panel, PrimaryButton, SecondaryButton, SubPanel, SuccessBox } from "../components/ui";
import { api, errorText } from "../lib/api";
import type { Event } from "../lib/api";
import { DATETIME_PLACEHOLDER, parseLocalInput } from "../lib/datetime";
import { C } from "../theme";

type TicketTypeDraft = { name: string; price: string; totalQuantity: string };

export default function CreateEventScreen({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [capacity, setCapacity] = useState("100");
  const [ticketTypes, setTicketTypes] = useState<TicketTypeDraft[]>([{ name: "Standard", price: "5000", totalQuantity: "100" }]);
  const [publishNow, setPublishNow] = useState(true);
  const [payoutAccount, setPayoutAccount] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const hasPaid = ticketTypes.some((t) => Number(t.price) > 0);
  const updateType = (i: number, field: keyof TicketTypeDraft, value: string) =>
    setTicketTypes((list) => list.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)));

  const submit = async () => {
    setError("");
    setMessage("");
    const start = parseLocalInput(startTime);
    const end = parseLocalInput(endTime);
    if (!title.trim() || !venue.trim() || !address.trim()) {
      setError("Title, venue name and address are required.");
      return;
    }
    if (!start || !end) {
      setError(`Enter start and end as ${DATETIME_PLACEHOLDER}.`);
      return;
    }
    if (end <= start) {
      setError("The end time must be after the start time.");
      return;
    }
    const totalTickets = ticketTypes.reduce((s, t) => s + (Number(t.totalQuantity) || 0), 0);
    if (totalTickets > Number(capacity)) {
      setError(`Ticket quantities (${totalTickets}) exceed the event capacity (${capacity}).`);
      return;
    }
    if (publishNow && hasPaid && (!acceptTerms || payoutAccount.trim().length < 8)) {
      setError("To sell paid tickets, enter a payout account (8+ characters) and accept the terms.");
      return;
    }

    setLoading(true);
    try {
      const created = await api<{ event: Event }>("/events", {
        method: "POST",
        body: {
          title: title.trim(),
          description: description.trim() || undefined,
          venueName: venue.trim(),
          venueAddress: address.trim(),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          capacity: Number(capacity),
          ticketTypes: ticketTypes.map((t) => ({
            name: t.name.trim(),
            price: Number(t.price) || 0,
            totalQuantity: Number(t.totalQuantity),
          })),
        },
      });
      const id = created.event.id;
      if (publishNow) {
        if (hasPaid) {
          await api(`/events/${id}/activate-paid-sales`, { method: "POST", body: { acceptTerms, payoutAccount: payoutAccount.trim() } });
        }
        await api(`/events/${id}`, { method: "PATCH", body: { isPublished: true } });
        setMessage(`Event #${id} created and published. It is now visible in the catalog.`);
      } else {
        setMessage(`Event #${id} saved as a draft. Publish it from the dashboard when ready.`);
      }
      timer.current = setTimeout(onCreated, 1500);
    } catch (err) {
      setError(errorText(err, "Could not create the event."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <Eyebrow>Organizer</Eyebrow>
      <H1>Create an Event</H1>
      <Muted>Enter the details for your next event.</Muted>

      <Panel>
        <Field label="Event title" first value={title} onChangeText={setTitle} maxLength={255} />
        <Field label="Description" multiline value={description} onChangeText={setDescription} />
        <Field label="Venue name" value={venue} onChangeText={setVenue} />
        <Field label="Venue address" value={address} onChangeText={setAddress} />
        <Field label="Starts" value={startTime} onChangeText={setStartTime} placeholder={DATETIME_PLACEHOLDER} autoCapitalize="none" />
        <Field label="Ends" value={endTime} onChangeText={setEndTime} placeholder={DATETIME_PLACEHOLDER} autoCapitalize="none" />
        <Field label="Capacity" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" />

        <H3 style={{ marginTop: 24, marginBottom: 4 }}>Ticket types</H3>
        {ticketTypes.map((t, i) => (
          <View key={i} style={st.typeRow}>
            <TextInput accessibilityLabel="Ticket name" placeholder="Name" placeholderTextColor="#9ca3af" value={t.name} onChangeText={(v) => updateType(i, "name", v)} style={[st.input, { flex: 2 }]} />
            <TextInput accessibilityLabel="Price" placeholder="Price ₸" placeholderTextColor="#9ca3af" keyboardType="decimal-pad" value={t.price} onChangeText={(v) => updateType(i, "price", v)} style={[st.input, { flex: 1.2 }]} />
            <TextInput accessibilityLabel="Quantity" placeholder="Qty" placeholderTextColor="#9ca3af" keyboardType="number-pad" value={t.totalQuantity} onChangeText={(v) => updateType(i, "totalQuantity", v)} style={[st.input, { flex: 1 }]} />
            {ticketTypes.length > 1 && (
              <SecondaryButton small label="✕" onPress={() => setTicketTypes((l) => l.filter((_, idx) => idx !== i))} />
            )}
          </View>
        ))}
        <View style={{ alignSelf: "flex-start", marginTop: 8 }}>
          <SecondaryButton small label="+ Add ticket type" onPress={() => setTicketTypes((l) => [...l, { name: "", price: "0", totalQuantity: "10" }])} />
        </View>

        <Checkbox checked={publishNow} onChange={setPublishNow} label="Publish immediately" />

        {publishNow && hasPaid && (
          <SubPanel>
            <Muted style={{ marginBottom: 0 }}>Paid sales activation (simulated — no real payment provider is connected).</Muted>
            <Field label="Payout account" value={payoutAccount} onChangeText={setPayoutAccount} placeholder="e.g. KZ00 DEMO 0000 0000" />
            <Checkbox checked={acceptTerms} onChange={setAcceptTerms} label="I accept the organizer terms" />
          </SubPanel>
        )}

        {error ? <ErrorBox>{error}</ErrorBox> : null}
        {message ? (
          <SuccessBox>
            <Text style={{ color: "#166534" }}>{message}</Text>
          </SuccessBox>
        ) : null}

        <PrimaryButton block disabled={loading} onPress={submit} label={loading ? "Saving..." : "Create Event"} />
      </Panel>
    </Page>
  );
}

const st = StyleSheet.create({
  typeRow: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 8 },
  input: { paddingVertical: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.white, color: C.text, fontSize: 15 },
});
