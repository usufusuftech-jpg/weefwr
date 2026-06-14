import { useEffect, useRef, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import type { User, Room, Message } from "@/types";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "";

export interface SocketState {
  socket: Socket | null;
  connected: boolean;
  currentRoom: Room | null;
  rooms: Room[];
  messages: Message[];
  typingUsers: Record<string, boolean>;
  error: string | null;
}

export function useSocket(user: User | null) {
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<SocketState>({
    socket: null,
    connected: false,
    currentRoom: null,
    rooms: [],
    messages: [],
    typingUsers: {},
    error: null,
  });

  const updateState = useCallback((patch: Partial<SocketState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    if (!user) return;

    const socket = io(SOCKET_URL || undefined, {
      transports: ["websocket", "polling"],
      auth: { user },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      updateState({ connected: true, error: null });
    });

    socket.on("connect_error", (err) => {
      updateState({ connected: false, error: err.message });
    });

    socket.on("disconnect", () => {
      updateState({ connected: false });
    });

    socket.on("rooms_updated", (rooms: Room[]) => {
      updateState({ rooms });
    });

    socket.on("joined_room", ({ room, messages }: { room: Room; messages: Message[] }) => {
      updateState({ currentRoom: room, messages, typingUsers: {} });
    });

    socket.on("new_message", ({ message }: { message: Message }) => {
      setState((prev) => {
        if (prev.messages.find((m) => m.id === message.id)) return prev;
        return { ...prev, messages: [...prev.messages, message] };
      });
    });

    socket.on("message_deleted", ({ messageId }: { messageId: string }) => {
      setState((prev) => ({
        ...prev,
        messages: prev.messages.filter((m) => m.id !== messageId),
      }));
    });

    socket.on("room_deleted", ({ roomId }: { roomId: string }) => {
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.filter((r) => r.id !== roomId),
        currentRoom: prev.currentRoom?.id === roomId ? null : prev.currentRoom,
        messages: prev.currentRoom?.id === roomId ? [] : prev.messages,
      }));
    });

    socket.on("room_updated", (room: Room) => {
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => (r.id === room.id ? room : r)),
        currentRoom: prev.currentRoom?.id === room.id ? room : prev.currentRoom,
      }));
    });

    socket.on("typing", ({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
      setState((prev) => ({
        ...prev,
        typingUsers: { ...prev.typingUsers, [userId]: isTyping },
      }));
    });

    socket.on("system_reset", () => {
      updateState({ currentRoom: null, messages: [], rooms: [] });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, updateState]);

  const createRoom = useCallback((name: string, key: string, isPrivate: boolean) => {
    return new Promise<{ room: Room } | { error: string }>((resolve) => {
      socketRef.current?.emit("create_room", { name, key, isPrivate }, (res: { room: Room } | { error: string }) => {
        resolve(res);
      });
    });
  }, []);

  const joinRoom = useCallback((roomId: string, key?: string) => {
    return new Promise<{ room: Room; messages: Message[] } | { error: string }>((resolve) => {
      socketRef.current?.emit("join_room", { roomId, key }, (res: { room: Room; messages: Message[] } | { error: string }) => {
        resolve(res);
      });
    });
  }, []);

  const leaveRoom = useCallback((roomId: string) => {
    socketRef.current?.emit("leave_room", { roomId });
  }, []);

  const sendMessage = useCallback(
    (type: "text" | "emoji" | "gif", payload: { text?: string; emoji?: string; gifUrl?: string }) => {
      const roomId = state.currentRoom?.id;
      if (!roomId) return;
      socketRef.current?.emit("send_message", { roomId, type, ...payload });
    },
    [state.currentRoom]
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      const roomId = state.currentRoom?.id;
      if (!roomId) return;
      socketRef.current?.emit("typing", { roomId, isTyping });
    },
    [state.currentRoom]
  );

  return {
    ...state,
    socket: socketRef.current,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage,
    setTyping,
  };
}
