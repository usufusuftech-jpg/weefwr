import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || "connectchat-admin-secret-v4";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "ABUUSUF5758";
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || bcrypt.hashSync("99775767", 10);

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// In-memory storage
const store = {
  users: new Map(),
  rooms: new Map(),
  messages: new Map(),
  sessions: new Map(),
  logs: [],
  adminSessions: new Map(),
};

// Default global room
store.rooms.set("global", {
  id: "global",
  name: "Global Chat",
  ownerId: "system",
  users: new Set(),
  createdAt: Date.now(),
  locked: false,
  key: null,
  isPrivate: false,
});
store.messages.set("global", []);

function generateId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function now() {
  return Date.now();
}

function logAction(action, details = {}) {
  const entry = { id: generateId(), action, details, timestamp: now() };
  store.logs.unshift(entry);
  if (store.logs.length > 1000) store.logs.pop();
  return entry;
}

function cleanUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    name: user.name,
    email: user.email,
    picture: user.picture,
    role: user.role,
    status: user.status,
    joinedAt: user.joinedAt,
    lastActiveAt: user.lastActiveAt,
  };
}

function cleanRoom(room) {
  if (!room) return null;
  return {
    id: room.id,
    name: room.name,
    ownerId: room.ownerId,
    users: Array.from(room.users),
    createdAt: room.createdAt,
    locked: room.locked,
    isPrivate: room.isPrivate,
    hasKey: !!room.key,
  };
}

function verifyAdminToken(req, res, next) {
  const token = req.cookies?.adminToken || req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    const decoded = jwt.verify(token, ADMIN_JWT_SECRET);
    if (!store.adminSessions.has(token)) {
      return res.status(401).json({ error: "Session revoked" });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// Auth endpoints
app.post("/api/auth/google", (req, res) => {
  const { uid, name, email, picture } = req.body;
  if (!uid || !email) return res.status(400).json({ error: "Missing user data" });

  let user = store.users.get(uid);
  if (!user) {
    user = {
      uid,
      name: name || email.split("@")[0],
      email,
      picture: picture || null,
      role: "user",
      status: "active",
      joinedAt: now(),
      lastActiveAt: now(),
    };
    store.users.set(uid, user);
    logAction("user_registered", { uid, email });
  } else {
    if (user.status === "banned") {
      return res.status(403).json({ error: "Account banned" });
    }
    user.name = name || user.name;
    user.picture = picture || user.picture;
    user.lastActiveAt = now();
  }

  res.json({ user: cleanUser(user) });
});

app.post("/api/auth/admin", (req, res) => {
  const { username, password } = req.body;
  if (username !== ADMIN_USERNAME || !bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
    logAction("admin_login_failed", { username });
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ username, role: "admin" }, ADMIN_JWT_SECRET, { expiresIn: "24h" });
  store.adminSessions.set(token, { username, createdAt: now() });
  logAction("admin_login", { username });
  res.cookie("adminToken", token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: "lax" });
  res.json({ token, admin: { username, role: "admin" } });
});

app.post("/api/auth/admin/logout", verifyAdminToken, (req, res) => {
  const token = req.cookies?.adminToken || req.headers.authorization?.split(" ")[1];
  store.adminSessions.delete(token);
  res.clearCookie("adminToken");
  res.json({ ok: true });
});

app.get("/api/auth/admin/me", verifyAdminToken, (req, res) => {
  res.json({ admin: req.admin });
});

// Room REST endpoints
app.get("/api/rooms", (req, res) => {
  const list = Array.from(store.rooms.values()).map(cleanRoom);
  res.json({ rooms: list });
});

app.get("/api/rooms/:id/messages", (req, res) => {
  const msgs = store.messages.get(req.params.id) || [];
  res.json({ messages: msgs });
});

// Admin endpoints
app.get("/api/admin/users", verifyAdminToken, (req, res) => {
  const users = Array.from(store.users.values()).map(cleanUser);
  res.json({ users });
});

