import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { ComplaintStatus } from "@/contexts/GrievanceContext";

interface Props {
  status: ComplaintStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: Props) {
  const colors = useColors();

  const config: Record<ComplaintStatus, { bg: string; text: string }> = {
    "Submitted": { bg: colors.statusSubmittedBg, text: colors.statusSubmitted },
    "Under Review": { bg: colors.statusUnderReviewBg, text: colors.statusUnderReview },
    "Assigned": { bg: colors.statusAssignedBg, text: colors.statusAssigned },
    "In Progress": { bg: colors.statusInProgressBg, text: colors.statusInProgress },
    "Resolved": { bg: colors.statusResolvedBg, text: colors.statusResolved },
    "Closed": { bg: colors.statusClosedBg, text: colors.statusClosed },
  };

  const { bg, text } = config[status] || { bg: colors.muted, text: colors.mutedForeground };

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: text }]} />
      <Text style={[styles.text, { color: text, fontSize: size === "sm" ? 11 : 12 }]}>
        {status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    gap: 5,
    alignSelf: "flex-start",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: "Inter_600SemiBold",
  },
});
