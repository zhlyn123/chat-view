<template>
  <section class="chat-window" @click="closeActionMenu">
    <header class="chat-header">
      <div>
        <p class="eyebrow">
          {{ store.selectedUser?.isGroup ? "群聊" : "私聊" }}
        </p>
        <h2>{{ store.selectedUser?.username }}</h2>
      </div>
      <span
        class="status-pill"
        :class="{ online: isSelectedOnline }"
      >
        {{ selectedStateText }}
      </span>
    </header>

    <button v-if="canLoadMore" class="load-more" @click.stop="loadMore">
      加载更多
    </button>

    <div class="messages" ref="msgContainer" @scroll="closeActionMenu">
      <div
        v-for="(msg, index) in currentMessages"
        :key="msg.id || `${msg.sender_id}-${index}-${msg.content}`"
        class="message-row"
        :class="isMyMessage(msg) ? 'me' : 'other'"
        @contextmenu.prevent.stop="openActionMenu($event, msg)"
        @mousedown.right.prevent.stop="openActionMenu($event, msg)"
      >
        <div
          class="message-bubble"
          :class="{ selected: actionMenu.message === msg }"
          @contextmenu.prevent.stop="openActionMenu($event, msg)"
          @mousedown.right.prevent.stop="openActionMenu($event, msg)"
          @pointerdown.stop="startLongPress($event, msg)"
          @pointermove="cancelLongPress"
          @pointerup="cancelLongPress"
          @pointercancel="cancelLongPress"
          @pointerleave="cancelLongPress"
        >
          <span class="sender-name">
            {{ getSenderName(msg) }}
          </span>
          <span class="message-content">{{ msg.content }}</span>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <transition name="menu-pop">
        <div
          v-if="actionMenu.visible"
          class="action-menu"
          :style="menuStyle"
          @click.stop
          @contextmenu.prevent.stop
        >
          <button
            v-if="canRevokeMessage(actionMenu.message)"
            class="danger"
            @click="revoke(actionMenu.message)"
          >
            <span>撤回</span>
          </button>
          <button @click="copyMessage(actionMenu.message?.content)">
            <span>复制</span>
          </button>
        </div>
      </transition>
    </Teleport>

    <form class="composer" @submit.prevent="sendMessage">
      <input v-model="input" placeholder="输入消息..." />
      <button type="submit" :disabled="!input.trim()">发送</button>
    </form>
  </section>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useUserStore } from "../stores/user";

const store = useUserStore();
const input = ref("");
const msgContainer = ref(null);
const longPressTimer = ref(null);
const actionMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  message: null,
});

const currentMessages = computed(() => {
  if (!store.selectedUser) return [];
  const chatKey = store.getConversationKey(store.selectedUser);
  return (store.messages[chatKey] || []).filter((message) =>
    store.messageBelongsToConversation(message, store.selectedUser),
  );
});

const canLoadMore = computed(
  () =>
    store.selectedUser &&
    currentMessages.value.length >= store.pageSize &&
    store.hasMore[store.getConversationKey(store.selectedUser)] !== false,
);

const menuStyle = computed(() => ({
  left: `${actionMenu.value.x}px`,
  top: `${actionMenu.value.y}px`,
}));

const isSelectedOnline = computed(
  () =>
    store.selectedUser &&
    !store.selectedUser.isGroup &&
    store.onlineUsers[store.selectedUser.id],
);

const selectedStateText = computed(() => {
  if (!store.selectedUser) return "";
  if (store.selectedUser.isGroup) return `群 ID ${store.selectedUser.id}`;
  return isSelectedOnline.value ? "在线" : "离线";
});

watch(currentMessages, () => {
  nextTick(() => {
    if (msgContainer.value) {
      msgContainer.value.scrollTop = msgContainer.value.scrollHeight;
    }
  });
});

function sendMessage() {
  const content = input.value.trim();
  if (!content) return;
  store.sendMessage(content);
  input.value = "";
}

