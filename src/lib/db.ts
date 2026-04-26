export type Goal =
  | "Weight Loss"
  | "Muscle Building"
  | "Endurance"
  | "Flexibility"
  | "Mental Wellness";

export type UserStatus = "Active" | "Blocked";

export type Specialization =
  | "Physiotherapist"
  | "Nutritionist"
  | "Trainer"
  | "Yoga";

export type ContentCategory =
  | "Workouts"
  | "Cooking Tutorials"
  | "Meditation";

export interface User {
  id: string;
  name: string;
  phone: string;
  goal: Goal;
  bmi: number;
  status: UserStatus;
  assignedExpertId: string | null;
  assignedPlanId: string | null;
  joinDate: string;
  email: string;
  avatar: string;
  streak: number;
  totalPoints: number;
  medicalCertUploaded: boolean;
  weeklyProgress: number[]; // 7-day task completion counts
}

export interface Expert {
  id: string;
  name: string;
  specialization: Specialization;
  phone: string;
  email: string;
  isVerified: boolean;
  assignedUserIds: string[];
  avatar: string;
  rating: number;
}

export interface Plan {
  id: string;
  name: string;
  tasks: string[];
}

export interface ContentItem {
  id: string;
  title: string;
  category: ContentCategory;
  videoUrl: string;
  thumbnail: string;
  durationSeconds: number;
}

export const plans: Plan[] = [
  {
    id: "plan-1",
    name: "Beginner Fat Burn",
    tasks: [
      "Morning jog – 20 min",
      "50 jumping jacks",
      "20 push-ups",
      "Drink 3L water",
      "Sleep by 10 PM",
    ],
  },
  {
    id: "plan-2",
    name: "Muscle Builder Pro",
    tasks: [
      "Bench press 4×10",
      "Squat 4×12",
      "Pull-ups 3×8",
      "Protein shake post-workout",
      "Ice-bath recovery",
    ],
  },
  {
    id: "plan-3",
    name: "Zen Wellness",
    tasks: [
      "20 min meditation",
      "Yoga flow – 30 min",
      "Journaling",
      "Cold shower",
      "Walk 6000 steps",
    ],
  },
  {
    id: "plan-4",
    name: "Endurance Athlete",
    tasks: [
      "5 km run",
      "100 burpees",
      "Swim 20 laps",
      "Stretch 15 min",
      "Sleep 8 hrs",
    ],
  },
];

export const experts: Expert[] = [
  {
    id: "exp-1",
    name: "Dr. Ananya Sharma",
    specialization: "Physiotherapist",
    phone: "+91 98100 11111",
    email: "ananya.sharma@rashtraveer.in",
    isVerified: true,
    assignedUserIds: ["usr-1", "usr-3", "usr-5"],
    avatar: "AS",
    rating: 4.9,
  },
  {
    id: "exp-2",
    name: "Rohit Mehra",
    specialization: "Nutritionist",
    phone: "+91 98100 22222",
    email: "rohit.mehra@rashtraveer.in",
    isVerified: true,
    assignedUserIds: ["usr-2", "usr-4"],
    avatar: "RM",
    rating: 4.7,
  },
  {
    id: "exp-3",
    name: "Priya Nair",
    specialization: "Trainer",
    phone: "+91 98100 33333",
    email: "priya.nair@rashtraveer.in",
    isVerified: false,
    assignedUserIds: ["usr-6", "usr-7"],
    avatar: "PN",
    rating: 4.5,
  },
  {
    id: "exp-4",
    name: "Kiran Joshi",
    specialization: "Yoga",
    phone: "+91 98100 44444",
    email: "kiran.joshi@rashtraveer.in",
    isVerified: true,
    assignedUserIds: ["usr-8", "usr-9", "usr-10"],
    avatar: "KJ",
    rating: 4.8,
  },
  {
    id: "exp-5",
    name: "Arjun Singh",
    specialization: "Trainer",
    phone: "+91 98100 55555",
    email: "arjun.singh@rashtraveer.in",
    isVerified: true,
    assignedUserIds: ["usr-1", "usr-2"],
    avatar: "AS",
    rating: 4.6,
  },
];

