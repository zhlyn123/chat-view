<template>
  <div class="login-container">
    <h2>登录</h2>
    <input v-model="username" placeholder="用户名" />
    <input v-model="password" type="password" placeholder="密码" />
    <button @click="loginUser">登录</button>
    <p v-if="error" class="error">{{ error }}</p>
    <p>还没账号? <a @click.prevent="goRegister" href="#">注册</a></p>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "../stores/user";
import { getApiErrorMessage } from "../api";

const router = useRouter();
const store = useUserStore();

const username = ref("");
const password = ref("");
const error = ref("");

const loginUser = async () => {
  error.value = "";
  try {
    await store.login(username.value, password.value);
    router.push("/chat");
  } catch (err) {
    error.value = getApiErrorMessage(err, "登录失败");
  }
};

const goRegister = () => router.push("/register");

onMounted(() => {
  if (store.token) router.push("/chat");
});
</script>

<style>
.login-container {
  width: 300px;
  margin: 100px auto;
  display: flex;
  flex-direction: column;
}
input,
button {
  margin-bottom: 10px;
  padding: 5px;
}
.error {
  color: red;
}
</style>
