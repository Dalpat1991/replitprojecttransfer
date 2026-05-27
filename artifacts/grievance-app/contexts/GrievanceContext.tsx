import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ComplaintStatus =
  | "Submitted"
  | "Under Review"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

export type ComplaintCategory =
  | "Water Supply"
  | "Electricity"
  | "Roads"
  | "Sanitation"
  | "Corruption"
  | "Public Safety"
  | "Education"
  | "Healthcare";

export interface Complaint {
  id: string;
  userId: string;
  userName: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  location: string;
  photos?: string[];
  status: ComplaintStatus;
  assignedOfficer: string;
  createdAt: string;
  updatedAt: string;
  timeline: { status: ComplaintStatus; time: string; note: string }[];
  feedback?: { rating: number; text: string };
}

export interface ChatMessage {
  id: string;
  complaintId: string;
  senderId: string;
  senderName: string;
  senderRole: "citizen" | "admin";
  text: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  complaintId?: string;
}

interface GrievanceContextValue {
  complaints: Complaint[];
  notifications: Notification[];
  messages: ChatMessage[];
  isLoading: boolean;
  submitComplaint: (data: Omit<Complaint, "id" | "status" | "assignedOfficer" | "createdAt" | "updatedAt" | "timeline">) => Promise<Complaint>;
  updateStatus: (id: string, status: ComplaintStatus, note: string, officer?: string) => Promise<void>;
  submitFeedback: (id: string, rating: number, text: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllRead: (userId: string) => Promise<void>;
  sendMessage: (complaintId: string, senderId: string, senderName: string, senderRole: "citizen" | "admin", text: string) => Promise<void>;
  getMessages: (complaintId: string) => ChatMessage[];
  refresh: () => Promise<void>;
}

const GrievanceContext = createContext<GrievanceContextValue | null>(null);

const COMPLAINTS_KEY = "pgms_complaints";
const NOTIFICATIONS_KEY = "pgms_notifications";
const MESSAGES_KEY = "pgms_messages";

const SEED_COMPLAINTS: Complaint[] = [
  {
    id: "CMP1001",
    userId: "user_001",
    userName: "Priya Sharma",
    category: "Water Supply",
    title: "No water supply for 3 days",
    description: "There has been no water supply in our area for the past 3 days. Pipeline seems to be broken near the main junction.",
    location: "Sector 12, MG Road",
    status: "In Progress",
    assignedOfficer: "Officer Mehta",
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    timeline: [
      { status: "Submitted", time: new Date(Date.now() - 5 * 86400000).toISOString(), note: "Complaint received" },
      { status: "Under Review", time: new Date(Date.now() - 4 * 86400000).toISOString(), note: "Under review by water department" },
      { status: "Assigned", time: new Date(Date.now() - 3 * 86400000).toISOString(), note: "Assigned to Officer Mehta" },
      { status: "In Progress", time: new Date(Date.now() - 2 * 86400000).toISOString(), note: "Repair team deployed" },
    ],
  },
  {
    id: "CMP1002",
    userId: "user_001",
    userName: "Priya Sharma",
    category: "Roads",
    title: "Large potholes on NH48",
    description: "Several large potholes near the market area on NH48 are causing accidents and traffic congestion.",
    location: "NH48, Market Area",
    status: "Resolved",
    assignedOfficer: "Officer Singh",
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    timeline: [
      { status: "Submitted", time: new Date(Date.now() - 15 * 86400000).toISOString(), note: "Complaint received" },
      { status: "Under Review", time: new Date(Date.now() - 14 * 86400000).toISOString(), note: "Under review by PWD" },
      { status: "In Progress", time: new Date(Date.now() - 12 * 86400000).toISOString(), note: "Road repair crew dispatched" },
      { status: "Resolved", time: new Date(Date.now() - 8 * 86400000).toISOString(), note: "Potholes filled and road repaired" },
    ],
    feedback: { rating: 4, text: "Issue was resolved but took too long." },
  },
  {
    id: "CMP1003",
    userId: "user_002",
    userName: "Arjun Patel",
    category: "Electricity",
    title: "Street lights not working",
    description: "Street lights in Block C have not been working for 2 weeks, causing safety concerns.",
    location: "Block C, Residential Colony",
    status: "Submitted",
    assignedOfficer: "",
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    timeline: [
      { status: "Submitted", time: new Date(Date.now() - 1 * 86400000).toISOString(), note: "Complaint received" },
    ],
  },
  {
    id: "CMP1004",
    userId: "user_002",
    userName: "Arjun Patel",
    category: "Sanitation",
    title: "Overflowing drain near school",
    description: "The municipal drain near St. Mary's School is overflowing and creating a health hazard.",
    location: "Near St. Mary's School, Ward 5",
    status: "Under Review",
    assignedOfficer: "",
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    timeline: [
      { status: "Submitted", time: new Date(Date.now() - 3 * 86400000).toISOString(), note: "Complaint received" },
      { status: "Under Review", time: new Date(Date.now() - 2 * 86400000).toISOString(), note: "Sanitation dept notified" },
    ],
  },
];

const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: "notif_001",
    userId: "user_001",
    title: "Complaint In Progress",
    body: "Your complaint CMP1001 (Water Supply) is now being actively worked on.",
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    read: false,
    complaintId: "CMP1001",
  },
  {
    id: "notif_002",
    userId: "user_001",
    title: "Complaint Resolved",
    body: "Your complaint CMP1002 (Roads) has been resolved. Please provide feedback.",
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    read: true,
    complaintId: "CMP1002",
  },
];

