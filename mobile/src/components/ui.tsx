import { ReactNode, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput,
  TextInputProps, TextStyle, View, ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { C, RADIUS, SERIF } from "../theme";
import Icon from "./Icon";

/* ---------- typography ---------- */
export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <Text style={s.eyebrow}>{String(children).toUpperCase()}</Text>
);

export const H1 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <Text style={[s.h1, style]}>{children}</Text>
);
export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <Text style={[s.h2, style]}>{children}</Text>
);
export const H3 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <Text style={[s.h3, style]}>{children}</Text>
);
export const Muted = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => (
  <Text style={[s.muted, style]}>{children}</Text>
);

/* ---------- layout ---------- */
export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.panel, style]}>{children}</View>
);

export const SubPanel = ({ children }: { children: ReactNode }) => <View style={s.subPanel}>{children}</View>;

/* ---------- buttons ---------- */
type BtnProps = {
  label?: string;
  onPress?: () => void;
  disabled?: boolean;
  small?: boolean;
  block?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, disabled, small, block, icon, children, style }: BtnProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn, s.btnPrimary, small && s.btnSmall, block && s.btnBlock,
        pressed && { backgroundColor: "#262635" }, disabled && s.disabled, style,
      ]}
    >
      {icon}
      {label ? <Text style={[s.btnText, { color: C.white }, small && { fontSize: 14 }]}>{label}</Text> : children}
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, disabled, small, block, icon, children, style }: BtnProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn, s.btnSecondary, small && s.btnSmall, block && s.btnBlock,
        pressed && { borderColor: C.ink }, disabled && s.disabled, style,
      ]}
    >
      {icon}
      {label ? <Text style={[s.btnText, { color: C.ink }, small && { fontSize: 14 }]}>{label}</Text> : children}
    </Pressable>
  );
}

export const LinkButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} hitSlop={8}>
    <Text style={s.link}>{label}</Text>
  </Pressable>
);

export const Spinner = () => <ActivityIndicator color={C.white} />;

