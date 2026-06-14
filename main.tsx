import type { Message } from "@/types";

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
}

export function MessageList({ messages, currentUserId }: MessageListProps) {
  if (messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-[#9ca3af] text-sm">
        No messages yet. Say something!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((msg) => {
        const isMe = msg.senderId === currentUserId;
        return (
          <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
            <div className={`flex max-w-[75%] gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
              <img
                src={
                  msg.senderPicture ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.senderName)}&background=27272a&color=fff`
                }
                alt=""
                className="w-8 h-8 rounded-full border border-[#27272a] shrink-0"
              />
              <div
                className={`rounded-2xl px-4 py-2.5 text-sm ${
                  isMe
                    ? "bg-[#00d26a] text-black rounded-br-md"
                    : "bg-[#1a1a1a] text-[#f5f5f5] border border-[#27272a] rounded-bl-md"
                }`}
              >
                {!isMe && <p className="text-[10px] text-[#00d26a] font-medium mb-0.5">{msg.senderName}</p>}
                {msg.type === "text" && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                {msg.type === "emoji" && <p className="text-3xl">{msg.emoji}</p>}
                {msg.type === "gif" && (
                  <img
                    src={msg.gifUrl}
                    alt="GIF"
                    className="max-w-full max-h-48 rounded-lg object-cover"
                    loading="lazy"
                  />
                )}
                <p className={`text-[10px] mt-1 ${isMe ? "text-black/60" : "text-[#9ca3af]"}`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
