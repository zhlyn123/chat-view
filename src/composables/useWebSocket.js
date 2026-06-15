import { useUserStore } from "../stores/user";

let wsInstance = null;
let reconnectTimer = null;
let isManualClose = false;

export function useWebSocket() {
  const store = useUserStore();
  const reconnectInterval = 3000;

  const connect = () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.close();
    }

    wsInstance = new WebSocket(
      `ws://localhost:8181/ws?token=${encodeURIComponent(token)}`,
    );
    store.ws = wsInstance;
    store.send = (msg) => {
      if (wsInstance?.readyState === WebSocket.OPEN) {
        wsInstance.send(JSON.stringify(msg));
      }
    };

    wsInstance.onopen = () => {
      console.log("WS connected");
      isManualClose = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };

    wsInstance.onclose = (event) => {
      console.log("WS closed", event.code);
      if (!isManualClose && event.code !== 1000) {
        reconnectTimer = setTimeout(connect, reconnectInterval);
      }
    };

    wsInstance.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "online") store.setOnlineUsers(data.onlineUser);
      else if (data.type === "revoke") store.removeMessage(data.message_id);
      else store.addMessage(data);
    };

    wsInstance.onerror = console.error;
  };

  if (!wsInstance || wsInstance.readyState === WebSocket.CLOSED) {
    connect();
  }

  const cleanup = () => {
    isManualClose = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.close(1000, "cleanup");
    }
  };

  return {
    ws: wsInstance,
    send: store.send,
    cleanup,
  };
}