/* ---------- forms ---------- */
export function Field({ label, first, style, ...input }: { label: string; first?: boolean } & TextInputProps & { style?: StyleProp<TextStyle> }) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      <Text style={[s.label, first && { marginTop: 0 }]}>{label}</Text>
      <TextInput
        placeholderTextColor="#9ca3af"
        {...input}
        onFocus={(e) => { setFocus(true); input.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); input.onBlur?.(e); }}
        style={[s.input, input.multiline && { minHeight: 96, textAlignVertical: "top" }, focus && s.inputFocus, style]}
      />
    </View>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable onPress={() => onChange(!checked)} style={s.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[s.checkBox, checked && { backgroundColor: C.ink, borderColor: C.ink }]}>
        {checked ? <Icon name="check" size={13} color="#fff" /> : null}
      </View>
      <Text style={{ fontWeight: "500", color: C.text, flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Select<T extends string>({
  value, options, onChange, icon, title, variant = "field",
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  icon?: ReactNode;
  title?: string;
  variant?: "field" | "search";
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={variant === "search" ? s.searchField : [s.input, { marginTop: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }]}
      >
        {icon}
        <Text style={{ flex: 1, color: C.text, fontSize: 16, paddingVertical: variant === "search" ? 15 : 0 }} numberOfLines={1}>
          {current}
        </Text>
        <Text style={{ color: C.muted }}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.modalBackdrop} onPress={() => setOpen(false)}>
          <SafeAreaView edges={["bottom"]} style={s.sheet}>
            {title ? <Text style={s.sheetTitle}>{title}</Text> : null}
            <ScrollView style={{ maxHeight: 360 }}>
              {options.map((o) => (
                <Pressable
                  key={o.value}
                  onPress={() => { onChange(o.value); setOpen(false); }}
                  style={[s.sheetRow, o.value === value && { backgroundColor: C.bgSoft }]}
                >
                  <Text style={{ fontSize: 16, color: C.ink, fontWeight: o.value === value ? "700" : "500", flex: 1 }}>{o.label}</Text>
                  {o.value === value ? <Icon name="check" size={18} color={C.ink} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </>
  );
}

/* ---------- feedback ---------- */
export const ErrorBox = ({ children }: { children: ReactNode }) => (
  <View style={s.errorBox}><Text style={{ color: "#991b1b", flex: 1 }}>{children}</Text></View>
);
export const SuccessBox = ({ children }: { children: ReactNode }) => (
  <View style={s.successBox}>{children}</View>
);

/* ---------- chips / badges ---------- */
export const Chip = ({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.ink, borderColor: C.ink }]}>
    <Text style={{ fontWeight: "500", color: active ? C.white : C.inkSoft }}>{label}</Text>
  </Pressable>
);

export const Badge = ({ label, live }: { label: string; live?: boolean }) => (
  <View style={[s.badge, live && { backgroundColor: C.bad }]}>
    <Text style={{ fontSize: 12, fontWeight: "700", color: live ? C.white : C.ink }}>{label}</Text>
  </View>
);

const STATUS: Record<string, { bg: string; fg: string; label: string }> = {
  VALID: { bg: "#dcfce7", fg: "#166534", label: "Valid" },
  CHECKED_IN: { bg: "#dbeafe", fg: "#1e40af", label: "Checked in" },
  CANCELLED: { bg: "#fee2e2", fg: "#991b1b", label: "Cancelled" },
  REFUNDED: { bg: "#fee2e2", fg: "#991b1b", label: "Refunded" },
};
export const StatusBadge = ({ status }: { status: string }) => {
  const t = STATUS[status] ?? STATUS.VALID;
  return (
    <View style={[s.statusBadge, { backgroundColor: t.bg }]}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: t.fg }}>{t.label}</Text>
    </View>
  );
};

export const MetaRow = ({ icon, children }: { icon: "calendar" | "pin"; children: ReactNode }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
    <Icon name={icon} size={16} color={C.muted} />
    <Text style={{ color: C.muted, fontSize: 14, flexShrink: 1 }}>{children}</Text>
  </View>
);

const s = StyleSheet.create({
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 1.44, color: C.accent, marginBottom: 6 },
  h1: { fontFamily: SERIF, fontWeight: "700", fontSize: 34, letterSpacing: -0.34, color: C.ink, marginBottom: 8 },
  h2: { fontFamily: SERIF, fontWeight: "700", fontSize: 24, letterSpacing: -0.24, color: C.ink },
  h3: { fontFamily: SERIF, fontWeight: "700", fontSize: 19, letterSpacing: -0.19, color: C.ink },
  muted: { color: C.muted, fontSize: 15, lineHeight: 22 },
  page: { padding: 24, paddingTop: 28, paddingBottom: 64 },
  panel: { backgroundColor: C.white, padding: 22, borderRadius: RADIUS, borderWidth: 1, borderColor: C.line, marginTop: 20 },
  subPanel: { backgroundColor: C.bgSoft, borderRadius: 12, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 12, marginTop: 14 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12 },
  btnPrimary: { backgroundColor: C.ink, borderWidth: 1, borderColor: C.ink },
  btnSecondary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 14 },
  btnBlock: { alignSelf: "stretch", marginTop: 20, paddingVertical: 14 },
  btnText: { fontWeight: "600", fontSize: 16 },
  disabled: { opacity: 0.5 },
  link: { color: C.accent, fontWeight: "600", fontSize: 15 },
  label: { fontWeight: "600", fontSize: 14, marginTop: 18, color: C.text },
  input: { marginTop: 8, paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.white, color: C.text, fontSize: 16 },
  inputFocus: { borderColor: C.ink, shadowColor: C.ink, shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 },
  checkBox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: C.muted, alignItems: "center", justifyContent: "center" },
  searchField: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(11,11,18,0.45)", justifyContent: "flex-end" },
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 12 },
  sheetTitle: { fontFamily: SERIF, fontWeight: "700", fontSize: 18, color: C.ink, paddingHorizontal: 20, paddingVertical: 10 },
  sheetRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 20 },
  errorBox: { flexDirection: "row", gap: 10, padding: 12, paddingHorizontal: 16, borderRadius: 12, marginTop: 16, backgroundColor: C.badBg, borderWidth: 1, borderColor: "#fecaca" },
  successBox: { gap: 10, padding: 12, paddingHorizontal: 16, borderRadius: 12, marginTop: 16, backgroundColor: C.okBg, borderWidth: 1, borderColor: "#bbf7d0" },
  chip: { paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  badge: { alignSelf: "flex-start", paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.white },
  statusBadge: { alignSelf: "flex-start", paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
});
