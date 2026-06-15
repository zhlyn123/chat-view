<template>
  <main class="chat-page">
    <ThemePicker />
    <div class="chat-shell">
      <FriendList />
      <ChatWindow v-if="store.selectedUser" />
      <section v-else class="empty-chat">
        <div class="empty-mark"></div>
        <h2>选择一个会话</h2>
        <p>从左侧列表进入聊天。</p>
      </section>
    </div>
  </main>
</template>

<script setup>
import { onMounted } from "vue";
import FriendList from "../components/FriendList.vue";
import ChatWindow from "../components/ChatWindow.vue";
import ThemePicker from "../components/ThemePicker.vue";
import { useUserStore } from "../stores/user";

const store = useUserStore();

onMounted(() => {
  const token = localStorage.getItem("token");
  if (token) {
    store.fetchUserInfo();
    store.initWebSocket();
    store.fetchUsers();
    store.fetchGroups();
    store.fetchUnread();
  }
});
</script>

<style scoped>
.chat-page {
  height: 100dvh;
  min-height: 0;
  box-sizing: border-box;
  padding: 0;
  overflow: hidden;
  background: var(--theme-page, linear-gradient(135deg, #eef3fb, #f8fafc 42%, #edf1f7));
}

.chat-shell {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  margin: 0;
  display: flex;
  gap: 0;
}

.empty-chat {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 0;
  color: #6b7280;
  background: var(--theme-glass, rgba(255, 255, 255, 0.58));
  box-shadow: 0 24px 70px var(--theme-shadow, rgba(55, 66, 92, 0.12));
  backdrop-filter: blur(24px);
}

.empty-mark {
  width: 74px;
  height: 74px;
  border-radius: 24px;
  background: var(--theme-bubble, linear-gradient(135deg, #0a84ff, #65c7f7));
  box-shadow: 0 18px 40px var(--theme-shadow, rgba(10, 132, 255, 0.24));
}

.empty-chat h2 {
  margin: 18px 0 6px;
  color: #111827;
  font-size: 24px;
  letter-spacing: 0;
}

.empty-chat p {
  margin: 0;
  font-size: 14px;
}

@media (max-width: 820px) {
  .chat-page {
    padding: 0;
  }

  .chat-shell {
    height: 100%;
    min-height: 0;
    flex-direction: column;
  }

  .empty-chat {
    flex: 1;
    min-height: 420px;
  }
}
</style>
