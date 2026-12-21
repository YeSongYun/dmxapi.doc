# OpenAI Responses API 流式调用

本页演示如何通过 DMXAPI 流式调用 `gpt-6.2-sol`。设置 `stream=True` 后，按接收顺序拼接 `response.output_text.delta` 事件的 `delta` 字段，即可得到完整文本。

## 🔗 请求地址
```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称

- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。

## Python 请求示例

::: code-group

```python [SDK]
from openai import OpenAI

# ═══════════════════════════════════════════════════════════════
# 🔑 步骤1: 初始化 DMXAPI 客户端
# ═══════════════════════════════════════════════════════════════

client = OpenAI(
    # 🔐 DMXAPI 密钥 (请替换为您自己的密钥)
    # 获取方式: 登录 DMXAPI 官网 -> 个人中心 -> API 密钥管理
    api_key="sk-**********************************",

    # 🌐 DMXAPI 服务端点地址
    # 所有 API 请求都将发送到此基础 URL
    base_url="https://www.dmxapi.cn/v1",
    max_retries=0,
)

# ═══════════════════════════════════════════════════════════════
# 💬 步骤2: 创建流式对话请求
# ═══════════════════════════════════════════════════════════════

response = client.responses.create(
    model="gpt-6.2-sol",
    input="你好！",
    stream=True,
)

# ═══════════════════════════════════════════════════════════════
# 📤 步骤3: 处理流式响应
# ═══════════════════════════════════════════════════════════════

try:
    # 遍历流式响应事件
    for event in response:
        # 检查事件类型是否为文本增量输出
        if event.type == "response.output_text.delta":
            # 实时打印文本内容 - 不换行,立即刷新输出缓冲区
            print(event.delta, end="", flush=True)

except KeyboardInterrupt:
    # 处理用户中断 - 当用户按 Ctrl+C 时优雅退出
    print("\n\n⚠️ 用户中断了请求")

except Exception as e:
    # 处理其他异常 - 捕获并显示任何意外错误
    print(f"\n\n❌ 发生错误: {e}")

# 最后换行 - 确保输出格式整洁
print()
```

```python [requests]

import requests
import json

# ============================================================================
# 配置部分 - API 连接信息
# ============================================================================

# DMXAPI 的 URL 地址
url = "https://www.dmxapi.cn/v1/responses"

# API 密钥 - 用于身份验证和访问控制
api_key = "sk-**************************************"  # ⚠️ 请替换为你的API密钥

# ============================================================================
# 请求头配置 - 设置内容类型和授权信息
# ============================================================================
headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",
}

# ============================================================================
# 请求参数配置 - AI 模型与输入内容
# ============================================================================
data = {
    # ---------- 基础配置 ----------
    "model": "gpt-6.2-sol",
    "input": "你好！",        # 发送给 AI 的问题或指令
    "stream": True,          # 启用流式输出 - 实时接收响应而不是等待完整回复

}

# ============================================================================
# 发送请求并处理流式响应
# ============================================================================

# 发送 POST 请求到 API 服务器,启用流式响应模式
response = requests.post(url, headers=headers, json=data, stream=True, timeout=120)
response.raise_for_status()

# ----------------------------------------------------------------------------
# 处理流式响应 - 实时解析服务器返回的数据流
# ----------------------------------------------------------------------------
try:
    # 每个 SSE 事件以空行结束
    current_event = None

    # 逐行读取响应流 - 处理服务器发送的每一行数据
    for line in response.iter_lines():
        if not line:
            current_event = None
            continue
        if line.startswith(b'event:'):
            current_event = line[6:].decode('utf-8').strip()
        elif line.startswith(b'data:'):
            data_line = line[5:].strip()
            if data_line == b'[DONE]':
                break
            # 兼容仅在 JSON 中提供事件类型的响应
            event = json.loads(data_line)
            event_type = event.get('type') or current_event
            if event_type == 'response.output_text.delta':
                print(event['delta'], end='', flush=True)
            elif event_type in ('response.failed', 'response.incomplete', 'error'):
                raise RuntimeError(f'响应未完成，收到事件 {event_type}')

# ----------------------------------------------------------------------------
# 异常处理
# ----------------------------------------------------------------------------
except KeyboardInterrupt:
    # 处理用户中断 - 当用户按 Ctrl+C 时优雅退出
    print("\n\n⚠️ 用户中断了请求")

except Exception as e:
    # 处理其他异常 - 捕获并显示任何意外错误
    print(f"\n\n❌ 发生错误: {e}")

# 最后换行 - 确保输出格式整洁
print()
```

:::

## 返回示例

本次实测中，SDK 收到 1 个 `response.output_text.delta` 事件，`requests` 收到 9 个。两段代码按接收顺序打印 `delta`，终端显示的完整回答相同。

```text
你好！有什么我可以帮你的吗？
```

同一段回答每次可能分成不同数量的片段。两次实测拼接出的文本都与 `response.completed` 事件中的最终回答一致。

::: details 查看两次实测中 response.completed 事件的共同字段
以下节选自完成事件的 `response` 对象。上面的代码只打印回答文本。

```json
{
  "status": "completed",
  "model": "gpt-6.2-sol",
  "output": [
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "你好！有什么我可以帮你的吗？"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 8,
    "input_tokens_details": {
      "cache_write_tokens": 0,
      "cached_tokens": 0
    },
    "output_tokens": 13,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "total_tokens": 21,
    "cost": "¥0.00073"
  }
}
```
:::

<p align="center">
  <small>© 2026 DMXAPI OpenAI Responses API 流式调用</small>
</p>
