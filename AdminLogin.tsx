import { useEffect, useState } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import type { User } from "@/types";
import { Login } from "@/components/Login";
import { Chat } from "@/components/Chat";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminDashboard } from "@/components/AdminDashboard";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

type View = "login" | "chat" | "admin-login" | "admin-dashboard";

function App() {
  const [view, setView] = useState<View>("login");
  const [user, setUser] = useState<User | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem("cc_admin_token"));

  useEffect(() => {
    const saved = localStorage.getItem("cc_user");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed);
        setView("chat");
      } catch {
        localStorage.removeItem("cc_user");
      }
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      fetch("/api/auth/admin/me", {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
        .then((res) => {
          if (res.ok) setView("admin-dashboard");
          else {
            localStorage.removeItem("cc_admin_token");
            setAdminToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem("cc_admin_token");
          setAdminToken(null);
        });
    }
  }, [adminToken]);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      const decoded: any = jwtDecode(credentialResponse.credential);
      const payload = {
        uid: decoded.sub,
        name: decoded.name,
        email: decoded.email,
        picture: decoded.picture,
      };
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      localStorage.setItem("cc_user", JSON.stringify(data.user));
      setUser(data.user);
      setView("chat");
    } catch (err) {
      alert("Google login failed. Please try again.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("cc_user");
    setUser(null);
    setView("login");
  };

  const handleAdminLogin = (token: string) => {
    localStorage.setItem("cc_admin_token", token);
    setAdminToken(token);
    setView("admin-dashboard");
  };

  const handleAdminLogout = () => {
    fetch("/api/auth/admin/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
    localStorage.removeItem("cc_admin_token");
    setAdminToken(null);
    setView("login");
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="h-full w-full bg-[#0a0a0a] text-[#f5f5f5]">
        {view === "login" && (
          <Login
            onGoogleSuccess={handleGoogleSuccess}
            onAdminClick={() => setView("admin-login")}
          />
        )}
        {view === "admin-login" && (
          <AdminLogin
            onLogin={handleAdminLogin}
            onBack={() => setView("login")}
          />
        )}
        {view === "chat" && user && (
          <Chat user={user} onLogout={handleLogout} onAdminClick={() => setView("admin-dashboard")} />
        )}
        {view === "admin-dashboard" && adminToken && (
          <AdminDashboard token={adminToken} onLogout={handleAdminLogout} onBackToChat={() => user && setView("chat")} />
        )}
      </div>
    </GoogleOAuthProvider>
  );
}

export default App;
