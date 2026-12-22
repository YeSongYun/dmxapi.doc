# WAND-Vega-Image 2.0 Pro 图片编辑 API 使用文档

通过 `POST /v1/images/edits` 修改原图，可搭配蒙版 `mask` 指定编辑区域。图片有公网地址时可以用 JSON，本地文件可直接用 `multipart/form-data` 上传。两种方式都同步返回静态图片。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 图片编辑（JSON / Multipart） | POST | `https://www.dmxapi.cn/v1/images/edits` |

:::warning
请在服务端保管 API 令牌。运行示例前，安装 `requests` 并将 `api_key` 替换为完整令牌。遇到 HTTP 504 或连接超时，任务仍可能继续执行并计费，请先核对消费记录，再决定是否重发。
:::

## 模型名称

- `wand-vega-image-2.0-pro`

## 选择上传方式

| 方式 | 来源图 | 可选蒙版 |
| --- | --- | --- |
| JSON | 在 `images` 数组中填写公网 HTTP(S) 地址、Data URI 或含 `image_url` 的对象 | `mask` 对象中填写 `image_url` |
| Multipart | 单图使用 `image`，多图重复使用 `image[]`，两种字段不可混用 | 用 `mask` 上传一个文件 |

每次传入 1 至 16 张来源图，单张不超过 20 MB，支持 PNG、JPEG 和 WebP。要输出透明背景，设置 `background="transparent"` 并选择 PNG 或 WebP。

编辑接口不接受 `input`、`extra`、`aspect_ratio`、`file_id`、GIF 或 SVG。需要指定版本或按比例生成时，请使用[图生图](/wand-vega-image-2-0-pro-image-to-image)。

## 图片编辑示例代码

JSON 示例使用公网图片演示透明背景抠图。Multipart 示例给主体加一顶帽子，请将 `source.png` 换成本地 PNG 文件。

::: code-group

```python [Python (JSON)]
import base64
from datetime import datetime
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/images/edits"
api_key = "sk-*****************************************"  # 在引号内粘贴完整 API 令牌

# 来源图可填公网 URL 或带前缀 Data URI（"data:image/png;base64,..."）
# 支持 1-16 张，格式 png / jpeg / webp，单张 <= 20MB，不支持裸 Base64 或 file_id
# 如需直接上传本地文件，建议使用相邻的「Python (Multipart 本地上传)」示例
source_image_url = "https://cdn.jsdelivr.net/gh/opencv/opencv/samples/data/fruits.jpg"

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "wand-vega-image-2.0-pro"
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) 图片编辑指令，上限 32000 Unicode 字符
    "prompt": "只保留画面中的主体，去除背景，输出干净的透明背景抠图",

    # 【images】(array，必填) 1 至 16 张待编辑的图片
    # 元素支持公网 URL 字符串、{"image_url": "..."} 对象或 png / jpeg / webp Data URI，可混合传入
    "images": [
        {"image_url": source_image_url},
    ],

    # 【mask】(object，可选) 蒙版图片，格式为 {"image_url": "https://... 或 Data URI"}
    # "mask": {"image_url": "https://example.com/mask.png"},

    # 【size】(string，可选) 输出尺寸可选 "宽x高" / 大写档位 "1K"·"2K"·"4K" / "auto"
    "size": "1024x1024",

    # 【quality】(string，可选) 画质档位可选 "low" / "medium" / "high" / "xhigh" / "max" / "auto"
    "quality": "low",

    # 【background】(string，可选) 背景处理："auto" / "transparent" / "opaque"
    # 设为 "transparent" 时需配合 output_format="png" 或 "webp"
    "background": "transparent",

    # 【output_format】(string，可选) 输出静止图片格式："png" / "jpeg" / "webp"（不支持 gif / svg）
    "output_format": "png",

    # 【n】(integer，可选) 期望张数（1-10，实际返回张数以模型能力为准）
    "n": 1,

    # 【response_format】(string，可选) 默认 url，可选 b64_json 返回内联 Base64
    # "response_format": "b64_json",
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=300)
    print("status:", response.status_code)
    response.raise_for_status()

    try:
        result = response.json()
    except ValueError as exc:
        raise RuntimeError("接口未返回有效 JSON，请检查响应与渠道配置") from exc

    items = result.get("data") if isinstance(result, dict) else None
    if not isinstance(items, list) or not items:
        raise RuntimeError("响应中没有非空 data 数组")

    usage = result.get("usage") or {}
    print("消耗 token:", usage.get("total_tokens"))

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    for index, item in enumerate(items, start=1):
        if item.get("b64_json"):
            image_bytes = base64.b64decode(item["b64_json"], validate=True)
        elif item.get("url"):
            download = requests.get(item["url"], timeout=120)
            download.raise_for_status()
            image_bytes = download.content
        else:
            raise RuntimeError(f"第 {index} 个图片结果缺少有效图片数据")

        if image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
            extension = "png"
        elif image_bytes.startswith(b"\xff\xd8\xff"):
            extension = "jpg"
        elif image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP":
            extension = "webp"
        else:
            raise ValueError(f"第 {index} 个结果不是有效的 PNG、JPEG 或 WebP 图片")

        output_path = Path(f"wand2_edit_json_{timestamp}_{index}.{extension}")
        output_path.write_bytes(image_bytes)
        print(f"saved {output_path}")


if __name__ == "__main__":
    main()
```