app.get("/api/admin/rooms", verifyAdminToken, (req, res) => {
  const rooms = Array.from(store.rooms.values()).map((r) => ({
    ...cleanRoom(r),
    key: r.key,
  }));
  res.json({ rooms });
});

app.get("/api/admin/messages", verifyAdminToken, (req, res) => {
  const all = [];
  for (const [roomId, msgs] of store.messages.entries()) {
    const room = store.rooms.get(roomId);
    for (const m of msgs) {
      all.push({ ...m, roomId, roomName: room?.name || roomId });
    }
  }
  all.sort((a, b) => b.timestamp - a.timestamp);
  res.json({ messages: all });
});

app.get("/api/admin/logs", verifyAdminToken, (req, res) => {
  res.json({ logs: store.logs.slice(0, 500) });
});

app.get("/api/admin/system", verifyAdminToken, (req, res) => {
  res.json({
    users: store.users.size,
    rooms: store.rooms.size,
    sessions: store.sessions.size,
    messages: Array.from(store.messages.values()).reduce((acc, arr) => acc + arr.length, 0),
    adminSessions: store.adminSessions.size,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});

app.post("/api/admin/users/:id/ban", verifyAdminToken, (req, res) => {
  const user = store.users.get(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.status = req.body.ban === false ? "active" : "banned";
  logAction(user.status === "banned" ? "user_banned" : "user_unbanned", { uid: user.uid, by: req.admin.username });
  res.json({ user: cleanUser(user) });
});

app.post("/api/admin/users/:id/logout", verifyAdminToken, (req, res) => {
  const user = store.users.get(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.status = "offline";
  for (const [socketId, session] of store.sessions.entries()) {
    if (session.userId === user.uid) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock) sock.disconnect(true);
    }
  }
  logAction("user_forced_logout", { uid: user.uid, by: req.admin.username });
  res.json({ ok: true });
});

app.delete("/api/admin/rooms/:id", verifyAdminToken, (req, res) => {
  const room = store.rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: "Room not found" });
  if (room.id === "global") return res.status(403).json({ error: "Cannot delete global room" });
  for (const socketId of room.users) {
    const sock = io.sockets.sockets.get(socketId);
    if (sock) sock.leave(room.id);
  }
  store.rooms.delete(room.id);
  store.messages.delete(room.id);
  logAction("room_deleted", { roomId: room.id, by: req.admin.username });
  io.emit("room_deleted", { roomId: room.id });
  res.json({ ok: true });
});

app.post("/api/admin/rooms/:id/lock", verifyAdminToken, (req, res) => {
  const room = store.rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: "Room not found" });
  room.locked = req.body.lock !== false;
  logAction(room.locked ? "room_locked" : "room_unlocked", { roomId: room.id, by: req.admin.username });
  io.to(room.id).emit("room_updated", cleanRoom(room));
  res.json({ room: cleanRoom(room) });
});

app.delete("/api/admin/messages/:roomId/:messageId", verifyAdminToken, (req, res) => {
  const msgs = store.messages.get(req.params.roomId);
  if (!msgs) return res.status(404).json({ error: "Room not found" });
  const idx = msgs.findIndex((m) => m.id === req.params.messageId);
  if (idx === -1) return res.status(404).json({ error: "Message not found" });
  const removed = msgs.splice(idx, 1)[0];
  logAction("message_deleted", { roomId: req.params.roomId, messageId: removed.id, by: req.admin.username });
  io.to(req.params.roomId).emit("message_deleted", { messageId: removed.id });
  res.json({ ok: true });
});

