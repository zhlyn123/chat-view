import { store } from '../store'

let wsInstance = null  // 改为全局变量
let reconnectTimer = null
let isManualClose = false

export function useWebSocket() {
  const reconnectInterval = 3000

  const connect = () => {
    const token = localStorage.getItem('token')
    if(!token) return

    // 关闭现有连接
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.close()
    }

    wsInstance = new WebSocket(`ws://localhost:8181/ws?token=${token}`)
    store.ws = wsInstance
    
    // ✅ 修复 send 方法
    store.send = (msg) => {
      if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
        wsInstance.send(JSON.stringify(msg))
      }
    }

    wsInstance.onopen = () => {
      console.log('WS connected')
      isManualClose = false
      if (reconnectTimer) clearTimeout(reconnectTimer)
    }
    
    wsInstance.onclose = (event) => {
      console.log('WS closed', event.code)
      // ✅ 只在非手动关闭时重连
      if (!isManualClose && event.code !== 1000) {
        reconnectTimer = setTimeout(connect, reconnectInterval)
      }
    }

    wsInstance.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if(data.type === 'online_users') store.setOnlineUsers(data.onlineUsers)
      else store.addMessage(data)
    }

    wsInstance.onerror = console.error
  }

  // ✅ 如果已有连接且不是关闭状态，不要重复创建
  if (!wsInstance || wsInstance.readyState === WebSocket.CLOSED) {
    connect()
  }

  // ✅ 返回清理函数
  const cleanup = () => {
    isManualClose = true
    if (reconnectTimer) clearTimeout(reconnectTimer)
    if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
      wsInstance.close(1000, 'cleanup')
    }
  }

  return { 
    ws: wsInstance, 
    send: store.send,
    cleanup  // 需要在组件卸载时调用
  }
}