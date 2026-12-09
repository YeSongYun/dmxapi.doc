# Gemini Nano Banana 3 硬蒙版编辑

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）专属的硬蒙版编辑（Hard Mask-Based Editing）能力，将图像修改严格限制在二值 PNG 蒙版的白色像素区域内，黑色像素区域与原图逐像素保持不变。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例，并在代码注释中详述全部支持参数。

:::tip 功能介绍
- **功能定位**：通过 `parts[].imageMetadata.referenceType` 显式标记底图（`BASE_IMAGE`）与二值蒙版（`MASK`），实现像素级边界受控的精准局部重绘（Inpainting）。
- **适用场景**：电商商品局部换材质/换配饰且严禁改动产品主体与 Logo、室内/建筑局部替换家具或软装、人像精准局部修图与瑕疵消除、设计稿指定选区改字改色。
- **核心能力**：白色像素区域（灰度 `> 127`）严格按提示词重绘并自然衔接边缘光影，黑色像素区域（灰度 `<= 127`）逐像素保留原图不发生漂移；搭配 `imageOutputOptions` 可输出无损 `image/png` 终稿。
- **使用要点**：`MASK` **必须为无损 `image/png`**（传 `image/jpeg` 返回 `400 INVALID_ARGUMENT`），且像素宽高必须与**经 EXIF 方向校正后**的 `BASE_IMAGE` 完全一致；蒙版至少包含 1 个白色像素；`BASE_IMAGE` 尺寸须介于 `512x512` 至 `2K` patch 预算之间、宽高比不超过 `8:1`；每轮限 1 张 `BASE_IMAGE` 与 1 张 `MASK`。常规无蒙版改图请见 [图片编辑](/gemini-nano-banana-3-edit)。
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
║    • 仅重绘蒙版白色区域 (> 127)，黑色区域 (<= 127) 严格保留原图像素           ║
║    • 支持全部图像生成参数，编辑结果自动保存到 output 文件夹                   ║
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
# ┌──────────────────────────────────────────────────────────────────────┐
# │ 硬蒙版输入校验规范                                                   │
# ├──────────────────────────────────────────────────────────────────────┤
# │ • BASE_IMAGE: 尺寸须在 512x512 至 2K patch 预算之间，宽高比 <= 8:1   │
# │ • MASK: 必须为无损 image/png，传 image/jpeg 会报错 400               │
# │ • 宽高完全一致: MASK 宽高必须匹配 EXIF 方向校正后的 BASE_IMAGE       │
# │ • 蒙版极性: 白色 (> 127) 为可编辑区，黑色 (<= 127) 保持原图不变      │
# └──────────────────────────────────────────────────────────────────────┘
BASE_IMAGE_PATH = "./base_photo.png"   # 待编辑原图路径，替换为你的图片路径
MASK_IMAGE_PATH = "./binary_mask.png"  # 同尺寸黑白二值 PNG 蒙版路径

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
                # 【必填】待编辑底图 (每轮最多标记 1 张 BASE_IMAGE)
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

    # 【可选】systemInstruction: 系统指令，用于强调局部替换的光影与风格衔接
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "仅修改蒙版标记区域，确保替换后的物体透视、色温和环境反射与周围画面浑然一体。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【推荐】responseModalities: 设置返回模态 ("TEXT" + "IMAGE" 或仅 "IMAGE")
        "responseModalities": ["TEXT", "IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 省略时默认自动匹配 BASE_IMAGE 的原始宽高比 (推荐使用默认)
            # 如需手动指定，支持 14 种宽高比:
            # 1:1 / 1:4 / 4:1 / 1:8 / 8:1 / 2:3 / 3:2 / 3:4 / 4:3 / 4:5 / 5:4 / 9:16 / 16:9 / 21:9
            # "aspectRatio": "1:1",

            # 【可选】imageSize: 输出分辨率档位
            # - "1K": 1K 分辨率 (默认值，1,120 tokens)
            # - "2K": 2K 分辨率 (本例，1,680 tokens)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens)
            # 注意: 字母 K 必须大写；本模型不支持 "512"
            "imageSize": "2K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，自动匹配底图背景属性
            # - "TRANSPARENT": 当底图为透明 RGBA PNG 且需保留透明通道时使用 (禁用 image/jpeg)
            # - "OPAQUE":      强制输出不透明实体背景
            "background": "AUTO",

            # 【可选】imageOutputOptions: 指定无损 PNG 输出，避免未编辑区域二次 JPEG 压缩损失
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

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 【可选】candidateCount: 返回候选数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入。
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
║    • 仅重绘蒙版白色区域 (> 127)，黑色区域 (<= 127) 严格保留原图像素           ║
║    • 支持全部 SDK 图像生成参数，编辑结果自动保存到 output 文件夹              ║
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
BASE_IMAGE_PATH = "./base_photo.png"   # 待编辑底图 (512x512 ~ 2K patch 预算，宽高比 <= 8:1)
MASK_IMAGE_PATH = "./binary_mask.png"  # 同尺寸无损二值 PNG 蒙版 (白 > 127 编辑，黑 <= 127 保留)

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

# GenerateContentConfig: 生成配置 (SDK 使用下划线命名)
config = types.GenerateContentConfig(
    # 【可选】system_instruction: 系统指令
    # system_instruction="仅修改蒙版标记区域，确保替换后的物体透视、色温和环境反射与周围画面浑然一体。",

    # 【推荐】response_modalities: 设置返回模态
    response_modalities=["TEXT", "IMAGE"],

    # 【可选】image_config: 图像输出核心配置
    image_config=types.ImageConfig(
        # 【可选】aspect_ratio: 省略时默认匹配 BASE_IMAGE 原比例
        # aspect_ratio="1:1",

        # 【可选】image_size: 输出分辨率档位 ("1K" 默认 / "2K" / "4K" / "8K"，不支持 "512")
        image_size="2K",

        # 【可选】background: 背景透明通道模式 (AUTO / TRANSPARENT / OPAQUE)
        background=types.Background.AUTO,
    ),

    # 【可选】thinking_config: 思考等级配置
    thinking_config=types.ThinkingConfig(
        # thinking_level: MINIMAL / MEDIUM (默认) / HIGH
        thinking_level=types.ThinkingLevel.MEDIUM,
        # include_thoughts=False,
    ),

    # 【可选】通过 extra_body 透传 imageOutputOptions，强制输出无损 PNG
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

    # 【可选】seed: 随机种子
    # seed=42,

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
硬蒙版编辑结果已保存到 output/mask_edited_20261209_151530_1.png (image/png)
```

```text [SDK]
硬蒙版编辑结果已保存到 output/mask_edited_20261209_151549_1.png (image/png)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 硬蒙版编辑</small>
</p>
