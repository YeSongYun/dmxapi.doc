# Gemini Nano Banana 3 图片编辑

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）模型根据文字指令对单张输入图片进行语义编辑与重绘，支持保主体细节修改、风格迁移、背景替换以及 RGBA 透明图保通道编辑。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种写法，并在代码注释中详述全部支持参数。

:::tip 功能介绍
- **功能定位**：输入一张原图与自然语言编辑指令，无需手动绘制蒙版即可智能完成元素增删、换装换色、风格转换、文字修改与光影重塑。
- **适用场景**：商品图换背景与商业打光精修、人像/宠物/服饰细节调整、海报文字替换与多语言本地化、透明贴纸或图标的二次编辑与场景合入。
- **核心能力**：精准理解原图语义并保持未修改区域高度一致；输入 RGBA 透明 PNG 时，可设 `imageConfig.background: "TRANSPARENT"` 保留透明通道，或设 `"OPAQUE"` 将主体自然融合到全新实体场景中；支持最高 `8K` 输出。
- **使用要点**：单张输入图须满足单边 `16 px`～`16,384 px`、总像素不超过 `8192x8192`（约 `67.1 MP`）、宽高比在 `1:8`～`8:1` 之间；如需通过二值蒙版高置信度约束局部编辑区请使用 [硬蒙版编辑](/gemini-nano-banana-3-mask)，仅提升分辨率请使用 [直接超分放大](/gemini-nano-banana-3-upscale)，拆层或抠图请使用 [图层拆分与抠图](/gemini-nano-banana-3-layers)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`）。`4K` / `8K` 输出或启用 `HIGH` 思考等级耗时较长，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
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
║           DMXAPI 图片编辑工具 (gemini-nano-banana-3 · requests 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口                   ║
║    • 根据文字提示和输入图片进行图片编辑 (图生图)                              ║
║    • 涵盖全部编辑参数: 硬蒙版(imageMetadata)、直接超分(UPSCALE)、             ║
║      透明背景(background)、1K/2K/4K/8K 分辨率、14 种宽高比、思考等级与摘要、  ║
║      Google 搜索、输入采样分辨率、安全过滤等                                  ║
║    • 支持多图层 / 多产物顺序保存至 output 文件夹，避免同名覆盖                ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理图片数据
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图片
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (硬蒙版、透明通道、超分需使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                                  输入图片配置                                 
# ══════════════════════════════════════════════════════════════════════════════
# 输入图片要求: 单边 16 px ~ 16,384 px，总像素 <= 8192x8192 (~67.1 MP)，宽高比在 1:8 ~ 8:1 之间
INPUT_IMAGE_PATH = "./b1.png"  # 待编辑图片路径，请替换为你自己的图片路径

# 硬蒙版编辑 (Hard Mask) 时才需要额外准备二值 PNG 蒙版图:
# - 必须为无损 image/png (传 image/jpeg 会返回 400 INVALID_ARGUMENT)
# - 像素宽高必须与经 EXIF 方向校正后的原图完全一致
# - 白色像素 (> 127) 为可编辑区域，黑色像素 (<= 127) 强保留未遮罩区域 (边界柔和过渡，至少含 1 个白色像素)
# - 底图必须完全不透明 (含透明像素报 400)，尺寸须在约 512x512 至 2K (4.2 MP) 之间，宽高比 1:8 ~ 8:1
# - 硬蒙版输出固定等于底图原尺寸 (4K/8K 报 400，1K/2K/aspectRatio 忽略)，且不支持 systemInstruction
# MASK_IMAGE_PATH = "./binary_mask.png"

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
# 读取图片并编码为 Base64；mimeType 必须与图片实际格式一致 (透明图保留 Alpha 时须为 image/png)
image_data = base64.b64encode(Path(INPUT_IMAGE_PATH).read_bytes()).decode("utf-8")
# mask_data = base64.b64encode(Path(MASK_IMAGE_PATH).read_bytes()).decode("utf-8")

payload = {
    # 【必填】contents: 对话内容列表，包含编辑提示词和原始图片
    "contents": [{
        "role": "user",
        "parts": [
            # 【常规编辑必填】parts[].text: 编辑提示词
            # 注意: 若启用 imageConfig.task = "UPSCALE" (直接超分)，必须删除此 text 片段 (仅传图片，否则报 400)
            {"text": "让图里的人手里拿着鲜花，保留其他细节。"},
            {
                # 【必填】inlineData: 输入图片的 MIME 类型和 Base64 数据
                "inlineData": {
                    "mimeType": "image/png",
                    "data": image_data,
                },
                # 【可选】mediaResolution: 单独控制该图片的采样分辨率
                # "mediaResolution": {"level": "MEDIA_RESOLUTION_HIGH"},

                # 【可选】imageMetadata: 硬蒙版编辑专用元数据 (仅对图片 part 有效)
                # referenceType 可选值:
                # - "REFERENCE_TYPE_UNSPECIFIED": 默认值，常规参考图
                # - "BASE_IMAGE":                 标记为蒙版作用的待编辑底图 (每轮最多 1 张)
                # - "MASK":                       标记为二值 PNG 蒙版图 (每次蒙版编辑恰好 1 张)
                # "imageMetadata": {
                #     "referenceType": "BASE_IMAGE",
                # },
            },
            # 【可选】硬蒙版编辑时追加二值 PNG 蒙版 part (需配合上方 BASE_IMAGE 使用):
            # {
            #     "inlineData": {
            #         "mimeType": "image/png",
            #         "data": mask_data,
            #     },
            #     "imageMetadata": {
            #         "referenceType": "MASK",
            #     },
            # },
        ],
    }],

    # 【可选】systemInstruction: 系统指令，用于约束整体编辑风格与保留规则
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "精准遵循局部修改指令，严格保持未提及区域的构图、人物五官和光照一致性。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【可选】responseModalities: 设置返回内容的模态类型
        # - ["IMAGE"]:         只返回图片 (本例)
        # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值；硬蒙版编辑 / SVG_LAYERING 推荐)
        "responseModalities": ["IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 设置输出图片的宽高比
            # 省略时: 小幅局部编辑通常保持输入图片宽高比，大幅场景重绘时未必维持原比例
            # 注意: 启用 task = "UPSCALE" 时严禁设置 aspectRatio (否则返回 400 INVALID_ARGUMENT)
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
            "aspectRatio": "1:1",

            # 【可选】imageSize: 设置输出图片的分辨率档位
            # - "1K": 1K 分辨率 (常规编辑默认值，1,120 tokens)
            # - "2K": 2K 分辨率 (task="UPSCALE" 省略时的默认值，1,680 tokens)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens；UPSCALE 至 8K 须输入 >= 2K 图像，不支持 1K 直升 8K)
            # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
            "imageSize": "1K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，根据提示词与输入图 Alpha 通道自动决定 (图层拆分时请用 AUTO 或省略，
            #                  避免把第 0 层底图也强制变成透明背景)
            # - "TRANSPARENT": 强制透明 RGBA PNG 输出 (编辑透明 PNG 保 Alpha 通道、物体抠图时使用；
            #                  禁止与 image/jpeg 同时使用)
            # - "OPAQUE":      强制不透明实体背景 (可将透明 PNG 主体合入全新实体场景)
            "background": "AUTO",

            # 【可选】task: 专项图像任务模式
            # - 省略 / "TASK_UNSPECIFIED": 默认值，常规图片编辑、图层拆分、主体抠图、密集视觉感知
            # - "UPSCALE":                 直接超分放大至 2K / 4K / 8K，保持原构图与原宽高比
            #                              规则: 仅传 1~14 张图片(不可含 text)、不可设 aspectRatio、不支持 tools、
            #                                    thinkingLevel 不生效；输入每图 1,120 tokens，输出按实际档位计费
            # - "SVG_LAYERING":            分层 SVG 生成 (返回 image/svg+xml + PNG 预览图，仅单轮且不支持 tools)
            # "task": "UPSCALE",
            # 【可选】imageOutputOptions: 指定图片输出编码格式与压缩质量
            # mimeType 可选值: "image/png" / "image/jpeg"；compressionQuality 仅 JPEG 生效 (1~100)
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            # },
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 编辑图片前的内部视觉推理深度
            # - "MINIMAL": 较少思考，速度最快
            # - "MEDIUM":  均衡模式 (默认值)
            # - "HIGH":    深度思考，图层拆分、多物体抠图与复杂局部重构强烈推荐
            # 注意: task="UPSCALE" 模式下此参数不生效
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体的全局采样分辨率
        # 可选值: "MEDIA_RESOLUTION_LOW"(64 tokens) / "MEDIA_RESOLUTION_MEDIUM"(256 tokens) /
        #         "MEDIA_RESOLUTION_HIGH"(256 tokens + 缩放重框选)
        # "mediaResolution": "MEDIA_RESOLUTION_MEDIUM",

        # 【可选】candidateCount: 返回的候选结果数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK、seed、maxOutputTokens 均不受支持 (返回 400)，请勿传入。
    },

    # 【可选】tools: Google 实时搜索工具 (与 task="UPSCALE" / "SVG_LAYERING" 互斥)
    # - 仅网页搜索:
    # "tools": [{"google_search": {}}],
    #
    # - 网页搜索 + 图片搜索 (Image Search):
    # "tools": [{
    #     "google_search": {
    #         "search_types": {
    #             "web_search": {},
    #             "image_search": {},
    #         },
    #         # "time_range_filter": {
    #         #     "start_time": "2026-01-01T00:00:00Z",
    #         #     "end_time": "2026-12-31T23:59:59Z",
    #         # },
    #     },
    # }],

    # 【可选】safetySettings: 内容安全过滤阈值配置
    # "safetySettings": [
    #     {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    #     {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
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
# │         向 DMXAPI 发送 POST 请求；4K/8K、超分与图层拆分建议超时 >= 300s │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历 candidates 下的每个 part，兼容单图、多图层和 SVG 输出      │
# └─────────────────────────────────────────────────────────────────────────┘
result = response.json()
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for candidate in result.get("candidates", []):  # 遍历候选结果
    for part in candidate.get("content", {}).get("parts", []):
        # 跳过思考过程中的临时内容，只处理最终结果
        if part.get("thought"):
            continue

        # 文字片段 (仅 responseModalities 包含 TEXT 时返回)
        if "text" in part:
            print(part["text"])

        # 图片 / SVG 片段 (inlineData 内嵌 Base64 数据)
        elif "inlineData" in part:
            image = part["inlineData"]
            mime_type = image.get("mimeType", "image/png")

            # 按返回的 MIME 类型确定文件扩展名 (image/svg+xml -> svg, image/png -> png)
            extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

            # 使用时间戳 + 序号命名，图层拆分 (3~6层) 或 SVG+PNG 双输出时不会互相覆盖
            image_index += 1
            filename = f"output/edited_image_{timestamp}_{image_index}.{extension}"

            # 解码 Base64 数据并写入文件
            Path(filename).write_bytes(base64.b64decode(image["data"]))

            # 输出保存成功的提示信息
            print(f"修改后的产物已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║              DMXAPI 图片编辑工具 (gemini-nano-banana-3 · SDK 版)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口                 ║
║    • 根据文字提示和输入图片进行图片编辑 (图生图)                              ║
║    • 涵盖全部 SDK 编辑参数: 硬蒙版(ImageMetadata)、直接超分(UPSCALE)、        ║
║      透明背景(Background)、1K/2K/4K/8K 分辨率、14 种宽高比、思考等级与摘要等  ║
║    • 支持多图层 / 多产物顺序保存至 output 文件夹，避免同名覆盖                ║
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
from google.genai import types  # SDK 配置类型: 生成配置 / 图片配置 / 蒙版元数据 / 思考配置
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
# 待编辑图片路径，请先将图片保存到当前目录
INPUT_IMAGE_PATH = "./b1.png"  # 替换为你要修改的图片路径
# MASK_IMAGE_PATH = "./binary_mask.png"  # 硬蒙版编辑时的二值 PNG 蒙版路径

# ══════════════════════════════════════════════════════════════════════════════
#                                创建 API 客户端                                
# ══════════════════════════════════════════════════════════════════════════════
# genai.Client 是 SDK 的统一入口；timeout 单位为毫秒 (300_000 = 300秒)
client = genai.Client(
    api_key=API_KEY,  # 身份验证: 使用 DMXAPI 密钥
    http_options={
        "base_url": BASE_URL,    # 关键配置: 将 SDK 默认的 Google 地址改为 DMXAPI
        "api_version": "v1beta", # 使用 v1beta 接口以支持硬蒙版、透明背景、直接超分等新特性
        "timeout": 300_000,      # 超时时间 300 秒 (单位: 毫秒)
    },
)

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
# 读取需要编辑的图片 (常规编辑可直接传 PIL Image)
image = Image.open(INPUT_IMAGE_PATH)

# 【常规编辑必填】编辑提示词 (若启用 task=types.ImageTask.UPSCALE，请仅传图片，勿传 prompt)
prompt = "让图里的人手里拿着鲜花，保留其他细节。"
contents = [prompt, image]

# 【可选】硬蒙版编辑 (Hard Mask) 输入构造方式 (替换上方 contents):
# - 白色像素 (> 127) 为编辑区域，黑色像素 (<= 127) 强保留未遮罩区域 (边界柔和过渡)；
#   底图须完全不透明，MASK 须为同尺寸无损 PNG，输出固定等于底图原尺寸且不支持 system_instruction / 4K / 8K
# contents = [
#     types.Part(
#         inline_data=types.Blob(mime_type="image/png", data=Path(INPUT_IMAGE_PATH).read_bytes()),
#         image_metadata=types.ImageMetadata(reference_type=types.ImageReferenceType.BASE_IMAGE),
#     ),
#     types.Part(
#         inline_data=types.Blob(mime_type="image/png", data=Path(MASK_IMAGE_PATH).read_bytes()),
#         image_metadata=types.ImageMetadata(reference_type=types.ImageReferenceType.MASK),
#     ),
#     "将蒙版白色区域内的杯子替换为哑光陶土杯，保持柔和自然光照。",
# ]

# GenerateContentConfig: 一次生成请求的全部配置 (SDK 使用下划线命名)
config = types.GenerateContentConfig(
    # 【可选】system_instruction: 系统指令
    # system_instruction="精准遵循局部修改指令，严格保持未提及区域的构图、人物五官和光照一致性。",

    # 【可选】response_modalities: 设置返回内容的类型
    # - ["IMAGE"]:         只返回图片 (本例)
    # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值；硬蒙版编辑 / SVG_LAYERING 推荐)
    response_modalities=["IMAGE"],

    # 【可选】image_config: 图像输出核心配置
    image_config=types.ImageConfig(
        # 【可选】aspect_ratio: 设置输出图片的宽高比 (启用 task=UPSCALE 时严禁设置)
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
        aspect_ratio="1:1",

        # 【可选】image_size: 设置输出图片的分辨率档位
        # - "1K": 1K 分辨率 (常规编辑默认值，1,120 tokens)
        # - "2K": 2K 分辨率 (UPSCALE 默认值，1,680 tokens)
        # - "4K": 4K 分辨率 (3,780 tokens)
        # - "8K": 8K 分辨率 (11,340 tokens；UPSCALE 至 8K 要求输入 >= 2K)
        # 注意: 字母 K 必须大写；本模型不支持 "512"
        image_size="1K",

        # 【可选】background: 背景透明通道模式
        # - types.Background.AUTO:        默认值，自动决定透明(PNG)或不透明(JPEG) (图层拆分推荐使用)
        # - types.Background.TRANSPARENT: 强制原生 RGBA 透明背景 (透明 PNG 保 Alpha 编辑 / 抠图)
        # - types.Background.OPAQUE:      强制不透明实体背景
        background=types.Background.AUTO,

        # 【可选】task: 专项图像任务模式
        # - types.ImageTask.UPSCALE:      直接超分放大 (仅传图片、删除 prompt、省略 aspect_ratio、禁用 tools)
        # - types.ImageTask.SVG_LAYERING: 分层 SVG 生成 (单轮、禁用 tools)
        # task=types.ImageTask.UPSCALE,
    ),

    # 【可选】thinking_config: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
    thinking_config=types.ThinkingConfig(
        # 【可选】thinking_level: 生成图片前的思考深度
        # - types.ThinkingLevel.MINIMAL: 较少思考，速度最快
        # - types.ThinkingLevel.MEDIUM:  均衡模式 (默认值)
        # - types.ThinkingLevel.HIGH:    深度思考，图层拆分与复杂局部编辑推荐
        thinking_level=types.ThinkingLevel.MEDIUM,

        # 【可选】include_thoughts: 是否在响应中返回思考摘要 (默认 False)
        # include_thoughts=False,
    ),

    # 【可选】media_resolution: 输入媒体的全局采样分辨率
    # media_resolution=types.MediaResolution.MEDIA_RESOLUTION_MEDIUM,

    # 【可选】candidate_count: 返回的候选结果数量 (默认 1)
    # candidate_count=1,
    # 注意: temperature、top_p、top_k、seed、max_output_tokens 均不受支持 (返回 400)，请勿设置。

    # 【可选】tools: Google 搜索工具 (与 task=UPSCALE / SVG_LAYERING 互斥)
    # tools=[types.Tool(google_search=types.GoogleSearch(
    #     search_types=types.SearchTypes(
    #         web_search=types.WebSearch(),
    #         image_search=types.ImageSearch(),
    #     ),
    # ))],

    # 【可选】safety_settings: 内容安全过滤阈值配置
    # safety_settings=[
    #     types.SafetySetting(
    #         category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    #         threshold=types.HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    #     ),
    # ],

    # 【可选】http_options: 若需强制无损 PNG 输出，可通过 extra_body 透传 imageOutputOptions:
    # http_options={"extra_body": {"generationConfig": {"imageConfig": {"imageOutputOptions": {"mimeType": "image/png"}}}}},
)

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
# │         调用 generate_content 方法，传入提示词、图片和生成配置          │
# └─────────────────────────────────────────────────────────────────────────┘
response = client.models.generate_content(
    model=MODEL_NAME,   # 【必填】模型名称，使用上面 API 配置区的 MODEL_NAME
    contents=contents,  # 【必填】输入内容: 编辑提示词 + 原始图片 (或硬蒙版 Part 列表)
    config=config,      # 上面构建的生成配置
)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历返回的每个内容片段，跳过思考内容，兼容单图、多图层和 SVG    │
# └─────────────────────────────────────────────────────────────────────────┘
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
image_index = 0

for part in response.parts or []:
    # 跳过思考过程中的临时内容，只处理最终结果
    if part.thought:
        continue

    # 文字片段 (仅 response_modalities 包含 TEXT 时返回)
    if part.text is not None:
        print(part.text)

    # 图片 / SVG 片段 (inline_data 内嵌二进制数据)
    elif part.inline_data is not None:
        mime_type = part.inline_data.mime_type or "image/png"
        extension = "svg" if "svg" in mime_type else mime_type.split("/")[-1]

        # 生成带时间戳和序号的文件名，避免多图层或双产物覆盖
        image_index += 1
        filename = f"output/edited_image_{timestamp}_{image_index}.{extension}"

        if extension == "svg":
            Path(filename).write_bytes(part.inline_data.data)
        else:
            part.as_image().save(filename)

        # 输出保存成功的提示信息
        print(f"修改后的产物已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
修改后的产物已保存到 output/edited_image_20261209_150313_1.jpeg (image/jpeg)
```

```text [SDK]
修改后的产物已保存到 output/edited_image_20261209_150327_1.jpeg (image/jpeg)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 图片编辑</small>
</p>
