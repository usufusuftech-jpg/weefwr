import { useEffect, useState } from "react";
import {
  Users,
  MessageSquare,
  LayoutDashboard,
  Activity,
  ShieldAlert,
  Trash2,
  Ban,
  Unlock,
  Lock,
  LogOut,
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  Server,
} from "lucide-react";
import type { User as IUser, Room, Message, SystemStats } from "@/types";

interface AdminDashboardProps {
  token: string;
  onLogout: () => void;
  onBackToChat?: () => void;
}

type Tab = "overview" | "users" | "rooms" | "messages" | "logs" | "master";

export function AdminDashboard({ token, onLogout, onBackToChat }: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<IUser[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [messages, setMessages] = useState<(Message & { roomId: string; roomName: string })[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, mRes, lRes, sRes] = await Promise.all([
        fetch("/api/admin/users", { headers: authHeaders }),
        fetch("/api/admin/rooms", { headers: authHeaders }),
        fetch("/api/admin/messages", { headers: authHeaders }),
        fetch("/api/admin/logs", { headers: authHeaders }),
        fetch("/api/admin/system", { headers: authHeaders }),
      ]);
      const [uData, rData, mData, lData, sData] = await Promise.all([
        uRes.json(),
        rRes.json(),
        mRes.json(),
        lRes.json(),
        sRes.json(),
      ]);
      setUsers(uData.users || []);
      setRooms(rData.rooms || []);
      setMessages(mData.messages || []);
      setLogs(lData.logs || []);
      setStats(sData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => clearInterval(interval);
  }, [token]);

  const apiPost = async (url: string, body?: any) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) alert("Action failed");
    fetchAll();
  };

  const apiDelete = async (url: string) => {
    const res = await fetch(url, { method: "DELETE", headers: authHeaders });
    if (!res.ok) alert("Action failed");
    fetchAll();
  };

  const navItem = (id: Tab, label: string, icon: React.ReactNode) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
        tab === id ? "bg-[#00d26a]/10 text-[#00d26a] border border-[#00d26a]/30" : "text-[#9ca3af] hover:bg-[#1a1a1a]"
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="h-full flex bg-[#0a0a0a]">
      <aside className="w-64 border-r border-[#27272a] bg-[#121212] flex flex-col p-4">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#00d26a]/10 border border-[#00d26a]/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-[#00d26a]" />
          </div>
          <div>
            <h2 className="font-bold text-sm">Creator Control</h2>
            <p className="text-[10px] text-[#9ca3af]">ABUUSUF5758</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItem("overview", "Overview", <LayoutDashboard className="w-4 h-4" />)}
          {navItem("users", `Users (${users.length})`, <Users className="w-4 h-4" />)}
          {navItem("rooms", `Rooms (${rooms.length})`, <MessageSquare className="w-4 h-4" />)}
          {navItem("messages", `Messages (${messages.length})`, <Activity className="w-4 h-4" />)}
          {navItem("logs", `Logs (${logs.length})`, <Server className="w-4 h-4" />)}
          {navItem("master", "Master Control", <AlertTriangle className="w-4 h-4" />)}
        </nav>

        <div className="space-y-2 pt-4 border-t border-[#27272a]">
          {onBackToChat && (
            <button
              onClick={onBackToChat}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs text-[#9ca3af] hover:bg-[#1a1a1a] hover:text-[#00d26a] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Chat
            </button>
          )}
          <button
            onClick={fetchAll}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs text-[#9ca3af] hover:bg-[#1a1a1a] hover:text-[#00d26a] transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs text-[#9ca3af] hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        {tab === "overview" && <OverviewTab stats={stats} users={users} rooms={rooms} messages={messages} />}
        {tab === "users" && (
          <UsersTab users={users} onBan={(id, ban) => apiPost(`/api/admin/users/${id}/ban`, { ban })} onLogout={(id) => apiPost(`/api/admin/users/${id}/logout`)} />
        )}
        {tab === "rooms" && (
          <RoomsTab rooms={rooms} onDelete={(id) => apiDelete(`/api/admin/rooms/${id}`)} onLock={(id, lock) => apiPost(`/api/admin/rooms/${id}/lock`, { lock })} />
        )}
        {tab === "messages" && <MessagesTab messages={messages} onDelete={(roomId, msgId) => apiDelete(`/api/admin/messages/${roomId}/${msgId}`)} />}
        {tab === "logs" && <LogsTab logs={logs} />}
        {tab === "master" && <MasterTab onReset={(scope) => apiPost("/api/admin/system/reset", { scope })} />}
      </main>
    </div>
  );
}

