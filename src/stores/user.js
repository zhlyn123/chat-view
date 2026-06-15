import { defineStore } from "pinia";
import * as api from "../api";

export const useUserStore = defineStore("user", {
  state: () => ({
    me: Number(localStorage.getItem("user_id")) || 0,
    username: localStorage.getItem("username") || "",
    token: localStorage.getItem("token") || "",
    users: [],
    groups: [],
    onlineUsers: {},
    unread: {},
    unreadTotals: {},
    selectedUser: null,
    messages: {},
    ws: null,
    send: null,
    pageSize: 20,
    hasMore: {},
  }),
  getters: {
    conversations: (state) => [...state.users, ...state.groups],
  },
  actions: {
    async login(username, password) {
      const res = await api.login(username, password);
      this.token = res.data.token;
      this.me = res.data.user_id;
      this.username = res.data.username || username;
      localStorage.setItem("token", this.token);
      localStorage.setItem("user_id", this.me);
      localStorage.setItem("username", this.username);
    },
    async register(username, password) {
      await api.register(username, password);
    },
    async fetchUserInfo() {
      const res = await api.getUserInfo();
      this.me = res.data.id;
      this.username = res.data.username;
      localStorage.setItem("user_id", this.me);
      localStorage.setItem("username", this.username);
    },
    async fetchUsers() {
      const res = await api.getAllUsers();
      this.users = (res.data || []).filter((user) => user.id !== this.me);
      this.onlineUsers = this.users.reduce((onlineUsers, user) => {
        if (user.online) onlineUsers[user.id] = user.username;
        return onlineUsers;
      }, {});
    },
    async fetchUnread() {
      try {
        const res = await api.getUnreadSummary();
        this.unread = this.normalizeUnreadSummary(res.data || {});
      } catch {
        const res = await api.getUnreadMessages();
        this.unread = Object.entries(res.data || {}).reduce(
          (unread, [id, count]) => {
            unread[`user:${Number(id)}`] = Number(count);
            return unread;
          },
          {},
        );
      }
    },
    async fetchGroups() {
      const res = await api.getGroups();
      this.groups = (res.data || []).map((group) => this.normalizeGroup(group));
    },
    async createGroup(name, memberIDs = []) {
      const groupName = name.trim();
      if (!groupName) return null;
      const res = await api.createGroup(groupName, memberIDs);
      const group = this.upsertGroup(res.data);
      return group;
    },
    async joinGroup(groupID) {
      const id = Number(groupID);
      if (!Number.isInteger(id) || id <= 0) return null;
      const res = await api.joinGroup(id);
      const group = this.upsertGroup(res.data);
      return group;
    },
    async leaveGroup(groupID) {
      await api.leaveGroup(groupID);
      const chatKey = `group:${Number(groupID)}`;
      this.groups = this.groups.filter((group) => group.id !== Number(groupID));
      delete this.messages[chatKey];
      delete this.unread[chatKey];
      delete this.hasMore[chatKey];
      if (this.selectedUser && this.getConversationKey(this.selectedUser) === chatKey) {
        this.selectedUser = null;
      }
    },
    selectUser(user) {
      if (!user) return;
      const chatKey = this.getConversationKey(user);
      this.selectedUser = user;
      if (!this.messages[chatKey]) this.messages[chatKey] = [];
      this.markConversationRead(user);
      if (this.hasMore[chatKey] === undefined) this.hasMore[chatKey] = true;
    },
    addMessage(msg, targetChatKey = "") {
      const normalized = this.normalizeMessage(msg);
      const chatKey = targetChatKey || this.getMessageChatKey(normalized);
      if (!chatKey) return;
      if (!this.messages[chatKey]) this.messages[chatKey] = [];
      if (this.isDuplicateMessage(chatKey, normalized)) return;

      this.messages[chatKey].push(normalized);
      if (
        !this.selectedUser ||
        this.getConversationKey(this.selectedUser) !== chatKey
      ) {
        this.unread[chatKey] = (this.unread[chatKey] || 0) + 1;
      } else {
        this.markConversationRead(this.selectedUser);
      }
    },
    setOnlineUsers(list = {}) {
      this.onlineUsers = {};
      Object.entries(list).forEach(([id, name]) => {
        this.onlineUsers[id] = name;
      });
    },
    async loadHistory(target, isGroup = false) {
      const conversation =
        typeof target === "object" ? target : { id: target, isGroup };
      const chatKey = this.getConversationKey(conversation);
      if (!conversation.id || this.hasMore[chatKey] === false) return;
      const existing = this.messages[chatKey] || [];
      const beforeID = this.getOldestMessageID(existing);
      const res = await api.getMessageHistory(
        conversation.id,
        !!conversation.isGroup,
        beforeID,
        this.pageSize,
      );
      const history = (res.data || []).map((msg) => this.normalizeMessage(msg));
      const existingIDs = new Set(
        existing.map((msg) => msg.id).filter((id) => id !== undefined),
      );

      this.messages[chatKey] = [
        ...history.filter((msg) => !msg.id || !existingIDs.has(msg.id)),
        ...existing,
      ];
      this.hasMore[chatKey] = history.length >= this.pageSize;
    },
    initWebSocket() {
      if (!this.token) return;
      const connect = () => {
        this.ws = new WebSocket(
          `ws://localhost:8181/ws?token=${encodeURIComponent(this.token)}`,
        );
        this.send = (msg) => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(msg));
          }
        };
        this.ws.onopen = () => console.log("WS connected");
        this.ws.onclose = () => setTimeout(connect, 3000);
        this.ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "online") this.setOnlineUsers(data.onlineUser);
          else if (data.type === "revoke") this.removeMessage(data.message_id);
          else this.addMessage(data);
        };
      };
      connect();
    },
    sendMessage(content) {
      if (!this.selectedUser) return;
      const outgoing = {
        receiver_id: this.selectedUser.id,
        content,
        is_group: !!this.selectedUser.isGroup,
      };
      this.send?.(outgoing);
      this.addMessage({
        ...outgoing,
        sender_id: this.me,
        created_at: new Date().toISOString(),
      }, this.getConversationKey(this.selectedUser));
    },
    async logout() {
      try {
        if (this.token) await api.logout();
      } catch (error) {
        console.warn("logout failed", error);
      }
      if (this.ws) {
        this.ws.onclose = null;
        this.ws.close(1000, "logout");
      }
      localStorage.removeItem("token");
      localStorage.removeItem("user_id");
      localStorage.removeItem("username");
      this.me = 0;
      this.username = "";
      this.token = "";
      this.users = [];
      this.groups = [];
      this.onlineUsers = {};
      this.unread = {};
      this.unreadTotals = {};
      this.selectedUser = null;
      this.messages = {};
      this.ws = null;
      this.send = null;
      this.hasMore = {};
    },
    async revokeMessage(messageID) {
      await api.revokeMessage(messageID);
      this.removeMessage(messageID);
    },
    removeMessage(messageID) {
      Object.keys(this.messages).forEach((chatKey) => {
        this.messages[chatKey] = this.messages[chatKey].filter(
          (message) => Number(message.id) !== Number(messageID),
        );
      });
    },
    normalizeMessage(msg) {
      const rawIsGroup = msg.is_group ?? msg.isGroup ?? msg.IsGroup;
      return {
        ...msg,
        id: msg.id ?? msg.ID,
        sender_id: msg.sender_id ?? msg.senderId ?? msg.senderID ?? msg.SenderID,
        receiver_id:
          msg.receiver_id ?? msg.receiverId ?? msg.receiverID ?? msg.ReceiverID,
        is_group: this.toBoolean(rawIsGroup),
        has_is_group: rawIsGroup !== undefined,
        created_at: msg.created_at ?? msg.createdAt ?? msg.CreatedAt,
      };
    },
    getConversationKey(conversation) {
      return `${conversation?.isGroup ? "group" : "user"}:${Number(
        conversation?.id,
      )}`;
    },
    normalizeUnreadSummary(summary) {
      const unread = {};
      Object.entries(summary.users || {}).forEach(([id, count]) => {
        if (Number(count) > 0) unread[`user:${Number(id)}`] = Number(count);
      });
      Object.entries(summary.groups || {}).forEach(([id, count]) => {
        if (Number(count) > 0) unread[`group:${Number(id)}`] = Number(count);
      });
      return unread;
    },
    normalizeGroup(group) {
      return {
        ...group,
        id: group.id ?? group.ID,
        username: group.name ?? group.username ?? `群聊 ${group.id ?? group.ID}`,
        isGroup: true,
      };
    },
    upsertGroup(group) {
      const normalized = this.normalizeGroup(group);
      const index = this.groups.findIndex((item) => item.id === normalized.id);
      if (index >= 0) this.groups[index] = normalized;
      else this.groups.push(normalized);
      return normalized;
    },
    async markConversationRead(conversation) {
      const chatKey =
        typeof conversation === "string"
          ? conversation
          : this.getConversationKey(conversation);
      const target =
        typeof conversation === "string"
          ? this.parseConversationKey(conversation)
          : conversation;
      this.unread[chatKey] = 0;
      if (!target?.id) return;
      try {
        await api.markMessagesRead(target.id, !!target.isGroup);
      } catch (error) {
        console.warn("mark read failed", error);
      }
    },
    parseConversationKey(chatKey) {
      const [type, id] = chatKey.split(":");
      return {
        id: Number(id),
        isGroup: type === "group",
      };
    },
    getMessageChatKey(msg) {
      if (this.isGroupMessage(msg)) return `group:${Number(msg.receiver_id)}`;
      if (Number(msg.sender_id) === Number(this.me)) {
        return `user:${Number(msg.receiver_id)}`;
      }
      return `user:${Number(msg.sender_id)}`;
    },
    messageBelongsToConversation(msg, conversation) {
      if (!conversation) return false;
      const normalized = this.normalizeMessage(msg);
      if (conversation.isGroup) {
        return (
          this.isGroupMessage(normalized) &&
          Number(normalized.receiver_id) === Number(conversation.id)
        );
      }
      if (this.isGroupMessage(normalized)) return false;
      const otherUserID =
        Number(normalized.sender_id) === Number(this.me)
          ? Number(normalized.receiver_id)
          : Number(normalized.sender_id);
      return otherUserID === Number(conversation.id);
    },
    isGroupMessage(msg) {
      const rawIsGroup = msg.is_group ?? msg.isGroup ?? msg.IsGroup;
      if (msg.has_is_group || rawIsGroup !== undefined) {
        return this.toBoolean(rawIsGroup);
      }
      const receiverID = Number(
        msg.receiver_id ?? msg.receiverId ?? msg.receiverID ?? msg.ReceiverID,
      );
      if (
        this.selectedUser?.isGroup &&
        Number(this.selectedUser.id) === receiverID
      ) {
        return true;
      }
      return this.groups.some((group) => Number(group.id) === receiverID);
    },
    toBoolean(value) {
      if (typeof value === "boolean") return value;
      if (typeof value === "string") return value.toLowerCase() === "true";
      return !!value;
    },
    getUserName(userID) {
      const id = Number(userID);
      if (id === Number(this.me)) return "我";
      const user = this.users.find((item) => Number(item.id) === id);
      return user?.username || this.onlineUsers[id] || `用户 ${id}`;
    },
    getOldestMessageID(messages) {
      const ids = messages
        .map((msg) => Number(msg.id))
        .filter((id) => Number.isFinite(id) && id > 0);
      return ids.length ? Math.min(...ids) : 0;
    },
    isDuplicateMessage(chatKey, msg) {
      if (!msg.id) return false;
      return this.messages[chatKey].some((item) => item.id === msg.id);
    },
  },
});
