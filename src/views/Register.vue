<template>
  <div class="register-container">
    <h2>注册</h2>
    <input v-model="username" placeholder="用户名" />
    <input v-model="password" type="password" placeholder="密码" />
    <button @click="registerUser">注册</button>
    <p v-if="error" class="error">{{ error }}</p>
    <p>已有账号? <a @click.prevent="goLogin" href="#">登录</a></p>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "../stores/user";
import { getApiErrorMessage } from "../api";

const router = useRouter();
const store = useUserStore();

const username = ref("");
const password = ref("");
const error = ref("");

const registerUser = async () => {
  try {
    await store.register(username.value, password.value);
    router.push("/login");
  } catch (err) {
    error.value = getApiErrorMessage(err, "注册失败");
  }
};

const goLogin = () => router.push("/login");
</script>

<style>
.register-container {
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
