# WAND-Vega-Image 2.0 Pro 图生图 API 使用文档

把提示词和 1 至 10 张参考图发到 `POST /v1/images/generations`，即可融合多张图片，或按参考图的风格重新构图。接口同步返回结果。需要指定蒙版或局部修改原图时，请使用[图片编辑](/wand-vega-image-2-0-pro-image-edit)。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 图生图（参考生图） | POST | `https://www.dmxapi.cn/v1/images/generations` |

:::warning
请在服务端保管 API 令牌。运行示例前，安装 `requests` 并将 `api_key` 替换为完整令牌。遇到 HTTP 504 或连接超时，任务仍可能继续执行并计费，请先核对消费记录，再决定是否重发。
:::

## 模型名称

- `wand-vega-image-2.0-pro`

## 准备参考图

- 参考图仅支持 **PNG 或 JPEG**，每张不超过 20 MB。可将公网 HTTP(S) 地址和 Data URI 混合放入 `input[].content[].image_url`，请勿传裸 Base64 或 `file_id`。
- 示例默认使用一张公网水果照片。只想融合两张本地图片时，将 `reference_urls` 设为 `[]`，并在 `local_reference_paths` 中填入两个文件路径。
- 比例参数 `aspect_ratio` 只对 `1K`、`2K`、`4K` 生效。下面的 `1K` 搭配 `16:9` 实测得到 1920 × 1080 像素。

## 图生图示例代码

下方示例使用模型 **2.6**。切换到模型 **2.0** 时，只需把 `extra.model_version` 改成 `"2.0"`，参考图的传法相同。

::: code-group

```python [Python]
import base64
from datetime import datetime
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/images/generations"
api_key = "sk-*****************************************"  # 在引号内粘贴完整 API 令牌

# 参考图共 1 至 10 张，仅支持 PNG 或 JPEG，单张不超过 20 MB
# 公网图片 URL
reference_urls = [
    "https://cdn.jsdelivr.net/gh/opencv/opencv/samples/data/fruits.jpg",
]
# 本地图片按原格式编码为 Data URI。只使用本地图片时，将 reference_urls 设为 []
local_reference_paths = [
    # Path("reference_1.png"),
    # Path("reference_2.jpg"),
]

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "wand-vega-image-2.0-pro"
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) 参考图融合或精修指令，上限 32000 字符
    "prompt": "让一只橘猫和参考图中的水果一起出现在复古木桌上，暖色调静物摄影",

    # 【input】(array，必填) 发送给接口的参考图为 PNG 或 JPEG，每张不超过 20 MB
    "input": [{
        # 【content】(array，必填) 先加入公网图片，本地图片会在发送前追加，总计 1 至 10 张
        "content": [
            {
                # 【type】(string，必填) 图片输入固定为 input_image
                "type": "input_image",
                # 【image_url】(string，必填) 公网 HTTP(S) 地址或含 MIME 前缀的 Data URI
                "image_url": image_url,
            }
            for image_url in reference_urls
        ],
    }],

    # 【size】(string，可选) 输出尺寸可选 "宽x高" / 大写档位 "1K"·"2K"·"4K" / "auto"
    "size": "1K",

    # 【aspect_ratio】(string，可选) 仅在 size 传分辨率档位（1K / 2K / 4K）时生效，如 "16:9"、"21:9"、"1:1"
    "aspect_ratio": "16:9",

    # 【quality】(string，可选) 画质，两个模型版本均默认 "high"
    # 模型 2.0 可选 "low"、"medium"、"high"
    # 模型 2.6 可选 "low"、"medium"、"high"、"xhigh"、"max"
    "quality": "low",

    # 【output_format】(string，可选) 输出格式："png"（默认）/ "jpeg" / "webp"
    "output_format": "png",

    # 【background】(string，可选) 仅模型 2.6 支持 "auto"、"transparent"、"opaque"
    # 透明背景需配合 PNG 或 WebP，模型 2.0 请省略此字段
    # "background": "auto",

    # 【n】(integer，可选) 期望出图张数，取值 1-10，默认 1
    # "n": 1,

    # 【response_format】(string，可选) 返回载体："url"（默认）/ "b64_json"
    # "response_format": "b64_json",

    # 【extra】(object，可选) 选择生图模型版本
    "extra": {
        # 【model_version】(string，可选) 填 "2.0" 或 "2.6"，本例只改这一行即可切换
        # 模型 2.0 的 extra 只填 {"model_version": "2.0"}，不传顶层 background
        "model_version": "2.6",

        # 【complexity】(string，可选) 仅模型 2.6 支持，思考强度可选 "low"、"medium"、"high"
        # "complexity": "low",

        # 【model_variant】(string，可选) 仅模型 2.6 支持，默认 "fast"，精修可选 "precise"，不单独加价
        # "model_variant": "precise",
    },
}


def encode_local_image_data_uri(path: Path) -> str:
    if not path.is_file():
        raise FileNotFoundError(f"找不到本地参考图 {path}")
    max_bytes = 20 * 1024 * 1024
    if not 0 < path.stat().st_size <= max_bytes:
        raise ValueError(f"参考图为空或超过 20 MB，文件为 {path.name}")

    content = path.read_bytes()
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        mime = "image/png"
    elif content.startswith(b"\xff\xd8\xff"):
        mime = "image/jpeg"
    else:
        raise ValueError(f"参考图仅支持 PNG 或 JPEG，请更换文件 {path.name}")

    encoded = base64.b64encode(content).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def main():
    items = list(payload["input"][0]["content"])
    if not 1 <= len(items) + len(local_reference_paths) <= 10:
        raise ValueError("参考图的总数应为 1 至 10 张")
    for filename in local_reference_paths:
        data_uri = encode_local_image_data_uri(Path(filename))
        items.append({"type": "input_image", "image_url": data_uri})

    body = {**payload, "input": [{"content": items}]}
    response = requests.post(url, headers=headers, json=body, timeout=300)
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

        output_path = Path(f"wand2_i2i_{timestamp}_{index}.{extension}")
        output_path.write_bytes(image_bytes)
        print(f"saved {output_path}")


if __name__ == "__main__":
    main()
```

```bash [cURL]
curl -X POST "https://www.dmxapi.cn/v1/images/generations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-*****************************************" \
  -d '{
    "model": "wand-vega-image-2.0-pro",
    "prompt": "让一只橘猫和参考图中的水果一起出现在复古木桌上，暖色调静物摄影",
    "input": [
      {
        "content": [
          {
            "type": "input_image",
            "image_url": "https://cdn.jsdelivr.net/gh/opencv/opencv/samples/data/fruits.jpg"
          }
        ]
      }
    ],
    "size": "1K",
    "aspect_ratio": "16:9",
    "quality": "low",
    "output_format": "png",
    "extra": {
      "model_version": "2.6"
    }
  }'
```

:::

## 返回示例

本次使用模型 2.6，设置 `extra.complexity="low"` 和 `extra.model_variant="precise"`，同时传入公网水果照片和本地橘猫图片，得到 1920 × 1080 的 PNG。`usage.total_tokens` 包含输入和输出的用量。请及时下载 `data[].url` 指向的图片，下面的临时链接已脱敏。

```json
{
  "created": 1797852046,
  "data": [
    {
      "url": "https://example.com/output/image-1.png"
    }
  ],
  "usage": {
    "total_tokens": 19303
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI WAND-Vega-Image 2.0 Pro 图生图</small>
</p>