export const users: User[] = [
  {
    id: "usr-1",
    name: "Vikram Batra",
    phone: "+91 90000 10001",
    email: "vikram.batra@email.com",
    goal: "Weight Loss",
    bmi: 28.4,
    status: "Active",
    assignedExpertId: "exp-1",
    assignedPlanId: "plan-1",
    joinDate: "2024-11-15",
    avatar: "VB",
    streak: 21,
    totalPoints: 4820,
    medicalCertUploaded: true,
    weeklyProgress: [3, 5, 4, 5, 3, 4, 5],
  },
  {
    id: "usr-2",
    name: "Sneha Kapoor",
    phone: "+91 90000 10002",
    email: "sneha.kapoor@email.com",
    goal: "Muscle Building",
    bmi: 22.1,
    status: "Active",
    assignedExpertId: "exp-2",
    assignedPlanId: "plan-2",
    joinDate: "2024-12-01",
    avatar: "SK",
    streak: 14,
    totalPoints: 3200,
    medicalCertUploaded: true,
    weeklyProgress: [4, 4, 5, 3, 5, 4, 5],
  },
  {
    id: "usr-3",
    name: "Rahul Gupta",
    phone: "+91 90000 10003",
    email: "rahul.gupta@email.com",
    goal: "Endurance",
    bmi: 24.7,
    status: "Blocked",
    assignedExpertId: "exp-1",
    assignedPlanId: "plan-4",
    joinDate: "2024-10-20",
    avatar: "RG",
    streak: 0,
    totalPoints: 1800,
    medicalCertUploaded: false,
    weeklyProgress: [2, 1, 0, 0, 0, 0, 0],
  },
  {
    id: "usr-4",
    name: "Pooja Verma",
    phone: "+91 90000 10004",
    email: "pooja.verma@email.com",
    goal: "Flexibility",
    bmi: 20.3,
    status: "Active",
    assignedExpertId: "exp-2",
    assignedPlanId: "plan-3",
    joinDate: "2025-01-05",
    avatar: "PV",
    streak: 35,
    totalPoints: 7100,
    medicalCertUploaded: true,
    weeklyProgress: [5, 5, 4, 5, 5, 4, 5],
  },
  {
    id: "usr-5",
    name: "Amit Sharma",
    phone: "+91 90000 10005",
    email: "amit.sharma@email.com",
    goal: "Mental Wellness",
    bmi: 26.8,
    status: "Active",
    assignedExpertId: "exp-1",
    assignedPlanId: "plan-3",
    joinDate: "2025-01-10",
    avatar: "AS",
    streak: 7,
    totalPoints: 1500,
    medicalCertUploaded: false,
    weeklyProgress: [2, 3, 4, 3, 4, 3, 5],
  },
  {
    id: "usr-6",
    name: "Kavya Reddy",
    phone: "+91 90000 10006",
    email: "kavya.reddy@email.com",
    goal: "Weight Loss",
    bmi: 29.9,
    status: "Active",
    assignedExpertId: "exp-3",
    assignedPlanId: "plan-1",
    joinDate: "2025-01-15",
    avatar: "KR",
    streak: 10,
    totalPoints: 2100,
    medicalCertUploaded: true,
    weeklyProgress: [3, 4, 3, 5, 4, 3, 4],
  },
  {
    id: "usr-7",
    name: "Mohit Arora",
    phone: "+91 90000 10007",
    email: "mohit.arora@email.com",
    goal: "Muscle Building",
    bmi: 23.5,
    status: "Active",
    assignedExpertId: "exp-3",
    assignedPlanId: "plan-2",
    joinDate: "2025-02-01",
    avatar: "MA",
    streak: 5,
    totalPoints: 900,
    medicalCertUploaded: false,
    weeklyProgress: [1, 3, 2, 4, 3, 5, 4],
  },
  {
    id: "usr-8",
    name: "Divya Menon",
    phone: "+91 90000 10008",
    email: "divya.menon@email.com",
    goal: "Mental Wellness",
    bmi: 21.8,
    status: "Active",
    assignedExpertId: "exp-4",
    assignedPlanId: "plan-3",
    joinDate: "2025-02-10",
    avatar: "DM",
    streak: 28,
    totalPoints: 5600,
    medicalCertUploaded: true,
    weeklyProgress: [4, 5, 5, 4, 5, 5, 5],
  },
  {
    id: "usr-9",
    name: "Suresh Kumar",
    phone: "+91 90000 10009",
    email: "suresh.kumar@email.com",
    goal: "Endurance",
    bmi: 25.2,
    status: "Blocked",
    assignedExpertId: "exp-4",
    assignedPlanId: null,
    joinDate: "2025-02-18",
    avatar: "SK",
    streak: 0,
    totalPoints: 600,
    medicalCertUploaded: false,
    weeklyProgress: [1, 0, 0, 0, 1, 0, 0],
  },
  {
    id: "usr-10",
    name: "Nisha Patel",
    phone: "+91 90000 10010",
    email: "nisha.patel@email.com",
    goal: "Flexibility",
    bmi: 19.7,
    status: "Active",
    assignedExpertId: "exp-4",
    assignedPlanId: "plan-3",
    joinDate: "2025-03-01",
    avatar: "NP",
    streak: 18,
    totalPoints: 3300,
    medicalCertUploaded: true,
    weeklyProgress: [3, 4, 5, 4, 5, 4, 5],
  },
];

export const contentItems: ContentItem[] = [
  {
    id: "cnt-1",
    title: "HIIT Fat Blaster – 20 Min",
    category: "Workouts",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 1200,
  },
  {
    id: "cnt-2",
    title: "Full Body Strength Circuit",
    category: "Workouts",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 2100,
  },
  {
    id: "cnt-3",
    title: "Core & Abs Shredder",
    category: "Workouts",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 900,
  },
  {
    id: "cnt-4",
    title: "High Protein Desi Bowl",
    category: "Cooking Tutorials",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 720,
  },
  {
    id: "cnt-5",
    title: "Guilt-Free Mango Shake",
    category: "Cooking Tutorials",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 480,
  },
  {
    id: "cnt-6",
    title: "Low Carb Paneer Tikka",
    category: "Cooking Tutorials",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 840,
  },
  {
    id: "cnt-7",
    title: "Morning Calm – Guided Meditation",
    category: "Meditation",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 1500,
  },
  {
    id: "cnt-8",
    title: "Sleep Induction Breathwork",
    category: "Meditation",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 1800,
  },
  {
    id: "cnt-9",
    title: "Anxiety Relief – 10 Min",
    category: "Meditation",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "",
    durationSeconds: 600,
  },
];
