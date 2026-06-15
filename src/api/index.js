import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:8181" });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const login = (username, password) =>
  API.post("/login", { username, password });
export const register = (username, password) =>
  API.post("/register", { username, password });
export const getUserInfo = () => API.get("/api/userinfo");
export const logout = () => API.post("/api/logout");
export const getAllUsers = () => API.get("/api/users");
export const getMessageHistory = (
  targetID,
  isGroup = false,
  beforeID = 0,
  limit = 20,
) =>
  API.get("/api/messages/history", {
    params: {
      target_id: targetID,
      is_group: isGroup,
      before_id: beforeID,
      limit,
    },
  });
export const getUnreadMessages = () => API.get("/api/messages/unread");
export const getUnreadSummary = () => API.get("/api/messages/unread/summary");
export const markMessagesRead = (targetID, isGroup = false) =>
  API.post("/api/messages/read", {
    target_id: targetID,
    is_group: isGroup,
  });
export const revokeMessage = (messageID) =>
  API.post("/api/messages/revoke", null, {
    params: {
      message_id: messageID,
    },
  });
export const getGroups = () => API.get("/api/groups");
export const createGroup = (name, memberIDs = []) =>
  API.post("/api/groups", { name, member_ids: memberIDs });
export const joinGroup = (groupID) =>
  API.post("/api/groups/join", { group_id: groupID });
export const leaveGroup = (groupID) =>
  API.post("/api/groups/leave", { group_id: groupID });
export const getGroupMembers = (groupID) =>
  API.get(`/api/groups/${groupID}/members`);

export const getApiErrorMessage = (error, fallback = "请求失败") =>
  error?.response?.data?.error || error?.response?.data?.msg || fallback;
