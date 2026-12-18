# PixVerse V7 视频与音频上传 API 使用文档

[视频](#upload-video)和[音频](#upload-audio)均使用 `pixverse-video` 上传。每次上传一个文件，成功后根据 `Resp.media_type` 确认素材类型，并保存 `Resp.media_id`，供[全能参考生视频](/pixverse-v7-reference-to-video)使用。

## 接口地址

| 操作 | 请求方式 | URL |
| --- | --- | --- |
| 上传一段视频或音频 | POST | `https://www.dmxapi.cn/v1/responses` |

::: warning API Key
请将示例中的 `api_key` 替换为自己的 DMXAPI 令牌，并妥善保管。
:::

## 模型名称

`pixverse-video`

把文件的公网直链或裸 Base64 字符串填入 JSON 请求体的 `input` 字段。公网直链须能直接下载文件。两种方式都按原文件大小计算，视频每段最大 **50 MB**，音频每段最大 **15 MB**。

| 文件类型 | 支持的格式 |
| --- | --- |
| 视频 | MP4、MOV、WebM |
| 音频 | MP3、WAV、M4A、AAC |

## 视频上传 {#upload-video}

V7 参考视频每段 3～30 秒，最大 50 MB。最长边不得超过 1920 像素，且不得超过最短边的 4 倍（4:1）。本地示例用 FFmpeg 自带的 `ffprobe` 读取视频宽高，请先确认能在命令行运行 `ffprobe`。

上传成功后，确认 `Resp.media_type` 为 `video`，保存 `Resp.media_id`。示例脚本会将这个值打印为 `video_media_id`。

::: code-group

```python [本地文件（Base64）]
import base64
import json
import subprocess
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 将路径替换为本地视频文件，支持 MP4、MOV 或 WebM。
file_path = Path("return.mp4")

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
if not 0 < file_path.stat().st_size <= 50 * 1024 * 1024:
    raise ValueError("视频不能为空，每段最大 50 MB")
probe = subprocess.check_output(
    ["ffprobe", "-v", "error", "-select_streams", "V:0",
     "-show_entries", "stream=width,height", "-of", "json", str(file_path.resolve())],
    timeout=30,
)
streams = json.loads(probe)["streams"]
if not streams:
    raise ValueError("文件中没有视频流")
width, height = streams[0]["width"], streams[0]["height"]
if min(width, height) <= 0 or max(width, height) > 1920:
    raise ValueError("请检查视频尺寸，最长边不得超过 1920 像素")
if max(width, height) > 4 * min(width, height):
    raise ValueError("视频最长边不得超过最短边的 4 倍（4:1）")
encoded = base64.b64encode(file_path.read_bytes()).decode("ascii")
payload = {
    # 【model】(string，必填) 视频和音频上传均填写 pixverse-video。
    "model": "pixverse-video",
    # 【input】(string，必填) 文件内容的标准 Base64 字符串，省略 Data URI 前缀。
    "input": encoded,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=(12, 120))
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError as exc:
        response.raise_for_status()
        raise RuntimeError("响应应为 JSON，请检查接口地址") from exc

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if not response.ok or data.get("ErrCode") != 0:
        detail = data.get("Error") or data.get("error") or {}
        if not isinstance(detail, dict):
            detail = {}
        code = data.get("ErrCode", detail.get("code", response.status_code))
        message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
        raise RuntimeError(f"HTTP {response.status_code}，错误码 {code}，{message or response.reason}")
    result = data["Resp"]
    if result.get("media_type") != "video":
        raise ValueError(f"需要视频素材，实际类型为 {result.get('media_type')}")
    print("video_media_id =", result["media_id"])


if __name__ == "__main__":
    main()
```

```python [公网 URL]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 使用视频直链。原视频最大 50 MB，最长边不超过 1920 像素，长短边之比不超过 4:1。
media_url = "https://example.com/return.mp4"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(string，必填) 视频和音频上传均填写 pixverse-video。
    "model": "pixverse-video",
    # 【input】(string，必填) 填写可直接下载视频的公网 URL。
    "input": media_url,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=(12, 120))
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError as exc:
        response.raise_for_status()
        raise RuntimeError("响应应为 JSON，请检查接口地址") from exc

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if not response.ok or data.get("ErrCode") != 0:
        detail = data.get("Error") or data.get("error") or {}
        if not isinstance(detail, dict):
            detail = {}
        code = data.get("ErrCode", detail.get("code", response.status_code))
        message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
        raise RuntimeError(f"HTTP {response.status_code}，错误码 {code}，{message or response.reason}")
    result = data["Resp"]
    if result.get("media_type") != "video":
        raise ValueError(f"需要视频素材，实际类型为 {result.get('media_type')}")
    print("video_media_id =", result["media_id"])


if __name__ == "__main__":
    main()
```

:::

### 视频返回示例

以下是本地 MP4 的上传响应。示例中的素材 ID 和地址已替换，调用时使用自己收到的值。

```json
{
  "ErrCode": 0,
  "ErrMsg": "success",
  "Resp": {
    "media_id": 20001,
    "media_type": "video",
    "url": "https://example.com/pixverse/return.mp4"
  },
  "usage": {
    "total_tokens": 0,
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "output_tokens": 0,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "cost": "¥0"
  }
}
```

## 音频上传 {#upload-audio}

V7 参考音频每段 3～30 秒，最大 **15 MB**。本地文件和公网 URL 指向的音频都适用此限制。

上传成功后，确认 `Resp.media_type` 为 `audio`，保存 `Resp.media_id`。示例脚本会将这个值打印为 `audio_media_id`。

::: code-group

```python [本地文件（Base64）]
import base64
import json
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 将路径替换为本地音频文件，支持 MP3、WAV、M4A 或 AAC。
file_path = Path("bells.mp3")

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
if not 0 < file_path.stat().st_size <= 15 * 1024 * 1024:
    raise ValueError("音频不能为空，每段最大 15 MB")
encoded = base64.b64encode(file_path.read_bytes()).decode("ascii")
payload = {
    # 【model】(string，必填) 视频和音频上传均填写 pixverse-video。
    "model": "pixverse-video",
    # 【input】(string，必填) 文件内容的标准 Base64 字符串，省略 Data URI 前缀。
    "input": encoded,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=(12, 120))
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError as exc:
        response.raise_for_status()
        raise RuntimeError("响应应为 JSON，请检查接口地址") from exc

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if not response.ok or data.get("ErrCode") != 0:
        detail = data.get("Error") or data.get("error") or {}
        if not isinstance(detail, dict):
            detail = {}
        code = data.get("ErrCode", detail.get("code", response.status_code))
        message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
        raise RuntimeError(f"HTTP {response.status_code}，错误码 {code}，{message or response.reason}")
    result = data["Resp"]
    if result.get("media_type") != "audio":
        raise ValueError(f"需要音频素材，实际类型为 {result.get('media_type')}")
    print("audio_media_id =", result["media_id"])


if __name__ == "__main__":
    main()
```

```python [公网 URL]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 使用音频直链。原音频每段 3～30 秒，最大 15 MB。
media_url = "https://example.com/bells.mp3"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(string，必填) 视频和音频上传均填写 pixverse-video。
    "model": "pixverse-video",
    # 【input】(string，必填) 填写可直接下载音频的公网 URL。
    "input": media_url,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=(12, 120))
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError as exc:
        response.raise_for_status()
        raise RuntimeError("响应应为 JSON，请检查接口地址") from exc

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if not response.ok or data.get("ErrCode") != 0:
        detail = data.get("Error") or data.get("error") or {}
        if not isinstance(detail, dict):
            detail = {}
        code = data.get("ErrCode", detail.get("code", response.status_code))
        message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
        raise RuntimeError(f"HTTP {response.status_code}，错误码 {code}，{message or response.reason}")
    result = data["Resp"]
    if result.get("media_type") != "audio":
        raise ValueError(f"需要音频素材，实际类型为 {result.get('media_type')}")
    print("audio_media_id =", result["media_id"])


if __name__ == "__main__":
    main()
```

:::

### 音频返回示例

以下是本地 MP3 的上传响应。示例中的 ID 和地址已替换。

```json
{
  "ErrCode": 0,
  "ErrMsg": "success",
  "Resp": {
    "media_id": 30001,
    "media_type": "audio",
    "url": "https://example.com/pixverse/bells.mp3"
  },
  "usage": {
    "total_tokens": 0,
    "input_tokens": 0,
    "input_tokens_details": {
      "cached_tokens": 0
    },
    "output_tokens": 0,
    "output_tokens_details": {
      "reasoning_tokens": 0
    },
    "cost": "¥0"
  }
}
```

## 上传错误与处理 {#upload-errors}

上传失败时，请查看 `error.code` 和 `error.message`。常见原因见[素材上传错误码](/pixverse-v7-errors#upload)。

<p align="center">
  <small>© 2026 DMXAPI PixVerse V7 视频与音频上传</small>
</p>
