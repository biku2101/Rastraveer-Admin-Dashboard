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
  Settings,
  X,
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

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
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
      className={`desktop-sidebar ${isOpen ? "mobile-open" : ""}`}
      style={{
        background: "#ffffff",
        borderRight: "1px solid #eef2f6",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          padding: "1.25rem 1.25rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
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

        {/* Close Button on Mobile */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden"
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: "8px",
              padding: "6px",
              color: "#64748b",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        )}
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
              : label === "Settings"
              ? pathname === "/profile"
              : pathname.startsWith(href);

          return (
            <Link
              key={label}
              href={href}
              onClick={() => onClose?.()}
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
        <Link
          href="/profile"
          onClick={() => onClose?.()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.6rem 0.75rem",
            borderRadius: "12px",
            background: "#f8fafc",
            border: "1px solid #eef2f6",
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              background: "#4f46e5",
              color: "white",
              fontSize: "0.75rem",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            A
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "#0f172a",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {adminName}
            </p>
            <p
              style={{
                fontSize: "0.7rem",
                color: "#94a3b8",
              }}
            >
              Super Admin
            </p>
          </div>
        </Link>

        <button
          onClick={handleLogout}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.55rem 0.75rem",
            borderRadius: "10px",
            border: "none",
            background: "transparent",
            color: "#64748b",
            fontSize: "0.82rem",
            fontWeight: 500,
            cursor: "pointer",
            textAlign: "left",
            width: "100%",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "#ef4444";
            e.currentTarget.style.background = "#fef2f2";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "#64748b";
            e.currentTarget.style.background = "transparent";
          }}
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
