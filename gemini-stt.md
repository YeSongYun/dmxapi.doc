# Gemini 音频转写（本地文件）

使用 Google GenAI SDK 把本地录音发给 `gemini-4-neon`，要求模型用简体中文转写说话内容并保留语气词。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U google-genai`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

下载 [cherry.wav](https://help-static-aliyun-doc.aliyuncs.com/file-manage-files/zh-CN/20250211/tixcef/cherry.wav)，将它保存在运行 Python 命令的当前目录。

## Python 请求示例

`types.Part.from_bytes` 接收音频原始字节，SDK 负责序列化。示例文件是 WAV 格式，使用 `audio/wav`。换用 MP3 文件时，请修改文件名，并将 `mime_type` 改为 `audio/mpeg`。

```python
from pathlib import Path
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

audio = types.Part.from_bytes(data=Path("cherry.wav").read_bytes(), mime_type="audio/wav")
response = client.models.generate_content(
    model="gemini-4-neon",
    contents=[audio, "请用简体中文逐字转写录音中的说话内容，保留语气词，只输出转写文本。"],
)
if not response.candidates or response.candidates[0].finish_reason != "STOP":
    raise RuntimeError("未获得完整回答，请检查 prompt_feedback 和 finish_reason")
if response.usage_metadata and response.usage_metadata.total_token_count == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和音频输入")
if not response.text:
    raise RuntimeError("未返回转写文本")
print(response.text)
```

## 实测输出

下面是示例录音的一次转写。不同请求的标点和语气词可能有差异。

```text
嗯，这幅图啊，是在海滩上，有个女人和一只狗在玩呢，背景是海浪拍打着沙滩，天空有点发白，应该是日出或者日落的时候吧。你要是还有啥想知道的尽管问哈。
```

核对转写时，可以先听录音里的几个关键信息，包括海滩、女人和狗、海浪以及日出或日落。若需提取姓名、金额、编号等信息，请对照原音频检查。将提示词改为“用一句话概括说话人的主要意思”即可改做摘要。

<p align="center">
  <small>© 2026 DMXAPI Gemini 音频转写（本地文件）</small>
</p>
