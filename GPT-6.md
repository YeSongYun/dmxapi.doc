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

最小请求只传模型与输入，不显式设置推理强度和最大输出。

::: code-group

```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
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
# 首次运行前在终端执行 python -m pip install --upgrade requests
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

GPT-6 Astra 默认启用自动缓存。服务端会为符合条件的输入创建提示词缓存，后续请求可以复用开头相同的部分。

**本示例每轮都必须在 `POST /v1/responses` 的请求体顶层传入相同的 `prompt_cache_key`**。四轮都用 `"dmxapi_0001"`，把这次退货咨询的缓存用量归在同一组。标识由调用方自行指定，无需另外申请。两种写法的填写位置和更换标识的时机见 [prompt_cache_key 参数说明](/gpt-5.6-sol-automatic-prompt-caching#prompt-cache-key-参数说明)。

| 参数 | 本示例是否必填 | 示例值 | 用途 |
| --- | --- | --- | --- |
| `prompt_cache_key` | 是 | `"dmxapi_0001"` | 标识同一组请求，四轮保持不变 |
| `prompt_cache_options.mode` | 否 | `"implicit"` | 默认由服务端自动选择缓存前缀的结束位置，示例省略此项 |

`prompt_cache_key` 不会保存历史消息。从第二轮开始，程序保留上一轮的全部输入，再依次追加上一轮的完整 `output` 和新问题。参见[缓存命中必要点](/gpt-5.6-sol-automatic-prompt-caching#缓存命中必要点)，对照四轮的 `input`。

::: details 缓存模式与费用
默认的 `implicit` 模式会自动在最新消息末尾设置缓存断点，也会使用请求中明确指定的断点。`explicit` 模式仅使用指定的断点，未指定时不读写缓存。缓存写入可能产生费用，实际费用以账单为准。详见 [Azure 提示词缓存说明](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching)。
:::

<a id="调用示例"></a>

### 多轮对话代码

任选一种写法，填写 `API_KEY` 后运行一次。程序会依次发送 `questions` 中的四个预设问题，分别询问退货流程、运费承担方、退货期限和寄回要求，无需手动输入。

::: code-group

```python [requests]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

# 四轮共用同一份顾客手册。
manual = "蓝山商店顾客手册。仅根据本手册回答问题，每次只回复一句话。\n"
for i in range(1, 39):
    manual += (
        f"蓝山-{i:03d} 可在签收后 {7 + i % 5} 天内退货，"
        "寄回时应保持配件及包装完整。\n"
    )
manual += "在订单详情页选择“申请退货”。商品有质量问题时由商家承担退货运费，其他情况由买家承担。"

questions = [
    "如何申请退货？",
    "商品有质量问题时，退货运费由谁承担？",
    "蓝山-003 在签收后几天内可以退货？",
    "寄回这件商品时，对配件和包装有什么要求？",
]

history = [{"role": "developer", "content": manual}]
for turn, question in enumerate(questions, 1):
    # 保留已有消息，只在末尾追加本轮问题。
    messages = [*history, {"role": "user", "content": question}]
    response = requests.post(
        "https://www.dmxapi.cn/v1/responses",
        headers={"Authorization": f"Bearer {API_KEY}"},
        json={
            "model": "gpt-6-astra",
            "prompt_cache_key": "dmxapi_0001",  # 四轮使用同一个缓存标识
            "input": messages,
            "store": False,
            "include": ["reasoning.encrypted_content"],
        },
        timeout=120,
    )
    response.raise_for_status()
    result = response.json()
    answer = "".join(
        part.get("text") or ""
        for item in result.get("output") or []
        if item.get("type") == "message"
        for part in item.get("content") or []
        if part.get("type") == "output_text"
    ).strip()
    if result.get("status") != "completed" or not answer:
        raise RuntimeError(f"第 {turn} 轮未收到完整回答")

    # 终端只显示问答，下一轮要带上全部输出项。
    print(f"第 {turn} 轮提问　{question}")
    print(f"回答　{answer}")
    history = [*messages, *result["output"]]
```

```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

# 四轮共用同一份顾客手册。
manual = "蓝山商店顾客手册。仅根据本手册回答问题，每次只回复一句话。\n"
for i in range(1, 39):
    manual += (
        f"蓝山-{i:03d} 可在签收后 {7 + i % 5} 天内退货，"
        "寄回时应保持配件及包装完整。\n"
    )
manual += "在订单详情页选择“申请退货”。商品有质量问题时由商家承担退货运费，其他情况由买家承担。"

questions = [
    "如何申请退货？",
    "商品有质量问题时，退货运费由谁承担？",
    "蓝山-003 在签收后几天内可以退货？",
    "寄回这件商品时，对配件和包装有什么要求？",
]

history = [{"role": "developer", "content": manual}]
for turn, question in enumerate(questions, 1):
    # 保留已有消息，只在末尾追加本轮问题。
    messages = [*history, {"role": "user", "content": question}]
    response = client.responses.create(
        model="gpt-6-astra",
        prompt_cache_key="dmxapi_0001",  # 四轮使用同一个缓存标识
        input=messages,
        store=False,
        include=["reasoning.encrypted_content"],
    )
    answer = response.output_text.strip() if response.output else ""
    if response.status != "completed" or not answer:
        raise RuntimeError(f"第 {turn} 轮未收到完整回答")

    # 终端只显示问答，下一轮要带上全部输出项。
    print(f"第 {turn} 轮提问　{question}")
    print(f"回答　{answer}")
    history = [*messages, *response.output]
```

:::

### 运行效果

两种写法都会依次打印四轮问答。下面展示一种可能的输出，实际措辞可能略有不同。

```text
第 1 轮提问　如何申请退货？
回答　请在订单详情页选择“申请退货”。
第 2 轮提问　商品有质量问题时，退货运费由谁承担？
回答　退货运费由商家承担。
第 3 轮提问　蓝山-003 在签收后几天内可以退货？
回答　蓝山-003 可以在签收后 10 天内退货。
第 4 轮提问　寄回这件商品时，对配件和包装有什么要求？
回答　蓝山-003 的配件和包装都应保持完整。
```

## Chat Completions API 请求示例

以下为 Chat Completions 的纯文本请求。按照 Azure GPT-6 Astra 规范，此接口不支持工具调用，也不支持 `max` 推理档位：

```python
# 首次运行前在终端执行 python -m pip install --upgrade requests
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

<style scoped>
div.language-text pre code {
  width: 100%;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
