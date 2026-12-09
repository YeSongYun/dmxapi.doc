# Gemini Nano Banana 3 硬蒙版编辑

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）专属的硬蒙版编辑（Binary Mask Editing）能力，可将修改集中在二值 PNG 蒙版的白色像素区域内，同时高置信度强保留黑色未遮罩区域并自然衔接边缘光影。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例，并在代码注释中详述全部支持参数与约束。

:::tip 功能介绍
- **功能定位**：通过 `parts[].imageMetadata.referenceType` 显式标记完全不透明底图（`BASE_IMAGE`）与同尺寸二值蒙版（`MASK`），将局部重绘聚焦在蒙版白色区域并高置信度强保留其余画面。
- **适用场景**：电商商品局部换材质/换配饰、虚拟试穿局部换装、室内/建筑局部替换家具或软装、需要较精细空间边界控制的局部精修。
- **核心能力**：白色像素区域（灰度 `> 127`）按提示词重绘，黑色像素区域（灰度 `<= 127`）高置信度强保留；模型会在蒙版边界周围应用柔和过渡区以自然融合光影、阴影和纹理，**不保证未遮罩区域逐像素差值恒为零**（邻近未遮罩像素可能因融合而轻微调整，且蒙版外投影不会自动更新，删除或替换物体时建议将蒙版适当外扩覆盖投影与接触反光；若业务必须保证未遮罩区域逐像素完全一致，请在后处理阶段用原始蒙版配合按需边缘羽化将返回图的编辑区域合成回原图）。
- **使用要点**：
  - **输出尺寸与分辨率**：输出尺寸**始终等于经 EXIF 方向校正后 `BASE_IMAGE` 的精确原始像素宽高**；设置 `imageSize: "4K"` 或 `"8K"` 会直接返回 `HTTP 400 INVALID_ARGUMENT`，设置 `"1K"`、`"2K"`、自定义 `WIDTHxHEIGHT` 或 `aspectRatio` 会被忽略。`BASE_IMAGE` 须介于约 `512x512`（约 `0.26 MP`）至 `2K`（约 `4.2 MP`，如 `2048x2048` 或 `2720x1530`）之间、宽高比 `1:8`～`8:1`。如需更精细细节，请直接传入 `2K` 分辨率底图；若最终需要 `4K` / `8K` 终稿，可先在 `<= 2K` 底图上完成硬蒙版编辑，再传给 [直接超分放大](/gemini-nano-banana-3-upscale) 放大。
  - **底图不透明与蒙版要求**：`BASE_IMAGE` **必须完全不透明**，包含任何透明像素的底图均会被拒绝（需编辑透明素材时，请改用 [图层拆分与抠图](/gemini-nano-banana-3-layers) / [图片编辑](/gemini-nano-banana-3-edit) 透明通道流程，或先在外部为底图铺设不透明底色扁平化后再执行硬蒙版编辑）；`MASK` **必须为无损 `image/png`**（传 `image/jpeg` 返回 `400`，不支持仅 Alpha 通道蒙版），像素宽高须与 EXIF 校正后的 `BASE_IMAGE` 完全一致，且至少包含 1 个白色像素（全黑蒙版会被拒绝）。
  - **互斥项与数量限制**：硬蒙版编辑**不可与 `systemInstruction`、`task: "UPSCALE"`、`task: "SVG_LAYERING"` 或非图片媒体（视频、PDF）组合**；每轮最多 1 张 `BASE_IMAGE` 与 1 张 `MASK`，仅传 `BASE_IMAGE` 不传 `MASK` 返回 `400`。常规无蒙版语义改图请见 [图片编辑](/gemini-nano-banana-3-edit)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`，旧版缺少 `ImageMetadata`、`ImageReferenceType` 等类型）。若底图是手机/相机拍摄的 JPEG，生成蒙版前请先执行 EXIF 方向校正（如 Pillow 的 `ImageOps.exif_transpose`），避免底图与蒙版宽高不匹配。高分辨率与复杂重绘建议将超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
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
║          DMXAPI 硬蒙版编辑工具 (gemini-nano-banana-3 · requests 版)           ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 通过 parts[].imageMetadata 标记 BASE_IMAGE 底图与二值 PNG MASK 蒙版      ║
║    • 重绘蒙版白色区域 (> 127)，高置信度强保留黑色未遮罩区域 (边界柔和过渡)    ║
║    • 输出尺寸自动匹配不透明底图原宽高，编辑结果保存至 output 文件夹           ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理底图、蒙版和输出图片
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于读取图片、创建输出目录
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (硬蒙版编辑必须使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                              底图与二值蒙版配置                               
# ══════════════════════════════════════════════════════════════════════════════
# ┌────────────────────────────────────────────────────────────────────────────┐
# │ 硬蒙版输入与输出约束                                                       │
# ├────────────────────────────────────────────────────────────────────────────┤
# │ • BASE_IMAGE: 必须完全不透明 (含透明像素报 400)；约 512x512 ~ 2K (4.2 MP)  │
# │ • MASK: 必须为无损 image/png，宽高严格匹配 EXIF 方向校正后的 BASE_IMAGE    │
# │ • 蒙版极性: 白 (> 127) 编辑、黑 (<= 127) 强保留 (边界柔和过渡，至少 1 白)  │
# │ • 输出尺寸: 固定等于 BASE_IMAGE 原宽高；4K/8K 报 400，1K/2K/比例会被忽略   │
# │ • 互斥项: 不支持 systemInstruction / UPSCALE / SVG_LAYERING / 视频或 PDF   │
# └────────────────────────────────────────────────────────────────────────────┘
BASE_IMAGE_PATH = "./base_photo.png"   # 完全不透明待编辑底图 (需更高细节请直接传入 2K 底图)
MASK_IMAGE_PATH = "./binary_mask.png"  # 同尺寸黑白二值无损 PNG 蒙版路径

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
base_path = Path(BASE_IMAGE_PATH)
base_mime = "image/jpeg" if base_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"
base_b64 = base64.b64encode(base_path.read_bytes()).decode("utf-8")

# 注意: 蒙版文件必须为无损 PNG 格式
mask_b64 = base64.b64encode(Path(MASK_IMAGE_PATH).read_bytes()).decode("utf-8")

payload = {
    # 【必填】contents: 包含 BASE_IMAGE、MASK 两个图片 part 以及局部修改提示词
    "contents": [{
        "role": "user",
        "parts": [
            {
                # 【必填】完全不透明待编辑底图 (含透明像素会被拒绝；每轮最多标记 1 张 BASE_IMAGE)
                "inlineData": {
                    "mimeType": base_mime,
                    "data": base_b64,
                },
                # 【必填】imageMetadata: 声明该图片在硬蒙版编辑中的角色
                # referenceType 可选值: "BASE_IMAGE" / "MASK" / "REFERENCE_TYPE_UNSPECIFIED"
                "imageMetadata": {
                    "referenceType": "BASE_IMAGE",
                },
            },
            {
                # 【必填】二值 PNG 蒙版图 (每次蒙版编辑恰好 1 张，mimeType 必须为 image/png)
                "inlineData": {
                    "mimeType": "image/png",
                    "data": mask_b64,
                },
                "imageMetadata": {
                    "referenceType": "MASK",
                },
            },
            # 【必填】局部重绘提示词: 描述要在蒙版白色区域内生成或替换的内容
            {
                "text": "将蒙版区域内有裂纹的蓝色马克杯替换为带有叶纹雕刻的哑光陶土杯，自然匹配桌面柔和光线与阴影。",
            },
        ],
    }],

    # 注意: 硬蒙版编辑不支持 systemInstruction，传入会返回 HTTP 400，请勿设置。

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【推荐】responseModalities: 设置返回模态 ("TEXT" + "IMAGE" 或仅 "IMAGE")
        "responseModalities": ["TEXT", "IMAGE"],

        # 【可选】imageConfig: 硬蒙版输出配置
        # 尺寸与透明约束:
        # - 输出尺寸始终等于 EXIF 方向校正后 BASE_IMAGE 的精确原始宽高 (需更高细节请直接提供 2K 底图)
        # - 设置 imageSize="4K" 或 "8K" 会直接返回 400 INVALID_ARGUMENT (如需 4K/8K 请在编辑后另行 UPSCALE)
        # - 设置 imageSize="1K"/"2K"、自定义 WIDTHxHEIGHT 或 aspectRatio 均会被忽略，不会重定尺寸
        # - BASE_IMAGE 必须完全不透明 (含透明像素会被拒绝)，不支持对透明底图保留 Alpha 通道
        "imageConfig": {
            # 【可选】imageOutputOptions: 指定无损 PNG 输出，减少未遮罩区域二次压缩损失
            "imageOutputOptions": {
                "mimeType": "image/png",
            },
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 思考深度 ("MINIMAL" / "MEDIUM" 默认 / "HIGH")
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体的全局采样分辨率
        # 可选值: "MEDIA_RESOLUTION_LOW" / "MEDIA_RESOLUTION_MEDIUM" / "MEDIA_RESOLUTION_HIGH"
        # "mediaResolution": "MEDIA_RESOLUTION_HIGH",

        # 【可选】candidateCount: 返回候选数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK、seed、maxOutputTokens 以及 task="UPSCALE"/"SVG_LAYERING"
        #       均不受支持 (传入会返回 400)，请勿设置。
    },

    # 【可选】tools: Google 搜索工具 (如按真实参考元素替换局部内容)
    # "tools": [{"google_search": {"search_types": {"web_search": {}, "image_search": {}}}}],

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    # ],
}

# ══════════════════════════════════════════════════════════════════════════════
#                                   主程序执行                                  
# ══════════════════════════════════════════════════════════════════════════════
# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 1: 创建输出文件夹                                                  │
# │         检查 output 目录是否存在，不存在则创建                          │
# └─────────────────────────────────────────────────────────────────────────┘
output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 2: 发送 API 请求                                                   │
# │         向 DMXAPI 发送 POST 请求，超时设为 300 秒适配高清蒙版重绘       │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存编辑后的图片                                      │
# │         遍历 candidates 下的每个 part，跳过 thought 片段并保存成图      │
# └─────────────────────────────────────────────────────────────────────────┘
result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for candidate in result.get("candidates", []):
    for part in candidate.get("content", {}).get("parts", []):
        if part.get("thought"):
            continue

        if "text" in part:
            print(part["text"])
        elif "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")
            extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

            image_index += 1
            filename = f"output/mask_edited_{timestamp}_{image_index}.{extension}"
            Path(filename).write_bytes(base64.b64decode(image["data"]))
            print(f"硬蒙版编辑结果已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║             DMXAPI 硬蒙版编辑工具 (gemini-nano-banana-3 · SDK 版)             ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 通过 types.Part + types.ImageMetadata 声明 BASE_IMAGE 与 MASK 蒙版       ║
║    • 重绘蒙版白色区域 (> 127)，高置信度强保留黑色未遮罩区域 (边界柔和过渡)    ║
║    • 输出尺寸自动匹配不透明底图原宽高，编辑结果自动保存到 output 文件夹       ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于读取图片、创建输出目录

from google import genai        # Google GenAI SDK，用于调用 Gemini 原生接口
from google.genai import types  # SDK 配置类型: Part / Blob / ImageMetadata / ImageConfig

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn"                       # DMXAPI 基础地址，SDK 会自动拼接接口路径
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# ══════════════════════════════════════════════════════════════════════════════
#                              底图与二值蒙版配置                               
# ══════════════════════════════════════════════════════════════════════════════
BASE_IMAGE_PATH = "./base_photo.png"   # 完全不透明底图 (约 512x512 ~ 2K / 4.2 MP，宽高比 1:8 ~ 8:1，含透明像素报 400)
MASK_IMAGE_PATH = "./binary_mask.png"  # 同尺寸无损二值 PNG 蒙版 (白 > 127 编辑，黑 <= 127 强保留，边界柔和过渡，至少 1 白像素)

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
base_path = Path(BASE_IMAGE_PATH)
base_mime = "image/jpeg" if base_path.suffix.lower() in (".jpg", ".jpeg") else "image/png"

# 构造带 image_metadata 的底图与蒙版 Part
base_part = types.Part(
    inline_data=types.Blob(mime_type=base_mime, data=base_path.read_bytes()),
    image_metadata=types.ImageMetadata(
        reference_type=types.ImageReferenceType.BASE_IMAGE,
    ),
)
mask_part = types.Part(
    inline_data=types.Blob(mime_type="image/png", data=Path(MASK_IMAGE_PATH).read_bytes()),
    image_metadata=types.ImageMetadata(
        reference_type=types.ImageReferenceType.MASK,
    ),
)

# 【必填】局部重绘提示词
prompt = "将蒙版区域内有裂纹的蓝色马克杯替换为带有叶纹雕刻的哑光陶土杯，自然匹配桌面柔和光线与阴影。"

# GenerateContentConfig: 硬蒙版生成配置 (SDK 使用下划线命名)
# 约束说明:
# - 输出尺寸始终等于 EXIF 校正后 BASE_IMAGE 的精确原始宽高 (需更高细节请直接传入 2K 底图)
# - image_size="4K"/"8K" 返回 HTTP 400；"1K"/"2K"、自定义尺寸及 aspect_ratio 均会被忽略
# - 不支持 system_instruction、task=UPSCALE/SVG_LAYERING、透明底图、非图片媒体及 seed/temperature/top_p/top_k
config = types.GenerateContentConfig(
    # 【推荐】response_modalities: 设置返回模态
    response_modalities=["TEXT", "IMAGE"],

    # 【可选】thinking_config: 思考等级配置
    thinking_config=types.ThinkingConfig(
        # thinking_level: MINIMAL / MEDIUM (默认) / HIGH
        thinking_level=types.ThinkingLevel.MEDIUM,
        # include_thoughts=False,
    ),

    # 【可选】通过 extra_body 透传 imageOutputOptions，指定无损 PNG 输出
    http_options={
        "extra_body": {
            "generationConfig": {
                "imageConfig": {
                    "imageOutputOptions": {"mimeType": "image/png"},
                },
            },
        },
    },

    # 【可选】media_resolution: 输入媒体采样分辨率
    # media_resolution=types.MediaResolution.MEDIA_RESOLUTION_HIGH,

    # 【可选】candidate_count: 候选数量 (默认 1)
    # candidate_count=1,

    # 【可选】tools: Google 网页与图片搜索
    # tools=[types.Tool(google_search=types.GoogleSearch(
    #     search_types=types.SearchTypes(
    #         web_search=types.WebSearch(),
    #         image_search=types.ImageSearch(),
    #     ),
    # ))],

    # 【可选】safety_settings: 安全过滤阈值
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
    contents=[base_part, mask_part, prompt],
    config=config,
)

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in response.parts or []:
    if part.thought:
        continue

    if part.text is not None:
        print(part.text)
    elif part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        image_index += 1
        filename = f"output/mask_edited_{timestamp}_{image_index}.{extension}"
        if extension == "svg":
            Path(filename).write_bytes(part.inline_data.data)
        else:
            part.as_image().save(filename)
        print(f"硬蒙版编辑结果已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
硬蒙版编辑结果已保存到 output/mask_edited_20261209_181335_1.png (image/png)
```

```text [SDK]
硬蒙版编辑结果已保存到 output/mask_edited_20261209_181348_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 硬蒙版编辑</small>
</p>
