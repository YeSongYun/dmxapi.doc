# Gemini Nano Banana 3 直接超分放大

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）的直接超分放大（Direct Upsampling）能力，将 **1～14 张**已有图片在严格保持原构图与原宽高比的前提下无损增强并放大至 `2K`、`4K` 或 `8K` 分辨率。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例，并在代码注释中详述输入规则与计费参数。

:::tip 功能介绍
- **功能定位**：启用 `imageConfig.task: "UPSCALE"`，在严格保持原构图、主体结构与原始比例的前提下，对已有图像进行画质增强与超分辨率放大。
- **适用场景**：将 `1K` 初稿放大为 `4K`/`8K` 印刷或大屏素材、低清历史素材与商品图画质修复增强、多张电商主图一键批量高清超分。
- **核心能力**：单次请求支持 **1～14 张**图片按输入顺序一对一批量超分；内置超分引擎自动重建高频纹理，无需编写提示词；配合 `imageOutputOptions` 可输出无损 `image/png` 高清图。
- **使用要点**：`contents` **只能放图片、严禁传入任何非空 `text` 提示词**，且**严禁设置 `aspectRatio`、`systemInstruction`、`tools` 或 `BASE_IMAGE`/`MASK` 蒙版元数据**（否则返回 `400 INVALID_ARGUMENT`）；目标分辨率仅支持 `"2K"`（默认）、`"4K"`、`"8K"`（传入 `"1K"`、`"512"` 或自定义 `WIDTHxHEIGHT` 返回 `400`）；超分至 `"8K"` 要求输入图达到至少 `2K` 级别（大于约 `2.1 MP` / 2,048 个 `32x32` patch 或长边 `>= 4,096 px`，如 `2048x2048`），**不支持 `1K` 或 `1920x1080` 直接超分至 `8K`**（请先升至 `2K` 再二次超分至 `8K`）；`thinkingLevel` 会被忽略且计 0 思考 token。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`，旧版缺少 `ImageTask`、`Background` 等类型）。`4K` 与 `8K` 超分耗时可能达数分钟，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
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
║         DMXAPI 直接超分放大工具 (gemini-nano-banana-3 · requests 版)          ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 设置 imageConfig.task = "UPSCALE"，将 1~14 张纯图片放大至 2K/4K/8K       ║
║    • 参数约束: 仅传纯图片、不传 text 提示词、不设 aspectRatio、不启用 tools   ║
║    • 按输入顺序一对一保存超分后的高清图片到 output 文件夹                     ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理输入与输出图片
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于读取图片、创建输出目录
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (直接超分必须使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                                  输入图片配置                                 
# ══════════════════════════════════════════════════════════════════════════════
# ┌────────────────────────────────────────────────────────────────────────┐
# │ 直接超分输入尺寸与倍率规则 (gemini-nano-banana-3)                      │
# ├────────────────────────────────────────────────────────────────────────┤
# │ • 数量: 1 ~ 14 张纯图片，按输入顺序一对一返回超分结果 (不可含文字)     │
# │ • 尺寸: 单边 16 px ~ 16,384 px，总像素 <= 8192x8192，宽高比 1:8 ~ 8:1  │
# │ • 2K/4K: 支持小至 16 px 输入 (<= 2048 patch 最多 4x，> 2048 最多 2x)   │
# │ • 8K: 输入图必须 >= 2K 级别 (> 2048 个 32x32 patch 或长边 >= 4096 px)  │
# │       不支持 1K 直升 8K，需先超分至 2K 再超分至 8K                     │
# └────────────────────────────────────────────────────────────────────────┘
INPUT_IMAGE_PATHS = [
    "./input_1k.jpg",  # 待超分图片路径 (可填入 1~14 张批量超分)
]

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
# 构造纯图片 parts 列表 (注意: 绝不能在 parts 中加入 {"text": ...}，否则报 400)
image_parts = []
for img_path in INPUT_IMAGE_PATHS:
    path_obj = Path(img_path)
    mime_type = "image/jpeg" if path_obj.suffix.lower() in (".jpg", ".jpeg") else "image/png"
    img_b64 = base64.b64encode(path_obj.read_bytes()).decode("utf-8")
    image_parts.append({
        "inlineData": {
            "mimeType": mime_type,
            "data": img_b64,
        },
    })

payload = {
    # 【必填】contents: 仅传入图片 parts，不可包含文字提示词
    "contents": [{
        "role": "user",
        "parts": image_parts,
    }],

    # 【必填】generationConfig: 超分生成配置
    "generationConfig": {
        # 【可选】responseModalities: 仅返回图片
        "responseModalities": ["IMAGE"],

        # 【必填】imageConfig: 直接超分核心配置
        "imageConfig": {
            # 【必填】task: 固定设为 "UPSCALE" 启用直接超分模式
            "task": "UPSCALE",

            # 【可选】imageSize: 目标超分分辨率档位 (字母 K 必须大写，不支持 "512")
            # - "2K": 2K 分辨率 (UPSCALE 省略时的默认值，最高 1,680 tokens)
            # - "4K": 4K 分辨率 (本例，最高 3,780 tokens)
            # - "8K": 8K 分辨率 (最高 11,340 tokens；要求输入图 >= 2K 级别)
            # 注: 输出按实际解码分辨率档位计费且不超过请求档位 (例如 512x512 请求 4K 输出 2048x2048，按 2K 计费)
            "imageSize": "4K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，透明输入图保持透明(PNG)，不透明输入图保持不透明
            # - "TRANSPARENT": 强制保持原生 Alpha 透明通道 (禁用 image/jpeg)
            # - "OPAQUE":      强制输出不透明实体背景
            "background": "AUTO",

            # 【可选】imageOutputOptions: 指定无损 PNG 输出，保留最大超分细节
            "imageOutputOptions": {
                "mimeType": "image/png",
            },

            # 注意: 严禁在此设置 aspectRatio，超分自动锁定原图宽高比，传入会返回 400 INVALID_ARGUMENT
        },

        # 注意:
        # - 直接超分模式下 thinkingConfig.thinkingLevel 会被忽略 (计 0 思考 token)
        # - 不支持非空 text、aspectRatio、systemInstruction、tools、BASE_IMAGE/MASK 及非图片媒体 (返回 400)
        # - imageSize 仅支持 "2K"/"4K"/"8K" ("1K"/"512"/自定义尺寸报 400)；temperature/topP/topK/seed/maxOutputTokens 均不受支持 (返回 400)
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

# 4K / 8K 超分耗时可能达数分钟，客户端超时务必设为 300 秒及以上
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")
            extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

            # 按输入顺序逐张保存超分结果
            image_index += 1
            filename = f"output/upscaled_image_{timestamp}_{image_index}.{extension}"
            Path(filename).write_bytes(base64.b64decode(image["data"]))
            print(f"第 {image_index} 张超分图片已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║            DMXAPI 直接超分放大工具 (gemini-nano-banana-3 · SDK 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 设置 types.ImageConfig(task=types.ImageTask.UPSCALE) 直接超分 1~14 张图  ║
║    • 参数约束: 仅传纯图片、不传文字、省略 aspect_ratio、不启用 tools          ║
║    • 按输入顺序一对一保存超分后的高清图片到 output 文件夹                     ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图片

from google import genai        # Google GenAI SDK，用于调用 Gemini 原生接口
from google.genai import types  # SDK 配置类型: ImageConfig / ImageTask / Background
from PIL import Image           # 图片处理库，用于读取输入图片

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn"                       # DMXAPI 基础地址，SDK 会自动拼接接口路径
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# ══════════════════════════════════════════════════════════════════════════════
#                                  输入图片配置                                 
# ══════════════════════════════════════════════════════════════════════════════
# 支持 1 ~ 14 张纯图片，按顺序一对一返回超分结果 (不可传任何文字提示词)
# 若目标 image_size="8K"，每张输入图须 >= 2K 级别 (不可 1K 直升 8K)
INPUT_IMAGE_PATHS = [
    "./input_1k.jpg",  # 替换为你的待超分图片路径
]

# ══════════════════════════════════════════════════════════════════════════════
#                                创建 API 客户端                                
# ══════════════════════════════════════════════════════════════════════════════
# timeout 单位为毫秒 (300_000 = 300秒)，4K/8K 超分建议 >= 300 秒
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
images = [Image.open(path) for path in INPUT_IMAGE_PATHS]

config = types.GenerateContentConfig(
    # 【可选】response_modalities: 仅返回图片
    response_modalities=["IMAGE"],

    # 【必填】image_config: 直接超分核心配置
    image_config=types.ImageConfig(
        # 【必填】task: 固定设为 types.ImageTask.UPSCALE
        task=types.ImageTask.UPSCALE,

        # 【可选】image_size: 目标分辨率 ("2K" 默认 / "4K" / "8K"；不支持 "512")
        # 注意: 字母 K 必须大写；超分至 "8K" 要求输入图 >= 2K 级别
        image_size="4K",

        # 【可选】background: AUTO (默认) / TRANSPARENT / OPAQUE
        background=types.Background.AUTO,

        # 注意: 严禁设置 aspect_ratio，否则返回 400 INVALID_ARGUMENT
    ),

    # 【可选】通过 extra_body 透传 imageOutputOptions，指定输出无损 PNG
    http_options={
        "extra_body": {
            "generationConfig": {
                "imageConfig": {
                    "imageOutputOptions": {"mimeType": "image/png"},
                },
            },
        },
    },

    # 注意: 不支持非空文本、aspect_ratio、system_instruction、tools、硬蒙版元数据及 temperature/top_p/top_k/seed/max_output_tokens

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

# 注意: contents 仅传图片列表，不能包含文字字符串
response = client.models.generate_content(
    model=MODEL_NAME,
    contents=images,
    config=config,
)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in response.parts or []:
    if part.thought:
        continue

    if part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        image_index += 1
        filename = f"output/upscaled_image_{timestamp}_{image_index}.{extension}"
        part.as_image().save(filename)
        print(f"第 {image_index} 张超分图片已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
第 1 张超分图片已保存到 output/upscaled_image_20261209_151630_1.png (image/png)
```

```text [SDK]
第 1 张超分图片已保存到 output/upscaled_image_20261209_151706_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 直接超分放大</small>
</p>
