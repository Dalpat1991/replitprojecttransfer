import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";
import { ComplaintCard } from "@/components/ComplaintCard";
import { ComplaintStatus } from "@/contexts/GrievanceContext";

const STATUS_ORDER: ComplaintStatus[] = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Closed"];

export default function CitizenHome() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { complaints, isLoading, refresh } = useGrievance();

  const mine = complaints.filter((c) => c.userId === user?.id);
  const active = mine.filter((c) => !["Resolved", "Closed"].includes(c.status));
  const resolved = mine.filter((c) => ["Resolved", "Closed"].includes(c.status));
  const recent = mine.slice(0, 3);

  const statCards = [
    { label: "Total", count: mine.length, icon: "layers", color: colors.primary, bg: colors.primaryLight },
    { label: "Active", count: active.length, icon: "clock", color: colors.warning, bg: colors.warningLight },
    { label: "Resolved", count: resolved.length, icon: "check-circle", color: colors.success, bg: colors.successLight },
  ];

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform_isWeb ? 67 : 20),
          paddingBottom: insets.bottom + 100,
        },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Good day,</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{user?.name?.split(" ")[0]}</Text>
        </View>
        <Pressable
          style={[styles.notifBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push("/(citizen)/notifications")}
        >
          <Feather name="bell" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      <View style={[styles.banner, { backgroundColor: colors.primary }]}>
        <View style={styles.bannerText}>
          <Text style={styles.bannerTitle}>Submit a Grievance</Text>
          <Text style={styles.bannerSub}>Register your complaint with the government</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.bannerBtn, { opacity: pressed ? 0.8 : 1 }]}
          onPress={() => router.push("/(citizen)/submit")}
        >
          <Text style={[styles.bannerBtnText, { color: colors.primary }]}>File Now</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        {statCards.map((s) => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg, flex: 1 }]}>
            <Feather name={s.icon as any} size={20} color={s.color} />
            <Text style={[styles.statCount, { color: s.color }]}>{s.count}</Text>
            <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Complaints</Text>
          {mine.length > 3 ? (
            <Pressable onPress={() => router.push("/(citizen)/complaints")}>
              <Text style={[styles.viewAll, { color: colors.primary }]}>View all</Text>
            </Pressable>
          ) : null}
        </View>
        {recent.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="inbox" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No complaints yet. File your first grievance.
            </Text>
          </View>
        ) : (
          recent.map((c) => <ComplaintCard key={c.id} complaint={c} />)
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          {[
            { label: "Track Status", icon: "map-pin", route: "/(citizen)/complaints" },
            { label: "View Profile", icon: "user", route: "/(citizen)/profile" },
          ].map((item) => (
            <Pressable
              key={item.label}
              style={({ pressed }) => [
                styles.quickCard,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => router.push(item.route as any)}
            >
              <View style={[styles.quickIcon, { backgroundColor: colors.primaryLight }]}>
                <Feather name={item.icon as any} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.quickLabel, { color: colors.foreground }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

import { Platform } from "react-native";
const Platform_isWeb = Platform.OS === "web";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 24 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  name: { fontSize: 26, fontFamily: "Inter_700Bold" },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    borderRadius: 20,
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerText: { gap: 4, flex: 1 },
  bannerTitle: { color: "#fff", fontSize: 18, fontFamily: "Inter_700Bold" },
  bannerSub: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Inter_400Regular" },
  bannerBtn: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  bannerBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 6,
  },
  statCount: { fontSize: 26, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  viewAll: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 12,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  quickGrid: { flexDirection: "row", gap: 12 },
  quickCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    alignItems: "center",
    gap: 12,
  },
  quickIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "center" },
});
