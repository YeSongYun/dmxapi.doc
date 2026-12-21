# Gemini 文本对话（流式输出）

用 `gemini-4-neon` 解释流式输出。`systemInstruction` 规定回答风格，`contents` 提供用户问题。程序收到一段正文就打印一段。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Python 请求示例

`alt=sse` 让接口按服务器发送事件（SSE）返回数据。`stream=True` 让 Requests 在响应尚未结束时就能逐行读取。`events` 按空行划分事件，合并同一事件中的多行 `data:`，再把 UTF-8 字节交给 `json.loads`。

```python
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "systemInstruction": {"parts": [{"text": "你是中文编程老师，回答简短，不用 Markdown。"}]},
    "contents": [{
        "role": "user",
        "parts": [{"text": "简要解释流式输出，并说出一个适合它的场景。"}],
    }],
}


def events(response):
    lines = []
    for line in response.iter_lines():
        if line.startswith(b"data:"):
            lines.append(line[5:].removeprefix(b" "))
        elif not line and lines:
            yield b"\n".join(lines).strip()
            lines.clear()


with requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:streamGenerateContent?alt=sse",
    headers={"x-goog-api-key": API_KEY},
    json=payload,
    stream=True,
    timeout=(10, 120),
) as response:
    response.raise_for_status()
    finish = None
    total = None
    has_text = False
    for event in events(response):
        if event == b"[DONE]":
            break
        if not event:
            continue
        chunk = json.loads(event)
        total = chunk.get("usageMetadata", {}).get("totalTokenCount", total)
        if "error" in chunk:
            raise RuntimeError(chunk["error"])
        for candidate in chunk.get("candidates", []):
            for part in candidate.get("content", {}).get("parts", []):
                if part.get("text") and not part.get("thought"):
                    print(part["text"], end="", flush=True)
                    has_text = True
            if candidate.get("finishReason"):
                finish = candidate["finishReason"]
    print()
    if total == 0:
        raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
    if finish != "STOP" or not has_text:
        raise RuntimeError(f"未收到完整正文，结束原因为 {finish}")
```

## 实测输出

以下是终端按到达顺序拼接的正文。每次分段的位置可能不同。

```text
流式输出就是服务器一边生成数据，一边把数据分块发给用户，不用等全部内容都处理完再一次性返回，这样可以大大降低用户的等待感。最适合的场景就是人工智能聊天机器人，回答的内容可以像打字机一样逐字显示出来，交互体验很好。
```

## 判断流是否完整

有的事件只有用量或结束原因。示例会读到流结束，检查是否收到了正文、`finishReason` 是否为 `STOP`。即使结束原因为 `STOP`，最终用量为零时程序也会报错。若连接中断或输出为服务提示，请勿将已打印的片段当作完整回答。

<p align="center">
  <small>© 2026 DMXAPI Gemini 文本对话（流式输出）</small>
</p>
