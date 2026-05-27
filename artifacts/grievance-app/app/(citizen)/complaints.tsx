import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";
import { ComplaintCard } from "@/components/ComplaintCard";
import { EmptyState } from "@/components/EmptyState";
import { ComplaintStatus } from "@/contexts/GrievanceContext";

const FILTERS: (ComplaintStatus | "All")[] = ["All", "Submitted", "Under Review", "In Progress", "Resolved", "Closed"];

export default function MyComplaints() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { complaints, isLoading, refresh } = useGrievance();
  const [filter, setFilter] = useState<ComplaintStatus | "All">("All");

  const mine = complaints.filter((c) => c.userId === user?.id);
  const filtered = filter === "All" ? mine : mine.filter((c) => c.status === filter);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20),
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>My Complaints</Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>
          {mine.length} total
        </Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!filtered.length || true}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={styles.filterRow}>
            <FlatList
              data={FILTERS}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item}
              contentContainerStyle={styles.filterContent}
              renderItem={({ item }) => {
                const active = filter === item;
                return (
                  <Pressable
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setFilter(item as any)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: active ? "#fff" : colors.mutedForeground },
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="file-text"
            title={filter === "All" ? "No complaints yet" : `No ${filter} complaints`}
            subtitle={filter === "All" ? "Submit your first grievance from the Submit tab." : ""}
          />
        }
        renderItem={({ item }) => <ComplaintCard complaint={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  count: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  list: { paddingHorizontal: 20, paddingTop: 16 },
  filterRow: { marginBottom: 16 },
  filterContent: { gap: 8, paddingRight: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 100,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
