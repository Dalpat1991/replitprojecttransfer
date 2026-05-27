import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Complaint } from "@/contexts/GrievanceContext";
import { StatusBadge } from "./StatusBadge";
import { categoryIcon } from "./CategoryIcon";

interface Props {
  complaint: Complaint;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function ComplaintCard({ complaint }: Props) {
  const colors = useColors();
  const router = useRouter();
  const icon = categoryIcon(complaint.category);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.95 : 1 },
      ]}
      onPress={() => router.push(`/complaint/${complaint.id}` as any)}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primaryLight }]}>
          <Feather name={icon as any} size={18} color={colors.primary} />
        </View>
        <View style={styles.meta}>
          <Text style={[styles.id, { color: colors.mutedForeground }]}>{complaint.id}</Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>
            {timeAgo(complaint.createdAt)}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
        {complaint.title}
      </Text>
      <Text style={[styles.category, { color: colors.mutedForeground }]}>
        {complaint.category}
      </Text>

      <View style={styles.bottomRow}>
        <StatusBadge status={complaint.status} size="sm" />
        {complaint.assignedOfficer ? (
          <View style={styles.officerRow}>
            <Feather name="user" size={12} color={colors.mutedForeground} />
            <Text style={[styles.officer, { color: colors.mutedForeground }]}>
              {complaint.assignedOfficer}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  meta: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  id: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 22,
  },
  category: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  officerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  officer: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
