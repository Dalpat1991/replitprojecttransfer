import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useGrievance } from "@/contexts/GrievanceContext";

export default function FeedbackScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { complaints, submitFeedback } = useGrievance();
  const complaint = complaints.find((c) => c.id === id);

  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit() {
    if (rating === 0) return;
    setLoading(true);
    await submitFeedback(id!, rating, feedback.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
    setLoading(false);
    setTimeout(() => router.back(), 1500);
  }

  if (submitted) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: colors.background }]}>
        <View style={[styles.successIcon, { backgroundColor: colors.successLight }]}>
          <Feather name="check-circle" size={40} color={colors.success} />
        </View>
        <Text style={[styles.successTitle, { color: colors.foreground }]}>Thank you!</Text>
        <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
          Your feedback has been recorded.
        </Text>
      </View>
    );
  }

  const ratingLabels = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];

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
        <Text style={[styles.topTitle, { color: colors.foreground }]}>Rate Service</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {complaint ? (
          <View style={[styles.complaintRef, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.refId, { color: colors.mutedForeground }]}>{complaint.id}</Text>
            <Text style={[styles.refTitle, { color: colors.foreground }]} numberOfLines={2}>
              {complaint.title}
            </Text>
          </View>
        ) : null}

        <View style={styles.ratingSection}>
          <Text style={[styles.ratingQuestion, { color: colors.foreground }]}>
            How satisfied are you with the resolution?
          </Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable
                key={star}
                onPress={() => {
                  setRating(star);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={({ pressed }) => [styles.starBtn, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Feather
                  name="star"
                  size={42}
                  color={star <= rating ? colors.warning : colors.border}
                />
              </Pressable>
            ))}
          </View>
          {rating > 0 && (
            <Text style={[styles.ratingLabel, { color: colors.warning }]}>
              {ratingLabels[rating]}
            </Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Comments (optional)</Text>
          <View style={[styles.textAreaWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
            <TextInput
              style={[styles.textArea, { color: colors.foreground }]}
              placeholder="Share your experience..."
              placeholderTextColor={colors.mutedForeground}
              value={feedback}
              onChangeText={setFeedback}
              multiline
              textAlignVertical="top"
              maxLength={300}
            />
          </View>
          <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{feedback.length}/300</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: rating > 0 ? colors.primary : colors.muted,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          onPress={handleSubmit}
          disabled={rating === 0 || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={[styles.submitBtnText, { color: rating > 0 ? "#fff" : colors.mutedForeground }]}>
              Submit Feedback
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 40 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, textAlign: "center", fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { padding: 20, gap: 24 },
  complaintRef: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 4 },
  refId: { fontSize: 12, fontFamily: "Inter_500Medium" },
  refTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  ratingSection: { alignItems: "center", gap: 16 },
  ratingQuestion: { fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 24 },
  starsRow: { flexDirection: "row", gap: 8 },
  starBtn: { padding: 4 },
  ratingLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  field: { gap: 8 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  textAreaWrap: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  textArea: { fontSize: 15, fontFamily: "Inter_400Regular", minHeight: 100, lineHeight: 22 },
  charCount: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right" },
  submitBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  successIcon: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  successSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