app.post("/api/admin/system/reset", verifyAdminToken, (req, res) => {
  const scope = req.body.scope || "all";
  if (scope === "all" || scope === "messages") {
    for (const key of store.messages.keys()) store.messages.set(key, []);
  }
  if (scope === "all" || scope === "rooms") {
    for (const [id, room] of store.rooms.entries()) {
      if (id !== "global") {
        for (const socketId of room.users) {
          const sock = io.sockets.sockets.get(socketId);
          if (sock) sock.leave(id);
        }
        store.rooms.delete(id);
        store.messages.delete(id);
      }
    }
  }
  if (scope === "all" || scope === "sessions") {
    for (const [socketId, session] of store.sessions.entries()) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock) sock.disconnect(true);
    }
    store.sessions.clear();
  }
  if (scope === "all") {
    store.users.clear();
    store.adminSessions.clear();
    store.logs.length = 0;
  }
  logAction("system_reset", { scope, by: req.admin.username });
  io.emit("system_reset", { scope });
  res.json({ ok: true });
});

// Cleanup endpoint (for cron)
app.post("/api/cleanup", (req, res) => {
  const cutoffMsg = now() - 24 * 60 * 60 * 1000;
  const cutoffRoom = now() - 7 * 24 * 60 * 60 * 1000;
  const cutoffLog = now() - 30 * 24 * 60 * 60 * 1000;

  for (const [roomId, msgs] of store.messages.entries()) {
    const filtered = msgs.filter((m) => m.timestamp > cutoffMsg);
    store.messages.set(roomId, filtered);
  }

  for (const [id, room] of store.rooms.entries()) {
    if (id !== "global" && room.users.size === 0 && room.createdAt < cutoffRoom) {
      store.rooms.delete(id);
      store.messages.delete(id);
    }
  }

  store.logs = store.logs.filter((l) => l.timestamp > cutoffLog);
  logAction("cleanup_ran");
  res.json({ ok: true });
});

// Socket.IO
const io = new Server(server, {
  cors: { origin: CLIENT_URL, methods: ["GET", "POST"], credentials: true },
  transports: ["websocket", "polling"],
});

io.use((socket, next) => {
  const user = socket.handshake.auth.user;
  if (!user || !user.uid) return next(new Error("Authentication required"));
  const existing = store.users.get(user.uid);
  if (existing && existing.status === "banned") return next(new Error("Account banned"));
  socket.user = user;
  next();
});

