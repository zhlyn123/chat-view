<template>
  <aside class="friend-list">
    <div class="sidebar-title">
      <div>
        <p>消息</p>
        <strong>{{ store.username || "Chat" }}</strong>
      </div>
      <button class="logout-button" @click="logout">退出</button>
    </div>

    <form class="group-form" @submit.prevent="joinGroup">
      <input v-model="groupID" inputmode="numeric" placeholder="群 ID" />
      <button type="submit">加入</button>
    </form>

    <form class="group-form" @submit.prevent="createGroup">
      <input v-model="groupName" placeholder="群名称" />
      <button type="submit">创建</button>
      <div class="member-picker">
        <label
          v-for="user in store.users"
          :key="user.id"
          class="member-option"
        >
          <input
            v-model="selectedMemberIDs"
            type="checkbox"
            :value="user.id"
          />
          <span>{{ user.username }}</span>
        </label>
      </div>
    </form>

    <button
      v-for="conversation in store.conversations"
      :key="store.getConversationKey(conversation)"
      class="friend-item"
      :class="{
        selected:
          store.selectedUser &&
          store.getConversationKey(store.selectedUser) ===
            store.getConversationKey(conversation),
      }"
      @click="selectUser(conversation)"
    >
      <span class="avatar">
        {{ conversation.isGroup ? "群" : conversation.username?.slice(0, 1)?.toUpperCase() }}
      </span>
      <span class="friend-meta">
        <span class="friend-name">
          {{ conversation.username }}
          <small v-if="conversation.isGroup">群</small>
        </span>
        <span class="friend-state">
          {{ getStateText(conversation) }}
        </span>
      </span>
      <span
        v-if="!conversation.isGroup && store.onlineUsers[conversation.id]"
        class="online-dot"
      ></span>
      <span v-if="store.unread[store.getConversationKey(conversation)]" class="unread">
        {{ store.unread[store.getConversationKey(conversation)] }}
      </span>
    </button>
  </aside>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "../stores/user";

const store = useUserStore();
const router = useRouter();
const groupID = ref("");
const groupName = ref("");
const selectedMemberIDs = ref([]);

function selectUser(conversation) {
  store.selectUser(conversation);
  store.loadHistory(conversation);
}

async function joinGroup() {
  const group = await store.joinGroup(groupID.value);
  if (!group) return;
  groupID.value = "";
  selectUser(group);
}

async function createGroup() {
  const group = await store.createGroup(groupName.value, selectedMemberIDs.value);
  if (!group) return;
  groupName.value = "";
  selectedMemberIDs.value = [];
  selectUser(group);
}

async function logout() {
  await store.logout();
  router.push("/login");
}

function getStateText(conversation) {
  if (conversation.isGroup) return `群 ID ${conversation.id}`;
  return store.onlineUsers[conversation.id] ? "在线" : "离线";
}
</script>

<style scoped>
.friend-list {
  width: 260px;
  flex: 0 0 260px;
  box-sizing: border-box;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 14px;
  border: 0;
  border-radius: 0;
  background: color-mix(in srgb, var(--theme-end, #ffffff) 20%, rgba(255, 255, 255, 0.58));
  box-shadow: 0 24px 70px var(--theme-shadow, rgba(55, 66, 92, 0.12));
  backdrop-filter: blur(24px);
}

.sidebar-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 8px 16px;
  text-align: left;
}

.sidebar-title p {
  margin: 0;
  color: #9aa2b1;
  font-size: 13px;
}

.sidebar-title strong {
  display: block;
  margin-top: 2px;
  color: #111827;
  font-size: 24px;
  line-height: 1.2;
}

.logout-button {
  flex: 0 0 auto;
  border: 0;
  border-radius: 999px;
  padding: 7px 11px;
  color: #5f6878;
  background: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  cursor: pointer;
}

.logout-button:hover {
  color: #ff3b30;
}

.group-form {
  display: flex;
  position: relative;
  gap: 8px;
  margin: 0 0 12px;
  padding: 0 4px;
}

.group-form input {
  min-width: 0;
  flex: 1;
  border: 1px solid rgba(199, 205, 217, 0.85);
  border-radius: 12px;
  padding: 9px 10px;
  color: #111827;
  background: rgba(255, 255, 255, 0.82);
  outline: none;
}

.group-form input:focus {
  border-color: var(--theme-middle, rgba(10, 132, 255, 0.52));
}

.group-form button {
  border: 0;
  border-radius: 12px;
  padding: 0 11px;
  color: #fff;
  background: var(--theme-bubble, #0a84ff);
  font-weight: 700;
  cursor: pointer;
}

.member-picker {
  position: absolute;
  z-index: 4;
  top: calc(100% + 6px);
  left: 4px;
  right: 4px;
  display: none;
  max-height: 180px;
  overflow-y: auto;
  border: 1px solid rgba(199, 205, 217, 0.74);
  border-radius: 12px;
  padding: 6px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 18px 32px rgba(31, 41, 55, 0.16);
  backdrop-filter: blur(18px);
}

.group-form:focus-within .member-picker,
.member-picker:hover {
  display: grid;
  gap: 4px;
}

.member-option {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 9px;
  padding: 7px 8px;
  color: #1f2937;
  font-size: 13px;
  cursor: pointer;
}

.member-option:hover {
  background: rgba(10, 132, 255, 0.09);
}

.member-option input {
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
  margin: 0;
}

.friend-item {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
  border: 0;
  border-radius: 18px;
  padding: 10px;
  color: #1f2937;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.16s ease,
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.friend-item:hover {
  background: rgba(255, 255, 255, 0.68);
}

.friend-item.selected {
  background: color-mix(in srgb, var(--theme-end, #ffffff) 24%, rgba(255, 255, 255, 0.9));
  box-shadow: 0 12px 26px var(--theme-shadow, rgba(56, 65, 90, 0.12));
  transform: translateY(-1px);
}

.avatar {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  color: #fff;
  background: var(--theme-bubble, linear-gradient(135deg, #0a84ff, #65c7f7));
  font-weight: 800;
}

.friend-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.friend-name {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #111827;
  font-size: 15px;
  font-weight: 700;
}

.friend-name small {
  border-radius: 999px;
  padding: 1px 6px;
  color: var(--theme-start, #0a84ff);
  background: var(--theme-soft, rgba(10, 132, 255, 0.11));
  font-size: 11px;
  font-weight: 700;
}

.friend-state {
  color: #8a91a0;
  font-size: 12px;
}

.online-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: #34c759;
  box-shadow: 0 0 0 4px rgba(52, 199, 89, 0.16);
}

.unread {
  min-width: 20px;
  height: 20px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  color: #fff;
  background: #ff3b30;
  font-size: 12px;
  font-weight: 700;
}

@media (max-width: 820px) {
  .friend-list {
    width: 100%;
    max-height: 118px;
    flex: 0 0 118px;
    display: flex;
    gap: 10px;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 12px;
    border-radius: 0;
  }

  .sidebar-title {
    display: none;
  }

  .group-form {
    min-width: 178px;
    height: 94px;
    flex: 0 0 178px;
    box-sizing: border-box;
    align-items: center;
    margin: 0;
    padding: 10px;
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.58);
  }

  .friend-item {
    min-width: 178px;
    height: 94px;
  }
}
</style>
