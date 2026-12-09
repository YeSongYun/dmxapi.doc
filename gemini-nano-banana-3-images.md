# Gemini Nano Banana 3 多图融合

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）模型将最多 14 张参考图片与文字提示融合生成全新画面，支持多角色外观一致、多物体同框摆放、跨图风格迁移以及透明素材合入实体场景。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种写法，并在代码注释中详述全部支持参数。

:::tip 功能介绍
- **功能定位**：在单次请求中同时传入多张参考图（主体、服饰、道具、背景或画风图），根据文字描述将各图元素有机融合成一张光影和构图统一的新作品。
- **适用场景**：电商商品与模特/实景合成（虚拟试穿、棚拍场景替换）、多角色同框分镜与绘本创作、品牌 Logo/透明贴纸与实景融合、以参考图控制画风的创意海报设计。
- **核心能力**：单次请求最多支持 **14 张**参考图，支持保持最多 **4 个角色**的外观一致性与最多 **10 个物体**的高保真细节；支持通过 `imageConfig.background` 让 RGBA 透明图与实体场景互融，并输出最高 `8K` 合成图。
- **使用要点**：每张参考图须满足单边 `16 px`～`16,384 px`、总像素不超过 `8192x8192`、宽高比 `1:8`～`8:1`；提示词中建议明确指明各张图的角色与用途。如需“原图 + 红框标注图”选区抠图请见 [图层拆分与抠图](/gemini-nano-banana-3-layers)，多图批量超分放大请见 [直接超分放大](/gemini-nano-banana-3-upscale)。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`）。多图融合配合 `4K` / `8K` 或 `HIGH` 思考等级耗时较长，建议将客户端超时设为 `300` 秒及以上。所有生成图像均自动包含 SynthID 水印。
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
║           DMXAPI 多图融合工具 (gemini-nano-banana-3 · requests 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口                   ║
║    • 根据文字提示将最多 14 张输入图片融合生成新图片                           ║
║    • 涵盖全部融合参数: 1K/2K/4K/8K 分辨率、14 种宽高比、透明背景、            ║
║      批量直接超分(UPSCALE)、硬蒙版元数据(imageMetadata)、思考等级与摘要、     ║
║      Google 搜索、输入采样分辨率、安全过滤等                                  ║
║    • 按序号自动保存单图或多图输出至 output 文件夹                             ║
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
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址 (透明背景、超分、硬蒙版需使用 v1beta)
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip

# 完整的 API 端点由基础地址和模型名称拼接而成，无需手动填写完整地址
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                                  输入图片配置                                 
# ══════════════════════════════════════════════════════════════════════════════
# ┌──────────────────────────────────────────────────────┐
# │ 参考图数量与单图尺寸限制 (gemini-nano-banana-3)      │
# ├──────────────────────────────────────────────────────┤
# │ 最多 14 张参考图                                     │
# │ 最多 4 个角色保持一致性                              │
# │ 最多 10 个物体高保真呈现                             │
# │ 单图单边 16 px ~ 16,384 px，总像素 <= 8192x8192      │
# │ 单图宽高比须在 1:8 ~ 8:1 之间                        │
# └──────────────────────────────────────────────────────┘

# 输入图片路径列表，提示词中的“第一张图”“第二张图”与该顺序一一对应
# 提示: 若做“视觉标注选区抠图”，第一张传干净原图，第二张传红框/箭头标注图，并设 background="TRANSPARENT"
INPUT_IMAGE_PATHS = [
    "./b1.png",  # 第一张: 场景图片，替换为你的图片路径
    "./b2.png",  # 第二张: 物体图片，替换为你的图片路径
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
# 按顺序读取并编码所有输入图片；mimeType 必须与每张图片的实际格式一致
image_parts = []
for image_path in INPUT_IMAGE_PATHS:
    path_obj = Path(image_path)
    suffix = path_obj.suffix.lower()
    mime_type = "image/jpeg" if suffix in (".jpg", ".jpeg") else "image/png"
    image_data = base64.b64encode(path_obj.read_bytes()).decode("utf-8")
    image_parts.append({
        "inlineData": {
            "mimeType": mime_type,
            "data": image_data,
        },
        # 【可选】单图采样分辨率控制:
        # "mediaResolution": {"level": "MEDIA_RESOLUTION_MEDIUM"},
        # 【可选】多图 + 硬蒙版编辑时，可对底图与二值 PNG 蒙版图分别标记 referenceType: "BASE_IMAGE" / "MASK":
        # "imageMetadata": {"referenceType": "REFERENCE_TYPE_UNSPECIFIED"},
    })

payload = {
    # 【必填】contents: 对话内容列表，包含融合提示词和所有输入图片
    "contents": [{
        "role": "user",
        "parts": [
            # 【常规融合必填】parts[].text: 融合提示词
            # 注意: 若启用批量直接超分 (imageConfig.task = "UPSCALE")，必须删除此 text 片段 (仅传 1~14 张图片)
            {"text": "将第二张图的物体放到第一张图的场景中，保持主体细节和自然光照。"},
            # 【必填】inlineData: 按顺序展开所有输入图片
            *image_parts,
        ],
    }],

    # 【可选】systemInstruction: 系统指令，设定多图融合的光照、透视与角色一致性规则
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "严格保持参考图中的角色面部特征、品牌外观与物体材质细节，确保透视与阴影自然融洽。"},
    #     ],
    # },

    # 【可选】generationConfig: 生成配置 (HTTP JSON 使用驼峰命名)
    "generationConfig": {
        # 【可选】responseModalities: 设置返回内容的模态类型
        # - ["IMAGE"]:         只返回图片 (本例)
        # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值)
        "responseModalities": ["IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 设置输出图片的宽高比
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
            "aspectRatio": "16:9",

            # 【可选】imageSize: 设置输出图片的分辨率档位
            # - "1K": 1K 分辨率 (常规融合默认值，1,120 tokens)
            # - "2K": 2K 分辨率 (本例 / UPSCALE 默认值，1,680 tokens)
            # - "4K": 4K 分辨率 (3,780 tokens)
            # - "8K": 8K 分辨率 (11,340 tokens；UPSCALE 至 8K 要求每张输入图 >= 2K)
            # 注意: 字母 K 必须大写，不能写成 "1k"；本模型不支持 "512"
            "imageSize": "2K",

            # 【可选】background: 背景透明通道模式
            # - "AUTO":        默认值，根据提示词与输入图自动判断透明(PNG)或实体(JPEG)背景
            # - "TRANSPARENT": 强制透明 RGBA PNG 输出 (如合成透明主体、双图视觉标注抠图；禁用 image/jpeg)
            # - "OPAQUE":      强制输出不透明实体场景 (即使输入含透明 PNG 图层也合入实体背景)
            "background": "AUTO",

            # 【可选】task: 专项图像任务模式
            # - 省略 / "TASK_UNSPECIFIED": 默认值，多图融合 / 图层重组 / 视觉标注抠图
            # - "UPSCALE":                 批量直接超分 1~14 张图片，按输入顺序一对一返回放大结果
            #                              规则: 不可传 text、不可设 aspectRatio、不支持 tools、thinkingLevel 无效
            # - "SVG_LAYERING":            分层 SVG 生成 (仅单轮、不支持 tools)
            # "task": "UPSCALE",
            # 【可选】imageOutputOptions: 指定图片输出编码格式与压缩质量
            # mimeType 可选值: "image/png" / "image/jpeg"；compressionQuality 仅 JPEG 生效 (1~100)
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            # },
        },

        # 【可选】thinkingConfig: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
        "thinkingConfig": {
            # 【可选】thinkingLevel: 生成图片前的内部视觉推理深度
            # - "MINIMAL": 较少思考，速度最快
            # - "MEDIUM":  均衡模式 (默认值)
            # - "HIGH":    深度思考，多角色/多物体复杂空间布局与视觉标注抠图推荐
            "thinkingLevel": "MEDIUM",

            # 【可选】includeThoughts: 是否在响应中返回思考摘要 (默认 False)
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 输入媒体的全局采样分辨率 (多图输入时可用于平衡细节精度与输入 token 消耗)
        # 可选值: "MEDIA_RESOLUTION_LOW"(64 tokens) / "MEDIA_RESOLUTION_MEDIUM"(256 tokens) /
        #         "MEDIA_RESOLUTION_HIGH"(256 tokens + 缩放重框选)
        # "mediaResolution": "MEDIA_RESOLUTION_MEDIUM",

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 【可选】candidateCount: 返回的候选结果数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入。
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
# │         向 DMXAPI 发送 POST 请求；多图 2K/4K/8K 建议超时 >= 300s        │
# └─────────────────────────────────────────────────────────────────────────┘
response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()  # 检查 HTTP 状态码，若有错误则抛出异常

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历 candidates 下的每个 part，按序号保存所有输出图片 / SVG     │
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

            # 使用时间戳 + 序号命名，批量超分或多图返回时按顺序逐张保存
            image_index += 1
            filename = f"output/fused_image_{timestamp}_{image_index}.{extension}"

            # 解码 Base64 数据并写入文件
            Path(filename).write_bytes(base64.b64decode(image["data"]))

            # 输出保存成功的提示信息
            print(f"融合后的产物已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║              DMXAPI 多图融合工具 (gemini-nano-banana-3 · SDK 版)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口                 ║
║    • 根据文字提示将最多 14 张输入图片融合生成新图片                           ║
║    • 涵盖全部 SDK 融合参数: 1K/2K/4K/8K 分辨率、14 种宽高比、透明背景、       ║
║      批量直接超分(UPSCALE)、思考等级与摘要、Google 搜索、安全过滤等           ║
║    • 按序号自动保存单图或多图输出至 output 文件夹                             ║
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
from google.genai import types  # SDK 配置类型: 生成配置 / 图片配置 / 思考配置 / 安全配置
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
# ┌──────────────────────────────────────────────────────┐
# │ 参考图数量与单图尺寸限制 (gemini-nano-banana-3)      │
# ├──────────────────────────────────────────────────────┤
# │ 最多 14 张参考图                                     │
# │ 最多 4 个角色保持一致性                              │
# │ 最多 10 个物体高保真呈现                             │
# │ 单图单边 16 px ~ 16,384 px，总像素 <= 8192x8192      │
# │ 单图宽高比须在 1:8 ~ 8:1 之间                        │
# └──────────────────────────────────────────────────────┘

# 输入图片路径列表，提示词中的“第一张图”“第二张图”与该顺序一一对应
INPUT_IMAGE_PATHS = [
    "./b1.png",  # 第一张: 场景图片，替换为你的图片路径
    "./b2.png",  # 第二张: 物体图片，替换为你的图片路径
]

# ══════════════════════════════════════════════════════════════════════════════
#                                创建 API 客户端                                
# ══════════════════════════════════════════════════════════════════════════════
# genai.Client 是 SDK 的统一入口；timeout 单位为毫秒 (300_000 = 300秒)
client = genai.Client(
    api_key=API_KEY,  # 身份验证: 使用 DMXAPI 密钥
    http_options={
        "base_url": BASE_URL,    # 关键配置: 将 SDK 默认的 Google 地址改为 DMXAPI
        "api_version": "v1beta", # 使用 v1beta 接口以支持透明背景、超分、硬蒙版等新特性
        "timeout": 300_000,      # 超时时间 300 秒 (单位: 毫秒)
    },
)

# ══════════════════════════════════════════════════════════════════════════════
#                                  构建请求参数                                 
# ══════════════════════════════════════════════════════════════════════════════
# 按提示词中的顺序读取所有输入图片
images = [Image.open(path) for path in INPUT_IMAGE_PATHS]

# 【常规融合必填】融合提示词 (若启用 task=types.ImageTask.UPSCALE 批量超分，请仅传 images，勿传 prompt)
prompt = "将第二张图的物体放到第一张图的场景中，保持主体细节和自然光照。"

# GenerateContentConfig: 一次生成请求的全部配置 (SDK 使用下划线命名)
config = types.GenerateContentConfig(
    # 【可选】system_instruction: 系统指令
    # system_instruction="严格保持参考图中的角色面部特征、品牌外观与物体材质细节，确保透视与阴影自然融洽。",

    # 【可选】response_modalities: 设置返回内容的类型
    # - ["IMAGE"]:         只返回图片 (本例)
    # - ["TEXT", "IMAGE"]: 同时返回文字说明和图片 (默认值)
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
        aspect_ratio="16:9",

        # 【可选】image_size: 设置输出图片的分辨率档位
        # - "1K": 1K 分辨率 (默认值，1,120 tokens)
        # - "2K": 2K 分辨率 (本例 / UPSCALE 默认值，1,680 tokens)
        # - "4K": 4K 分辨率 (3,780 tokens)
        # - "8K": 8K 分辨率 (11,340 tokens；UPSCALE 至 8K 要求每张输入图 >= 2K)
        # 注意: 字母 K 必须大写；本模型不支持 "512"
        image_size="2K",

        # 【可选】background: 背景透明通道模式
        # - types.Background.AUTO:        默认值，自动决定透明(PNG)或不透明(JPEG)
        # - types.Background.TRANSPARENT: 强制原生 RGBA PNG 透明背景 (如视觉标注选区抠图)
        # - types.Background.OPAQUE:      强制输出不透明实体背景
        background=types.Background.AUTO,

        # 【可选】task: 专项图像任务模式
        # - types.ImageTask.UPSCALE:      批量直接超分 1~14 张纯图片 (须去掉 prompt、省略 aspect_ratio、禁用 tools)
        # - types.ImageTask.SVG_LAYERING: 分层 SVG 生成 (仅单轮、禁用 tools)
        # task=types.ImageTask.UPSCALE,
    ),

    # 【可选】thinking_config: 思考等级配置 (思考过程默认启用且计费，无法完全关闭)
    thinking_config=types.ThinkingConfig(
        # 【可选】thinking_level: 生成图片前的思考深度
        # - types.ThinkingLevel.MINIMAL: 较少思考，速度最快
        # - types.ThinkingLevel.MEDIUM:  均衡模式 (默认值)
        # - types.ThinkingLevel.HIGH:    深度思考，多图复杂融合与标注选区抠图推荐
        thinking_level=types.ThinkingLevel.MEDIUM,

        # 【可选】include_thoughts: 是否在响应中返回思考摘要 (默认 False)
        # include_thoughts=False,
    ),

    # 【可选】media_resolution: 输入媒体的全局采样分辨率
    # media_resolution=types.MediaResolution.MEDIA_RESOLUTION_MEDIUM,

    # 【可选】seed: 随机种子 (整数)
    # seed=42,

    # 【可选】candidate_count: 返回的候选结果数量 (默认 1)
    # candidate_count=1,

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

    # 【可选】http_options: 若需强制输出无损 PNG，可通过 extra_body 透传 imageOutputOptions:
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
# │         调用 generate_content 方法，传入提示词、图片列表和生成配置      │
# └─────────────────────────────────────────────────────────────────────────┘
response = client.models.generate_content(
    model=MODEL_NAME,            # 【必填】模型名称，使用上面 API 配置区的 MODEL_NAME
    contents=[prompt, *images],  # 【必填】输入内容: 融合提示词 + 所有输入图片 (批量 UPSCALE 时仅传 images)
    config=config,               # 上面构建的生成配置
)

# ┌─────────────────────────────────────────────────────────────────────────┐
# │ 步骤 3: 解析响应并保存产物                                              │
# │         遍历返回的每个内容片段，跳过思考内容，按序号保存全部输出        │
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

        # 生成带时间戳和序号的文件名，避免批量超分或多图返回时覆盖
        image_index += 1
        filename = f"output/fused_image_{timestamp}_{image_index}.{extension}"

        if extension == "svg":
            Path(filename).write_bytes(part.inline_data.data)
        else:
            part.as_image().save(filename)

        # 输出保存成功的提示信息
        print(f"融合后的产物已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
融合后的产物已保存到 output/fused_image_20261209_150402_1.jpeg (image/jpeg)
```

```text [SDK]
融合后的产物已保存到 output/fused_image_20261209_150426_1.jpeg (image/jpeg)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 多图融合</small>
</p>
