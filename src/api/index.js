const BASE_URL = "http://localhost:8181";

export async function fetchAPI(path, options = {}) {
  const token = localStorage.getItem("token");
  options.headers = {
    ...options.headers,
    Authorization: `Bearer ${token}`,
  };
  const res = await fetch(`${BASE_URL}${path}`, options);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// 用户
export const getUserInfo = () => fetchAPI("/api/userinfo");
export const getAllUsers = () => fetchAPI("/api/users");

// 消息
export const getMessageHistory = (targetID, page = 1, pageSize = 20) =>
  fetchAPI(
    `/messages/history?target_id=${targetID}&page=${page}&page_size=${pageSize}`,
  );
export const register = (username, password) =>
  fetchAPI("/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
