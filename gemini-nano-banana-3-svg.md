# Gemini Nano Banana 3 分层 SVG 生成

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）的分层 SVG 生成（Layered SVG Generation）能力，单次请求即可输出包含可编辑 `<text>` 文字节点与 `<g>` 图层分组的自包含矢量文件（`image/svg+xml`），并同步返回扁平化 PNG 预览图。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例。

:::tip 功能介绍
- **功能定位**：启用 `imageConfig.task: "SVG_LAYERING"`，一次性生成结构清晰、可在设计软件中直接二次编辑文字与图层的分层矢量 SVG 源码及预览图。
- **适用场景**：需要后期改字换色的营销海报与活动 Banner、品牌徽章与矢量 UI 插画、多语言本地化广告素材批量替换文案。
- **核心能力**：输出自包含的 `image/svg+xml` 文件（内置可编辑 `<text>` 实时文本与语义化 `<g>` 图层组），并同步附带一张扁平化 `image/png` 预览图；不设额外单价档位，沿用 `gemini-nano-banana-3` 标准的文本与图像输出 token 费率。
- **使用要点**：响应中会同时返回 `.svg` 与 `.png` 双产物，保存时请按 `mimeType` 区分写入（示例代码已自动处理，避免误用 Pillow 打开 SVG）；该模式**仅支持单轮请求**（不支持多轮对话续写），且**不支持 `tools`**（包括 Google 搜索）。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`，旧版缺少 `ImageTask`、`Background` 等类型）。分层 SVG 推理与渲染耗时较长，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
:::

## 模型名称

- `gemini-nano-banana-3`
- `gemini-nano-banana-3-ssvip`

## 示例代码

::: code-group

```python [request]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║        DMXAPI 分层 SVG 生成工具 (gemini-nano-banana-3 · requests 版)          ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 设置 imageConfig.task = "SVG_LAYERING"，一次输出可编辑分层 SVG           ║
║      (含实时可编辑 <text> 与 <g> 图层分组) 以及扁平化 PNG 预览图              ║
║    • 自动识别 image/svg+xml 与栅格预览图，分别保存至 output 文件夹            ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于解码 SVG 文本与 PNG 预览图
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存产物
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (分层 SVG 必须使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                                HTTP 请求头配置                                
# ══════════════════════════════════════════════════════════════════════════════
headers = {
    "x-goog-api-key": API_KEY,           # 身份验证: Gemini 原生格式的密钥请求头
    "Content-Type": "application/json",  # 内容类型: JSON 数据格式
}

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
payload = {
    # 【必填】contents: 单轮提示词 (SVG_LAYERING 仅支持单轮请求，也可附带参考图)
    # 提示: 明确写出需要成为可编辑 <text> 的标题文案、配色(可用 HEX 色值)与主体视觉元素，分层效果更佳
    "contents": [{
        "role": "user",
        "parts": [
            {
                "text": (
                    "设计一张极简中世纪现代主义风格的巴黎爵士音乐节海报，画面包含醒目的几何萨克斯剪影，"
                    "采用暖陶土色(#C85A32)、藏青色(#1B2A4A)与奶油米色(#F5EFE6)配色，"
                    "顶部居中排版清晰标题 'PARIS JAZZ 2026'。"
                ),
            },
        ],
    }],

    # 【可选】systemInstruction: 系统指令，用于统一规范矢量配色与版式留白
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "构图简洁，主体与文字层次分明，标题保持高对比度清晰可读。"},
    #     ],
    # },

    # 【必填】generationConfig: 分层 SVG 生成配置
    "generationConfig": {
        # 【推荐】responseModalities: 建议设为 ["TEXT", "IMAGE"]，同时返回文字说明与 SVG/PNG 产物
        "responseModalities": ["TEXT", "IMAGE"],

        # 【必填】imageConfig: 图像与 SVG 任务配置
        "imageConfig": {
            # 【必填】task: 固定设为 "SVG_LAYERING" 启用分层 SVG 生成
            "task": "SVG_LAYERING",

            # 【可选】aspectRatio: 设置海报 / 画面宽高比 (共支持 14 种宽高比)
            #
            # ┌─────────────────────────────────────────────────────────────────────────┐
            # │ gemini-nano-banana-3 支持的宽高比与分辨率对照表                         │
            # ├────────┬───────────┬───────────┬─────────────┬─────────────┬────────────┤
            # │ 宽高比 │ 1K 分辨率 │ 2K 分辨率 │ 4K 分辨率   │ 8K 分辨率   │ 令牌消耗   │
            # ├────────┼───────────┼───────────┼─────────────┼─────────────┼────────────┤
            # │ 1:1    │ 1024x1024 │ 2048x2048 │ 4096x4096   │ 8192x8192   │ 1K: 1120   │
            # │ 1:4    │ 512x2048  │ 1024x4096 │ 2048x8192   │ 4096x16384  │ 2K: 1680   │
            # │ 1:8    │ 352x2816  │ 704x5632  │ 1408x11264  │ 2816x22528  │ 4K: 3780   │
            # │ 2:3    │ 832x1248  │ 1664x2496 │ 3328x4992   │ 6656x9984   │ 8K: 11340  │
            # │ 3:2    │ 1248x832  │ 2496x1664 │ 4992x3328   │ 9984x6656   │            │
            # │ 3:4    │ 864x1152  │ 1752x2336 │ 3504x4672   │ 7008x9344   │ (各宽高比  │
            # │ 4:1    │ 2048x512  │ 4096x1024 │ 8192x2048   │ 16384x4096  │  同档位    │
            # │ 4:3    │ 1152x864  │ 2336x1752 │ 4672x3504   │ 9344x7008   │  令牌相同) │
            # │ 4:5    │ 895x1120  │ 1817x2272 │ 3634x4544   │ 7268x9088   │            │
            # │ 5:4    │ 1120x895  │ 2272x1817 │ 4544x3634   │ 9088x7268   │            │
            # │ 8:1    │ 2816x352  │ 5632x704  │ 11264x1408  │ 22528x2816  │            │
            # │ 9:16   │ 756x1344  │ 1530x2720 │ 3060x5440   │ 6120x10880  │            │
            # │ 16:9   │ 1344x756  │ 2720x1530 │ 5440x3060   │ 10880x6120  │            │
            # │ 21:9   │ 1493x640  │ 3061x1312 │ 6122x2624   │ 12244x5248  │            │
            # └────────┴───────────┴───────────┴─────────────┴─────────────┴────────────┘
            "aspectRatio": "3:4",

            # 【可选】imageSize: 目标分辨率档位 ("1K" 默认 / "2K" / "4K" / "8K"，不支持 "512")
            "imageSize": "2K",

            # 【可选】background: 背景透明通道模式 ("AUTO" 默认 / "TRANSPARENT" / "OPAQUE")
            "background": "AUTO",
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费)
        "thinkingConfig": {
            # thinkingLevel: "MINIMAL" / "MEDIUM" (默认) / "HIGH" (复杂海报分层与密集文字推荐)
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 注意:
        # - SVG_LAYERING 模式下不支持 tools (Google 搜索等)，请勿传入
        # - temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入
    },

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    # ],
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

# 分层 SVG 生成耗时较长，建议将客户端超时设为 300 秒及以上
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
svg_index = 0
preview_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "text" in part:
            print(part["text"])
        elif "inlineData" in part:
            media = part["inlineData"]
            mime_type = media.get("mimeType", "")
            raw_bytes = base64.b64decode(media["data"])

            if "svg" in mime_type:
                svg_index += 1
                filename = f"output/layered_poster_{timestamp}_{svg_index}.svg"
                Path(filename).write_bytes(raw_bytes)
                print(f"分层 SVG 矢量文件已保存到 {filename} ({mime_type})")
            else:
                preview_index += 1
                extension = mime_type.split("/")[-1] if "/" in mime_type else "png"
                filename = f"output/layered_poster_preview_{timestamp}_{preview_index}.{extension}"
                Path(filename).write_bytes(raw_bytes)
                print(f"扁平化预览图已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║           DMXAPI 分层 SVG 生成工具 (gemini-nano-banana-3 · SDK 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 设置 types.ImageConfig(task=types.ImageTask.SVG_LAYERING)                ║
║    • 一次返回可编辑分层 SVG (image/svg+xml) 与扁平化 PNG 预览图               ║
║    • SVG 直接写入原始字节 (不经 Pillow 解析)，双产物分别保存到 output 目录    ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存产物

from google import genai        # Google GenAI SDK，用于调用 Gemini 原生接口
from google.genai import types  # SDK 配置类型: ImageConfig / ImageTask / ThinkingConfig

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn"                       # DMXAPI 基础地址，SDK 会自动拼接接口路径
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# ══════════════════════════════════════════════════════════════════════════════
#                                创建 API 客户端                                
# ══════════════════════════════════════════════════════════════════════════════
# timeout 单位为毫秒 (300_000 = 300秒)，必须使用 v1beta 接口
client = genai.Client(
    api_key=API_KEY,
    http_options={
        "base_url": BASE_URL,
        "api_version": "v1beta",
        "timeout": 300_000,
    },
)

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
prompt = (
    "设计一张极简中世纪现代主义风格的巴黎爵士音乐节海报，画面包含醒目的几何萨克斯剪影，"
    "采用暖陶土色(#C85A32)、藏青色(#1B2A4A)与奶油米色(#F5EFE6)配色，"
    "顶部居中排版清晰标题 'PARIS JAZZ 2026'。"
)

config = types.GenerateContentConfig(
    # 【可选】system_instruction: 系统指令
    # system_instruction="构图简洁，主体与文字层次分明，标题保持高对比度清晰可读。",

    # 【推荐】response_modalities: 建议设为 ["TEXT", "IMAGE"]，同时返回文字说明与 SVG/PNG 产物
    response_modalities=["TEXT", "IMAGE"],

    # 【必填】image_config: 分层 SVG 核心配置
    image_config=types.ImageConfig(
        # 【必填】task: 固定设为 types.ImageTask.SVG_LAYERING
        task=types.ImageTask.SVG_LAYERING,

        # 【可选】aspect_ratio: 支持 14 种宽高比 (1:1 / 3:4 / 4:3 / 16:9 / 9:16 等)
        aspect_ratio="3:4",

        # 【可选】image_size: "1K" (默认) / "2K" / "4K" / "8K" (不支持 "512")
        image_size="2K",

        # 【可选】background: AUTO (默认) / TRANSPARENT / OPAQUE
        background=types.Background.AUTO,
    ),

    # 【可选】thinking_config: 思考等级配置
    thinking_config=types.ThinkingConfig(
        # thinking_level: MINIMAL / MEDIUM (默认) / HIGH
        thinking_level=types.ThinkingLevel.MEDIUM,
        # include_thoughts=False,
    ),

    # 【可选】seed: 随机种子 (整数)
    # seed=42,

    # 【可选】safety_settings: 内容安全过滤阈值
    # safety_settings=[
    #     types.SafetySetting(
    #         category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    #         threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    #     ),
    # ],
)

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

response = client.models.generate_content(
    model=MODEL_NAME,
    contents=[prompt],
    config=config,
)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
svg_index = 0
preview_index = 0

for part in response.parts or []:
    if part.thought:
        continue

    if part.text is not None:
        print(part.text)
    elif part.inline_data is not None:
        mime_type = part.inline_data.mime_type or ""
        if "svg" in mime_type:
            # SVG 矢量文件直接写入原始字节，不要用 part.as_image() (Pillow 无法解析 SVG)
            svg_index += 1
            filename = f"output/layered_poster_{timestamp}_{svg_index}.svg"
            Path(filename).write_bytes(part.inline_data.data)
            print(f"分层 SVG 矢量文件已保存到 {filename} ({mime_type})")
        else:
            preview_index += 1
            extension = mime_type.split("/")[-1] if "/" in mime_type else "png"
            filename = f"output/layered_poster_preview_{timestamp}_{preview_index}.{extension}"
            part.as_image().save(filename)
            print(f"扁平化预览图已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
分层 SVG 矢量文件已保存到 output/layered_poster_20261209_150736_1.svg (image/svg+xml)
扁平化预览图已保存到 output/layered_poster_preview_20261209_150736_1.png (image/png)
```

```text [SDK]
分层 SVG 矢量文件已保存到 output/layered_poster_20261209_150832_1.svg (image/svg+xml)
扁平化预览图已保存到 output/layered_poster_preview_20261209_150832_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 分层 SVG 生成</small>
</p>
