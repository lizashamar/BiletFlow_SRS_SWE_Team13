import { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Icon from "../components/Icon";
import { PrimaryButton } from "../components/ui";
import { SCANNER_ROLES, useAuth } from "../context/AuthContext";
import type { Event, Role, User } from "../lib/api";
import AuthScreen from "../screens/AuthScreen";
import CatalogScreen from "../screens/CatalogScreen";
import CheckoutScreen from "../screens/CheckoutScreen";
import CreateEventScreen from "../screens/CreateEventScreen";
import DashboardScreen from "../screens/DashboardScreen";
import EventDetailScreen from "../screens/EventDetailScreen";
import ScannerScreen from "../screens/ScannerScreen";
import TicketsScreen from "../screens/TicketsScreen";
import { C, SERIF } from "../theme";

// Same page model and role-based navigation as the website (src/App.tsx).
type Page = "events" | "event" | "create" | "checkout" | "dashboard" | "ticket" | "checkin" | "login";

const NAV: { page: Page; label: string; roles: Role[] | null }[] = [
  { page: "events", label: "Discover", roles: null },
  { page: "ticket", label: "My Tickets", roles: ["ATTENDEE"] },
  { page: "dashboard", label: "Dashboard", roles: ["ORGANIZER", "PLATFORM_ADMIN"] },
  { page: "create", label: "Create Event", roles: ["ORGANIZER"] },
  { page: "checkin", label: "Check-in", roles: ["ORGANIZER", "EVENT_ADMIN", "PLATFORM_ADMIN"] },
];

const ROLE_LABEL: Record<Role, string> = {
  ATTENDEE: "attendee",
  ORGANIZER: "organizer",
  EVENT_ADMIN: "gate staff",
  PLATFORM_ADMIN: "admin",
};

export default function RootNavigator() {
  const { session, isRestoring, signOut } = useAuth();
  const user = session?.user ?? null;

  const [page, setPage] = useState<Page>("events");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  // A signed-out user can never stay on a protected page.
  useEffect(() => {
    if (!user && ["ticket", "dashboard", "create", "checkin", "checkout"].includes(page)) setPage("events");
  }, [user, page]);

  // Android hardware back: step back like the website's back buttons.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page === "event" || page === "login") { setPage("events"); return true; }
      if (page === "checkout") { setPage("event"); return true; }
      if (page === "checkin") { setPage("events"); return true; }
      return false;
    });
    return () => sub.remove();
  }, [page]);

  if (isRestoring) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={C.ink} />
      </View>
    );
  }

  const openEvent = (event: Event) => {
    setSelectedEvent(event);
    setPage("event");
  };
  const openCheckout = (event: Event) => {
    setSelectedEvent(event);
    setPage(user ? "checkout" : "login");
  };
  const handleLoggedIn = (u: User) => {
    if (selectedEvent && u.role === "ATTENDEE") setPage("checkout");
    else if (u.role === "ORGANIZER") setPage("dashboard");
    else if (u.role === "EVENT_ADMIN") setPage("checkin");
    else setPage("events");
  };
  const logout = async () => {
    await signOut();
    setSelectedEvent(null);
    setPage("events");
  };

  // The camera scanner is full screen (like a native scanner), with a Close button.
  if (page === "checkin" && user && SCANNER_ROLES.includes(user.role)) {
    return <ScannerScreen onClose={() => setPage(user.role === "EVENT_ADMIN" ? "events" : "dashboard")} />;
  }

  const visibleNav = NAV.filter((n) => n.roles === null || (user && n.roles.includes(user.role)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.white }} edges={["top", "bottom"]}>
      <View style={styles.nav}>
        <View style={styles.navTop}>
          <Pressable style={styles.brand} onPress={() => setPage("events")}>
            <View style={styles.brandMark}>
              <Icon name="ticket" size={20} color="#fff" />
            </View>
            <Text style={styles.brandText}>BiletFlow</Text>
          </Pressable>

          {user ? (
            <View style={styles.navUser}>
              <View style={styles.avatar}>
                <Text style={{ fontWeight: "700", color: C.ink }}>{user.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View>
                <Text style={{ fontWeight: "700", fontSize: 14, color: C.text }} numberOfLines={1}>{user.name}</Text>
                <Text style={{ fontSize: 12, color: C.muted, textTransform: "capitalize" }}>{ROLE_LABEL[user.role]}</Text>
              </View>
              <Pressable style={styles.iconButton} onPress={() => void logout()} accessibilityLabel="Log out">
                <Icon name="logout" color={C.inkSoft} />
              </Pressable>
            </View>
          ) : (
            <PrimaryButton small onPress={() => setPage("login")} icon={<Icon name="user" color="#fff" />} label="Sign in" />
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.links}>
          {visibleNav.map((n) => {
            const active = page === n.page;
            return (
              <Pressable key={n.page} onPress={() => setPage(n.page)} style={[styles.navLink, active && { backgroundColor: C.ink }]}>
                <Text style={{ fontWeight: "500", color: active ? "#fff" : C.inkSoft }}>{n.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {page === "events" && <CatalogScreen onSelectEvent={openEvent} />}
      {page === "event" && selectedEvent && (
        <EventDetailScreen event={selectedEvent} onBack={() => setPage("events")} onBuy={openCheckout} />
      )}
      {page === "login" && <AuthScreen onLoggedIn={handleLoggedIn} />}
      {page === "create" && <CreateEventScreen onCreated={() => setPage("dashboard")} />}
      {page === "checkout" && selectedEvent && (
        <CheckoutScreen event={selectedEvent} user={user} onBack={() => setPage("event")} onViewTickets={() => setPage("ticket")} />
      )}
      {page === "dashboard" && <DashboardScreen />}
      {page === "ticket" && <TicketsScreen />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.white },
  nav: { backgroundColor: "rgba(255,255,255,0.96)", borderBottomWidth: 1, borderBottomColor: C.line, paddingTop: 12, paddingBottom: 10 },
  navTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, gap: 12 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  brandText: { fontFamily: SERIF, fontWeight: "700", fontSize: 22, color: C.ink },
  navUser: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.bgSoft, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  iconButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  links: { gap: 4, paddingHorizontal: 16, paddingTop: 10 },
  navLink: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
});
