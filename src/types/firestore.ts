import { Timestamp } from "firebase/firestore";

export type VideoStatus = "pending" | "approved" | "rejected";
export type PaymentStatus = "success" | "pending" | "failed" | "refunded";
export type ExpertSpecialization = "Physiotherapist" | "Nutritionist" | "Trainer" | "Yoga";
export type AccountStatus = "active" | "blocked";

export interface UserDocument {
  uid: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: string;
  paymentCompleted?: boolean;
  onboardingCompleted?: boolean;
  bloodGroup?: string;
  dob?: string;
  fcmToken?: string;
  createdAt?: string;
  accountStatus?: AccountStatus;
}

export interface UserProfileDocument {
  uid?: string;
  age?: number;
  bmi?: number;
  completed?: boolean;
  createdAt?: string;
  currentStep?: number;
  gender?: string;
  hasDisease?: boolean;
  height?: number;
  selectedActivity?: string;
  selectedDisease?: string;
  selectedGoal?: string;
  selectedLifestyle?: string;
  selectedPlan?: string;
  selectedTime?: number;
  selectedWorkout?: string;
  totalSteps?: number;
  updatedAt?: string;
  weight?: number;
}

export interface MergedUser {
  uid: string;
  displayName: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  paymentCompleted: boolean;
  onboardingCompleted: boolean;
  accountStatus: AccountStatus;
  bloodGroup?: string;
  dob?: string;
  createdAt?: string;
  age?: number;
  bmi?: number;
  gender?: string;
  height?: number;
  weight?: number;
  selectedActivity?: string;
  selectedDisease?: string;
  selectedGoal?: string;
  selectedLifestyle?: string;
  selectedPlan?: string;
  selectedWorkout?: string;
  totalSteps?: number;
  hasDisease?: boolean;
}

export interface VideoDocument {
  id?: string;
  title: string;
  category: string;
  coachId: string; // Mandatory: The UID of the expert submitting the content
  uploadedBy?: string; // Optional for backward compatibility
  youtubeVideoId: string;
  duration?: number;
  status: VideoStatus;
  rejectionReason?: string;
  submittedAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
}

export interface PaymentDocument {
  id?: string;
  userId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: string;
  transactionRef: string;
  createdAt: Timestamp;
}

export interface MergedPayment extends PaymentDocument {
  userName?: string;
  userPhone?: string;
  isBlocked?: boolean;
}

export interface ExpertDocument {
  id?: string;
  name: string;
  specialization: string;
  phone?: string;
  email?: string;
  isVerified: boolean;
  assignedUserIds: string[];
  rating?: number;
}

export interface ActivitySettingDocument {
  autoTracking: boolean;
  backgroundTracking: boolean;
  dailyGoal: number;
  highAccuracy: boolean;
  reminders: boolean;
  unit: string; // e.g., "KM"
  updatedAt: string; // ISO string from mobile app
}

export interface AssignedTaskDocument {
  id?: string;
  assignedDate: Timestamp;
  assignedTo: string; // uid reference matching the user
  category: string;
  completedAt: Timestamp | null;
  createdAt: Timestamp;
  description: string;
  difficulty: string;
  dueDate: Timestamp;
  points: number;
  status: "Pending" | "Completed";
  title: string;
  trainerId: string;
  updatedAt: Timestamp;
}

