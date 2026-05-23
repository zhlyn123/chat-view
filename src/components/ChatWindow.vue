<template>
  <div class="chat-window">
    <div class="messages" ref="msgContainer">
      <div
        v-for="msg in currentMessages"
        :key="msg.id"
        :class="msg.sender_id === store.me ? 'me' : 'other'"
      >
        <strong
          >{{
            msg.sender_id === store.me ? "我" : store.selectedUser.username
          }}:</strong
        >
        {{ msg.content }}
      </div>
    </div>
    <input
      v-model="input"
      @keyup.enter="sendMessage"
      placeholder="输入消息..."
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from "vue";
import { useUserStore } from "../stores/user";

const store = useUserStore();
const input = ref("");
const msgContainer = ref(null);

const currentMessages = computed(() =>
  store.selectedUser ? store.messages[store.selectedUser.id] || [] : [],
);

const sendMessage = () => {
  if (!input.value || !store.selectedUser) return;
  store.sendMessage({
    sender_id: store.me,
    receiver_id: store.selectedUser.ID,
    content: input.value,
  });
  input.value = "";
};

watch(currentMessages, () => {
  nextTick(() => {
    if (msgContainer.value)
      msgContainer.value.scrollTop = msgContainer.value.scrollHeight;
  });
});
</script>

<style>
.chat-window {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid #ccc;
}
.messages {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 10px;
}
.me {
  text-align: right;
  color: blue;
}
.other {
  text-align: left;
  color: green;
}
input {
  padding: 5px;
}
</style>
