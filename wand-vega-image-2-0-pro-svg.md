# WAND-Vega-Image 2.0 Pro SVG 矢量图 API 使用文档

调用 `POST /v1/images/generations`，将 `extra.model_version` 设为 `"2.6"`、`output_format` 设为 `"svg"`，并用 `svg.model` 指定编写 SVG 的模型。接口每次同步返回一张原生矢量图，可用于图标和标志。也可以按[图生图](/wand-vega-image-2-0-pro-image-to-image)的写法添加参考图。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| SVG 矢量图生成 | POST | `https://www.dmxapi.cn/v1/images/generations` |

:::warning
请在服务端保管 API 令牌。运行示例前，安装 `requests` 并将 `api_key` 替换为完整令牌。遇到 HTTP 504 或连接超时，任务仍可能继续执行并计费，请先核对消费记录，再决定是否重发。
:::

## 模型名称

- `wand-vega-image-2.0-pro`

## 选择模型和用量字段

`svg.model` 必填，用于指定编写 SVG 的作者模型。切换作者时，只需替换示例中 `svg.model` 的值，顶层 `model` 保持为 `wand-vega-image-2.0-pro`。

| 系列 | `svg.model` 可选值（任选一个） |
| --- | --- |
| GPT-6.2 | `gpt-6.2-astra`、`gpt-6.2-sol` |
| GPT-6.1 | `gpt-6.1-sol`、`gpt-6.1-terra` |
| GPT-6 | `gpt-6-astra`、`gpt-6-luna` |

- 这 6 个作者模型均可使用示例中的 `svg.reasoning.effort` 值 `medium`。其他推理档位的可用性取决于所选作者模型。
- `n` 只能填 `1` 或省略。SVG 不支持图片编辑接口、`stream=true`、`partial_images` 和 `output_compression`。
- 不同的 SVG 作者模型及推理强度会影响最终 Token 消耗和生成费用，实际费用以接口返回的 `usage.total_tokens` 为准。
- `svg_usage` 展示作者模型的用量明细，已经计入总量，请勿重复相加。

## SVG 矢量图示例代码

::: code-group

```python [Python]
import base64
import xml.etree.ElementTree as ET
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

# 请求参数（SVG 矢量图仅在 extra.model_version="2.6" 下支持）
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "wand-vega-image-2.0-pro"
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) SVG 矢量图描述，上限 32000 字符
    "prompt": "生成一个简洁现代风格的扁平矢量图标：蓝色圆形叠加橙色圆角方块",

    # 【size】(string，可选) 输出尺寸，支持宽x高、1K、2K、4K 或 auto
    "size": "1024x1024",

    # 【aspect_ratio】(string，可选) 仅在 size 为 1K、2K 或 4K 时生效
    # "aspect_ratio": "1:1",

    # 【quality】(string，可选) low、medium、high（默认）、xhigh、max
    "quality": "low",

    # 【output_format】(string，必填) 矢量图固定填 "svg"
    "output_format": "svg",

    # 【n】(integer，可选) SVG 每次只生成 1 张，省略或填 1
    "n": 1,

    # 【svg】(object，必填) SVG 作者模型配置（独立于顶层生图 model）
    "svg": {
        # 【model】(string，必填) 选择一个 SVG 作者模型，填写完整名称
        # GPT-6.2：gpt-6.2-astra、gpt-6.2-sol
        # GPT-6.1：gpt-6.1-sol、gpt-6.1-terra
        # GPT-6：gpt-6-astra、gpt-6-luna
        "model": "gpt-6.1-sol",
        # 【reasoning】(object，可选) 作者模型的推理配置
        "reasoning": {
            # 【effort】(string，可选) none、minimal、low、medium、high、xhigh、max，取值受作者模型限制
            "effort": "medium",
        },
    },

    # 【response_format】(string，可选) 返回载体："url"（默认，原生 .svg 链接）/ "b64_json"
    # "response_format": "b64_json",

    # 【input】(array[object]，可选) 参考图数组（支持 URL 或 png / jpeg Data URI，最多 10 张，单张 <= 20MB）
    # "input": [{"content": [{"type": "input_image", "image_url": "https://example.com/ref.png"}]}],

    # 【extra】(object，必填) 版本和生成选项
    "extra": {
        # 【model_version】(string，必填) SVG 需填写字符串 "2.6"
        "model_version": "2.6",
        # 【complexity】(string，可选) 思考强度 low、medium、high
        # "complexity": "low",
        # 【model_variant】(string，可选) 默认 fast，也可以选 precise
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
    svg_usage = result.get("svg_usage") or {}
    # svg_usage.total_tokens 已包含在 usage.total_tokens 内，对账无需重复累加
    print("总消耗 token:", usage.get("total_tokens"))
    if svg_usage:
        print("SVG 作者模型明细:", svg_usage)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    for index, item in enumerate(items, start=1):
        if item.get("b64_json"):
            file_bytes = base64.b64decode(item["b64_json"], validate=True)
        elif item.get("url"):
            download = requests.get(item["url"], timeout=120)
            download.raise_for_status()
            file_bytes = download.content
        else:
            raise RuntimeError(f"第 {index} 个结果缺少有效 SVG 数据")

        if ET.fromstring(file_bytes).tag.split("}")[-1] != "svg":
            raise ValueError(f"第 {index} 个结果缺少 SVG 根元素")
        output_path = Path(f"wand2_svg_{timestamp}_{index}.svg")
        output_path.write_bytes(file_bytes)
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
    "prompt": "生成一个简洁现代风格的扁平矢量图标：蓝色圆形叠加橙色圆角方块",
    "size": "1024x1024",
    "quality": "low",
    "output_format": "svg",
    "n": 1,
    "svg": {
      "model": "gpt-6.1-sol",
      "reasoning": {
        "effort": "medium"
      }
    },
    "extra": {
      "model_version": "2.6"
    }
  }'
```

:::

## 返回示例

本次共消耗 23,147 Token，其中作者模型占 6,462 Token。下载或解码得到的文件可直接保存为 `.svg`，下面的临时链接已脱敏。

```json
{
  "created": 1797852117,
  "data": [
    {
      "url": "https://example.com/output/image-1.svg"
    }
  ],
  "svg_usage": {
    "input_tokens": 2161,
    "model": "gpt-6.1-sol",
    "output_tokens": 4301,
    "reasoning_tokens": 1058,
    "total_tokens": 6462
  },
  "usage": {
    "input_tokens": 123,
    "input_tokens_details": {
      "image_tokens": 0,
      "text_tokens": 123
    },
    "output_tokens": 16562,
    "total_tokens": 23147
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI WAND-Vega-Image 2.0 Pro SVG 矢量图</small>
</p>
