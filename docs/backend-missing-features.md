# 后端缺失功能说明

本文档记录当前前端适配过程中发现的后端缺失或未完整开放的能力，供后端补齐接口和数据模型时参考。

## 1. 缺少标记已读接口

### 当前现状

后端目前提供了未读消息数量查询接口：

```http
GET /api/messages/unread
```

该接口会返回当前用户每个发送者对应的未读数量：

```json
{
  "2": 3,
  "5": 1
}
```

但后端没有提供“标记已读”接口。前端用户打开某个会话后，只能在本地把红点清掉，无法通知后端清除未读状态。

### 当前影响

- 用户点开会话后，前端页面可以临时清除未读红点。
- 刷新页面后，前端重新调用 `/api/messages/unread`，后端仍可能返回旧未读数。
- 当前前端只能用 `localStorage` 做本地已读抵扣，不能真正修改后端未读状态。

### 建议新增接口

```http
POST /api/messages/read
```

单聊请求体示例：

```json
{
  "target_id": 2,
  "is_group": false
}
```

群聊请求体示例：

```json
{
  "target_id": 1,
  "is_group": true
}
```

建议行为：

- 单聊时清除当前用户与 `target_id` 对应发送者之间的未读计数。
- 群聊时清除当前用户在指定群中的未读计数。
- 如果后端 Redis 和数据库都维护未读状态，需要保持两边一致。

成功响应示例：

```json
{
  "msg": "marked as read"
}
```

## 2. 缺少群聊管理接口

### 当前现状

WebSocket 已经支持发送群聊消息：

```json
{
  "receiver_id": 1,
  "content": "hello group",
  "is_group": true
}
```

但后端当前没有提供群管理相关 HTTP 接口，包括：

- 创建群
- 加入群
- 退出群
- 查询我的群列表
- 查询群成员

### 当前影响

- 前端无法展示用户真实加入的群列表。
- 前端无法创建新群。
- 前端无法通过接口加入或退出群。
- 当前前端只能让用户手动输入一个已存在的群 ID，然后按 WebSocket 协议发送群消息。

### 建议新增接口

#### 创建群

```http
POST /api/groups
```

请求体示例：

```json
{
  "name": "项目讨论组"
}
```

成功响应示例：

```json
{
  "id": 1,
  "name": "项目讨论组",
  "created_by": 1,
  "created_at": "2026-06-13T14:30:00.000Z"
}
```

#### 查询我的群列表

```http
GET /api/groups
```

成功响应示例：

```json
[
  {
    "id": 1,
    "name": "项目讨论组",
    "member_count": 3
  }
]
```

#### 加入群

```http
POST /api/groups/join
```

请求体示例：

```json
{
  "group_id": 1
}
```

#### 退出群

```http
POST /api/groups/leave
```

请求体示例：

```json
{
  "group_id": 1
}
```

#### 查询群成员

```http
GET /api/groups/1/members
```

成功响应示例：

```json
[
  {
    "id": 1,
    "username": "alice",
    "online": true
  },
  {
    "id": 2,
    "username": "bob",
    "online": false
  }
]
```

## 3. 群聊相关数据表迁移不完整

### 当前现状

当前后端文档说明 `main.go` 只自动迁移了：

- `users`
- `messages`

但没有自动迁移：

- `groups`
- `group_members`

### 当前影响

如果数据库中没有手动创建 `groups` 和 `group_members` 表，群聊相关逻辑会不可用。

### 建议处理

在后端启动时补齐自动迁移：

```go
db.AutoMigrate(&model.User{}, &model.Message{}, &model.Group{}, &model.GroupMember{})
```

具体模型名称以当前后端代码为准。

## 4. 撤回消息接口未注册路由

### 当前现状

后端代码中存在 `RevokeMessage` 控制器逻辑，但文档说明该控制器尚未注册到 Gin 路由。

文档中提到控制器期望的调用形式是：

```http
POST /api/messages/revoke?message_id=10
```

