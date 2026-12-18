# PixVerse V7 图片上传 API 使用文档

每次上传一张图片，成功后直接返回 `Resp.img_id`。保存这个 ID，供[图生视频](/pixverse-v7-image-to-video)或[全能参考生视频](/pixverse-v7-reference-to-video)使用。

上传失败时，请查看[上传错误与处理](#upload-errors)。

## 接口地址

| 操作 | 请求方式 | URL |
| --- | --- | --- |
| 上传一张图片 | POST | `https://www.dmxapi.cn/v1/responses` |

::: warning API Key
请将示例中的 `api_key` 替换为自己的 DMXAPI 令牌，并妥善保管。
:::

## 模型名称

`pixverse-picture`

图片支持 JPEG、PNG、WebP。本地文件和公网 URL 指向的图片适用相同的大小与尺寸限制。

- 单张最大 20 MB，宽和高均不得超过 10,000 像素。
- 用于 V7 图生视频或全能参考时，最长边不得超过最短边的 4 倍（4:1）。例如，4000 × 1000 符合比例要求，4001 × 1000 已超限。

上传和生成请使用同一账号、同一地域下的素材。

## 图片上传示例代码

- **本地文件**示例使用 Pillow 读取图片宽高（安装命令 `pip install Pillow`），再将裸 Base64 字符串填入 `input`。
- **公网 URL**将 `input` 设为 `"url"`，再把直链填入 `image_url`。视频和音频的 URL 填法见[视频与音频上传](/pixverse-v7-media-upload)。

::: code-group

```python [本地文件（Base64）]
import base64
import json
from pathlib import Path

import requests
from PIL import Image

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 将路径替换为本地图片文件，支持 JPEG、PNG 或 WebP。
file_path = Path("lighthouse.jpg")

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
if not 0 < file_path.stat().st_size <= 20 * 1024 * 1024:
    raise ValueError("图片不能为空，单张最大 20 MB")
with Image.open(file_path) as image:
    width, height = image.size
if max(width, height) > 10000:
    raise ValueError("图片宽和高均不得超过 10,000 像素")
if max(width, height) > 4 * min(width, height):
    raise ValueError("图片最长边不得超过最短边的 4 倍（4:1）")
encoded = base64.b64encode(file_path.read_bytes()).decode("ascii")
payload = {
    # 【model】(string，必填) 填写图片上传模型。
    "model": "pixverse-picture",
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
    print("img_id =", result["img_id"])


if __name__ == "__main__":
    main()
```

```python [公网 URL]
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
# 使用图片直链。原图最大 20 MB，宽和高均不超过 10,000 像素，长短边之比不超过 4:1。
media_url = "https://example.com/lighthouse.jpg"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(string，必填) 填写图片上传模型。
    "model": "pixverse-picture",
    # 【input】(string，必填) 图片 URL 上传时固定为 "url"。
    "input": "url",
    # 【image_url】(string，必填) 可公开访问的图片直链。
    "image_url": media_url,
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
    print("img_id =", result["img_id"])


if __name__ == "__main__":
    main()
```

:::

## 返回示例

以下是通过公网 URL 上传图片的响应。示例中的 ID 和地址已替换。

```json
{
  "ErrCode": 0,
  "ErrMsg": "Success",
  "Resp": {
    "img_id": 10003,
    "img_url": "https://example.com/pixverse/lighthouse.jpg"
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
  <small>© 2026 DMXAPI PixVerse V7 图片上传</small>
</p>
