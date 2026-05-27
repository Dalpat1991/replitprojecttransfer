import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";
import { useGrievance } from "@/contexts/GrievanceContext";
import { StatusBadge } from "@/components/StatusBadge";
import { ComplaintStatus } from "@/contexts/GrievanceContext";
import { categoryIcon } from "@/components/CategoryIcon";

const NEXT_STATUSES: Record<ComplaintStatus, ComplaintStatus[]> = {
  "Submitted": ["Under Review"],
  "Under Review": ["Assigned", "In Progress"],
  "Assigned": ["In Progress"],
  "In Progress": ["Resolved"],
  "Resolved": ["Closed"],
  "Closed": [],
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ComplaintDetail() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { complaints, updateStatus, getMessages } = useGrievance();

  const complaint = complaints.find((c) => c.id === id);

  const [officer, setOfficer] = useState(complaint?.assignedOfficer || "");
  const [note, setNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [showUpdatePanel, setShowUpdatePanel] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus | null>(null);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);

  if (!complaint) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }]}>
        <Text style={[styles.notFound, { color: colors.mutedForeground }]}>Complaint not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={[styles.back, { color: colors.primary }]}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const isAdmin = user?.role === "admin";
  const canFeedback = !isAdmin && complaint.status === "Resolved" && !complaint.feedback;
  const nextStatuses = NEXT_STATUSES[complaint.status] || [];

  async function handleUpdate() {
    if (!selectedStatus) return;
    setUpdating(true);
    await updateStatus(complaint!.id, selectedStatus, note || `Status updated to ${selectedStatus}`, officer || undefined);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setUpdating(false);
    setShowUpdatePanel(false);
    setNote("");
    setSelectedStatus(null);
  }

  const icon = categoryIcon(complaint.category);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 16),
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.foreground }]} numberOfLines={1}>
          {complaint.id}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardTop}>
            <View style={[styles.categoryIcon, { backgroundColor: colors.primaryLight }]}>
              <Feather name={icon as any} size={24} color={colors.primary} />
            </View>
            <View style={styles.cardTopText}>
              <Text style={[styles.category, { color: colors.mutedForeground }]}>{complaint.category}</Text>
              <Text style={[styles.title, { color: colors.foreground }]}>{complaint.title}</Text>
            </View>
          </View>
          <StatusBadge status={complaint.status} />
          <Text style={[styles.description, { color: colors.foreground }]}>{complaint.description}</Text>

          {complaint.photos && complaint.photos.length > 0 && (
            <View style={styles.photosSection}>
              <View style={styles.photosHeader}>
                <Feather name="image" size={14} color={colors.mutedForeground} />
                <Text style={[styles.photosLabel, { color: colors.mutedForeground }]}>
                  {complaint.photos.length} photo{complaint.photos.length > 1 ? "s" : ""} attached
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photosRow}
              >
                {complaint.photos.map((uri, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => setLightboxUri(uri)}
                    style={({ pressed }) => [styles.photoThumbWrap, { opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Image source={{ uri }} style={styles.photoThumb} resizeMode="cover" />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <Modal
          visible={lightboxUri !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLightboxUri(null)}
        >
          <Pressable
            style={styles.lightboxOverlay}
            onPress={() => setLightboxUri(null)}
          >
            {lightboxUri && (
              <Image
                source={{ uri: lightboxUri }}
                style={styles.lightboxImage}
                resizeMode="contain"
              />
            )}
            <Pressable
              style={[styles.lightboxClose, { backgroundColor: colors.card }]}
              onPress={() => setLightboxUri(null)}
            >
              <Feather name="x" size={20} color={colors.foreground} />
            </Pressable>
          </Pressable>
        </Modal>

        <View style={[styles.metaCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            { icon: "map-pin", label: "Location", value: complaint.location },
            { icon: "user", label: "Citizen", value: complaint.userName },
            { icon: "calendar", label: "Submitted", value: formatDate(complaint.createdAt) },
            ...(complaint.assignedOfficer ? [{ icon: "user-check", label: "Assigned Officer", value: complaint.assignedOfficer }] : []),
            { icon: "refresh-cw", label: "Last Updated", value: formatDate(complaint.updatedAt) },
          ].map((row, idx, arr) => (
            <View
              key={row.label}
              style={[
                styles.metaRow,
                idx < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <View style={[styles.metaIcon, { backgroundColor: colors.muted }]}>
                <Feather name={row.icon as any} size={14} color={colors.mutedForeground} />
              </View>
              <View style={styles.metaText}>
                <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
                <Text style={[styles.metaValue, { color: colors.foreground }]}>{row.value}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.timelineSection}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Status Timeline</Text>
          {complaint.timeline.map((entry, idx) => (
            <View key={idx} style={styles.timelineItem}>
              <View style={styles.timelineLine}>
                <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
                {idx < complaint.timeline.length - 1 && (
                  <View style={[styles.timelineBar, { backgroundColor: colors.border }]} />
                )}
              </View>
              <View style={styles.timelineContent}>
                <StatusBadge status={entry.status} size="sm" />
                <Text style={[styles.timelineNote, { color: colors.foreground }]}>{entry.note}</Text>
                <Text style={[styles.timelineDate, { color: colors.mutedForeground }]}>
                  {formatDate(entry.time)}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {complaint.feedback ? (
          <View style={[styles.feedbackCard, { backgroundColor: colors.successLight, borderColor: colors.success + "44" }]}>
            <View style={styles.feedbackHeader}>
              <Feather name="star" size={16} color={colors.success} />
              <Text style={[styles.feedbackTitle, { color: colors.success }]}>Citizen Feedback</Text>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Feather
                    key={star}
                    name="star"
                    size={14}
                    color={star <= complaint.feedback!.rating ? colors.warning : colors.border}
                  />
                ))}
              </View>
            </View>
            <Text style={[styles.feedbackText, { color: colors.foreground }]}>{complaint.feedback.text}</Text>
          </View>
        ) : null}

        {isAdmin && nextStatuses.length > 0 && (
          <View>
            {!showUpdatePanel ? (
              <Pressable
                style={({ pressed }) => [
                  styles.updateBtn,
                  { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={() => setShowUpdatePanel(true)}
              >
                <Feather name="edit-3" size={18} color="#fff" />
                <Text style={styles.updateBtnText}>Update Status</Text>
              </Pressable>
            ) : (
              <View style={[styles.updatePanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.updatePanelTitle, { color: colors.foreground }]}>Update Complaint Status</Text>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>New Status</Text>
                  <View style={styles.statusOptions}>
                    {nextStatuses.map((s) => (
                      <Pressable
                        key={s}
                        style={[
                          styles.statusOption,
                          {
                            backgroundColor: selectedStatus === s ? colors.primary : colors.muted,
                            borderColor: selectedStatus === s ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => setSelectedStatus(s)}
                      >
                        <Text style={[styles.statusOptionText, { color: selectedStatus === s ? "#fff" : colors.foreground }]}>
                          {s}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Assigned Officer</Text>
                  <View style={[styles.inputWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
                    <Feather name="user" size={14} color={colors.mutedForeground} />
                    <TextInput
                      style={[styles.input, { color: colors.foreground }]}
                      placeholder="Officer name (optional)"
                      placeholderTextColor={colors.mutedForeground}
                      value={officer}
                      onChangeText={setOfficer}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Note</Text>
                  <View style={[styles.inputWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
                    <TextInput
                      style={[styles.input, { color: colors.foreground }]}
                      placeholder="Update note..."
                      placeholderTextColor={colors.mutedForeground}
                      value={note}
                      onChangeText={setNote}
                    />
                  </View>
                </View>

                <View style={styles.panelActions}>
                  <Pressable
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                    onPress={() => setShowUpdatePanel(false)}
                  >
                    <Text style={[styles.cancelBtnText, { color: colors.foreground }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.confirmBtn,
                      { backgroundColor: selectedStatus ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
                    ]}
                    onPress={handleUpdate}
                    disabled={!selectedStatus || updating}
                  >
                    {updating ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={[styles.confirmBtnText, { color: selectedStatus ? "#fff" : colors.mutedForeground }]}>
                        Confirm
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.chatBtn,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push(`/chat/${complaint.id}` as any)}
        >
          <Feather name="message-circle" size={18} color={colors.primary} />
          <Text style={[styles.chatBtnText, { color: colors.primary }]}>Open Chat</Text>
          {getMessages(complaint.id).length > 0 && (
            <View style={[styles.msgCount, { backgroundColor: colors.primary }]}>
              <Text style={styles.msgCountText}>{getMessages(complaint.id).length}</Text>
            </View>
          )}
        </Pressable>

        {canFeedback && (
          <Pressable
            style={({ pressed }) => [
              styles.feedbackBtn,
              { backgroundColor: colors.successLight, borderColor: colors.success + "66", opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={() => router.push(`/feedback/${complaint.id}` as any)}
          >
            <Feather name="star" size={18} color={colors.success} />
            <Text style={[styles.feedbackBtnText, { color: colors.success }]}>Rate & Provide Feedback</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_600SemiBold", marginHorizontal: 8 },
  content: { padding: 20, gap: 16 },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  cardTop: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  categoryIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTopText: { flex: 1, gap: 4 },
  category: { fontSize: 12, fontFamily: "Inter_500Medium" },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", lineHeight: 24 },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  metaCard: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  metaIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  metaText: { flex: 1, gap: 2 },
  metaLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  metaValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  timelineSection: { gap: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  timelineItem: { flexDirection: "row", gap: 12 },
  timelineLine: { alignItems: "center", width: 20 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  timelineBar: { width: 2, flex: 1, marginTop: 4, minHeight: 20 },
  timelineContent: { flex: 1, gap: 6, paddingBottom: 16 },
  timelineNote: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  timelineDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  feedbackCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  feedbackHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  feedbackTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  stars: { flexDirection: "row", gap: 2 },
  feedbackText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  updateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 16,
  },
  updateBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  updatePanel: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  updatePanelTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  field: { gap: 8 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statusOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  statusOptionText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  panelActions: { flexDirection: "row", gap: 10 },
  cancelBtn: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: "center" },
  cancelBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmBtn: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  confirmBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  feedbackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 16,
  },
  feedbackBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  chatBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 16,
  },
  chatBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "center" },
  msgCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  msgCountText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
  notFound: { fontSize: 16, fontFamily: "Inter_400Regular", marginBottom: 12 },
  back: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  photosSection: { gap: 10, marginTop: 4 },
  photosHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  photosLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  photosRow: { gap: 10 },
  photoThumbWrap: { borderRadius: 12, overflow: "hidden" },
  photoThumb: { width: 100, height: 100, borderRadius: 12 },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxImage: { width: "100%", height: "80%" },
  lightboxClose: {
    position: "absolute",
    top: 56,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