### 当前影响

- 前端不能实际调用撤回接口。
- 即使 UI 中有撤回按钮，也会请求失败。
- 当前前端已暂时隐藏撤回入口，避免调用未开放接口。

### 建议新增路由

可以沿用当前控制器形式：

```http
POST /api/messages/revoke?message_id=10
```

也可以改成更 REST 风格的路径：

```http
POST /api/messages/10/revoke
```

建议成功响应：

```json
{
  "msg": "message revoked"
}
```

建议补充 WebSocket 广播，让接收方也能同步删除该消息：

```json
{
  "type": "revoke",
  "message_id": 10
}
```

## 5. WebSocket 实时消息缺少消息 ID

### 当前现状

实时 WebSocket 消息当前格式示例：

```json
{
  "sender_id": 1,
  "receiver_id": 2,
  "content": "hello",
  "is_group": false,
  "created_at": "2026-06-13 14:30:00"
}
```

该格式没有返回消息 `id`。

HTTP 历史消息和离线消息则包含 `id`：

```json
{
  "id": 10,
  "sender_id": 1,
  "receiver_id": 2,
  "content": "hello",
  "is_group": false,
  "is_read": false,
  "created_at": "2026-06-13T14:30:00.000Z"
}
```

### 当前影响

- 前端难以可靠去重。
- 前端无法基于消息 ID 做撤回。
- 前端无法准确关联“本地发送中的消息”和“后端已入库消息”。
- 页面刷新前后的消息状态不容易统一。

### 建议处理

WebSocket 实时推送时也返回入库后的消息 ID：

```json
{
  "id": 10,
  "sender_id": 1,
  "receiver_id": 2,
  "content": "hello",
  "is_group": false,
  "is_read": false,
  "created_at": "2026-06-13T14:30:00.000Z"
}
```

如果发送方也需要确认消息入库成功，建议后端同时给发送方回推同一条带 `id` 的消息，或者提供 ack 类型消息。

## 6. 缺少服务端退出登录能力

### 当前现状

前端退出登录目前只是：

- 关闭 WebSocket
- 清除本地 `token`
- 清除本地用户信息
- 跳转到登录页

JWT 本身在过期前仍然有效。

### 当前影响

如果用户 token 泄露，前端清 token 不能让旧 token 立即失效。

### 建议新增接口

```http
POST /api/logout
```

可选实现方式：

- 使用 token blacklist，在 token 过期前拒绝已退出 token。
- 在用户表维护 session version，JWT 中带 version，退出或改密时递增 version。
- 改为服务端 session 管理。

如果当前项目只是普通学习或局域网聊天工具，前端清 token 也可以暂时接受。

## 7. 群聊未读数量能力不明确

### 当前现状

`GET /api/messages/unread` 当前文档返回的是“每个发送者对应的未读消息数”：

```json
{
  "2": 3,
  "5": 1
}
```

该结构适合单聊，但不适合区分群聊未读。

### 当前影响

- 前端无法知道某个未读数属于用户还是群。
- 如果群 ID 和用户 ID 相同，会产生歧义。
- 当前前端只能对单聊未读做较可靠展示。

### 建议调整响应结构

建议改为按会话类型返回：

```json
{
  "users": {
    "2": 3,
    "5": 1
  },
  "groups": {
    "1": 8,
    "3": 2
  }
}
```

或者统一返回数组：

```json
[
  {
    "target_id": 2,
    "is_group": false,
    "count": 3
  },
  {
    "target_id": 1,
    "is_group": true,
    "count": 8
  }
]
```

## 优先级建议

建议按以下顺序补齐：

1. 标记已读接口
2. 群聊数据表自动迁移
3. 查询我的群列表
4. 创建群、加入群、退出群
5. WebSocket 实时消息返回消息 ID
6. 撤回消息路由和撤回广播
7. 服务端退出登录

其中“标记已读接口”和“群列表接口”对当前前端体验影响最大。