function openActionMenu(event, msg) {
  event.preventDefault();
  event.stopPropagation();
  cancelLongPress();
  const menuWidth = 168;
  const menuHeight = canRevokeMessage(msg) ? 96 : 52;
  actionMenu.value = {
    visible: true,
    x: clampMenuPosition(event.clientX, window.innerWidth, menuWidth),
    y: clampMenuPosition(event.clientY, window.innerHeight, menuHeight),
    message: msg,
  };
}

function clampMenuPosition(position, viewportSize, menuSize) {
  return Math.max(8, Math.min(position, viewportSize - menuSize - 8));
}

function startLongPress(event, msg) {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  cancelLongPress();
  longPressTimer.value = window.setTimeout(() => {
    openActionMenu(event, msg);
  }, 520);
}

function cancelLongPress() {
  if (!longPressTimer.value) return;
  window.clearTimeout(longPressTimer.value);
  longPressTimer.value = null;
}

function closeActionMenu() {
  actionMenu.value.visible = false;
}

function isMyMessage(msg) {
  return Number(getSenderId(msg)) === Number(store.me);
}

function getSenderId(msg) {
  return (
    msg?.sender_id ??
    msg?.senderId ??
    msg?.senderID ??
    msg?.SenderID ??
    msg?.sender?.id
  );
}

function getSenderName(msg) {
  if (isMyMessage(msg)) return "我";
  if (store.selectedUser?.isGroup) return store.getUserName(getSenderId(msg));
  return store.selectedUser?.username || store.getUserName(getSenderId(msg));
}

function getMessageId(msg) {
  return msg?.id ?? msg?.ID ?? msg?.message_id ?? msg?.MessageID;
}

function canRevokeMessage(msg) {
  return isMyMessage(msg) && !!getMessageId(msg);
}

async function revoke(msg) {
  const id = getMessageId(msg);
  if (!id) return;
  await store.revokeMessage(id);
  closeActionMenu();
}

async function copyMessage(content) {
  if (!content) return;
  await navigator.clipboard?.writeText(content);
  closeActionMenu();
}

async function loadMore() {
  if (!store.selectedUser) return;
  await store.loadHistory(store.selectedUser);
}

function closeActionMenuFromWindow() {
  closeActionMenu();
}

onMounted(() => {
  window.addEventListener("click", closeActionMenuFromWindow);
  window.addEventListener("scroll", closeActionMenuFromWindow, true);
  window.addEventListener("resize", closeActionMenuFromWindow);
});

onBeforeUnmount(() => {
  cancelLongPress();
  window.removeEventListener("click", closeActionMenuFromWindow);
  window.removeEventListener("scroll", closeActionMenuFromWindow, true);
  window.removeEventListener("resize", closeActionMenuFromWindow);
});
</script>