function OverviewTab({ stats, users, rooms, messages }: { stats: SystemStats | null; users: IUser[]; rooms: Room[]; messages: any[] }) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">System Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={stats?.users ?? users.length} icon={<Users className="w-5 h-5" />} />
        <StatCard label="Active Rooms" value={stats?.rooms ?? rooms.length} icon={<MessageSquare className="w-5 h-5" />} />
        <StatCard label="Total Messages" value={stats?.messages ?? messages.length} icon={<Activity className="w-5 h-5" />} />
        <StatCard label="Live Sessions" value={stats?.sessions ?? 0} icon={<Server className="w-5 h-5" />} />
      </div>
      {stats && (
        <div className="bg-[#121212] border border-[#27272a] rounded-xl p-4">
          <h3 className="font-semibold mb-3">Memory Usage</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-[#9ca3af] text-xs">RSS</p>
              <p className="font-mono">{(stats.memory.rss / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <div>
              <p className="text-[#9ca3af] text-xs">Heap Used</p>
              <p className="font-mono">{(stats.memory.heapUsed / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <div>
              <p className="text-[#9ca3af] text-xs">Heap Total</p>
              <p className="font-mono">{(stats.memory.heapTotal / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <div>
              <p className="text-[#9ca3af] text-xs">Uptime</p>
              <p className="font-mono">{Math.floor(stats.uptime)}s</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="bg-[#121212] border border-[#27272a] rounded-xl p-4 flex items-center justify-between">
      <div>
        <p className="text-[#9ca3af] text-xs">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <div className="text-[#00d26a]">{icon}</div>
    </div>
  );
}

function UsersTab({ users, onBan, onLogout }: { users: IUser[]; onBan: (id: string, ban: boolean) => void; onLogout: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Users</h2>
      <div className="bg-[#121212] border border-[#27272a] rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#0a0a0a] text-[#9ca3af]">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#27272a]">
            {users.map((u) => (
              <tr key={u.uid} className="hover:bg-[#1a1a1a]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={u.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=27272a&color=fff`}
                      alt=""
                      className="w-8 h-8 rounded-full"
                    />
                    <div>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-[#9ca3af]">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${u.status === "active" ? "bg-[#00d26a]/10 text-[#00d26a] border-[#00d26a]/30" : u.status === "banned" ? "bg-red-500/10 text-red-400 border-red-500/30" : "bg-[#27272a] text-[#9ca3af] border-[#27272a]"}`}>
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-3 capitalize text-[#9ca3af]">{u.role}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    onClick={() => onBan(u.uid, u.status !== "banned")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      u.status === "banned" ? "bg-[#00d26a]/10 text-[#00d26a] hover:bg-[#00d26a]/20" : "bg-red-500/10 text-red-400 hover:bg-red-500/20"
                    }`}
                  >
                    {u.status === "banned" ? <Unlock className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                    {u.status === "banned" ? "Unban" : "Ban"}
                  </button>
                  <button
                    onClick={() => onLogout(u.uid)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#27272a] text-[#9ca3af] hover:bg-[#1a1a1a] transition-colors"
                  >
                    <LogOut className="w-3 h-3" /> Kick
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RoomsTab({ rooms, onDelete, onLock }: { rooms: Room[]; onDelete: (id: string) => void; onLock: (id: string, lock: boolean) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Rooms</h2>
      <div className="grid gap-3">
        {rooms.map((room) => (
          <div key={room.id} className="bg-[#121212] border border-[#27272a] rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="font-medium">{room.name}</p>
              <p className="text-xs text-[#9ca3af]">
                {room.isPrivate ? "Private" : "Public"} • {room.users.length} active • {room.locked ? "Locked" : "Open"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onLock(room.id, !room.locked)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#27272a] text-[#9ca3af] hover:bg-[#1a1a1a] transition-colors"
              >
                {room.locked ? <Unlock className="w-3 h-3 inline mr-1" /> : <Lock className="w-3 h-3 inline mr-1" />}
                {room.locked ? "Unlock" : "Lock"}
              </button>
              {room.id !== "global" && (
                <button
                  onClick={() => onDelete(room.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  <Trash2 className="w-3 h-3 inline mr-1" /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MessagesTab({ messages, onDelete }: { messages: (Message & { roomId: string; roomName: string })[]; onDelete: (roomId: string, msgId: string) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">All Messages</h2>
      <div className="grid gap-3">
        {messages.map((m) => (
          <div key={m.id} className="bg-[#121212] border border-[#27272a] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#00d26a]">{m.senderName}</span>
                <span className="text-xs text-[#9ca3af]">in {m.roomName}</span>
              </div>
              <button onClick={() => onDelete(m.roomId, m.id)} className="text-red-400 hover:text-red-300">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            {m.type === "text" && <p className="text-sm text-[#f5f5f5]">{m.text}</p>}
            {m.type === "emoji" && <p className="text-2xl">{m.emoji}</p>}
            {m.type === "gif" && <img src={m.gifUrl} alt="gif" className="max-h-32 rounded-lg" />}
            <p className="text-[10px] text-[#9ca3af] mt-2">{new Date(m.timestamp).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LogsTab({ logs }: { logs: any[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">System Logs</h2>
      <div className="bg-[#121212] border border-[#27272a] rounded-xl p-4 font-mono text-xs max-h-[70vh] overflow-y-auto space-y-2">
        {logs.length === 0 && <p className="text-[#9ca3af]">No logs yet.</p>}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 text-[#9ca3af]">
            <span className="text-[#00d26a] shrink-0">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
            <span className="uppercase text-[#f5f5f5]">{log.action}</span>
            <span className="truncate">{JSON.stringify(log.details)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MasterTab({ onReset }: { onReset: (scope: string) => void }) {
  const [confirmScope, setConfirmScope] = useState<string | null>(null);

  const actions = [
    { scope: "messages", label: "Wipe All Messages", desc: "Deletes every message in every room.", color: "bg-red-500/10 text-red-400 hover:bg-red-500/20" },
    { scope: "rooms", label: "Delete All Custom Rooms", desc: "Removes all user-created rooms except Global.", color: "bg-red-500/10 text-red-400 hover:bg-red-500/20" },
    { scope: "sessions", label: "Destroy All Sessions", desc: "Force logout every connected user.", color: "bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20" },
    { scope: "all", label: "FULL SYSTEM RESET", desc: "Wipes users, rooms, messages, logs and sessions.", color: "bg-red-600/20 text-red-500 hover:bg-red-600/30" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-7 h-7 text-red-500" />
        <h2 className="text-2xl font-bold">Master Control</h2>
      </div>
      <p className="text-[#9ca3af]">These actions are irreversible. Use with extreme caution.</p>

      <div className="grid gap-4">
        {actions.map((a) => (
          <div key={a.scope} className="bg-[#121212] border border-[#27272a] rounded-xl p-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{a.label}</h3>
              <p className="text-xs text-[#9ca3af] mt-1">{a.desc}</p>
            </div>
            {confirmScope === a.scope ? (
              <div className="flex items-center gap-2">
                <button onClick={() => setConfirmScope(null)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#27272a] text-[#9ca3af]">Cancel</button>
                <button onClick={() => { onReset(a.scope); setConfirmScope(null); }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white">Confirm</button>
              </div>
            ) : (
              <button onClick={() => setConfirmScope(a.scope)} className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${a.color}`}>
                Execute
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
