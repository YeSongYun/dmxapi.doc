# Gemini 视频分析（网络地址）

将[示例视频](https://doc.dmxapi.cn/0_fenxiang/aa.mp4)的公开地址放进 `fileData.fileUri`，让 `gemini-4-neon` 读出最后两秒画面上方的字母。程序直接提交网址，无需先把视频下载到本机。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Python 请求示例

```python
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {"fileData": {
                "mimeType": "video/mp4",
                "fileUri": "https://doc.dmxapi.cn/0_fenxiang/aa.mp4",
            }},
            {"text": "视频最后两秒，画面上方最大的英文字母组合是什么？只返回这组字母。"},
        ],
    }],
}
response = requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent",
    headers={"x-goog-api-key": API_KEY},
    json=payload,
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
print(answer)
```

## 实测输出

播放视频至片尾，可以看到画面上方的 `DMXAPI`。

```text
DMXAPI
```

## 换用其他视频

`fileUri` 需要是服务端能够访问的视频地址，`mimeType` 需要与文件格式一致。依赖登录、临时授权或防盗链的地址可能无法读取。如果服务端无法获取文件，请在有权限的前提下先下载视频，再按[本地文件示例](/gemini-video)使用 `inlineData` 上传。

<p align="center">
  <small>© 2026 DMXAPI Gemini 视频分析（网络地址）</small>
</p>