<style scoped>
.chat-window {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 0;
  border-left: 1px solid rgba(210, 214, 224, 0.62);
  border-radius: 0;
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--theme-end, #ffffff) 32%, rgba(255, 255, 255, 0.78)),
      rgba(246, 248, 252, 0.82)
    ),
    rgba(255, 255, 255, 0.72);
  box-shadow: 0 24px 70px var(--theme-shadow, rgba(55, 66, 92, 0.18));
  backdrop-filter: blur(24px);
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 24px 18px;
  border-bottom: 1px solid rgba(210, 214, 224, 0.62);
  background: color-mix(in srgb, var(--theme-end, #ffffff) 24%, rgba(255, 255, 255, 0.58));
}

.chat-header h2 {
  margin: 0;
  color: #111827;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0;
}

.eyebrow {
  margin: 0 0 2px;
  color: #8d94a3;
  font-size: 12px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  color: #8a91a0;
  background: rgba(142, 149, 163, 0.12);
  font-size: 13px;
}

.status-pill.online {
  color: #0f8f4b;
  background: var(--theme-soft, rgba(52, 199, 89, 0.14));
}

.load-more {
  align-self: center;
  margin: 14px 0 0;
  border: 0;
  border-radius: 999px;
  padding: 7px 14px;
  color: #4b5563;
  background: color-mix(in srgb, var(--theme-end, #ffffff) 22%, rgba(255, 255, 255, 0.74));
  box-shadow: 0 8px 22px var(--theme-shadow, rgba(56, 65, 90, 0.08));
  cursor: pointer;
}

.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 20px 22px;
  scroll-behavior: smooth;
}

.message-row {
  display: flex;
  margin: 8px 0;
}

.message-row.me {
  justify-content: flex-end;
}

.message-row.other {
  justify-content: flex-start;
}

.message-bubble {
  max-width: min(68%, 560px);
  display: flex;
  flex-direction: column;
  gap: 3px;
  border-radius: 22px;
  padding: 10px 14px 11px;
  user-select: none;
  cursor: default;
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease,
    filter 0.16s ease;
}

.message-bubble:hover,
.message-bubble.selected {
  transform: translateY(-1px);
  filter: brightness(1.02);
}

.me .message-bubble {
  color: #fff;
  border-bottom-right-radius: 7px;
  background: var(--theme-bubble, linear-gradient(135deg, #0a84ff, #36a3ff));
  box-shadow: 0 12px 28px var(--theme-shadow, rgba(10, 132, 255, 0.25));
}

.other .message-bubble {
  color: #172033;
  border-bottom-left-radius: 7px;
  background: color-mix(in srgb, var(--theme-end, #ffffff) 16%, rgba(255, 255, 255, 0.92));
  box-shadow: 0 10px 28px var(--theme-shadow, rgba(71, 84, 112, 0.12));
}

.sender-name {
  font-size: 11px;
  opacity: 0.72;
}

.message-content {
  font-size: 15px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  text-align: left;
}

.action-menu {
  position: fixed;
  z-index: 30;
  width: 156px;
  padding: 7px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 16px;
  background: color-mix(in srgb, var(--theme-end, #ffffff) 18%, rgba(255, 255, 255, 0.78));
  box-shadow:
    0 22px 48px rgba(31, 41, 55, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(24px) saturate(1.5);
}

.action-menu button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 0;
  border-radius: 11px;
  padding: 10px 11px;
  color: #111827;
  background: transparent;
  font-size: 14px;
  cursor: pointer;
}

.action-menu button:hover {
  background: rgba(10, 132, 255, 0.11);
}

.action-menu .danger {
  color: #ff3b30;
}

.menu-pop-enter-active,
.menu-pop-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.14s ease;
}

.menu-pop-enter-from,
.menu-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.96);
}

.composer {
  display: flex;
  gap: 10px;
  padding: 14px 16px 16px;
  border-top: 1px solid var(--theme-border, rgba(210, 214, 224, 0.62));
  background: color-mix(in srgb, var(--theme-end, #ffffff) 20%, rgba(255, 255, 255, 0.62));
}

.composer input {
  flex: 1;
  min-width: 0;
  border: 1px solid rgba(199, 205, 217, 0.85);
  border-radius: 999px;
  padding: 12px 16px;
  color: #111827;
  background: rgba(255, 255, 255, 0.9);
  font-size: 15px;
  outline: none;
}

.composer input:focus {
  border-color: var(--theme-middle, rgba(10, 132, 255, 0.52));
  box-shadow: 0 0 0 4px var(--theme-soft, rgba(10, 132, 255, 0.12));
}

.composer button {
  border: 0;
  border-radius: 999px;
  padding: 0 18px;
  color: #fff;
  background: var(--theme-bubble, #0a84ff);
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 24px var(--theme-shadow, rgba(10, 132, 255, 0.24));
}

.composer button:disabled {
  cursor: not-allowed;
  background: #b7c0ce;
  box-shadow: none;
}

@media (max-width: 720px) {
  .chat-window {
    flex: 1 1 auto;
    border-left: 0;
    border-top: 1px solid rgba(210, 214, 224, 0.62);
    border-radius: 0;
  }

  .chat-header {
    padding: 18px 18px 14px;
  }

  .messages {
    padding: 14px 14px 18px;
  }

  .message-bubble {
    max-width: 82%;
  }
}
</style>
