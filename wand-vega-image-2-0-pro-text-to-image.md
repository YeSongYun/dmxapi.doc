# WAND-Vega-Image 2.0 Pro 文生图 API 使用文档

用文字描述画面，调用 `POST /v1/images/generations` 生成 PNG、JPEG 或 WebP 图片。客户端发送一次请求即可拿到完整结果，无需自行轮询。接口不支持流式返回。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 文生图 | POST | `https://www.dmxapi.cn/v1/images/generations` |



## 模型名称

- `wand-vega-image-2.0-pro`

## 选择版本和画质

两个版本共用同一个 `model`。在 `extra` 中用字符串指定版本，`quality` 放在请求体顶层，省略时默认 `high`。

| `extra.model_version` | `quality` 可选值 | 使用说明 |
| --- | --- | --- |
| `"2.0"` | `low`、`medium`、`high` | 省略 `background`、`extra.complexity` 和 `extra.model_variant` |
| `"2.6"` | `low`、`medium`、`high`、`xhigh`、`max` | 可设置背景、思考强度和生成方式 |

下方示例使用模型 **2.6**。如需使用模型 **2.0**，只要把 `extra.model_version` 改成 `"2.0"`，其余参数保持示例原样即可。

**费用估算**　按每百万 Token 10 元的基础单价计算，金额为 `usage.total_tokens × 10 ÷ 1,000,000` 元。版本、尺寸、画质和张数都会影响消耗，实际扣费以账户分组和消费记录为准。

## 文生图示例代码

::: code-group

```python [Python]
import base64
from datetime import datetime
from pathlib import Path

import requests

# API 配置
url = "https://www.dmxapi.cn/v1/images/generations"
api_key = "sk-*****************************************"  # 在引号内粘贴完整 API 令牌

# 请求头
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# 请求参数
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "wand-vega-image-2.0-pro"
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) 期望生成图像的文本描述，上限 32000 字符
    "prompt": "一只橘猫安静地坐在温暖阳光下的原木书桌上，写实摄影，浅景深",

    # 【size】(string，可选) 输出尺寸可按以下三种方式填写
    #   1. 具体像素串 "宽x高"，如 "1024x1024"、"1920x1080"、"2048x2048"、"3840x2160"
    #   2. 大写分辨率档位 "1K" / "2K" / "4K"（区分大小写，可配合 aspect_ratio 指定比例）
    #   3. "auto"（由服务端按默认正方形尺寸生成）
    "size": "1024x1024",

    # 【aspect_ratio】(string，可选) 输出比例，如 "1:1"、"16:9"、"21:9"、"3:4"、"4:3"、"9:16"
    # 仅在 size 传分辨率档位（1K / 2K / 4K）时生效，size 传具体像素串时忽略
    # "aspect_ratio": "16:9",

    # 【quality】(string，可选) 画质，两个模型版本均默认 "high"
    # 模型 2.0 可选 "low"、"medium"、"high"
    # 模型 2.6 可选 "low"、"medium"、"high"、"xhigh"、"max"
    "quality": "low",

    # 【output_format】(string，可选) 输出图片格式："png"（默认）/ "jpeg" / "webp"
    "output_format": "png",

    # 【background】(string，可选) 仅模型 2.6 支持 "auto"、"transparent"、"opaque"
    # 透明背景需配合 PNG 或 WebP，模型 2.0 请省略此字段
    # "background": "auto",

    # 【n】(integer，可选) 单次期望出图张数，取值 1-10，默认 1（实际产出张数以模型为准）
    "n": 1,

    # 【response_format】(string，可选) 返回形式："url"（默认，临时签名链接）/ "b64_json"（内联 Base64）
    # "response_format": "b64_json",

    # 【extra】(object，可选) 选择生图模型版本
    "extra": {
        # 【model_version】(string，可选) 填 "2.0" 或 "2.6"，本例只改这一行即可切换
        # 模型 2.0 的 extra 只填 {"model_version": "2.0"}，不传顶层 background
        "model_version": "2.6",

        # 【complexity】(string，可选) 仅模型 2.6 支持，思考强度可选 "low"、"medium"、"high"
        # "complexity": "low",

        # 【model_variant】(string，可选) 仅模型 2.6 支持，默认 "fast"，精修可选 "precise"，不单独加价
        # "model_variant": "fast",
    },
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
        if not isinstance(item, dict):
            raise RuntimeError(f"第 {index} 个图片结果不是对象")
        if item.get("b64_json"):
            image_bytes = base64.b64decode(item["b64_json"], validate=True)
        elif item.get("url"):
            # 图片下载链接为带签名的临时地址，拿到后请及时下载转存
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

        output_path = Path(f"wand2_t2i_{timestamp}_{index}.{extension}")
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
    "prompt": "一只橘猫安静地坐在温暖阳光下的原木书桌上，写实摄影，浅景深",
    "size": "1024x1024",
    "quality": "low",
    "output_format": "png",
    "n": 1,
    "extra": {
      "model_version": "2.6"
    }
  }'
```

:::

## 返回示例

下面两次请求使用同一提示词，均为 `1024x1024`、`quality="low"`、`n=1`。用量为本次实测值，临时链接已替换，Base64 内容已截断。

### 模型 2.6 返回图片链接

这次实测还设置了 `background="auto"`、`extra.complexity="low"` 和 `extra.model_variant="fast"`，共消耗 16,679 Token，按基础单价计约 0.167 元。请及时下载 `data[].url` 中的图片。

```json
{
  "created": 1797852000,
  "data": [
    {
      "url": "https://example.com/output/image-1.png"
    }
  ],
  "usage": {
    "total_tokens": 16679
  }
}
```

### 模型 2.0 返回 Base64

这次实测将 `extra.model_version` 设为 `"2.0"`，并在顶层设置了 `"response_format": "b64_json"`。共消耗 4,056 Token，按基础单价计约 0.041 元。两个模型版本均支持链接和 Base64，返回方式由 `response_format` 决定。

```json
{
  "created": 1797852038,
  "data": [
    {
      "url": "https://example.com/output/image-1.png",
      "b64_json": "iVBORw0KGgoAAA...<1948016 chars>"
    }
  ],
  "usage": {
    "total_tokens": 4056
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI WAND-Vega-Image 2.0 Pro 文生图</small>
</p>
