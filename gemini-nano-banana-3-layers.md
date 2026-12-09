# Gemini Nano Banana 3 图层拆分与抠图

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）的**图层拆分（Layer Decomposition）**与**主体分割抠图（Object Segmentation）**能力，可在单次请求中将平面海报或摄影图拆分为 3～6 个全画布对齐的独立 PNG 图层，或将指定主体精准抠出至原生 Alpha 透明背景。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供图层拆分与主体抠图两套 `requests` / `google-genai` SDK 完整示例。

:::tip 功能介绍
- **功能定位**：从已有平面图片中分离可复用视觉资产——**图层拆分**输出完整补全底图加多层透明前景；**主体抠图**将单个或多个目标精准提取到透明背景（RGBA PNG）。
- **适用场景**：平面海报/广告图逆向拆层便于二次排版与动效制作、电商商品与人像精细去底抠图、杂乱场景下配合红框标注精准指定抠图主体。
- **核心能力**：图层拆分一次返回 3～6 张全画布对齐 PNG（`layer_0.png` 为自动补全遮挡区域的实体底图，`layer_1.png`～`layer_N.png` 为原坐标透明前景层）；主体抠图可细腻保留毛发、叶片与玻璃等半透明边缘，并支持“干净原图（图 1）+ 红框/箭头标注图（图 2）”双图选区抠图且不残留标注色边。
- **使用要点**：**图层拆分必须省略 `background` 或设为 `"AUTO"`**（切勿设为 `"TRANSPARENT"`，否则连第 0 层背景底图也会被强制透明），建议配 `imageOutputOptions: {"mimeType": "image/png"}`、匹配原图 `aspectRatio` 与 `thinkingLevel: "HIGH"`；**主体抠图则必须设置 `background: "TRANSPARENT"`**（不可搭配 `"image/jpeg"`）。如需深度图、3D 法线图或密集实例分割图，请见 [密集视觉感知](/gemini-nano-banana-3-perception)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`，旧版缺少 `Background` 等类型）。3～6 层复杂图层拆分在 `2K` / `4K` + `HIGH` 思考等级下耗时可能长达数分钟，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
:::

## 模型名称

- `gemini-nano-banana-3`
- `gemini-nano-banana-3-ssvip`

## 示例代码

::: code-group

```python [图层拆分 · request]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║         DMXAPI 图层拆分工具 (gemini-nano-banana-3 · requests 版)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 将单张平面海报/图片拆分为 3~6 个全画布坐标对齐的 PNG 图层:               ║
║      - layer_0.png: 自动去除前景并补全的干净背景底图                          ║
║      - layer_1~N.png: 保持原画布位置与比例的透明 RGBA 前景元素层              ║
║    • 按 z-order (从底到顶) 自动保存全部图层到 output 文件夹                   ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理输入图片与返回图层
from datetime import datetime  # 日期时间处理，用于生成带时间戳的目录/文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图层
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (图层拆分必须使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# 待拆分的原始图片路径 (请替换为你的海报/场景图路径)
INPUT_IMAGE_PATH = "./poster.png"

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
img_path = Path(INPUT_IMAGE_PATH)
img_mime = "image/jpeg" if img_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
img_b64 = base64.b64encode(img_path.read_bytes()).decode("utf-8")

payload = {
    # 【必填】contents: 输入原图 + 显式列出 3~6 个目标图层的拆分指令
    "contents": [{
        "role": "user",
        "parts": [
            {
                "inlineData": {
                    "mimeType": img_mime,
                    "data": img_b64,
                },
            },
            {
                "text": (
                    "将这张图片拆分为 4 张全画布坐标严格对齐的独立图层，保留每个元素在原图中的精确像素位置和比例"
                    "（不要重新居中、放大或裁剪任何图层）："
                    "(1) 去除全部前景主体和文字并完整补全后的干净背景底图；"
                    "(2) 单独提取的朱红色鸟居，保持原位置与尺寸，置于透明背景上；"
                    "(3) 单独提取的三花猫与石灯笼，保持原位置与尺寸，置于透明背景上；"
                    "(4) 单独提取的标题文字，保持原位置与尺寸，置于透明背景上。"
                ),
            },
        ],
    }],

    # 【必填】generationConfig: 图层拆分专用推荐配置
    "generationConfig": {
        # 【可选】responseModalities: 仅返回图层图片 (或 ["TEXT", "IMAGE"])
        "responseModalities": ["IMAGE"],

        # 【必填】imageConfig: 图像输出配置
        "imageConfig": {
            # 【推荐】aspectRatio: 与原图比例保持一致，确保图层与原画布严丝合缝对齐
            "aspectRatio": "3:4",

            # 【可选】imageSize: "1K" / "2K" (推荐) / "4K" / "8K" (不支持 "512")
            "imageSize": "2K",

            # 【关键】background: 图层拆分必须设为 "AUTO" (或省略)！
            # 切勿设为 "TRANSPARENT"，否则第 0 层背景底图也会被强制输出为透明背景
            "background": "AUTO",

            # 【强烈推荐】imageOutputOptions: 指定无损 PNG，确保第 0 层背景底图也以 PNG 而非 JPEG 返回
            "imageOutputOptions": {
                "mimeType": "image/png",
            },
        },

        # 【强烈推荐】thinkingConfig: 复杂多图层空间配准强烈建议使用 "HIGH"
        "thinkingConfig": {
            "thinkingLevel": "HIGH",
            # "includeThoughts": False,
        },

        # 【可选】其他可选参数: mediaResolution / safetySettings (temperature/topP/topK/seed/maxOutputTokens 不支持)
        # "mediaResolution": "MEDIA_RESOLUTION_HIGH",
    },
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
output_dir = Path("output") / f"layers_{timestamp}"
output_dir.mkdir(parents=True, exist_ok=True)

# 多图层拆分耗时较长，客户端超时务必设为 300 秒及以上
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

result = response.json()
layer_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")
            extension = mime_type.split("/")[-1] if "/" in mime_type else "png"

            # 按返回 z-order 顺序保存 layer_0.png (底图), layer_1.png ~ layer_N.png (透明前景层)
            filename = output_dir / f"layer_{layer_index}.{extension}"
            filename.write_bytes(base64.b64decode(image["data"]))
            print(f"图层 {layer_index} 已保存到 {filename} ({mime_type})")
            layer_index += 1
```

```python [图层拆分 · SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║            DMXAPI 图层拆分工具 (gemini-nano-banana-3 · SDK 版)                ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 将单张平面图拆分为 3~6 个全画布对齐 PNG 图层 (layer_0 ~ layer_N)         ║
║    • 使用 background=AUTO + HIGH 思考 + 无损 PNG，保证底图与前景层高质量对齐  ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime
from pathlib import Path

from google import genai
from google.genai import types
from PIL import Image

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"
BASE_URL = "https://www.dmxapi.cn"
MODEL_NAME = "gemini-nano-banana-3"
INPUT_IMAGE_PATH = "./poster.png"

client = genai.Client(
    api_key=API_KEY,
    http_options={
        "base_url": BASE_URL,
        "api_version": "v1beta",
        "timeout": 300_000,  # 300 秒 (单位: 毫秒)
    },
)

image = Image.open(INPUT_IMAGE_PATH)
prompt = (
    "将这张图片拆分为 4 张全画布坐标严格对齐的独立图层，保留每个元素在原图中的精确像素位置和比例"
    "（不要重新居中、放大或裁剪任何图层）："
    "(1) 去除全部前景主体和文字并完整补全后的干净背景底图；"
    "(2) 单独提取的朱红色鸟居，保持原位置与尺寸，置于透明背景上；"
    "(3) 单独提取的三花猫与石灯笼，保持原位置与尺寸，置于透明背景上；"
    "(4) 单独提取的标题文字，保持原位置与尺寸，置于透明背景上。"
)

config = types.GenerateContentConfig(
    response_modalities=["IMAGE"],
    image_config=types.ImageConfig(
        aspect_ratio="3:4",               # 与原图比例一致
        image_size="2K",                  # 支持 1K / 2K / 4K / 8K
        background=types.Background.AUTO, # 图层拆分切勿设为 TRANSPARENT，确保第 0 层底图不透明
    ),
    thinking_config=types.ThinkingConfig(
        thinking_level=types.ThinkingLevel.HIGH,  # 多图层空间配准推荐使用 HIGH
    ),
    # 透传 imageOutputOptions 确保第 0 层底图也输出为无损 PNG
    http_options={
        "extra_body": {
            "generationConfig": {
                "imageConfig": {
                    "imageOutputOptions": {"mimeType": "image/png"},
                },
            },
        },
    },
)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
output_dir = Path("output") / f"layers_{timestamp}"
output_dir.mkdir(parents=True, exist_ok=True)

response = client.models.generate_content(
    model=MODEL_NAME,
    contents=[image, prompt],
    config=config,
)

layer_index = 0
for part in response.parts or []:
    if part.thought:
        continue
    if part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = mime_type.split("/")[-1] if "/" in mime_type else "png"
        filename = output_dir / f"layer_{layer_index}.{extension}"
        part.as_image().save(str(filename))
        print(f"图层 {layer_index} 已保存到 {filename} ({mime_type})")
        layer_index += 1
```

```python [主体抠图 · request]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║         DMXAPI 主体分割抠图工具 (gemini-nano-banana-3 · requests 版)          ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 设置 imageConfig.background = "TRANSPARENT" 提取原生 RGBA 透明 PNG 抠图  ║
║    • 支持单物体提取、多物体一次批量提取，以及“干净原图 + 红框标注图”双图选区  ║
║    • 保留毛发、树叶、玻璃反光等半透明精细边缘，自动保存到 output 文件夹       ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64
from datetime import datetime
from pathlib import Path
import requests

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"
BASE_URL = "https://www.dmxapi.cn/v1beta"
MODEL_NAME = "gemini-nano-banana-3"
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# 待抠图源图片路径
INPUT_IMAGE_PATH = "./scene.jpg"
# 【可选】杂乱场景做“视觉标注选区抠图”时，准备一张画有红框/箭头的标注图作为第二张图:
# ANNOTATED_IMAGE_PATH = "./scene_with_red_box.png"

headers = {
    "x-goog-api-key": API_KEY,
    "Content-Type": "application/json",
}

img_path = Path(INPUT_IMAGE_PATH)
img_mime = "image/jpeg" if img_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
img_b64 = base64.b64encode(img_path.read_bytes()).decode("utf-8")

payload = {
    "contents": [{
        "role": "user",
        "parts": [
            {
                "inlineData": {
                    "mimeType": img_mime,
                    "data": img_b64,
                },
            },
            # 【可选】双图视觉标注选区抠图: 第一张传干净原图，第二张传红框标注图，可避免红框像素污染主体边缘
            # {
            #     "inlineData": {
            #         "mimeType": "image/png",
            #         "data": base64.b64encode(Path(ANNOTATED_IMAGE_PATH).read_bytes()).decode("utf-8"),
            #     },
            # },
            {
                # 提示:
                # - 用于原图合成: 写“保持原画布位置和比例”
                # - 用于电商/图标素材: 写“将主体居中放置并留出均匀透明边距”
                # - 多物体一次抠图: 在同一条提示词中按 (1)(2)(3) 编号列出多个物体即可一次返回多张透明 PNG
                # - 避免写“棋盘格/白色背景/纯色背景”，防止边缘出现灰白杂边
                "text": (
                    "仅分割并抠出画面中的红色意式咖啡机到透明背景上。"
                    "保持咖啡机在原画布中的位置、比例、光照和精细边缘细节，去除所有其他物体、桌面阴影与背景。"
                ),
            },
        ],
    }],
    "generationConfig": {
        "responseModalities": ["IMAGE"],
        "imageConfig": {
            # 【可选】aspectRatio: 省略时默认匹配输入原图比例
            # "aspectRatio": "1:1",

            # 【可选】imageSize: "1K" / "2K" (推荐) / "4K" / "8K"
            "imageSize": "2K",

            # 【必填】background: 强制输出带原生 Alpha 通道的 RGBA PNG 透明抠图
            # 注意: 设为 "TRANSPARENT" 时禁止搭配 image/jpeg，否则返回 400 INVALID_ARGUMENT
            "background": "TRANSPARENT",

            # 【可选】imageOutputOptions: 透明背景默认已输出 image/png，也可显式指定
            "imageOutputOptions": {
                "mimeType": "image/png",
            },
        },
        "thinkingConfig": {
            # 多物体抠图或密集遮挡场景推荐使用 "HIGH"
            "thinkingLevel": "HIGH",
        },
    },
}

output_dir = Path("output")
output_dir.mkdir(exist_ok=True)
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

result = response.json()
object_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")
            extension = mime_type.split("/")[-1] if "/" in mime_type else "png"

            object_index += 1
            filename = output_dir / f"cutout_{timestamp}_{object_index}.{extension}"
            filename.write_bytes(base64.b64decode(image["data"]))
            print(f"透明抠图 {object_index} 已保存到 {filename} ({mime_type})")
```

```python [主体抠图 · SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║           DMXAPI 主体分割抠图工具 (gemini-nano-banana-3 · SDK 版)             ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 设置 background=types.Background.TRANSPARENT 直出透明 RGBA PNG 抠图      ║
║    • 兼容单物体、多物体批量提取以及双图视觉标注选区抠图                       ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime
from pathlib import Path

from google import genai
from google.genai import types
from PIL import Image

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

API_KEY = "sk-****************************************"
BASE_URL = "https://www.dmxapi.cn"
MODEL_NAME = "gemini-nano-banana-3"
INPUT_IMAGE_PATH = "./scene.jpg"

client = genai.Client(
    api_key=API_KEY,
    http_options={
        "base_url": BASE_URL,
        "api_version": "v1beta",
        "timeout": 300_000,
    },
)

image = Image.open(INPUT_IMAGE_PATH)
prompt = (
    "仅分割并抠出画面中的红色意式咖啡机到透明背景上。"
    "保持咖啡机在原画布中的位置、比例、光照和精细边缘细节，去除所有其他物体、桌面阴影与背景。"
)

config = types.GenerateContentConfig(
    response_modalities=["IMAGE"],
    image_config=types.ImageConfig(
        image_size="2K",
        background=types.Background.TRANSPARENT,  # 强制原生 Alpha 透明 RGBA PNG
    ),
    thinking_config=types.ThinkingConfig(
        thinking_level=types.ThinkingLevel.HIGH,
    ),
)

output_dir = Path("output")
output_dir.mkdir(exist_ok=True)
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

response = client.models.generate_content(
    model=MODEL_NAME,
    contents=[image, prompt],
    config=config,
)

object_index = 0
for part in response.parts or []:
    if part.thought:
        continue
    if part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = mime_type.split("/")[-1] if "/" in mime_type else "png"
        object_index += 1
        filename = output_dir / f"cutout_{timestamp}_{object_index}.{extension}"
        part.as_image().save(str(filename))
        print(f"透明抠图 {object_index} 已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [图层拆分 · request]
图层 0 已保存到 output\layers_20261209_151706\layer_0.png (image/png)
图层 1 已保存到 output\layers_20261209_151706\layer_1.png (image/png)
图层 2 已保存到 output\layers_20261209_151706\layer_2.png (image/png)
图层 3 已保存到 output\layers_20261209_151706\layer_3.png (image/png)
```

```text [图层拆分 · SDK]
图层 0 已保存到 output\layers_20261209_151925\layer_0.png (image/png)
图层 1 已保存到 output\layers_20261209_151925\layer_1.png (image/png)
图层 2 已保存到 output\layers_20261209_151925\layer_2.png (image/png)
图层 3 已保存到 output\layers_20261209_151925\layer_3.png (image/png)
```

```text [主体抠图 · request]
透明抠图 1 已保存到 output\cutout_20261209_152213_1.png (image/png)
```

```text [主体抠图 · SDK]
透明抠图 1 已保存到 output\cutout_20261209_151216_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 图层拆分与抠图</small>
</p>
