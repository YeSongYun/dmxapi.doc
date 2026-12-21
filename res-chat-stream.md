# OpenAI Responses API 流式调用

本页演示如何流式调用 `gpt-6.2-sol`。设置 `stream=True` 后，按接收顺序拼接 `response.output_text.delta` 事件的 `delta` 字段，即可得到完整文本。

## 🔗 请求地址
```text
https://www.dmxapi.cn/v1/responses
```
## 模型名称

- 本页示例：`gpt-6.2-sol`
- 其他模型：替换 `model`，并检查该模型对推理、输出长度和工具参数的支持情况。

## Python 请求示例

安装依赖 `python -m pip install -U openai requests`，选择一种写法并填写 `API_KEY`。两段代码都会检查 `response.completed`。如果中途断开、生成失败或回答不完整，程序会报错，已显示的片段不能作为完整回答。

::: code-group

```python [SDK]
from openai import OpenAI

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = OpenAI(
    api_key=API_KEY,
    base_url="https://www.dmxapi.cn/v1",
    timeout=120,
    max_retries=0,
)

completed = False
has_text = False
with client.responses.create(model="gpt-6.2-sol", input="你好！", stream=True) as stream:
    for event in stream:
        if event.type == "response.output_text.delta" and event.delta:
            print(event.delta, end="", flush=True)
            has_text = True
        elif event.type in ("response.failed", "response.incomplete", "error"):
            raise RuntimeError(f"响应未完成，收到事件 {event.type}")
        elif event.type == "response.completed":
            completed = event.response.status == "completed"
            break
print()
if not completed or not has_text:
    raise RuntimeError("未收到完整回答，请检查连接和响应状态")
```

```python [requests]
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

url = "https://www.dmxapi.cn/v1/responses"
headers = {"Authorization": f"Bearer {API_KEY}"}
payload = {"model": "gpt-6.2-sol", "input": "你好！", "stream": True}


def events(response):
    name = ""
    lines = []
    for line in response.iter_lines():
        if line.startswith(b"event:"):
            name = line[6:].decode("utf-8").strip()
        elif line.startswith(b"data:"):
            lines.append(line[5:].lstrip(b" "))
        elif not line:
            data = b"\n".join(lines).strip()
            if data == b"[DONE]":
                return
            if data:
                event = json.loads(data)
                yield event.get("type") or name, event
            name = ""
            lines.clear()


completed = False
has_text = False
with requests.post(url, headers=headers, json=payload, stream=True, timeout=120) as response:
    response.raise_for_status()
    for kind, event in events(response):
        if kind == "response.output_text.delta" and event.get("delta"):
            print(event["delta"], end="", flush=True)
            has_text = True
        elif kind in ("response.failed", "response.incomplete", "error"):
            raise RuntimeError(f"响应未完成，收到事件 {kind}")
        elif kind == "response.completed":
            completed = event["response"]["status"] == "completed"
            break
print()
if not completed or not has_text:
    raise RuntimeError("未收到完整回答，请检查连接和响应状态")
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
  <small>© 2026 Responses API 流式调用</small>
</p>
