import { useEffect, useRef, useState } from "react";
import { LogOut, Plus, Hash, Lock, Users, Shield, Send, Loader2 } from "lucide-react";
import { useSocket } from "@/hooks/useSocket";
import type { User, Room } from "@/types";
import { MessageList } from "./MessageList";
import { InputBox } from "./InputBox";
import { CreateRoomModal } from "./CreateRoomModal";
import { JoinRoomModal } from "./JoinRoomModal";

interface ChatProps {
  user: User;
  onLogout: () => void;
  onAdminClick: () => void;
}

export function Chat({ user, onLogout, onAdminClick }: ChatProps) {
  const {
    connected,
    currentRoom,
    rooms,
    messages,
    typingUsers,
    error,
    createRoom,
    joinRoom,
    sendMessage,
    setTyping,
  } = useSocket(user);

  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [preselectRoomId, setPreselectRoomId] = useState<string | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeTypers = Object.entries(typingUsers)
    .filter(([uid, active]) => active && uid !== user.uid)
    .map(([uid]) => uid);

  return (
    <div className="h-full flex bg-[#0a0a0a]">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-72 translate-x-0" : "w-0 -translate-x-full"
        } transition-all duration-300 border-r border-[#27272a] bg-[#121212] flex flex-col overflow-hidden`}
      >
        <div className="p-4 border-b border-[#27272a]">
          <div className="flex items-center gap-3 mb-4">
            <img
              src={user.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=00d26a&color=fff`}
              alt=""
              className="w-10 h-10 rounded-full border border-[#27272a]"
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{user.name}</p>
              <p className="text-xs text-[#9ca3af] truncate">{user.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowCreate(true)}
              className="flex-1 flex items-center justify-center gap-1.5 bg-[#00d26a] hover:bg-[#00a854] text-black text-xs font-semibold py-2 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> New Room
            </button>
            <button
              onClick={() => setShowJoin(true)}
              className="flex-1 flex items-center justify-center gap-1.5 bg-[#1a1a1a] hover:bg-[#27272a] text-[#f5f5f5] text-xs font-semibold py-2 rounded-lg border border-[#27272a] transition-colors"
            >
              <Hash className="w-3.5 h-3.5" /> Join
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {rooms.map((room) => (
            <RoomItem
              key={room.id}
              room={room}
              active={currentRoom?.id === room.id}
              onClick={() => {
                if (room.isPrivate) {
                  setPreselectRoomId(room.id);
                  setShowJoin(true);
                } else {
                  joinRoom(room.id);
                }
              }}
            />
          ))}
        </div>

        <div className="p-3 border-t border-[#27272a] space-y-2">
          <button
            onClick={onAdminClick}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#9ca3af] hover:bg-[#1a1a1a] hover:text-[#00d26a] transition-colors"
          >
            <Shield className="w-3.5 h-3.5" /> Admin Panel
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#9ca3af] hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#0a0a0a]">
        {/* Header */}
        <header className="h-16 border-b border-[#27272a] flex items-center justify-between px-4 bg-[#121212]/50 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-[#1a1a1a] text-[#9ca3af]"
            >
              <Hash className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-[#f5f5f5]">{currentRoom?.name || "Select a room"}</h2>
                {currentRoom?.isPrivate && <Lock className="w-3.5 h-3.5 text-[#00d26a]" />}
                {currentRoom?.locked && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/30">
                    Locked
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#9ca3af]">
                <Users className="w-3 h-3" />
                <span>{currentRoom ? `${currentRoom.users.length} online` : "—"}</span>
                {connected ? (
                  <span className="text-[#00d26a]">• connected</span>
                ) : (
                  <span className="text-yellow-500 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> reconnecting
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Error */}
        {error && (
          <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/30 text-red-400 text-xs">
            {error}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          {currentRoom ? (
            <>
              <MessageList messages={messages} currentUserId={user.uid} />
              {activeTypers.length > 0 && (
                <div className="text-xs text-[#9ca3af] mt-2 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d26a] animate-pulse" />
                  Someone is typing...
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-[#9ca3af]">
              <MessageCircleIcon />
              <p className="mt-4 text-sm">Join or create a room to start chatting</p>
            </div>
          )}
        </div>

        {/* Input */}
        {currentRoom && (
          <InputBox
            onSend={sendMessage}
            onTyping={setTyping}
            disabled={currentRoom.locked}
          />
        )}
      </main>

      {showCreate && <CreateRoomModal onClose={() => setShowCreate(false)} onCreate={createRoom} />}
      {showJoin && (
        <JoinRoomModal
          onClose={() => { setShowJoin(false); setPreselectRoomId(undefined); }}
          onJoin={joinRoom}
          rooms={rooms}
          preselectRoomId={preselectRoomId}
        />
      )}
    </div>
  );
}

function RoomItem({ room, active, onClick }: { room: Room; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors ${
        active ? "bg-[#00d26a]/10 border border-[#00d26a]/30" : "hover:bg-[#1a1a1a] border border-transparent"
      }`}
    >
      <div className="min-w-0">
        <p className={`text-sm font-medium truncate ${active ? "text-[#00d26a]" : "text-[#f5f5f5]"}`}>
          {room.name}
        </p>
        <p className="text-[10px] text-[#9ca3af] truncate">
          {room.isPrivate ? "Private room" : "Public room"} • {room.users.length} active
        </p>
      </div>
      {room.isPrivate && <Lock className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />}
    </button>
  );
}

function MessageCircleIcon() {
  return (
    <div className="w-20 h-20 rounded-full bg-[#1a1a1a] border border-[#27272a] flex items-center justify-center">
      <Send className="w-8 h-8 text-[#27272a]" />
    </div>
  );
}