async function loadComplaints(): Promise<Complaint[]> {
  const raw = await AsyncStorage.getItem(COMPLAINTS_KEY);
  if (!raw) {
    await AsyncStorage.setItem(COMPLAINTS_KEY, JSON.stringify(SEED_COMPLAINTS));
    return SEED_COMPLAINTS;
  }
  return JSON.parse(raw);
}

const SEED_MESSAGES: ChatMessage[] = [
  {
    id: "msg_001",
    complaintId: "CMP1001",
    senderId: "admin_001",
    senderName: "Raj Kumar",
    senderRole: "admin",
    text: "Namaste! We have received your complaint about the water supply issue in Sector 12. Our team has been deployed.",
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: "msg_002",
    complaintId: "CMP1001",
    senderId: "user_001",
    senderName: "Priya Sharma",
    senderRole: "citizen",
    text: "Thank you. When will the repair be completed? We have been without water for 3 days now.",
    createdAt: new Date(Date.now() - 2 * 86400000 + 3600000).toISOString(),
  },
  {
    id: "msg_003",
    complaintId: "CMP1001",
    senderId: "admin_001",
    senderName: "Raj Kumar",
    senderRole: "admin",
    text: "We expect the repair to be completed by tomorrow evening. Officer Mehta is on-site right now. We apologize for the inconvenience.",
    createdAt: new Date(Date.now() - 2 * 86400000 + 7200000).toISOString(),
  },
  {
    id: "msg_004",
    complaintId: "CMP1001",
    senderId: "user_001",
    senderName: "Priya Sharma",
    senderRole: "citizen",
    text: "Okay, thank you for the update. Please resolve it as soon as possible.",
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
];

async function loadNotifications(): Promise<Notification[]> {
  const raw = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
  if (!raw) {
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(SEED_NOTIFICATIONS));
    return SEED_NOTIFICATIONS;
  }
  return JSON.parse(raw);
}

async function loadMessages(): Promise<ChatMessage[]> {
  const raw = await AsyncStorage.getItem(MESSAGES_KEY);
  if (!raw) {
    await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(SEED_MESSAGES));
    return SEED_MESSAGES;
  }
  return JSON.parse(raw);
}

