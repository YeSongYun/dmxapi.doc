# OpenAI Responses API 非流式调用

本页演示如何用 OpenAI Python SDK 和 `requests` 调用 `gpt-6.2-sol`。非流式请求会在生成结束后一次性返回完整响应。

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称
- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。
## 调用示例

安装依赖 `python -m pip install -U openai requests`。任选一段代码，将 `API_KEY` 中的 `sk-...` 替换为自己的完整 DMXAPI 密钥。

::: code-group

```python [SDK]
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# ═══════════════════════════════════════════════════════════════
# 🔑 步骤 1：初始化客户端
# ═══════════════════════════════════════════════════════════════
client = OpenAI(
    api_key=API_KEY,

    # 🌐 API 基础地址
    # 所有 API 请求都将发送到此基础 URL
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

# ═══════════════════════════════════════════════════════════════
# 💬 步骤2: 创建对话请求
# ═══════════════════════════════════════════════════════════════
response = client.responses.create(
    model="gpt-6.2-sol",
    input="你好!",
)


# ═══════════════════════════════════════════════════════════════
# 📤 步骤3: 输出响应结果
# ═══════════════════════════════════════════════════════════════
# 🖨️ 将响应对象转换为格式化的 JSON 字符串并打印到控制台
#
# 参数说明:
#   - indent=2:           使用 2 个空格缩进,提高 JSON 可读性
#   - ensure_ascii=False: 保留中文字符,不转义为 Unicode 编码
if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
print(json.dumps(response.model_dump(), indent=2, ensure_ascii=False))
```

```python [requests]
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# ═══════════════════════════════════════════════════════════════
# 🔑 步骤1: 配置 API 连接信息
# ═══════════════════════════════════════════════════════════════

# 🌐 Responses 接口地址
url = "https://www.dmxapi.cn/v1/responses"


# ═══════════════════════════════════════════════════════════════
# 📋 步骤2: 配置请求头
# ═══════════════════════════════════════════════════════════════

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {API_KEY}",
}

# ═══════════════════════════════════════════════════════════════
# 💬 步骤3: 配置请求参数
# ═══════════════════════════════════════════════════════════════

data = {
    "model": "gpt-6.2-sol",
    "input": "你好!",
}

# ═══════════════════════════════════════════════════════════════
# 📤 步骤4: 发送请求并输出结果
# ═══════════════════════════════════════════════════════════════

# 发送 POST 请求到 API 服务器
response = requests.post(url, headers=headers, json=data, timeout=120)
response.raise_for_status()

# 格式化输出 JSON 响应
# - indent=2: 缩进 2 空格，便于阅读
# - ensure_ascii=False: 正确显示中文字符
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

:::

## 返回示例

SDK 和 `requests` 分别发送了 `你好!`。两次实测返回的以下字段完全一致。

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

<p align="center">
  <small>© 2026 Responses API 非流式调用</small>
</p>
