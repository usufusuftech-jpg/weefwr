import { useState } from "react";
import { X, Lock, Globe } from "lucide-react";

interface CreateRoomModalProps {
  onClose: () => void;
  onCreate: (name: string, key: string, isPrivate: boolean) => Promise<{ room: { id: string; name: string } } | { error: string }>;
}

export function CreateRoomModal({ onClose, onCreate }: CreateRoomModalProps) {
  const [name, setName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await onCreate(name, key, isPrivate);
    setLoading(false);
    if ("error" in res) {
      setError(res.error);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="w-full max-w-md bg-[#121212] border border-[#27272a] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Create Room</h3>
          <button onClick={onClose} className="text-[#9ca3af] hover:text-[#00d26a]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="mb-3 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-2">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#9ca3af] mb-1.5">Room Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-[#27272a] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#00d26a] focus:ring-1 focus:ring-[#00d26a]"
              placeholder="e.g. Friends Hangout"
              autoFocus
            />
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0a0a0a] border border-[#27272a]">
            <button
              type="button"
              onClick={() => setIsPrivate(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-colors ${
                !isPrivate ? "bg-[#00d26a]/20 text-[#00d26a]" : "text-[#9ca3af] hover:bg-[#1a1a1a]"
              }`}
            >
              <Globe className="w-3.5 h-3.5" /> Public
            </button>
            <button
              type="button"
              onClick={() => setIsPrivate(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-colors ${
                isPrivate ? "bg-[#00d26a]/20 text-[#00d26a]" : "text-[#9ca3af] hover:bg-[#1a1a1a]"
              }`}
            >
              <Lock className="w-3.5 h-3.5" /> Private
            </button>
          </div>

          {isPrivate && (
            <div>
              <label className="block text-xs font-medium text-[#9ca3af] mb-1.5">Secret Key</label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-[#27272a] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#00d26a] focus:ring-1 focus:ring-[#00d26a]"
                placeholder="Share this key to let others join"
              />
              <p className="mt-1.5 text-[10px] text-[#9ca3af]">
                Anyone with this key can enter the room.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !name.trim() || (isPrivate && !key.trim())}
            className="w-full bg-[#00d26a] hover:bg-[#00a854] text-black font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create Room"}
          </button>
        </form>
      </div>
    </div>
  );
}
