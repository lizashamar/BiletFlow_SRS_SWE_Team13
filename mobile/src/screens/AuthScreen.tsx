import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import { errorText } from "../lib/api";
import type { User } from "../lib/api";
import { Chip, ErrorBox, Eyebrow, Field, H1, LinkButton, Muted, Page, Panel, PrimaryButton, Select, SubPanel, Spinner } from "../components/ui";
import { C } from "../theme";
import { Text } from "react-native";

const DEMO_ACCOUNTS = [
  { label: "Attendee", email: "attendee@biletflow.kz" },
  { label: "Organizer", email: "organizer@biletflow.kz" },
  { label: "Gate staff", email: "scanner1@biletflow.kz" },
];

export default function AuthScreen({ onLoggedIn }: { onLoggedIn: (u: User) => void }) {
  const { signIn, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"ATTENDEE" | "ORGANIZER">("ATTENDEE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (!email.trim() || !password || (mode === "register" && !fullName.trim())) {
      setError("Please fill in all required fields.");
      return;
    }
    if (mode === "register" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const user =
        mode === "login"
          ? await signIn(email, password)
          : await register({ email, password, fullName: fullName.trim(), role });
      onLoggedIn(user);
    } catch (err) {
      setError(errorText(err, "Could not sign in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Page>
        <Eyebrow>{mode === "login" ? "Welcome back" : "Get started"}</Eyebrow>
        <H1>{mode === "login" ? "Sign in" : "Create an account"}</H1>

        <Panel style={{ borderWidth: 0, padding: 0, marginTop: 8 }}>
          {mode === "register" && (
            <>
              <Field label="Full name" first value={fullName} onChangeText={setFullName} />
              <Text style={{ fontWeight: "600", fontSize: 14, marginTop: 18, color: C.text, marginBottom: 8 }}>I want to</Text>
              <Select
                value={role}
                onChange={setRole}
                title="I want to"
                options={[
                  { value: "ATTENDEE", label: "Buy tickets (attendee)" },
                  { value: "ORGANIZER", label: "Run events (organizer)" },
                ]}
              />
            </>
          )}

          <Field
            label="Email"
            first={mode === "login"}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="username"
          />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />

          {error ? <ErrorBox>{error}</ErrorBox> : null}

          <PrimaryButton block disabled={loading} onPress={submit}>
            {loading ? <Spinner /> : null}
            <Text style={{ color: "#fff", fontWeight: "600", fontSize: 16 }}>
              {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
            </Text>
          </PrimaryButton>

          <View style={{ marginTop: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 4 }}>
            <Muted>{mode === "login" ? "No account yet?" : "Already registered?"}</Muted>
            <LinkButton
              label={mode === "login" ? "Register" : "Sign in"}
              onPress={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            />
          </View>
        </Panel>

        {mode === "login" && (
          <View style={{ marginTop: 24 }}>
            <SubPanel>
              <Text style={{ fontWeight: "700", fontSize: 14, color: C.text }}>Demo accounts</Text>
              <Muted style={{ fontSize: 13, marginTop: 4 }}>Tap to fill the email.</Muted>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
                {DEMO_ACCOUNTS.map((a) => (
                  <Chip key={a.email} label={a.label} onPress={() => setEmail(a.email)} />
                ))}
              </ScrollView>
            </SubPanel>
          </View>
        )}
      </Page>
    </KeyboardAvoidingView>
  );
}
