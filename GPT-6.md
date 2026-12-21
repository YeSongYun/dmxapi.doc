# GPT-6 使用指南

本页介绍如何调用 GPT-6 Astra（模型 ID 为 `gpt-6-astra`），涵盖最小请求、推理强度控制、**缓存创建和读取（`prompt_cache_key`）**、Chat Completions 调用以及工具调用注意事项。模型能力与参数限制参照 Azure 官方规范。需要结合推理与工具调用时，请使用 **Responses API**。

:::warning API 密钥安全
将 `API_KEY` 中的 `sk-...` 整段替换为自己的 DMXAPI 密钥。请勿将真实密钥写入公开仓库、前端代码或日志。
:::

## 模型名称

| 模型 |
|------|
| `gpt-6-astra` |

## 接口地址

| 接口 | 请求方式 | URL |
|------|---------|-----|
| Responses API | POST | `https://www.dmxapi.cn/v1/responses` |
| Chat Completions API | POST | `https://www.dmxapi.cn/v1/chat/completions` |

## 快速入门请求示例 {#快速入门}

先安装依赖（`requests` 写法只需 `requests`，SDK 写法只需 `openai`）：

```bash
python -m pip install --upgrade requests openai
```

最小请求只传模型与输入，不显式设置推理强度和最大输出。

::: code-group

```python [SDK]
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=180,
    max_retries=0,
)

response = client.responses.create(
    model="gpt-6-astra",
    input="请用三句话解释量子纠缠。",
)

if response.status != "completed" or not response.output_text.strip():
    raise RuntimeError(f"未收到完整回答，状态为 {response.status}")
print(response.output_text)
```

```python [requests]
import json

import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

response = requests.post(
    "https://www.dmxapi.cn/v1/responses",
    headers={
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    },
    json={
        "model": "gpt-6-astra",
        "input": "请用三句话解释量子纠缠。",
    },
    timeout=180,
)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

:::

## 返回示例

SDK 示例打印回答正文，`requests` 示例打印完整 JSON。下方仅示意响应结构，ID 和用量数值均为合成值，正文已节选。

```json
{
  "id": "resp_example_gpt6_quickstart_001",
  "object": "response",
  "status": "completed",
  "model": "gpt-6-astra",
  "output": [
    {
      "type": "message",
      "role": "assistant",
      "content": [
        {
          "type": "output_text",
          "text": "量子纠缠描述了多个粒子之间不可独立分割的量子关联。"
        }
      ]
    }
  ],
  "usage": {
    "input_tokens": 18,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "output_tokens": 64,
    "total_tokens": 82
  }
}
```

## 推理强度控制

推理等级越高，通常会增加推理用量和延迟，应按自己的任务评测。GPT-6 Astra 的推理档位包括 `low`、`medium`、`high`、`xhigh`、`max`，其中 `max` 仅适用于 Responses API。

| 强度 | 使用建议 |
|------|----------|
| `low` | 轻量分析，关注延迟 |
| `medium` | 可作为常规任务的评测起点 |
| `high` | 复杂分析、规划、调试 |
| `xhigh` | 高难度、多约束任务 |
| `max` | 仅 Responses API；质量优先，需关注延迟和 token 用量 |

### 字段与端点规则

以下支持范围按 Azure 的 GPT-6 Astra 规范列出：

| 接口 | 参数写法 | 支持的推理档位 |
|------|----------|--------------------|
| Responses API | `reasoning={"effort": "..."}` | `low`、`medium`、`high`、`xhigh`、`max` |
| Chat Completions | `reasoning_effort="..."` | `low`、`medium`、`high`、`xhigh` |

需要固定推理强度时，请显式传入上表中的值。本文将 `medium` 作为可选的评测起点，不将其声明为 Azure GPT-6 Astra 的默认档位。

**GPT-6 Astra 不支持 `none`，两个端点都不要使用该值。** Chat Completions 不支持工具调用；需要工具时使用 Responses API，详见后面的“工具调用注意事项”。

### 参数限制

按照 Azure 不支持的参数说明，GPT-6 Astra 不支持自定义 `temperature`、`top_p`，也不支持 `logprobs`。本页示例不传这些参数。

### 按需添加的推理参数

以下都是可选参数片段。SDK 写法放在 `client.responses.create(...)` 的参数列表中。使用 `requests` 时，将对应 JSON 的字段合并到请求体顶层，保留原有的 `model` 和 `input` 或 `messages`。Chat Completions 的完整示例见下文。

::: code-group

```python [Responses SDK]
reasoning={"effort": "high"}
```

```json [Responses requests]
{
  "reasoning": {
    "effort": "high"
  }
}
```

```json [Chat Completions requests]
{
  "reasoning_effort": "high"
}
```

:::

## 缓存创建和读取（prompt_cache_key）

GPT-6 Astra 默认使用 `implicit` 模式，服务端会自动创建并读取符合条件的提示词缓存，无需手动标记缓存位置。

要使用账号保持功能，**每轮都必须调用 `POST /v1/responses`，并在请求体顶层传入相同的 `prompt_cache_key`**。同一段对话中固定这个值有助于提高缓存命中率，但不保证每次都命中。

**要复用的输入前缀必须完全相同**。保留固定指令、工具定义和历史消息的原始内容及顺序，将新问题追加到末尾。`prompt_cache_key` 不会保存聊天记录，示例用 `history` 传递完整对话。

命中缓存后，模型可以复用前面已经完成的计算，减少处理重复内容的时间。[Azure 缓存说明](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching)指出，GPT-5.6 及后续模型的缓存读取可享受相应优惠，**缓存写入也可能收费**。实际费用以账单为准。

| 参数 | 类型 | 本方案是否必填 | 取值或示例 | 说明 |
|------|------|---------|---------|------|
| `prompt_cache_key` | 字符串 | 是 | `"chat-auto-v1"` | 自定义缓存标识，同一段对话中保持不变 |
| `prompt_cache_options.mode` | 字符串 | 否 | `"implicit"` / `"explicit"` | 默认为 `implicit`，下方代码使用此模式 |

Azure 对两种缓存模式的定义如下：

- `implicit`：默认模式，在最新消息上设置断点，同时使用请求中提供的显式断点。
- `explicit`：仅使用显式断点进行缓存读写；请求没有显式断点时，不进行缓存读写，也不产生缓存写入费用。

响应中的 `usage.input_tokens_details.cached_tokens` 大于 0 表示本轮命中了缓存。首次写入缓存时，这个值可能为 0。查看[如何判断是否命中缓存](/gpt-5.6-sol-automatic-prompt-caching#如何判断是否命中缓存)，了解如何区分缓存写入和读取。

<a id="调用示例"></a>

### 多轮对话代码

两种写法都用 `chat-auto-v1` 作为 `prompt_cache_key`。程序从空白聊天开始，每轮显示回答和缓存读写量。短问题可能达不到缓存门槛，缺少用量字段时程序会显示“未返回”。

::: code-group

```python [requests]
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# Responses 接口地址
url = "https://www.dmxapi.cn/v1/responses"


headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {API_KEY}",
}


# ==================== 请求参数 ====================
def ask_model(history):
    payload = {
        # 使用的模型名称
        "model": "gpt-6-astra",

        # 本次问题和之前的完整对话
        "input": history,

        # 不保存服务端响应对象；这不会关闭提示词缓存
        # 本示例由 history 保存并传递聊天记录
        "store": False,

        # 请求返回可供后续对话复用的加密推理项
        # 后面随完整输出一起保留即可，无需自行解读
        "include": ["reasoning.encrypted_content"],

        # 同一段对话的每一轮都使用相同的缓存标识
        "prompt_cache_key": "chat-auto-v1",

        # implicit：自动在最新符合条件的消息末尾设置缓存断点
        "prompt_cache_options": {
            "mode": "implicit"
        },
    }

    response = requests.post(url, headers=headers, json=payload, timeout=120)

    # 非 2xx 状态码直接抛出异常，便于看到错误信息
    response.raise_for_status()
    return response.json()


def extract_text(result):
    """从返回的 output 列表中拼出模型的文本回答"""
    chunks = []
    for item in result.get("output") or []:
        if item.get("type") != "message":
            continue
        for part in item.get("content") or []:
            if part.get("type") == "output_text":
                chunks.append(part.get("text") or "")
    return "".join(chunks)


# 初始化本地对话历史
history = []

print("自动缓存示例：输入问题后按回车。")
print("输入“清空”重新开始；输入“退出”结束。")

while True:
    question = input("\n你：").strip()

    if question == "退出":
        break

    if question == "清空":
        history = []
        print("已清空当前对话。")
        continue

    if not question:
        continue

    # 先构造本轮输入，只有成功取得完整回答才更新历史。
    pending = [*history, {"role": "user", "content": question}]
    result = ask_model(pending)
    if result.get("status") != "completed" or not extract_text(result).strip():
        print("本轮没有完整回答，已保留原历史。状态为", result.get("status"))
        continue
    history = [*pending, *result["output"]]
    print("\n助手：", extract_text(result))
    details = (result.get("usage") or {}).get("input_tokens_details") or {}
    print("缓存读取（token）", details.get("cached_tokens", "未返回"))
    print("缓存写入（token）", details.get("cache_write_tokens", "未返回"))
