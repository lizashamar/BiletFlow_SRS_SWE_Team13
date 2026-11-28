import { ReactNode } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg";
import { categoryOf, coverOf } from "../lib/api";
import { SERIF } from "../theme";
import { Badge } from "./ui";

// Website .cover-pattern: dotted overlay (18px grid).
export function CoverPattern() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id="dots" width={18} height={18} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={1} fill="rgba(255,255,255,0.14)" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#dots)" />
    </Svg>
  );
}

// 135deg gradient from the website's COVERS map + dotted pattern.
export function GradientBox({ title, style, children }: { title: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const g = coverOf(title);
  return (
    <View style={[{ overflow: "hidden" }, style]}>
      <LinearGradient colors={g.colors} locations={g.locations} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <CoverPattern />
      {children}
    </View>
  );
}

// Website <EventCover/>
export default function EventCover({ title, height = 160, live }: { title: string; height?: number; live?: boolean }) {
  return (
    <GradientBox title={title} style={{ height }}>
      <View style={{ position: "absolute", top: 12, left: 12 }}>
        <Badge label={categoryOf(title)} />
      </View>
      {live ? (
        <View style={{ position: "absolute", top: 12, right: 12 }}>
          <Badge label="● Live now" live />
        </View>
      ) : null}
      <Text style={{ position: "absolute", right: 18, bottom: 6, fontFamily: SERIF, fontSize: 72, fontWeight: "700", color: "rgba(255,255,255,0.22)", lineHeight: 80 }}>
        {title.charAt(0)}
      </Text>
    </GradientBox>
  );
}
