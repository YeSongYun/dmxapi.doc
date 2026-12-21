# GPT-5.2 使用指南

在选中的示例里填写 `API_KEY`。每段代码都可以单独运行。

## 🔗 请求地址

### Responses API

```text
https://www.dmxapi.cn/v1/responses
```

### Chat Completions API

```text
https://www.dmxapi.cn/v1/chat/completions
```

本页用 `gpt-5.2` 演示两种接口的参数差异。可用模型和工具取决于所选渠道。

## 推理强度

GPT-5.2 支持 `none`（默认）、`low`、`medium`、`high` 和 `xhigh`。简单对话可以使用 `none`，复杂任务可以从 `medium` 开始尝试。

Responses 使用 `reasoning.effort`，Chat Completions 使用顶层的 `reasoning_effort`。

::: code-group
```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)
response = client.responses.create(
    model="gpt-5.2",
    input="您好！",
    reasoning={"effort": "none"},
)
if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
print(json.dumps(response.model_dump(), indent=2, ensure_ascii=False))
```
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "input": "您好！",
    "reasoning": {"effort": "none"},
}
response = requests.post(
    "https://www.dmxapi.cn/v1/responses",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "messages": [{"role": "user", "content": "您好！"}],
    "reasoning_effort": "none",
}
response = requests.post(
    "https://www.dmxapi.cn/v1/chat/completions",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if not result.get("choices"):
    raise RuntimeError("没有返回候选消息")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
:::

## 冗长度设置 (Verbosity)
Responses 使用 `text.verbosity`，Chat Completions 使用顶层的 `verbosity`。这里用 `low` 请求简短回答。

::: code-group
```python [SDK]
# 首次运行前在终端执行 python -m pip install --upgrade openai
import json
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)
response = client.responses.create(
    model="gpt-5.2",
    input="请用三句话解释量子纠缠。",
    text={"verbosity": "low"},
)
if response.status != "completed":
    raise RuntimeError(f"响应未完成，状态为 {response.status}")
print(json.dumps(response.model_dump(), indent=2, ensure_ascii=False))
```
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "input": "请用三句话解释量子纠缠。",
    "text": {"verbosity": "low"},
}
response = requests.post(
    "https://www.dmxapi.cn/v1/responses",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "messages": [{"role": "user", "content": "请用三句话解释量子纠缠。"}],
    "verbosity": "low",
}
response = requests.post(
    "https://www.dmxapi.cn/v1/chat/completions",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if not result.get("choices"):
    raise RuntimeError("没有返回候选消息")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
:::

## 自定义工具
模型可以将原始文本传给自定义工具。下面要求模型调用 `submit_title`，打印包含调用参数的响应，不会实际发送通知。Responses 从 `output` 中的 `custom_tool_call` 读取 `input`，Chat Completions 从 `choices[0].message.tool_calls` 中读取 `custom.input`。

::: code-group
```python [responses]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "input": "请为“订单已发货”生成一个通知标题。",
    "tools": [{
        "type": "custom",
        "name": "submit_title",
        "description": "传入拟好的通知标题，输入为一行纯文本。",
    }],
    "tool_choice": "required",
}
response = requests.post(
    "https://www.dmxapi.cn/v1/responses",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if result.get("status") != "completed":
    raise RuntimeError(f"响应未完成，状态为 {result.get('status')}")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
```python [chat completions]
# 首次运行前在终端执行 python -m pip install --upgrade requests
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "model": "gpt-5.2",
    "messages": [{"role": "user", "content": "请为“订单已发货”生成一个通知标题。"}],
    "tools": [{
        "type": "custom",
        "custom": {
            "name": "submit_title",
            "description": "传入拟好的通知标题，输入为一行纯文本。",
        },
    }],
    "tool_choice": "required",
}
response = requests.post(
    "https://www.dmxapi.cn/v1/chat/completions",
    headers={"Authorization": f"Bearer {API_KEY}"},
    json=payload,
    timeout=120,
)
response.raise_for_status()
result = response.json()
if not result.get("choices"):
    raise RuntimeError("没有返回候选消息")
print(json.dumps(result, indent=2, ensure_ascii=False))
```
:::
## GPT-5.2 参数兼容性
GPT-5.2 在推理强度为 `none` 时可使用 `temperature` 和 `top_p`。开启推理时请省略这两个参数。要控制回答的推理强度、篇幅或输出上限，请按接口选择对应字段。

| 用途 | Responses | Chat Completions |
| --- | --- | --- |
| 推理强度 | `reasoning.effort` | `reasoning_effort` |
| 输出详细程度 | `text.verbosity` | `verbosity` |
| 输出 token 上限 | `max_output_tokens` | `max_completion_tokens` |
