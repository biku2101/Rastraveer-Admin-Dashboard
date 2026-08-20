"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserCheck,
  CreditCard,
  LogOut,
  Zap,
  BarChart3,
  Settings,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/content", label: "Content", icon: BookOpen },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/experts", label: "Experts", icon: UserCheck },
  { href: "/profile", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, adminUser, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const adminName = adminUser
    ? [adminUser.firstName, adminUser.lastName].filter(Boolean).join(" ") || "Admin"
    : "Admin";

  return (
    <aside
      style={{
        width: "240px",
        height: "100vh",
        background: "#ffffff",
        borderRight: "1px solid #eef2f6",
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        top: 0,
        left: 0,
        bottom: 0,
        zIndex: 50,
        boxShadow: "2px 0 12px rgba(0,0,0,0.02)",
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          padding: "1.25rem 1.25rem",
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            flexShrink: 0,
            boxShadow: "0 4px 10px rgba(79, 70, 229, 0.25)",
          }}
        >
          <Zap size={20} color="white" fill="white" />
        </div>
        <div>
          <h2
            style={{
              fontFamily: "var(--font-space), system-ui, sans-serif",
              fontWeight: 700,
              fontSize: "0.95rem",
              color: "#0f172a",
              lineHeight: 1.2,
            }}
          >
            Rashtraveer
          </h2>
          <p
            style={{
              fontSize: "0.62rem",
              fontWeight: 700,
              color: "#94a3b8",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              marginTop: "2px",
            }}
          >
            ADMIN PORTAL
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav
        style={{
          flex: 1,
          padding: "1rem 0.75rem",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          overflowY: "auto",
        }}
      >
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            label === "Dashboard"
              ? pathname === "/dashboard" || pathname === "/"
              : label === "Settings" || label === "Reports"
              ? pathname === "/profile"
              : pathname.startsWith(href);

          return (
            <Link
              key={label}
              href={href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.65rem 0.85rem",
                borderRadius: "12px",
                textDecoration: "none",
                fontSize: "0.85rem",
                fontWeight: isActive ? 600 : 500,
                color: isActive ? "#6366f1" : "#64748b",
                background: isActive ? "#f0effe" : "transparent",
                transition: "all 0.15s ease",
              }}
            >
              <Icon
                size={18}
                color={isActive ? "#6366f1" : "#94a3b8"}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Profile & Logout */}
      <div
        style={{
          padding: "1rem 0.75rem",
          borderTop: "1px solid #f1f5f9",
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
        }}
      >
        {/* User Card */}
        <Link
          href="/profile"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.5rem 0.75rem",
            borderRadius: "12px",
            background: "#f8fafc",
            border: "1px solid #eef2f6",
            textDecoration: "none",
            cursor: "pointer",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                color: "white",
                fontWeight: 700,
                fontSize: "0.75rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {adminName.slice(0, 1).toUpperCase() || "A"}
            </div>
            <div>
              <p style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0f172a", lineHeight: 1.2 }}>
                {adminName}
              </p>
              <p style={{ fontSize: "0.68rem", color: "#94a3b8", fontWeight: 500 }}>
                Super Admin
              </p>
            </div>
          </div>
          <ChevronDown size={14} color="#94a3b8" />
        </Link>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.45rem 0.75rem",
            borderRadius: "8px",
            background: "transparent",
            border: "none",
            color: "#64748b",
            cursor: "pointer",
            fontSize: "0.8rem",
            fontWeight: 500,
          }}
        >
          <LogOut size={15} color="#94a3b8" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
