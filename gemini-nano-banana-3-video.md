# Gemini Nano Banana 3 视频参考生图

通过 Gemini Nano Banana 3（`gemini-nano-banana-3`）的视频参考生图（Video-to-Image）能力，可直接将视频动态画面作为多模态参考上下文输入模型，结合文字提示生成电影级海报、视频封面缩略图、剧情信息图或衍生视觉艺术作品。本文使用 DMXAPI 兼容的 Gemini 原生 `generateContent` 调用格式，提供 `requests` 和 `google-genai` SDK 两种完整可运行示例。

:::tip 功能介绍
- **功能定位**：直接理解输入视频的关键镜头、人物形象与核心主题，并按提示词提炼与再创作出全新的静态视觉作品，无需人工逐帧截屏。
- **适用场景**：YouTube / 短视频高点击率封面缩略图制作、影视与产品宣传片电影级海报、课程/发布会核心要点信息图、基于视频画面主体的衍生视觉设计。
- **核心能力**：支持三种视频输入方式——**公开 YouTube URL**（免下载直拉）、**公网 HTTPS 视频直链**（`fileData.fileUri`）与**本地短视频 Base64**（`inlineData`），且支持视频与图片/文字混合输入。
- **使用要点**：视频按帧计费，强烈建议通过 `videoMetadata`（`startOffset`、`endOffset`、`fps` 有效范围 `(0.0, 24.0]`）截取关键片段，并按需设置 `mediaResolution: "MEDIA_RESOLUTION_LOW"` 进一步节省输入 Token；模型**不支持纯音频输入或音频输出**；使用 `google-genai 3.8.0` SDK 调用 DMXAPI 网关时，建议通过 `http_options.extra_body` 传入标准驼峰 `fileData.fileUri`。
:::

## 接口地址

```
https://www.dmxapi.cn/v1beta/models/gemini-nano-banana-3:generateContent
```

