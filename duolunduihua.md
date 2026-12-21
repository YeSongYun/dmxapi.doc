# Gemini 多轮对话

用 `gemini-4-neon` 连续发送两条消息。第一轮给出示例取件码 `K739`，第二轮只询问取件码。第二轮能复述它，就可以核对第一轮上下文是否带入。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests google-genai`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

两种实现任选一种运行。每种都会发出两次生成请求，第二次会带上之前的对话。请同时检查两轮的答案。如果第一轮出现服务提示，即便第二轮答对了取件码，也应将本次测试判为失败，排查后重新开始会话。

## Requests 手动维护历史

每次请求将已有历史和新消息一起发送。收到有效回答后，才把本轮 `user` 消息和完整的 `candidate["content"]` 一起写入历史。这样既能保留模型返回的 Part 顺序和 `thoughtSignature`，也能避免重试时重复写入用户消息。

```python
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

history = []


def send(text):
    message = {"role": "user", "parts": [{"text": text}]}
    response = requests.post(
        "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent",
        headers={"x-goog-api-key": API_KEY},
        json={"contents": [*history, message]},
        timeout=(10, 120),
    )
    response.raise_for_status()
    data = response.json()
    if data.get("usageMetadata", {}).get("totalTokenCount") == 0:
        raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
    if not data.get("candidates"):
        raise RuntimeError(f"没有候选回答，反馈为 {data.get('promptFeedback')}")
    candidate = data["candidates"][0]
    if candidate.get("finishReason") != "STOP":
        raise RuntimeError(f"回答未正常结束，原因是 {candidate.get('finishReason')}")
    parts = candidate.get("content", {}).get("parts", [])
    answer = "".join(part.get("text", "") for part in parts if not part.get("thought"))
    if not answer.strip():
        raise RuntimeError("没有返回正文")
    # 保存完整的 model 消息，包括可能出现的签名。
    history.extend([message, candidate["content"]])
    return answer


print(send("请记住我的取件码是 K739，只回复“已记住”。"))
print(send("我的取件码是什么？只回复取件码。"))
```

### 实测输出

```text
已记住
K739
```

## Google GenAI SDK 管理历史

在同一个 `chat` 上连续调用 `send_message`。SDK 负责在下一轮附带历史，`get_history()` 可以读取消息列表。如果程序在第一轮检测到零用量，就会直接报错，不再发送第二条消息。

```python
from google import genai
from google.genai import types

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

client = genai.Client(
    api_key=API_KEY,
    http_options=types.HttpOptions(
        base_url="https://www.dmxapi.cn",
        api_version="v1beta",
        timeout=120_000,
    ),
)

chat = client.chats.create(model="gemini-4-neon")
for question in ["请记住我的取件码是 K739，只回复“已记住”。", "我的取件码是什么？只回复取件码。"]:
    response = chat.send_message(question)
    if response.usage_metadata and response.usage_metadata.total_token_count == 0:
        raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
    if not response.candidates or response.candidates[0].finish_reason != "STOP":
        raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
    if not response.text:
        raise RuntimeError("未返回正文")
    print(response.text)
print("历史消息数", len(chat.get_history()))
```

### 实测输出

两轮对话共有四条历史消息，包含两条用户提问和两条模型回答。

```text
已记住
K739
历史消息数 4
```

在应用中为不同会话分别保存历史，避免把其他用户的消息带进当前请求。历史越长，后续请求携带的输入也会增加。

<p align="center">
  <small>© 2026 DMXAPI Gemini 多轮对话</small>
</p>
