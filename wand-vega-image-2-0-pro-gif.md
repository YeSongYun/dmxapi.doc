# WAND-Vega-Image 2.0 Pro GIF 动图 API 使用文档

调用 `POST /v1/images/generations`，将 `extra.model_version` 设为 `"2.6"`、`output_format` 设为 `"gif"`，接口会同步返回原生 GIF 动图。可以只写提示词，也可以按[图生图](/wand-vega-image-2-0-pro-image-to-image)的写法添加参考图。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| GIF 动图生成 | POST | `https://www.dmxapi.cn/v1/images/generations` |

:::warning
请在服务端保管 API 令牌。运行示例前，安装 `requests` 并将 `api_key` 替换为完整令牌。遇到 HTTP 504 或连接超时，任务仍可能继续执行并计费，请先核对消费记录，再决定是否重发。
:::

## 模型名称

- `wand-vega-image-2.0-pro`

## 控制动画时长

示例生成 4 帧，每帧 150 毫秒，一轮播放约 0.6 秒。`frame_count` 为 GIF 总帧数，支持 2–12 帧，请填写整数。`frame_duration_ms` 为每帧时长，最少 20 毫秒。任一字段省略或传 `null` 时，由模型决定对应值。

GIF 不支持 `stream=true`、`partial_images`、`output_compression` 或图片编辑接口。

## GIF 动图示例代码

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

# 请求参数（GIF 动图仅在 extra.model_version="2.6" 下支持）
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "wand-vega-image-2.0-pro"
    "model": "wand-vega-image-2.0-pro",

    # 【prompt】(string，必填) 动图画面与动作过程描述，上限 32000 字符
    "prompt": "让一个橙色小球在白色背景上从左向右平稳滚动",

    # 【size】(string，可选) 单帧尺寸，支持宽x高、1K、2K、4K 或 auto
    "size": "896x768",

    # 【aspect_ratio】(string，可选) 仅在 size 为 1K、2K 或 4K 时生效
    # "aspect_ratio": "16:9",

    # 【output_format】(string，必填) 输出动图固定填 "gif"（仅 extra.model_version="2.6" 支持）
    "output_format": "gif",

    # 【frame_count】(integer，可选) GIF 总帧数，取值 2–12 帧，省略时由模型决定
    "frame_count": 4,

    # 【frame_duration_ms】(integer，可选) 每帧持续时长（毫秒），最小 20，所有帧共用同一时长，不支持数组
    "frame_duration_ms": 150,

    # 【quality】(string，可选) 画质档位可选 "low" / "medium" / "high"（默认）/ "xhigh" / "max"
    "quality": "low",

    # 【n】(integer，可选) 期望生成个数，取值 1-10，默认 1
    # "n": 1,

    # 【response_format】(string，可选) 返回载体："url"（默认，原生 .gif 链接）/ "b64_json"
    # "response_format": "b64_json",

    # 【input】(array[object]，可选) 参考图数组（支持 URL 或 png / jpeg Data URI，最多 10 张，单张 <= 20MB）
    # "input": [{"content": [{"type": "input_image", "image_url": "https://example.com/ref.png"}]}],

    # 【extra】(object，必填) 版本和生成选项
    "extra": {
        # 【model_version】(string，必填) GIF 需填写字符串 "2.6"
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
    print("消耗 token:", usage.get("total_tokens"))

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    for index, item in enumerate(items, start=1):
        if item.get("b64_json"):
            file_bytes = base64.b64decode(item["b64_json"], validate=True)
        elif item.get("url"):
            download = requests.get(item["url"], timeout=120)
            download.raise_for_status()
            file_bytes = download.content
        else:
            raise RuntimeError(f"第 {index} 个结果缺少有效 GIF 数据")

        if not file_bytes.startswith((b"GIF87a", b"GIF89a")):
            raise ValueError(f"第 {index} 个结果缺少 GIF 文件头")
        output_path = Path(f"wand2_gif_{timestamp}_{index}.gif")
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
    "prompt": "让一个橙色小球在白色背景上从左向右平稳滚动",
    "size": "896x768",
    "output_format": "gif",
    "frame_count": 4,
    "frame_duration_ms": 150,
    "quality": "low",
    "extra": {
      "model_version": "2.6"
    }
  }'
```

:::

## 返回示例

实测返回 896 × 768 的 GIF，包含 4 帧，每帧 150 毫秒。`usage.total_tokens` 已是整张动图的用量，无需再乘帧数。请及时下载 `data[].url` 指向的文件，下面的临时链接已脱敏。

```json
{
  "created": 1797852109,
  "data": [
    {
      "url": "https://example.com/output/image-1.gif"
    }
  ],
  "usage": {
    "input_tokens": 87,
    "input_tokens_details": {
      "image_tokens": 0,
      "text_tokens": 87
    },
    "output_tokens": 22893,
    "total_tokens": 22980
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI WAND-Vega-Image 2.0 Pro GIF 动图</small>
</p>
