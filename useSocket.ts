import { useState } from "react";
import { X, Lock, Hash } from "lucide-react";
import type { Room } from "@/types";

interface JoinRoomModalProps {
  onClose: () => void;
  onJoin: (roomId: string, key?: string) => Promise<{ room: Room; messages: unknown[] } | { error: string }>;
  rooms: Room[];
  preselectRoomId?: string;
}

export function JoinRoomModal({ onClose, onJoin, rooms, preselectRoomId }: JoinRoomModalProps) {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(preselectRoomId || null);
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  const handleJoin = async () => {
    if (!selectedRoomId) return;
    setError("");
    setLoading(true);
    const res = await onJoin(selectedRoomId, key || undefined);
    setLoading(false);
    if ("error" in res) {
      setError(res.error);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="w-full max-w-md bg-[#121212] border border-[#27272a] rounded-2xl p-6 shadow-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Join Room</h3>
          <button onClick={onClose} className="text-[#9ca3af] hover:text-[#00d26a]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="mb-3 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-2">{error}</p>}

        <div className="flex-1 overflow-y-auto space-y-2 mb-4 pr-1">
          {rooms.length === 0 && <p className="text-sm text-[#9ca3af] text-center py-8">No rooms available yet.</p>}
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => {
                setSelectedRoomId(room.id);
                setKey("");
                setError("");
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-colors ${
                selectedRoomId === room.id
                  ? "bg-[#00d26a]/10 border-[#00d26a]/40"
                  : "bg-[#0a0a0a] border-[#27272a] hover:border-[#00d26a]/40"
              }`}
            >
              <div>
                <p className="text-sm font-medium">{room.name}</p>
                <p className="text-[10px] text-[#9ca3af]">{room.users.length} active</p>
              </div>
              <div className="flex items-center gap-2">
                {room.locked && <span className="text-[10px] text-red-400">Locked</span>}
                {room.isPrivate ? <Lock className="w-4 h-4 text-[#00d26a]" /> : <Hash className="w-4 h-4 text-[#9ca3af]" />}
              </div>
            </button>
          ))}
        </div>

        {selectedRoom?.isPrivate && (
          <div className="mb-4">
            <label className="block text-xs font-medium text-[#9ca3af] mb-1.5">Room Key</label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-[#27272a] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#00d26a]"
              placeholder="Enter secret key"
            />
          </div>
        )}

        <button
          onClick={handleJoin}
          disabled={!selectedRoomId || loading || (selectedRoom?.isPrivate && !key.trim())}
          className="w-full bg-[#00d26a] hover:bg-[#00a854] text-black font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
        >
          {loading ? "Joining..." : "Join Room"}
        </button>
      </div>
    </div>
  );
}
