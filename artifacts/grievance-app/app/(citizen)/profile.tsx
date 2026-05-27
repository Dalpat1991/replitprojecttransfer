import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";

export default function CitizenProfile() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { complaints } = useGrievance();

  const mine = complaints.filter((c) => c.userId === user?.id);
  const active = mine.filter((c) => !["Resolved", "Closed"].includes(c.status)).length;
  const resolved = mine.filter((c) => ["Resolved", "Closed"].includes(c.status)).length;

  async function handleLogout() {
    if (Platform.OS === "web") {
      await logout();
      return;
    }
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  }

  const menuItems = [
    { icon: "file-text", label: "My Complaints", sub: `${mine.length} total`, onPress: () => router.push("/(citizen)/complaints") },
    { icon: "bell", label: "Notifications", sub: "Manage alerts", onPress: () => router.push("/(citizen)/notifications") },
    { icon: "info", label: "How It Works", sub: "About the grievance portal", onPress: () => {} },
    { icon: "phone", label: "Helpline", sub: "1800-XXX-XXXX (Toll free)", onPress: () => {} },
  ];

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20), paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Profile</Text>

      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || "U"}</Text>
        </View>
        <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name}</Text>
        <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user?.email}</Text>
        {user?.phone ? (
          <Text style={[styles.userPhone, { color: colors.mutedForeground }]}>{user.phone}</Text>
        ) : null}
        <View style={[styles.roleBadge, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.roleText, { color: colors.primary }]}>Citizen</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        {[
          { label: "Total", value: mine.length, color: colors.primary, bg: colors.primaryLight },
          { label: "Active", value: active, color: colors.warning, bg: colors.warningLight },
          { label: "Resolved", value: resolved, color: colors.success, bg: colors.successLight },
        ].map((s) => (
          <View key={s.label} style={[styles.statItem, { backgroundColor: s.bg }]}>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {menuItems.map((item, idx) => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [
              styles.menuItem,
              idx < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              { opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={item.onPress}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.muted }]}>
              <Feather name={item.icon as any} size={18} color={colors.foreground} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
              <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{item.sub}</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutBtn,
          { backgroundColor: colors.errorLight, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleLogout}
      >
        <Feather name="log-out" size={18} color={colors.error} />
        <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  profileCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 6,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: { color: "#fff", fontSize: 28, fontFamily: "Inter_700Bold" },
  userName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  userEmail: { fontSize: 14, fontFamily: "Inter_400Regular" },
  userPhone: { fontSize: 14, fontFamily: "Inter_400Regular" },
  roleBadge: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 100,
    marginTop: 4,
  },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", gap: 10 },
  statItem: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    gap: 4,
  },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  menuCard: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: { flex: 1, gap: 2 },
  menuLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  menuSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
  },
  logoutText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
