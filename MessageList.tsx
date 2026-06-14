import { useState, useRef, useEffect } from "react";
import { Send, Smile, Image as ImageIcon, X } from "lucide-react";
import EmojiPicker, { Theme } from "emoji-picker-react";

interface InputBoxProps {
  onSend: (type: "text" | "emoji" | "gif", payload: { text?: string; emoji?: string; gifUrl?: string }) => void;
  onTyping: (isTyping: boolean) => void;
  disabled?: boolean;
}

const SAMPLE_GIFS = [
  "https://media.giphy.com/media/3o7abB06u9bNzA8lu8/giphy.gif",
  "https://media.giphy.com/media/l0HlNQ03J5JxX6lva/giphy.gif",
  "https://media.giphy.com/media/26tPplGWjN0xLybiU/giphy.gif",
  "https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif",
  "https://media.giphy.com/media/l4FGuhL4U2WyjdkaY/giphy.gif",
  "https://media.giphy.com/media/3o7TKtnuHOHHUjR38Y/giphy.gif",
];

export function InputBox({ onSend, onTyping, disabled }: InputBoxProps) {
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [gifUrl, setGifUrl] = useState("");
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
    };
  }, []);

  const handleTyping = () => {
    onTyping(true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => onTyping(false), 1500);
  };

  const submitText = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend("text", { text: trimmed });
    setText("");
    onTyping(false);
    inputRef.current?.focus();
  };

  const submitGif = () => {
    const url = gifUrl.trim();
    if (!url || disabled) return;
    onSend("gif", { gifUrl: url });
    setGifUrl("");
    setShowGif(false);
  };

  return (
    <div className="p-4 border-t border-[#27272a] bg-[#121212]">
      {showGif && (
        <div className="mb-3 p-3 bg-[#0a0a0a] border border-[#27272a] rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-[#9ca3af]">Send a GIF</span>
            <button onClick={() => setShowGif(false)} className="text-[#9ca3af] hover:text-[#00d26a]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={gifUrl}
              onChange={(e) => setGifUrl(e.target.value)}
              placeholder="Paste GIF URL..."
              className="flex-1 bg-[#1a1a1a] border border-[#27272a] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#00d26a]"
            />
            <button
              onClick={submitGif}
              className="bg-[#00d26a] hover:bg-[#00a854] text-black text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
            >
              Send GIF
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SAMPLE_GIFS.map((url) => (
              <button
                key={url}
                onClick={() => {
                  onSend("gif", { gifUrl: url });
                  setShowGif(false);
                }}
                className="rounded-lg overflow-hidden border border-[#27272a] hover:border-[#00d26a] transition-colors"
              >
                <img src={url} alt="gif" className="w-full h-20 object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {showEmoji && (
        <div className="mb-3">
          <EmojiPicker
            theme={Theme.DARK}
            onEmojiClick={(emojiData) => {
              onSend("emoji", { emoji: emojiData.emoji });
              setShowEmoji(false);
            }}
            width="100%"
            height={320}
          />
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            setShowEmoji(!showEmoji);
            setShowGif(false);
          }}
          className={`p-2.5 rounded-full transition-colors ${showEmoji ? "bg-[#00d26a]/20 text-[#00d26a]" : "bg-[#1a1a1a] text-[#9ca3af] hover:text-[#00d26a]"}`}
        >
          <Smile className="w-5 h-5" />
        </button>
        <button
          onClick={() => {
            setShowGif(!showGif);
            setShowEmoji(false);
          }}
          className={`p-2.5 rounded-full transition-colors ${showGif ? "bg-[#00d26a]/20 text-[#00d26a]" : "bg-[#1a1a1a] text-[#9ca3af] hover:text-[#00d26a]"}`}
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitText();
          }}
          placeholder={disabled ? "Room is locked" : "Type a message..."}
          disabled={disabled}
          className="flex-1 bg-[#1a1a1a] border border-[#27272a] rounded-full px-5 py-2.5 text-sm focus:outline-none focus:border-[#00d26a] focus:ring-1 focus:ring-[#00d26a] disabled:opacity-50"
        />
        <button
          onClick={submitText}
          disabled={!text.trim() || disabled}
          className="p-2.5 rounded-full bg-[#00d26a] hover:bg-[#00a854] text-black disabled:opacity-50 disabled:hover:bg-[#00d26a] transition-colors"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
