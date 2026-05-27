import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { ComplaintCategory, CATEGORIES } from "@/components/CategoryIcon";
import { categoryIcon } from "@/components/CategoryIcon";

const MAX_PHOTOS = 4;

export default function SubmitComplaint() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { submitComplaint } = useGrievance();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ComplaintCategory | "">("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successId, setSuccessId] = useState<string | null>(null);

  function resetForm() {
    setTitle("");
    setCategory("");
    setDescription("");
    setLocation("");
    setPhotos([]);
    setError("");
    setSuccessId(null);
  }

  async function pickFromGallery() {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert("Limit reached", `You can attach up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
      quality: 0.55,
      base64: true,
    });
    if (!result.canceled) {
      const uris = result.assets
        .filter((a) => a.base64)
        .map((a) => `data:image/jpeg;base64,${a.base64}`);
      setPhotos((prev) => [...prev, ...uris].slice(0, MAX_PHOTOS));
    }
  }

  async function pickFromCamera() {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert("Limit reached", `You can attach up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera access is required to take photos.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.55,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      setPhotos((prev) =>
        [...prev, `data:image/jpeg;base64,${result.assets[0].base64}`].slice(0, MAX_PHOTOS)
      );
    }
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (!title.trim() || !category || !description.trim() || !location.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const complaint = await submitComplaint({
        userId: user!.id,
        userName: user!.name,
        category: category as ComplaintCategory,
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        photos: photos.length > 0 ? photos : undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccessId(complaint.id);
    } catch {
      setError("Failed to submit. Please try again.");
    }
    setLoading(false);
  }

  if (successId) {
    return (
      <View style={[styles.flex, styles.successContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.successIcon, { backgroundColor: colors.successLight }]}>
          <Feather name="check-circle" size={40} color={colors.success} />
        </View>
        <Text style={[styles.successTitle, { color: colors.foreground }]}>Complaint Submitted!</Text>
        <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
          Your grievance <Text style={{ fontFamily: "Inter_600SemiBold" }}>{successId}</Text> has been registered. You can track its status anytime.
        </Text>

        <View style={styles.successActions}>
          <Pressable
            style={({ pressed }) => [
              styles.viewBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={() => router.push(`/complaint/${successId}` as any)}
          >
            <Feather name="eye" size={18} color="#fff" />
            <Text style={styles.viewBtnText}>View Complaint</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.anotherBtn,
              { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={resetForm}
          >
            <Feather name="plus-circle" size={18} color={colors.primary} />
            <Text style={[styles.anotherBtnText, { color: colors.primary }]}>Submit Another</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20), paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>File a Complaint</Text>
      <Text style={[styles.pageSubtitle, { color: colors.mutedForeground }]}>
        Describe your issue clearly for faster resolution
      </Text>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.errorLight }]}>
          <Feather name="alert-circle" size={14} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>Category</Text>
        <View style={styles.categoryGrid}>
          {CATEGORIES.map((cat) => {
            const selected = category === cat;
            return (
              <Pressable
                key={cat}
                style={({ pressed }) => [
                  styles.categoryItem,
                  {
                    backgroundColor: selected ? colors.primaryLight : colors.card,
                    borderColor: selected ? colors.primary : colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
                onPress={() => setCategory(cat)}
              >
                <Feather
                  name={categoryIcon(cat) as any}
                  size={18}
                  color={selected ? colors.primary : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.categoryText,
                    { color: selected ? colors.primary : colors.foreground },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>Complaint Title</Text>
        <View style={[styles.inputWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Brief title of your complaint"
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>Description</Text>
        <View style={[styles.inputWrap, styles.textAreaWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
          <TextInput
            style={[styles.input, styles.textArea, { color: colors.foreground }]}
            placeholder="Describe the issue in detail..."
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />
        </View>
        <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{description.length}/500</Text>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>Location</Text>
        <View style={[styles.inputWrap, { borderColor: colors.input, backgroundColor: colors.muted }]}>
          <Feather name="map-pin" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Street, area, ward, city"
            placeholderTextColor={colors.mutedForeground}
            value={location}
            onChangeText={setLocation}
          />
        </View>
      </View>

      <View style={styles.field}>
        <View style={styles.photoHeader}>
          <Text style={[styles.label, { color: colors.foreground }]}>
            Evidence Photos
          </Text>
          <Text style={[styles.photoCount, { color: colors.mutedForeground }]}>
            {photos.length}/{MAX_PHOTOS}
          </Text>
        </View>

        {photos.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photoRow}
          >
            {photos.map((uri, idx) => (
              <View key={idx} style={styles.photoThumbWrap}>
                <Image source={{ uri }} style={styles.photoThumb} resizeMode="cover" />
                <Pressable
                  style={[styles.removeBtn, { backgroundColor: colors.error }]}
                  onPress={() => removePhoto(idx)}
                  hitSlop={8}
                >
                  <Feather name="x" size={10} color="#fff" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}

        <View style={styles.photoActions}>
          {Platform.OS !== "web" && (
            <Pressable
              style={({ pressed }) => [
                styles.photoBtn,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed || photos.length >= MAX_PHOTOS ? 0.6 : 1,
                },
              ]}
              onPress={pickFromCamera}
              disabled={photos.length >= MAX_PHOTOS}
            >
              <Feather name="camera" size={18} color={colors.primary} />
              <Text style={[styles.photoBtnText, { color: colors.primary }]}>Camera</Text>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [
              styles.photoBtn,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed || photos.length >= MAX_PHOTOS ? 0.6 : 1,
                flex: Platform.OS === "web" ? 1 : undefined,
              },
            ]}
            onPress={pickFromGallery}
            disabled={photos.length >= MAX_PHOTOS}
          >
            <Feather name="image" size={18} color={colors.primary} />
            <Text style={[styles.photoBtnText, { color: colors.primary }]}>Gallery</Text>
          </Pressable>
        </View>

        <Text style={[styles.photoHint, { color: colors.mutedForeground }]}>
          Attach photos as evidence to help resolve your complaint faster
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.submitBtn,
          { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Feather name="send" size={18} color="#fff" />
            <Text style={styles.submitBtnText}>Submit Complaint</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  pageSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  field: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  categoryText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  textAreaWrap: { alignItems: "flex-start", paddingTop: 14 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 100, lineHeight: 22 },
  charCount: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right" },
  photoHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  photoCount: { fontSize: 12, fontFamily: "Inter_500Medium" },
  photoRow: { gap: 10, paddingVertical: 4 },
  photoThumbWrap: { width: 90, height: 90, position: "relative" },
  photoThumb: { width: 90, height: 90, borderRadius: 12 },
  removeBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  photoActions: { flexDirection: "row", gap: 10 },
  photoBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 12,
  },
  photoBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  photoHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 8,
  },
  submitBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  successContainer: { alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 40 },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  successSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  successActions: { width: "100%", gap: 12, marginTop: 8 },
  viewBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 15,
  },
  viewBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  anotherBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 15,
    borderWidth: 1.5,
  },
  anotherBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