export function GrievanceProvider({ children }: { children: React.ReactNode }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [c, n, m] = await Promise.all([loadComplaints(), loadNotifications(), loadMessages()]);
    setComplaints(c);
    setNotifications(n);
    setMessages(m);
    setIsLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function submitComplaint(
    data: Omit<Complaint, "id" | "status" | "assignedOfficer" | "createdAt" | "updatedAt" | "timeline">
  ): Promise<Complaint> {
    const now = new Date().toISOString();
    const id = `CMP${1000 + complaints.length + 1}`;
    const newComplaint: Complaint = {
      ...data,
      id,
      status: "Submitted",
      assignedOfficer: "",
      createdAt: now,
      updatedAt: now,
      timeline: [{ status: "Submitted", time: now, note: "Complaint received and registered" }],
    };
    const updated = [newComplaint, ...complaints];
    await AsyncStorage.setItem(COMPLAINTS_KEY, JSON.stringify(updated));
    setComplaints(updated);

    const notif: Notification = {
      id: `notif_${Date.now()}`,
      userId: data.userId,
      title: "Complaint Submitted",
      body: `Your complaint "${data.title}" has been registered as ${id}.`,
      createdAt: now,
      read: false,
      complaintId: id,
    };
    const updatedNotifs = [notif, ...notifications];
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updatedNotifs));
    setNotifications(updatedNotifs);

    return newComplaint;
  }

  async function updateStatus(id: string, status: ComplaintStatus, note: string, officer?: string) {
    const now = new Date().toISOString();
    const updated = complaints.map((c) => {
      if (c.id !== id) return c;
      const updatedComplaint: Complaint = {
        ...c,
        status,
        updatedAt: now,
        assignedOfficer: officer ?? c.assignedOfficer,
        timeline: [...c.timeline, { status, time: now, note }],
      };
      return updatedComplaint;
    });
    await AsyncStorage.setItem(COMPLAINTS_KEY, JSON.stringify(updated));
    setComplaints(updated);

    const complaint = updated.find((c) => c.id === id);
    if (complaint) {
      const notif: Notification = {
        id: `notif_${Date.now()}`,
        userId: complaint.userId,
        title: `Complaint ${status}`,
        body: `Your complaint ${id} status updated to: ${status}.`,
        createdAt: now,
        read: false,
        complaintId: id,
      };
      const updatedNotifs = [notif, ...notifications];
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updatedNotifs));
      setNotifications(updatedNotifs);
    }
  }

  async function submitFeedback(id: string, rating: number, text: string) {
    const updated = complaints.map((c) =>
      c.id === id ? { ...c, feedback: { rating, text }, status: "Closed" as ComplaintStatus } : c
    );
    await AsyncStorage.setItem(COMPLAINTS_KEY, JSON.stringify(updated));
    setComplaints(updated);
  }

  async function markNotificationRead(id: string) {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    setNotifications(updated);
  }

  async function markAllRead(userId: string) {
    const updated = notifications.map((n) =>
      n.userId === userId ? { ...n, read: true } : n
    );
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    setNotifications(updated);
  }

  async function sendMessage(
    complaintId: string,
    senderId: string,
    senderName: string,
    senderRole: "citizen" | "admin",
    text: string
  ) {
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      complaintId,
      senderId,
      senderName,
      senderRole,
      text,
      createdAt: new Date().toISOString(),
    };
    const updated = [...messages, msg];
    await AsyncStorage.setItem(MESSAGES_KEY, JSON.stringify(updated));
    setMessages(updated);
  }

  function getMessages(complaintId: string): ChatMessage[] {
    return messages.filter((m) => m.complaintId === complaintId);
  }

  return (
    <GrievanceContext.Provider value={{ complaints, notifications, messages, isLoading, submitComplaint, updateStatus, submitFeedback, markNotificationRead, markAllRead, sendMessage, getMessages, refresh }}>
      {children}
    </GrievanceContext.Provider>
  );
}

export function useGrievance() {
  const ctx = useContext(GrievanceContext);
  if (!ctx) throw new Error("useGrievance must be used within GrievanceProvider");
  return ctx;
}
