<template>
  <div class="friend-list">
    <div
      v-for="user in store.users"
      :key="user.id" 
      :class="{ selected: store.selectedUser?.id === user.id }"
      @click="store.selectUser(user)"
    >
      {{ user.username }}
      <span v-if="store.onlineUsers[user.id]" class="online-dot"></span>
      <span v-if="store.unread[user.id]" class="unread">{{
        store.unread[user.id]
      }}</span>
    </div>
  </div>
</template>

<script setup>
import { useUserStore } from "../stores/user";
const store = useUserStore();

</script>

<style>
.friend-list {
  width: 200px;
  border: 1px solid #ccc;
  padding: 10px;
}
.friend-list div {
  cursor: pointer;
  padding: 5px;
  margin-bottom: 2px;
}
.selected {
  background: #eef;
}
.online-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  background: green;
  border-radius: 50%;
  margin-left: 5px;
}
.unread {
  color: red;
  margin-left: 5px;
}
</style>
