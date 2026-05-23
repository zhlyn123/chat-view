<template>
  <div class="chat-app">
    <FriendList />
    <ChatWindow v-if="store.selectedUser" />
  </div>
</template>

<script setup>
import FriendList from "../components/FriendList.vue";
import ChatWindow from "../components/ChatWindow.vue";
import { onMounted } from "vue";
import { useUserStore } from "../stores/user";

const store = useUserStore();

onMounted(async () => {
  await store.fetchUserInfo();
  await store.fetchUsers();
  store.selectUser(store.users[0] || null);
  store.initWebSocket();
  console.log(store.users);
  
});
</script>

<style>
.chat-app {
  display: flex;
  gap: 20px;
  height: 500px;
}
</style>