:::warning 注意
请妥善保管 DMXAPI API Key，不要将真实密钥提交到公开仓库。使用 SDK 示例前，请将 `google-genai` 更新至 `3.8.0` 及以上版本（`pip install --upgrade "google-genai>=3.8.0"`）。视频解析加高清出图耗时较长，建议将客户端超时设为 `300` 秒及以上。若视频画面触发安全过滤，响应可能不返回图片，可检查 `candidates[0].finishReason`。所有生成图像均自动包含 SynthID 水印。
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
║       DMXAPI 视频参考生图工具 (gemini-nano-banana-3 · requests 版)            ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 requests 库直接调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)          ║
║    • 将公开 YouTube 链接、HTTPS 视频直链或本地 MP4 作为视觉上下文参考生图     ║
║    • 通过 videoMetadata (startOffset / endOffset / fps) 精准截取片段降本提速  ║
║    • 支持全部图像生成参数，生成的视频封面/海报自动保存到 output 文件夹        ║
║                                                                               ║
║  使用模型: gemini-nano-banana-3                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
"""

# ══════════════════════════════════════════════════════════════════════════════
#                                    依赖导入                                   
# ══════════════════════════════════════════════════════════════════════════════
import base64                  # Base64 编解码，用于处理本地视频(可选)及输出图片
from datetime import datetime  # 日期时间处理，用于生成带时间戳的文件名
from pathlib import Path       # 文件路径处理，用于创建输出目录、保存图片
import requests                # HTTP 请求库，用于调用 API 接口

# 提示: 请先安装依赖: pip install requests

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"  # DMXAPI 密钥，请替换为你自己的密钥
BASE_URL = "https://www.dmxapi.cn/v1beta"                # DMXAPI 基础地址
MODEL_NAME = "gemini-nano-banana-3"                      # 模型名称，可选 gemini-nano-banana-3 或 gemini-nano-banana-3-ssvip
API_URL = f"{BASE_URL}/models/{MODEL_NAME}:generateContent"

# ══════════════════════════════════════════════════════════════════════════════
#                                  输入视频配置                                 
# ══════════════════════════════════════════════════════════════════════════════
# 方式 1 (默认): 公开 YouTube URL 或公网可访问的 HTTPS 视频直链
VIDEO_URL = "https://www.youtube.com/watch?v=UTdfxFyOQTI"

# 方式 2 (可选): 本地 MP4 视频路径 (如需传本地视频，可改用下方注释的 inlineData 写法)
# LOCAL_VIDEO_PATH = "./sample_video.mp4"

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
# 方式 1: 通过 fileData 引用网络视频 / YouTube 链接
video_part = {
    "fileData": {
        "mimeType": "video/mp4",
        "fileUri": VIDEO_URL,
    },
    # 【可选】videoMetadata: 截取视频片段与设置抽帧率，可大幅减少长视频的输入 Token 消耗
    # - startOffset / endOffset: 片段起止偏移，格式如 "0s" / "15s"
    # - fps: 每秒抽帧数，默认 1.0，有效范围 (0.0, 24.0]
    "videoMetadata": {
        "startOffset": "0s",
        "endOffset": "15s",
        "fps": 1,
    },
}

# 方式 2 (可选): 如需发送本地小体积 MP4，取消下方注释替换上面的 video_part:
# video_b64 = base64.b64encode(Path(LOCAL_VIDEO_PATH).read_bytes()).decode("utf-8")
# video_part = {
#     "inlineData": {
#         "mimeType": "video/mp4",
#         "data": video_b64,
#     },
#     "videoMetadata": {
#         "startOffset": "0s",
#         "endOffset": "15s",
#         "fps": 1,
#     },
# }

payload = {
    # 【必填】contents: 视频输入 part + 生图提示词 (亦可同时附带参考图)
    "contents": [{
        "role": "user",
        "parts": [
            video_part,
            {"text": "根据这段视频的关键视觉主题与核心场景，生成一张电影级宽屏宣传海报，构图极具张力。"},
        ],
    }],

    # 【可选】systemInstruction: 系统指令，用于统一封面/海报美术风格
    # "systemInstruction": {
    #     "parts": [
    #         {"text": "输出适合作为视频封面的高清电影质感画面，主体居中突出，色彩对比鲜明。"},
    #     ],
    # },

    # 【可选】generationConfig: 图像生成配置
    "generationConfig": {
        # 【可选】responseModalities: ["IMAGE"] 仅出图，或 ["TEXT", "IMAGE"] 同时返回文字说明与图片
        "responseModalities": ["IMAGE"],

        # 【可选】imageConfig: 图像输出核心配置
        "imageConfig": {
            # 【可选】aspectRatio: 支持 14 种宽高比 (1:1 / 16:9 / 9:16 / 3:4 / 4:3 等)，视频封面常用 "16:9" 或 "9:16"
            "aspectRatio": "16:9",

            # 【可选】imageSize: "1K" (默认，1,120 tokens) / "2K" (1,680) / "4K" (3,780) / "8K" (11,340)
            # 注意: 字母 K 必须大写；本模型不支持 "512"
            "imageSize": "1K",

            # 【可选】background: "AUTO" (默认) / "TRANSPARENT" / "OPAQUE"
            "background": "AUTO",

            # 【可选】imageOutputOptions: 需要无损 PNG 输出时可取消注释
            # "imageOutputOptions": {
            #     "mimeType": "image/png",
            # },
        },

        # 【可选】thinkingConfig: 思考等级配置
        "thinkingConfig": {
            # thinkingLevel: "MINIMAL" / "MEDIUM" (默认) / "HIGH"
            "thinkingLevel": "MEDIUM",
            # "includeThoughts": False,
        },

        # 【可选】mediaResolution: 控制视频帧采样分辨率，低档位可进一步节省视频输入 Token
        # 可选值: "MEDIA_RESOLUTION_LOW"(64 tokens) / "MEDIA_RESOLUTION_MEDIUM"(256 tokens) /
        #         "MEDIA_RESOLUTION_HIGH"(256 tokens + 缩放重框选)
        # "mediaResolution": "MEDIA_RESOLUTION_LOW",

        # 【可选】seed: 随机种子 (整数)
        # "seed": 42,

        # 【可选】candidateCount: 返回候选数量 (默认 1)
        # "candidateCount": 1,

        # 注意: temperature、topP、topK 会被忽略，maxOutputTokens 不支持，请勿传入。
    },

    # 【可选】tools: Google 搜索工具 (网页搜索 + 图片搜索)
    # "tools": [{"google_search": {"search_types": {"web_search": {}, "image_search": {}}}}],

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

response = requests.post(API_URL, headers=headers, json=payload, timeout=300)
response.raise_for_status()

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
            filename = f"output/video_poster_{timestamp}_{image_index}.{extension}"
            Path(filename).write_bytes(base64.b64decode(image["data"]))
            print(f"视频参考成图已保存到 {filename} ({mime_type})")
```

```python [SDK]
"""
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║          DMXAPI 视频参考生图工具 (gemini-nano-banana-3 · SDK 版)              ║
║                                                                               ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║                                                                               ║
║  功能说明:                                                                    ║
║  ────────                                                                     ║
║    • 使用 google-genai SDK 调用 DMXAPI 的 Gemini 原生兼容接口 (v1beta)        ║
║    • 通过 extra_body 传入标准驼峰 fileData 与 videoMetadata 视频片段区间      ║
║    • 同时兼容本地 MP4 (inlineData) 传入，生成的视频海报保存到 output 文件夹   ║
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

