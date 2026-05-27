import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";
import { ChatMessage } from "@/contexts/GrievanceContext";

function formatTime(iso: string) {
  const date = new Date(iso);
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatDateHeader(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
}

function groupByDate(messages: ChatMessage[]) {
  const groups: { date: string; messages: ChatMessage[] }[] = [];
  for (const msg of messages) {
    const day = new Date(msg.createdAt).toDateString();
    const last = groups[groups.length - 1];
    if (!last || last.date !== day) {
      groups.push({ date: day, messages: [msg] });
    } else {
      last.messages.push(msg);
    }
  }
  return groups;
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { complaints, getMessages, sendMessage } = useGrievance();

  const complaint = complaints.find((c) => c.id === id);
  const msgs = getMessages(id!);
  const grouped = groupByDate(msgs);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 100);
  }, [msgs.length]);

  async function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || !user) return;
    setSending(true);
    setText("");
    await sendMessage(id!, user.id, user.name, user.role, trimmed);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSending(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }

  const allMessages = grouped.flatMap((g) =>
    [{ type: "header" as const, date: g.date, id: `hdr_${g.date}` }].concat(
      g.messages.map((m) => ({ ...m, type: "message" as const }))
    )
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.topMeta}>
          <View style={[styles.topAvatar, { backgroundColor: colors.primaryLight }]}>
            <Feather name="message-circle" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.topTitle, { color: colors.foreground }]} numberOfLines={1}>
              {complaint?.id ?? id}
            </Text>
            <Text style={[styles.topSub, { color: colors.mutedForeground }]} numberOfLines={1}>
              {complaint?.title ?? "Chat"}
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={allMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.messageList,
          { paddingBottom: 16 },
        ]}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.primaryLight }]}>
              <Feather name="message-circle" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              {user?.role === "citizen"
                ? "Send a message to the assigned officer about this complaint."
                : "Send a message to the citizen regarding this complaint."}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <View style={styles.dateHeaderRow}>
                <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dateHeaderText, { color: colors.mutedForeground, backgroundColor: colors.background }]}>
                  {formatDateHeader(
                    (grouped.find((g) => g.date === (item as any).date)?.messages[0]?.createdAt) ?? new Date().toISOString()
                  )}
                </Text>
                <View style={[styles.dateLine, { backgroundColor: colors.border }]} />
              </View>
            );
          }

          const msg = item as ChatMessage & { type: "message" };
          const isMe = msg.senderId === user?.id;
          const isAdmin = msg.senderRole === "admin";

          return (
            <View
              style={[
                styles.bubbleRow,
                isMe ? styles.bubbleRowRight : styles.bubbleRowLeft,
              ]}
            >
              {!isMe && (
                <View
                  style={[
                    styles.avatarSmall,
                    { backgroundColor: isAdmin ? colors.warningLight : colors.primaryLight },
                  ]}
                >
                  <Feather
                    name={isAdmin ? "shield" : "user"}
                    size={12}
                    color={isAdmin ? colors.warning : colors.primary}
                  />
                </View>
              )}
              <View style={styles.bubbleContent}>
                {!isMe && (
                  <Text style={[styles.senderName, { color: colors.mutedForeground }]}>
                    {msg.senderName}
                    {isAdmin ? " · Officer" : ""}
                  </Text>
                )}
                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? [styles.bubbleMe, { backgroundColor: colors.primary }]
                      : [styles.bubbleThem, { backgroundColor: colors.card, borderColor: colors.border }],
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isMe ? "#fff" : colors.foreground },
                    ]}
                  >
                    {msg.text}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.bubbleTime,
                    { color: colors.mutedForeground, textAlign: isMe ? "right" : "left" },
                  ]}
                >
                  {formatTime(msg.createdAt)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 12 : 8),
          },
        ]}
      >
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: colors.muted, borderColor: colors.border },
          ]}
        >
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Type a message..."
            placeholderTextColor={colors.mutedForeground}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={handleSend}
          />
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            {
              backgroundColor: text.trim() ? colors.primary : colors.muted,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Feather name="send" size={18} color={text.trim() ? "#fff" : colors.mutedForeground} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topMeta: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  topAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  topSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  messageList: { paddingHorizontal: 16, paddingTop: 16, flexGrow: 1 },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  dateHeaderRow: { flexDirection: "row", alignItems: "center", marginVertical: 16, gap: 8 },
  dateLine: { flex: 1, height: 1 },
  dateHeaderText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    paddingHorizontal: 8,
  },
  bubbleRow: { flexDirection: "row", marginBottom: 12, alignItems: "flex-end", gap: 8 },
  bubbleRowLeft: { justifyContent: "flex-start" },
  bubbleRowRight: { justifyContent: "flex-end" },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginBottom: 20,
  },
  bubbleContent: { maxWidth: "75%", gap: 3 },
  senderName: { fontSize: 11, fontFamily: "Inter_500Medium", marginLeft: 4 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMe: { borderBottomRightRadius: 4 },
  bubbleThem: { borderWidth: 1, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  bubbleTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginHorizontal: 4 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inputWrap: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 120,
  },
  input: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 20 },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