io.on("connection", (socket) => {
  const user = socket.user;
  store.sessions.set(socket.id, { userId: user.uid, roomId: null });

  let existing = store.users.get(user.uid);
  if (!existing) {
    existing = {
      uid: user.uid,
      name: user.name,
      email: user.email,
      picture: user.picture,
      role: "user",
      status: "active",
      joinedAt: now(),
      lastActiveAt: now(),
    };
    store.users.set(user.uid, existing);
  }
  existing.status = "active";
  existing.lastActiveAt = now();

  socket.join("global");
  store.rooms.get("global").users.add(socket.id);
  store.sessions.get(socket.id).roomId = "global";

  socket.emit("joined_room", { room: cleanRoom(store.rooms.get("global")), messages: store.messages.get("global") });
  socket.to("global").emit("user_joined", { user: cleanUser(existing), roomId: "global" });
  io.emit("rooms_updated", Array.from(store.rooms.values()).map(cleanRoom));
  logAction("user_connected", { uid: user.uid, socketId: socket.id });

  socket.on("create_room", ({ name, key, isPrivate }, ack) => {
    const roomId = generateId();
    const room = {
      id: roomId,
      name: name || "New Room",
      ownerId: user.uid,
      users: new Set(),
      createdAt: now(),
      locked: false,
      key: isPrivate ? key || null : null,
      isPrivate: !!isPrivate,
    };
    store.rooms.set(roomId, room);
    store.messages.set(roomId, []);
    logAction("room_created", { roomId, name: room.name, by: user.uid });
    io.emit("rooms_updated", Array.from(store.rooms.values()).map(cleanRoom));
    if (ack) ack({ room: cleanRoom(room) });
  });

  socket.on("join_room", ({ roomId, key }, ack) => {
    const room = store.rooms.get(roomId);
    if (!room) return ack?.({ error: "Room not found" });
    if (room.locked) return ack?.({ error: "Room is locked" });
    if (room.isPrivate && room.key && room.key !== key) return ack?.({ error: "Invalid room key" });

    const session = store.sessions.get(socket.id);
    if (session?.roomId && session.roomId !== roomId) {
      socket.leave(session.roomId);
      const prevRoom = store.rooms.get(session.roomId);
      if (prevRoom) {
        prevRoom.users.delete(socket.id);
        socket.to(session.roomId).emit("user_left", { userId: user.uid, roomId: session.roomId });
      }
    }

    socket.join(roomId);
    room.users.add(socket.id);
    session.roomId = roomId;

    const messages = store.messages.get(roomId) || [];
    socket.emit("joined_room", { room: cleanRoom(room), messages });
    socket.to(roomId).emit("user_joined", { user: cleanUser(existing), roomId });
    io.emit("rooms_updated", Array.from(store.rooms.values()).map(cleanRoom));
    logAction("user_joined_room", { uid: user.uid, roomId });
    if (ack) ack({ room: cleanRoom(room), messages });
  });

  socket.on("leave_room", ({ roomId }, ack) => {
    const room = store.rooms.get(roomId);
    if (room) {
      room.users.delete(socket.id);
      socket.leave(roomId);
      socket.to(roomId).emit("user_left", { userId: user.uid, roomId });
    }
    const session = store.sessions.get(socket.id);
    if (session?.roomId === roomId) {
      session.roomId = "global";
      socket.join("global");
      store.rooms.get("global").users.add(socket.id);
    }
    io.emit("rooms_updated", Array.from(store.rooms.values()).map(cleanRoom));
    if (ack) ack({ ok: true });
  });

  socket.on("send_message", ({ roomId, type, text, emoji, gifUrl }, ack) => {
    const room = store.rooms.get(roomId);
    if (!room) return ack?.({ error: "Room not found" });
    if (!room.users.has(socket.id)) return ack?.({ error: "Not in room" });

    let payload;
    if (type === "text") payload = { type: "text", text: String(text || "").slice(0, 2000) };
    else if (type === "emoji") payload = { type: "emoji", emoji: emoji || "😀" };
    else if (type === "gif") payload = { type: "gif", gifUrl: gifUrl || "" };
    else return ack?.({ error: "Invalid message type" });

    const message = {
      id: generateId(),
      senderId: user.uid,
      senderName: user.name,
      senderPicture: user.picture,
      ...payload,
      timestamp: now(),
    };

    const msgs = store.messages.get(roomId);
    msgs.push(message);
    if (msgs.length > 500) msgs.shift();

    io.to(roomId).emit("new_message", { roomId, message });
    logAction("message_sent", { roomId, type, by: user.uid });
    if (ack) ack({ message });
  });

  socket.on("typing", ({ roomId, isTyping }) => {
    socket.to(roomId).emit("typing", { userId: user.uid, roomId, isTyping });
  });

  socket.on("disconnect", () => {
    const session = store.sessions.get(socket.id);
    if (session?.roomId) {
      const room = store.rooms.get(session.roomId);
      if (room) {
        room.users.delete(socket.id);
        socket.to(session.roomId).emit("user_left", { userId: user.uid, roomId: session.roomId });
      }
    }
    store.sessions.delete(socket.id);
    if (existing) {
      existing.status = "offline";
      existing.lastActiveAt = now();
    }
    io.emit("rooms_updated", Array.from(store.rooms.values()).map(cleanRoom));
    logAction("user_disconnected", { uid: user.uid, socketId: socket.id });
  });
});

// Serve static frontend in production
const possibleDistPaths = [
  path.join(__dirname, "../dist"),
  path.join(__dirname, "./dist"),
  path.resolve("dist"),
];
const distPath = possibleDistPaths.find((p) => {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
});

if (distPath) {
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.json({ status: "ConnectChat API is running", version: "4.3.0" });
  });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`ConnectChat server running on port ${PORT}`);
});

export { app, server };
