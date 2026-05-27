import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";
import { EmptyState } from "@/components/EmptyState";
import { Notification } from "@/contexts/GrievanceContext";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(diff / 86400000);
  return `${days}d ago`;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllRead } = useGrievance();

  const mine = notifications.filter((n) => n.userId === user?.id);
  const unread = mine.filter((n) => !n.read).length;

  async function handlePress(notif: Notification) {
    await markNotificationRead(notif.id);
    if (notif.complaintId) {
      router.push(`/complaint/${notif.complaintId}` as any);
    }
  }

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
        <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
        {unread > 0 ? (
          <Pressable onPress={() => markAllRead(user!.id)}>
            <Text style={[styles.markAll, { color: colors.primary }]}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={mine}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState icon="bell-off" title="No notifications" subtitle="You'll be notified when your complaints are updated." />
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [
              styles.notifItem,
              {
                backgroundColor: item.read ? colors.card : colors.primaryLight,
                borderColor: item.read ? colors.border : colors.primary + "33",
                opacity: pressed ? 0.9 : 1,
              },
            ]}
            onPress={() => handlePress(item)}
          >
            <View
              style={[
                styles.notifIcon,
                { backgroundColor: item.read ? colors.muted : colors.primaryLight },
              ]}
            >
              <Feather
                name="bell"
                size={16}
                color={item.read ? colors.mutedForeground : colors.primary}
              />
            </View>
            <View style={styles.notifContent}>
              <View style={styles.notifTop}>
                <Text
                  style={[
                    styles.notifTitle,
                    { color: colors.foreground },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                {!item.read && (
                  <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                )}
              </View>
              <Text style={[styles.notifBody, { color: colors.mutedForeground }]} numberOfLines={2}>
                {item.body}
              </Text>
              <Text style={[styles.notifTime, { color: colors.mutedForeground }]}>
                {timeAgo(item.createdAt)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  markAll: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  notifItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  notifIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  notifContent: { flex: 1, gap: 4 },
  notifTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  notifTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  notifBody: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  notifTime: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
