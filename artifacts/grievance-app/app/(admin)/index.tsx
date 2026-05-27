import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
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

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  "Submitted": "#1565C0",
  "Under Review": "#7B1FA2",
  "Assigned": "#0277BD",
  "In Progress": "#F57C00",
  "Resolved": "#2E7D32",
  "Closed": "#546E7A",
};

export default function AdminDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { complaints, isLoading, refresh } = useGrievance();

  const stats = {
    total: complaints.length,
    submitted: complaints.filter((c) => c.status === "Submitted").length,
    inProgress: complaints.filter((c) => ["Under Review", "Assigned", "In Progress"].includes(c.status)).length,
    resolved: complaints.filter((c) => ["Resolved", "Closed"].includes(c.status)).length,
  };

  const pending = complaints.filter((c) => c.status === "Submitted").slice(0, 3);

  const statusCounts = (["Submitted", "Under Review", "In Progress", "Resolved"] as ComplaintStatus[]).map((s) => ({
    status: s,
    count: complaints.filter((c) => c.status === s).length,
    color: STATUS_COLORS[s],
  }));

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20), paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Admin Panel</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{user?.name?.split(" ")[0]}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.warningLight }]}>
          <Feather name="shield" size={14} color={colors.warning} />
          <Text style={[styles.badgeText, { color: colors.warning }]}>Admin</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        {[
          { label: "Total", count: stats.total, icon: "layers", color: colors.primary, bg: colors.primaryLight },
          { label: "Pending", count: stats.submitted, icon: "inbox", color: colors.warning, bg: colors.warningLight },
          { label: "Active", count: stats.inProgress, icon: "clock", color: "#7B1FA2", bg: "#F3E5F5" },
          { label: "Resolved", count: stats.resolved, icon: "check-circle", color: colors.success, bg: colors.successLight },
        ].map((s) => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
            <Feather name={s.icon as any} size={22} color={s.color} />
            <Text style={[styles.statCount, { color: s.color }]}>{s.count}</Text>
            <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Status Overview</Text>
        <View style={styles.statusList}>
          {statusCounts.map((s) => {
            const pct = stats.total > 0 ? (s.count / stats.total) * 100 : 0;
            return (
              <View key={s.status} style={styles.statusRow}>
                <View style={styles.statusLabelRow}>
                  <Text style={[styles.statusName, { color: colors.foreground }]}>{s.status}</Text>
                  <Text style={[styles.statusCount, { color: colors.mutedForeground }]}>{s.count}</Text>
                </View>
                <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                  <View style={[styles.barFill, { backgroundColor: s.color, width: `${pct}%` as any }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Awaiting Action</Text>
          <Pressable onPress={() => router.push("/(admin)/complaints")}>
            <Text style={[styles.viewAll, { color: colors.primary }]}>View all</Text>
          </Pressable>
        </View>
        {pending.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.successLight }]}>
            <Feather name="check-circle" size={24} color={colors.success} />
            <Text style={[styles.emptyText, { color: colors.success }]}>All complaints are being handled.</Text>
          </View>
        ) : (
          pending.map((c) => <ComplaintCard key={c.id} complaint={c} />)
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 24 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  name: { fontSize: 26, fontFamily: "Inter_700Bold" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  badgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "47%",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    gap: 6,
  },
  statCount: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  statusCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  statusList: { gap: 14 },
  statusRow: { gap: 6 },
  statusLabelRow: { flexDirection: "row", justifyContent: "space-between" },
  statusName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  statusCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  barBg: { height: 6, borderRadius: 3, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3, minWidth: 4 },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  viewAll: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
