import { defineStore } from "pinia";
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8181",
});

// 自动带 token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const useUserStore = defineStore("user", {
  state: () => ({
    me: 0,
    username: "",
    token: "",
    users: [], // 好友列表
    onlineUsers: {}, // 在线好友 map
    unread: {}, // 未读消息 map
    selectedUser: null, // 当前聊天对象
    messages: {}, // map[userID]=[]
    ws: null, // WebSocket
  }),
  actions: {
    async login(username, password) {
      const res = await API.post("/login", { username, password });
      this.token = res.data.token;
      this.me = res.data.user_id;
      this.username = username;
      localStorage.setItem("token", this.token);
      localStorage.setItem("user_id", this.me);
    },
    async register(username, password) {
      await API.post("/register", { username, password });
    },
    async fetchUserInfo() {
      const res = await API.get("/api/userinfo");
      this.me = res.data.id;
      this.username = res.data.Username;
    },
    async fetchUsers() {
      const res = await API.get("/api/users");
      console.log(res.data);
      this.users = res.data.filter((u) => u.ID !== this.me);
    },
    selectUser(user) {
      this.selectedUser = user;
      console.log(user);
      
      this.unread[user.ID] = 0;
      if (!this.messages[user.ID]) this.messages[user.ID] = [];
    },
    addMessage(msg) {
      const uid = msg.sender_id;
      if (!this.messages[uid]) this.messages[uid] = [];
      this.messages[uid].push(msg);
      if (!this.selectedUser || this.selectedUser.ID !== uid) {
        this.unread[uid] = (this.unread[uid] || 0) + 1;
      }
    },
    setOnlineUsers(list) {
      this.onlineUsers = {};
      Object.entries(list).forEach(
        ([id, name]) => (this.onlineUsers[id] = name),
      );
    },
    initWebSocket() {
      if (!this.token) return;
      this.ws = new WebSocket(`ws://localhost:8181/ws?token=${this.token}`);
      this.ws.onopen = () => console.log("WS connected");
      this.ws.onclose = () => setTimeout(() => this.initWebSocket(), 3000);
      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "online_users") this.setOnlineUsers(data.onlineUsers);
        else this.addMessage(data);
      };
    },
    sendMessage(msg) {
      if (this.ws) this.ws.send(JSON.stringify(msg));
    },
  },
});