```python [Python (Multipart 本地上传)]
import base64
from datetime import datetime
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/images/edits"
api_key = "sk-*****************************************"  # 在引号内粘贴完整 API 令牌

# 【image】(file，必填) 本地图片，1 至 16 张，PNG、JPEG 或 WebP，单张不超过 20 MB
# 单图上传字段名为 image，多图上传字段名为重复的 image[]，不要混用两者
local_image_paths = [
    Path("source.png"),
]
# 【mask】(file，可选) 蒙版路径，如 Path("mask.png")，留为 None 时不上传
mask_image_path = None

# 请求头（使用 multipart/form-data 时，由 requests 自动设置 Content-Type 和 boundary）
headers = {
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
form_data = {
    # 【model】(string，必填) 模型 ID
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) 图片编辑指令，上限 32000 Unicode 字符
    "prompt": "给画面中的主体戴上一顶红色针织圣诞帽，保持原图构图与光线自然融合",

    # 【size】(string，可选) 输出尺寸可选 "宽x高" / 大写档位 "1K"·"2K"·"4K" / "auto"
    "size": "1024x1024",

    # 【quality】(string，可选) 画质档位可选 "low" / "medium" / "high" / "xhigh" / "max" / "auto"
    "quality": "low",

    # 【background】(string，可选) 背景模式："auto" / "transparent" / "opaque"
    "background": "auto",

    # 【output_format】(string，可选) 输出图片格式："png" / "jpeg" / "webp"
    "output_format": "png",

    # 【n】(string，可选) 期望张数（1-10）
    "n": "1",

    # 【response_format】(string，可选) 默认 url，可选 b64_json 返回内联 Base64
    # "response_format": "b64_json",
}

_MIME_BY_SUFFIX = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}
_MAX_IMAGE_BYTES = 20 * 1024 * 1024


def main():
    if not local_image_paths or len(local_image_paths) > 16:
        raise ValueError("上传来源图数量必须为 1 至 16 张")

    field_name = "image" if len(local_image_paths) == 1 else "image[]"
    files = []
    for raw_path in local_image_paths:
        path = Path(raw_path)
        if not path.is_file():
            raise FileNotFoundError(f"未找到本地图片: {path}")
        mime = _MIME_BY_SUFFIX.get(path.suffix.lower())
        if not mime:
            raise ValueError(f"编辑图片仅支持 png / jpeg / webp 格式，当前文件: {path.name}")
        content = path.read_bytes()
        if not content or len(content) > _MAX_IMAGE_BYTES:
            raise ValueError(f"单张图片大小需在 1 字节至 20MB 之间，当前 {len(content)} 字节")
        files.append((field_name, (path.name, content, mime)))

    if mask_image_path is not None:
        mpath = Path(mask_image_path)
        mmime = _MIME_BY_SUFFIX.get(mpath.suffix.lower())
        if not mpath.is_file() or not mmime:
            raise ValueError(f"蒙版文件不存在或格式不支持: {mpath}")
        if not 0 < mpath.stat().st_size <= _MAX_IMAGE_BYTES:
            raise ValueError("蒙版文件为空或超过 20 MB")
        files.append(("mask", (mpath.name, mpath.read_bytes(), mmime)))

    response = requests.post(url, headers=headers, data=form_data, files=files, timeout=300)
    print("status:", response.status_code)
    response.raise_for_status()

    try:
        result = response.json()
    except ValueError as exc:
        raise RuntimeError("接口未返回有效 JSON，请检查响应与渠道配置") from exc

    items = result.get("data") if isinstance(result, dict) else None
    if not isinstance(items, list) or not items:
        raise RuntimeError("响应中没有非空 data 数组")

    usage = result.get("usage") or {}
    print("消耗 token:", usage.get("total_tokens"))

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    for index, item in enumerate(items, start=1):
        if item.get("b64_json"):
            image_bytes = base64.b64decode(item["b64_json"], validate=True)
        elif item.get("url"):
            download = requests.get(item["url"], timeout=120)
            download.raise_for_status()
            image_bytes = download.content
        else:
            raise RuntimeError(f"第 {index} 个图片结果缺少有效图片数据")

        if image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
            extension = "png"
        elif image_bytes.startswith(b"\xff\xd8\xff"):
            extension = "jpg"
        elif image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP":
            extension = "webp"
        else:
            raise ValueError(f"第 {index} 个结果不是有效的 PNG、JPEG 或 WebP 图片")

        output_path = Path(f"wand2_edit_mp_{timestamp}_{index}.{extension}")
        output_path.write_bytes(image_bytes)
        print(f"saved {output_path}")


if __name__ == "__main__":
    main()
```

