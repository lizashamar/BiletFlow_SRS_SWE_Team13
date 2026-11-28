import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "../components/Icon";
import { GradientBox } from "../components/Cover";
import { Badge, H1, H2, Muted, Page, Panel, PrimaryButton, SecondaryButton } from "../components/ui";
import { api, calendarUrl, categoryOf, dateTime, money, priceLabel } from "../lib/api";
import type { Event } from "../lib/api";
import { C } from "../theme";

export default function EventDetailScreen({ event: initial, onBack, onBuy }: { event: Event; onBack: () => void; onBuy: (e: Event) => void }) {
  const [event, setEvent] = useState(initial);

  useEffect(() => {
    api<Event>(`/events/${initial.id}`).then(setEvent).catch(() => undefined);
  }, [initial.id]);

  const left = event.ticketTypes.reduce((s, t) => s + t.remainingQuantity, 0);
  const durationHours = Math.round((new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / 36e5);

  return (
    <Page>
      <View style={{ alignSelf: "flex-start" }}>
        <SecondaryButton small onPress={onBack} icon={<Icon name="arrow-left" color={C.ink} />} label="Back to events" />
      </View>

      <GradientBox title={event.title} style={{ borderRadius: 20, minHeight: 260, justifyContent: "flex-end", padding: 24, marginTop: 20 }}>
        <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.7)"]} locations={[0.2, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Badge label={categoryOf(event.title)} />
            {event.status === "ACTIVE" && <Badge label="● Live now" live />}
          </View>
          <H1 style={{ color: "#fff", marginTop: 12, marginBottom: 0 }}>{event.title}</H1>
        </View>
      </GradientBox>

      <Panel>
        <H2 style={{ marginBottom: 8 }}>About this event</H2>
        <Muted style={{ lineHeight: 24 }}>{event.description || "The organizer has not added a description yet."}</Muted>
      </Panel>

      <Panel>
        <H2 style={{ marginBottom: 12 }}>When &amp; where</H2>
        <View style={{ gap: 14 }}>
          <InfoItem icon="calendar" title={dateTime(event.startTime)} sub={`Ends ${dateTime(event.endTime)} · about ${durationHours} h`} />
          <InfoItem icon="pin" title={event.venueName} sub={event.venueAddress} />
        </View>
        <Pressable onPress={() => void Linking.openURL(calendarUrl(event.id))} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16 }}>
          <Icon name="calendar" color={C.accent} />
          <Text style={{ color: C.accent, fontWeight: "600" }}>Add to calendar (.ics)</Text>
        </Pressable>
      </Panel>

      <Panel>
        <Muted style={{ margin: 0 }}>Tickets</Muted>
        <H2 style={{ marginTop: 4 }}>{priceLabel(event)}</H2>
        <View style={{ marginTop: 12 }}>
          {event.ticketTypes.map((t, i) => (
            <View key={t.id} style={[st.priceRow, i === event.ticketTypes.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", color: C.text }}>{t.name}</Text>
                <Text style={{ color: C.muted }}>
                  {t.remainingQuantity > 0 ? `${t.remainingQuantity} of ${t.totalQuantity} left` : "Sold out"}
                </Text>
              </View>
              <Text style={{ fontWeight: "700", color: C.text }}>{t.price > 0 ? money(t.price) : "Free"}</Text>
            </View>
          ))}
        </View>
        <PrimaryButton block disabled={left === 0} onPress={() => onBuy(event)} label={left > 0 ? "Get Tickets" : "Sold out"} />
        <Muted style={{ fontSize: 13, textAlign: "center", marginTop: 16 }}>Max 10 tickets per attendee for this event.</Muted>
      </Panel>
    </Page>
  );
}

function InfoItem({ icon, title, sub }: { icon: "calendar" | "pin"; title: string; sub: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
      <View style={st.iconButton}>
        <Icon name={icon} color={C.inkSoft} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "700", color: C.text }}>{title}</Text>
        <Text style={{ color: C.muted, fontSize: 13 }}>{sub}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  priceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  iconButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
});