```

```python [SDK]
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,

    # API 基础地址
    base_url="https://www.dmxapi.cn/v1",

    timeout=120,
    # 请求失败时不自动重试
    max_retries=0,
)


# ==================== 请求参数 ====================
def ask_model(history):
    return client.responses.create(
        # 使用的模型名称
        model="gpt-6-astra",

        # 本次问题和之前的完整对话
        input=history,

        # 不保存服务端响应对象；这不会关闭提示词缓存
        # 本示例由 history 保存并传递聊天记录
        store=False,

        # 请求返回可供后续对话复用的加密推理项
        # 后面随完整输出一起保留即可，无需自行解读
        include=["reasoning.encrypted_content"],

        # 同一段对话的每一轮都使用相同的缓存标识
        prompt_cache_key="chat-auto-v1",

        # 通过 extra_body 把额外参数传给服务端
        extra_body={
            "prompt_cache_options": {
                # implicit：自动在最新符合条件的消息末尾设置缓存断点
                "mode": "implicit"
            }
        },
    )


# 初始化本地对话历史
history = []

print("自动缓存示例：输入问题后按回车。")
print("输入“清空”重新开始；输入“退出”结束。")

while True:
    question = input("\n你：").strip()

    if question == "退出":
        break

    if question == "清空":
        history = []
        print("已清空当前对话。")
        continue

    if not question:
        continue

    # 先构造本轮输入，只有成功取得完整回答才更新历史。
    pending = [*history, {"role": "user", "content": question}]
    response = ask_model(pending)
    if response.status != "completed" or not response.output_text.strip():
        print("本轮没有完整回答，已保留原历史。状态为", response.status)
        continue
    history = [*pending, *response.output]
    print("\n助手：", response.output_text)
    usage = response.usage.model_dump(exclude_none=True) if response.usage else {}
    details = usage.get("input_tokens_details") or {}
    print("缓存读取（token）", details.get("cached_tokens", "未返回"))
    print("缓存写入（token）", details.get("cache_write_tokens", "未返回"))
```

:::

### 运行效果

程序运行后可以连续输入问题。下面只展示问答形式，省略每轮的缓存读写量。

```text
你：请帮我制定一个学习 Python 的计划。
助手：<模型给出的学习计划>

你：把第一天的安排详细展开。
助手：<模型根据前面的计划继续回答>

你：每天只有一个小时，应该怎样调整？
助手：<模型结合之前的对话调整计划>
```

这些请求都使用 `chat-auto-v1`，并通过 `history` 保留前面的问答，形成可复用的公共前缀。


## Chat Completions API 请求示例

以下为 Chat Completions 的纯文本请求。按照 Azure GPT-6 Astra 规范，此接口不支持工具调用，也不支持 `max` 推理档位：

```python
import json

import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

response = requests.post(
    "https://www.dmxapi.cn/v1/chat/completions",
    headers={
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    },
    json={
        "model": "gpt-6-astra",
        "messages": [
            {
                "role": "user",
                "content": "请用三句话解释量子纠缠。",
            }
        ],
    },
    timeout=180,
)
response.raise_for_status()
result = response.json()
if not result.get("choices"):
    raise RuntimeError("没有返回候选消息")
print(json.dumps(result, indent=2, ensure_ascii=False))
```

## Chat Completions 返回示例

以下 JSON 仅展示主要字段，ID 为示意值，正文已节选。

```json
{
  "id": "chatcmpl_example_gpt6_quickstart_001",
  "object": "chat.completion",
  "model": "gpt-6-astra",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "量子纠缠描述了多个粒子之间不可独立分割的量子关联。"
      },
      "finish_reason": "stop"
    }
  ]
}
```

## 工具调用注意事项

按照 Azure 工具调用说明，**GPT-6 Astra 的工具调用必须使用 Responses API**。

Chat Completions 不支持 GPT-6 Astra 的工具调用；由于 Astra 不支持 `none`，也不能通过设置 `reasoning_effort="none"` 来启用 Chat 工具。已有 Chat 工具工作流需要迁移到 Responses API。

函数工具调用返回的是函数名称和参数，应用仍需执行相应函数、回传结果，才能完成整个工具流程。
<p align="center">
  <small>© 2026 GPT-6 使用指南</small>
</p>