```bash [cURL（JSON）]
curl -X POST "https://www.dmxapi.cn/v1/images/edits" \
  -H "Authorization: Bearer sk-*****************************************" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "wand-vega-image-2.0-pro",
    "prompt": "只保留画面中的主体，去除背景，输出干净的透明背景抠图",
    "images": [
      {
        "image_url": "https://cdn.jsdelivr.net/gh/opencv/opencv/samples/data/fruits.jpg"
      }
    ],
    "size": "1024x1024",
    "quality": "low",
    "background": "transparent",
    "output_format": "png",
    "n": 1
  }'
```

```bash [cURL（Multipart 本地上传）]
curl -X POST "https://www.dmxapi.cn/v1/images/edits" \
  -H "Authorization: Bearer sk-*****************************************" \
  -F "model=wand-vega-image-2.0-pro" \
  -F "prompt=给画面中的主体戴上一顶红色针织圣诞帽，保持原图构图与光线自然融合" \
  -F "size=1024x1024" \
  -F "quality=low" \
  -F "background=auto" \
  -F "output_format=png" \
  -F "n=1" \
  -F "image=@./source.png;type=image/png"
```

:::

## 返回示例

两种上传方式都从 `data` 读取结果，图片链接已替换为示例地址。JSON 示例得到带透明通道的 PNG，Multipart 示例得到编辑后的 PNG。

### JSON 编辑

```json
{
  "created": 1797852074,
  "data": [
    {
      "url": "https://example.com/output/image-1.png"
    }
  ],
  "output_format": "png",
  "quality": "low",
  "size": "1024x1024",
  "usage": {
    "total_tokens": 5315
  }
}
```

### Multipart 本地上传

```json
{
  "created": 1797852071,
  "data": [
    {
      "url": "https://example.com/output/image-1.png"
    }
  ],
  "output_format": "png",
  "quality": "low",
  "size": "1024x1024",
  "usage": {
    "total_tokens": 9537
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI WAND-Vega-Image 2.0 Pro 图片编辑</small>
</p>