# 提示: 请先安装或升级依赖: pip install --upgrade "google-genai>=3.8.0" Pillow

# ══════════════════════════════════════════════════════════════════════════════
#                                    API 配置                                   
# ══════════════════════════════════════════════════════════════════════════════
API_KEY = "sk-****************************************"
BASE_URL = "https://www.dmxapi.cn"
MODEL_NAME = "gemini-nano-banana-3"

# 公开 YouTube URL 或公网 HTTPS 视频直链
VIDEO_URL = "https://www.youtube.com/watch?v=UTdfxFyOQTI"
# LOCAL_VIDEO_PATH = "./sample_video.mp4"

client = genai.Client(
    api_key=API_KEY,
    http_options={
        "base_url": BASE_URL,
        "api_version": "v1beta",
        "timeout": 300_000,
    },
)

# 说明: google-genai 3.8.0 在默认非 Vertex 模式下会将 types.FileData 序列化为下划线 file_uri，
#       通过 http_options.extra_body 传入标准驼峰 fileData.fileUri 与 videoMetadata 可保证字段名匹配接口格式。
video_part = {
    "fileData": {
        "mimeType": "video/mp4",
        "fileUri": VIDEO_URL,
    },
    "videoMetadata": {
        "startOffset": "0s",
        "endOffset": "15s",
        "fps": 1,
    },
}

# 方式 2 (可选): 发送本地小体积 MP4 视频 (取消注释替换上方 video_part):
# import base64
# video_part = {
#     "inlineData": {
#         "mimeType": "video/mp4",
#         "data": base64.b64encode(Path(LOCAL_VIDEO_PATH).read_bytes()).decode("utf-8"),
#     },
#     "videoMetadata": {"startOffset": "0s", "endOffset": "15s", "fps": 1},
# }

prompt = "根据这段视频的关键视觉主题与核心场景，生成一张电影级宽屏宣传海报，构图极具张力。"

config = types.GenerateContentConfig(
    response_modalities=["IMAGE"],
    image_config=types.ImageConfig(
        aspect_ratio="16:9",
        image_size="1K",
        background=types.Background.AUTO,
    ),
    thinking_config=types.ThinkingConfig(
        thinking_level=types.ThinkingLevel.MEDIUM,
    ),
    # 通过 extra_body 以标准驼峰结构传入视频 fileUri 与 videoMetadata
    http_options={
        "extra_body": {
            "contents": [{
                "role": "user",
                "parts": [video_part, {"text": prompt}],
            }],
        },
    },
    # 【可选】降低视频抽帧采样分辨率以进一步节省 Token:
    # media_resolution=types.MediaResolution.MEDIA_RESOLUTION_LOW,
)

output_dir = Path("output")
output_dir.mkdir(exist_ok=True)

response = client.models.generate_content(
    model=MODEL_NAME,
    contents=[prompt],  # 实际请求体 contents 由上方 extra_body 覆盖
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
        filename = f"output/video_poster_{timestamp}_{image_index}.{extension}"
        if extension == "svg":
            Path(filename).write_bytes(part.inline_data.data)
        else:
            part.as_image().save(filename)
        print(f"视频参考成图已保存到 {filename} ({mime_type})")
```

:::

## 返回示例

::: code-group

```text [request]
视频参考成图已保存到 output/video_poster_20261209_161716_1.jpeg (image/jpeg)
```

```text [SDK]
视频参考成图已保存到 output/video_poster_20261209_162043_1.jpeg (image/jpeg)
```

:::

---

<p align="center">
  <small>© 2026 DMXAPI gemini-nano-banana-3 视频参考生图</small>
</p>
