import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Icon from "../components/Icon";
import EventCover from "../components/Cover";
import { ErrorBox, Eyebrow, Field, H1, H3, LinkButton, MetaRow, Muted, Page, Panel, PrimaryButton, SecondaryButton, SuccessBox } from "../components/ui";
import { api, errorText, money, shortDate } from "../lib/api";
import type { Event, User } from "../lib/api";
import { C, RADIUS } from "../theme";

type OrderResponse = { order: { id: number; totalAmount: string | number; tickets: { id: number }[] } };

export default function CheckoutScreen({
  event: initialEvent, user, onBack, onViewTickets,
}: { event: Event; user: User | null; onBack: () => void; onViewTickets: () => void }) {
  const [event, setEvent] = useState(initialEvent);
  const [ticketTypeId, setTicketTypeId] = useState(initialEvent.ticketTypes.find((t) => t.remainingQuantity > 0)?.id ?? 0);
  const [quantity, setQuantity] = useState(1);
  const [attendeeNames, setAttendeeNames] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refreshEvent = useCallback(async () => {
    try {
      setEvent(await api<Event>(`/events/${initialEvent.id}`));
    } catch {}
  }, [initialEvent.id]);

  useEffect(() => {
    void refreshEvent();
  }, [refreshEvent]);

  const selectedType = event.ticketTypes.find((t) => t.id === ticketTypeId);
  const maxQty = Math.min(10, selectedType?.remainingQuantity ?? 10);
  const total = selectedType ? selectedType.price * quantity : 0;
  const canBuy = user?.role === "ATTENDEE";

  const submitOrder = async () => {
    setError("");
    setSuccess("");
    if (!selectedType) {
      setError("Choose a ticket type.");
      return;
    }
    const names = attendeeNames.split("\n").map((n) => n.trim()).filter(Boolean);
    if (names.length > 0 && names.length !== quantity) {
      setError(`Enter exactly ${quantity} attendee name(s), one per line, or leave the field empty.`);
      return;
    }
    setLoading(true);
    try {
      const data = await api<OrderResponse>("/orders", {
        method: "POST",
        body: {
          eventId: event.id,
          items: [{ ticketTypeId: selectedType.id, quantity, ...(names.length ? { attendeeNames: names } : {}) }],
        },
      });
      setSuccess(`Order #${data.order.id} confirmed: ${data.order.tickets.length} ticket(s), ${money(Number(data.order.totalAmount))}.`);
      setAttendeeNames("");
    } catch (err) {
      setError(errorText(err, "Could not submit your order."));
    } finally {
      setLoading(false);
      void refreshEvent();
    }
  };

  return (
    <Page>
      <View style={{ alignSelf: "flex-start" }}>
        <SecondaryButton small onPress={onBack} icon={<Icon name="arrow-left" color={C.ink} />} label="Back" />
      </View>

      <View style={{ marginTop: 28 }}>
        <Eyebrow>Checkout</Eyebrow>
        <H1>{event.title}</H1>
        <View style={{ gap: 6, marginBottom: 12 }}>
          <MetaRow icon="calendar">{shortDate(event.startTime)}</MetaRow>
          <MetaRow icon="pin">{event.venueName}, {event.venueAddress}</MetaRow>
        </View>
        {event.description ? <Muted>{event.description}</Muted> : null}
      </View>

      {!canBuy && <ErrorBox>Only attendee accounts can buy tickets. Sign in as an attendee to continue.</ErrorBox>}

      <Panel>
        <H3 style={{ marginBottom: 4 }}>1. Choose tickets</H3>
        <View style={{ gap: 10, marginTop: 10 }}>
          {event.ticketTypes.map((t) => {
            const selected = t.id === ticketTypeId;
            const soldOut = t.remainingQuantity < 1;
            return (
              <Pressable
                key={t.id}
                disabled={soldOut}
                onPress={() => { setTicketTypeId(t.id); setQuantity(1); }}
                style={[st.typeOption, selected && st.typeSelected, soldOut && { opacity: 0.5 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: C.text }}>{t.name}</Text>
                  <Text style={{ color: C.muted }}>{t.remainingQuantity > 0 ? `${t.remainingQuantity} left` : "Sold out"}</Text>
                </View>
                <Text style={{ fontWeight: "700", color: C.text }}>{t.price > 0 ? money(t.price) : "Free"}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={st.label}>Quantity</Text>
        <View style={st.stepper}>
          <Pressable style={st.stepBtn} onPress={() => setQuantity((q) => Math.max(1, q - 1))} accessibilityLabel="Fewer tickets">
            <Text style={{ fontSize: 20 }}>−</Text>
          </Pressable>
          <Text style={{ minWidth: 48, textAlign: "center", fontWeight: "700", color: C.text }}>{quantity}</Text>
          <Pressable style={st.stepBtn} onPress={() => setQuantity((q) => Math.min(maxQty, q + 1))} accessibilityLabel="More tickets">
            <Text style={{ fontSize: 20 }}>+</Text>
          </Pressable>
        </View>

        <H3 style={{ marginTop: 28 }}>2. Attendee details</H3>
        <Field
          label="Names on tickets (optional, one per line)"
          first
          multiline
          value={attendeeNames}
          onChangeText={setAttendeeNames}
          placeholder={user ? user.name : "Attendee 1"}
        />

        {error ? <ErrorBox>{error}</ErrorBox> : null}
        {success ? (
          <SuccessBox>
            <Text style={{ fontWeight: "700", color: "#166534" }}>{success}</Text>
            <LinkButton label="View my tickets →" onPress={onViewTickets} />
          </SuccessBox>
        ) : null}

        <PrimaryButton block disabled={loading || !canBuy || !selectedType} onPress={submitOrder} label={loading ? "Placing order..." : `Pay ${money(total)}`} />
        <Muted style={{ fontSize: 13, textAlign: "center", marginTop: 16 }}>Payment is simulated in this version: no real card is charged.</Muted>
      </Panel>

      <View style={st.summary}>
        <EventCover title={event.title} height={120} />
        <View style={{ padding: 20 }}>
          <H3 style={{ marginBottom: 12 }}>Order summary</H3>
          <Row left={`${selectedType?.name ?? "Ticket"} × ${quantity}`} right={money(total)} />
          <Row left="Service fee" right={money(0)} />
          <View style={st.totalRow}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: C.ink }}>Total</Text>
            <Text style={{ fontSize: 20, fontWeight: "700", color: C.ink }}>{money(total)}</Text>
          </View>
        </View>
      </View>
    </Page>
  );
}

const Row = ({ left, right }: { left: string; right: string }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 }}>
    <Text style={{ color: C.muted }}>{left}</Text>
    <Text style={{ color: C.muted }}>{right}</Text>
  </View>
);

const st = StyleSheet.create({
  label: { fontWeight: "600", fontSize: 14, marginTop: 18, color: C.text },
  typeOption: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.white },
  typeSelected: { borderColor: C.ink, shadowColor: C.ink, shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } },
  stepper: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", borderWidth: 1, borderColor: C.line, borderRadius: 12, marginTop: 8, overflow: "hidden" },
  stepBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  summary: { marginTop: 20, borderWidth: 1, borderColor: C.line, borderRadius: RADIUS, overflow: "hidden" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 14 },
});
