# doubao-seed-audio-1-5-261128 多模态参考生音频 API 使用文档

基于火山方舟 Doubao Seed Audio 1.5（`doubao-seed-audio-1-5-261128`）的多模态参考生音频接口，通过 `/api/v3/contents/generations` 端点同步非流式调用：在文本提示词基础上追加音频、图片或视频素材作为参考，支持 **音频参考（TA2A）**、**图片参考（TI2A）**、**视频参考（TV2A）** 与 **音视频参考（TAV2A）** 四种组合（图片不可与音频或视频同时传入）。含视频输入时，可通过 `include` 同步输出替换音轨后的成品视频，并支持返回句级 SRT 与字级 JSONL 字幕。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 多模态参考生音频 | POST | `https://www.dmxapi.cn/api/v3/contents/generations` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

:::warning 产物有效期与配音注意事项
响应中返回的音频、视频与字幕链接有效期为 **24 小时**，最多下载 **100 次**，请及时保存。当 `include` 包含 `video_url` 输出配音视频时，请保持 `audio_config.speech_rate` 为 `0`（变速仅作用于音频轨，会导致音画不同步）。
:::

## 模型名称

- `doubao-seed-audio-1-5-261128`

## 多模态参考生音频 示例代码

以下示例演示 **音视频参考（TAV2A）** 完整流程（同时在代码注释中给出仅参考音频 TA2A、仅参考图片 TI2A 以及使用 [预置音色列表](/doubao-seed-audio-1-5-261128-voice-list) 的切换方式）：

```python
import base64
import json
import os
from datetime import datetime
from urllib.parse import urlparse

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# DMXAPI 服务端点地址
url = "https://www.dmxapi.cn/api/v3/contents/generations"

# DMXAPI 密钥 (请替换为您自己的密钥)
# 获取方式: 登录 DMXAPI 官网 -> 个人中心 -> API 密钥管理
api_key = "sk-*****************************************"

# 输出产物保存目录
output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs", "reference_to_audio")

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",    # Bearer token 认证方式
}

# ===============================================================
# 步骤3: 配置多模态参考素材来源（按场景选用）
# ===============================================================

# 参考视频来源（TV2A / TAV2A 使用，最多 1 段）
# 仅支持公网 HTTP(S) URL（<= 200 MB），不支持 Base64
# 格式: mp4 / mov；分辨率: 360p / 480p / 720p / 1080p；时长: [4, 360] s；
# 宽高比: [0.4, 2.5]；宽高长度: [300, 6000] px；总像素: [172800, 2086876]；帧率: [12, 60] FPS
video_source = "https://arkdocs.tos-cn-beijing.volces.com/videos/audio-generation/seed-audio-1-5-tav2a-reference-video.mp4"

# 参考音频来源（TA2A / TAV2A 使用，最多 6 段含预置音色 ID，单段 [2, 30] s，总时长 <= 180 s，单文件 <= 15 MB）
# 【方式一】公网音频 URL（wav / mp3）
audio_source = "https://arkdocs.tos-cn-beijing.volces.com/files/audio-generation/seed-audio-1-5-tav2a-reference-audio.wav"
# 【方式二】本地音频路径（脚本自动转为 data:audio/<格式>;base64,...，请求体上限 128 MB）
# audio_source = "C:/path/reference_voice.wav"
# 【方式三】平台预置音色 ID（完整音色 ID 见侧边栏「预置音色列表」文档）
# audio_source = "speaker://zh_female_vv_uranus_bigtts"

# 参考图片来源（仅 TI2A 单独使用，最多 1 张，<= 10 MB，不可与参考音频或参考视频同时传入）
# 支持公网 HTTP(S) URL 或本地图片路径（脚本自动转为 data:image/<小写格式>;base64,...）
# 支持 jpeg / png / webp / bmp / tiff / gif / heic / heif；宽高比 [0.4, 2.5]；边长 [300, 6000] px
# image_source = "https://example.com/portrait.png"

# ===============================================================
# 媒体处理逻辑（无需修改）
# ===============================================================

_AUDIO_MIME = {".wav": "audio/wav", ".mp3": "audio/mp3"}
_IMAGE_MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
    ".tiff": "image/tiff",
    ".tif": "image/tiff",
    ".gif": "image/gif",
    ".heic": "image/heic",
    ".heif": "image/heif",
}


def _resolve_audio(source):
    src = source.strip()
    if src.lower().startswith(("http://", "https://", "speaker://", "data:audio/")):
        return src
    if not os.path.isfile(src):
        raise FileNotFoundError(f"本地参考音频不存在: {src}")
    ext = os.path.splitext(src)[1].lower()
    mime = _AUDIO_MIME.get(ext)
    if not mime:
        raise ValueError(f"参考音频仅支持 wav / mp3，当前扩展名: {ext}")
    size = os.path.getsize(src)
    if size > 15 * 1024 * 1024:
        raise ValueError(f"参考音频超过 15 MB 上限: {size} bytes")
    with open(src, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def _resolve_image(source):
    src = source.strip()
    if src.lower().startswith(("http://", "https://", "data:image/")):
        return src
    if not os.path.isfile(src):
        raise FileNotFoundError(f"本地参考图片不存在: {src}")
    ext = os.path.splitext(src)[1].lower()
    mime = _IMAGE_MIME.get(ext)
    if not mime:
        raise ValueError(f"参考图片格式不受支持: {ext}")
    size = os.path.getsize(src)
    if size > 10 * 1024 * 1024:
        raise ValueError(f"参考图片超过 10 MB 上限: {size} bytes")
    with open(src, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return f"data:{mime};base64,{b64}"


# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 调用的模型 ID，固定为 doubao-seed-audio-1-5-261128
    "model": "doubao-seed-audio-1-5-261128",

    # 【content】(object[], 必填) 输入内容列表
    # 支持 4 种互斥参考组合（所有媒体项必须显式指定 role，不可省略）:
    #   - TA2A: text + 1~6 段 reference_audio（不含视频计费档）
    #   - TI2A: text + 1 张 reference_image（不含视频计费档，不可与音视频混用）
    #   - TV2A: text + 1 段 reference_video（含视频计费档）
    #   - TAV2A: text + 1 段 reference_video + 1~6 段 reference_audio（含视频计费档，本示例）
    "content": [
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "text"
            "type": "text",

            # 【text】(string, 必填) 文本提示词，最多 1 条，最长支持 10000 字符（超过部分自动截断）
            # 支持 21 个生成语种；可用 @音频1 等标签绑定指定参考音频的音色，且必须包含具体台词
            "text": (
                "旁白必须绑定 @音频1，使用该参考人物温润自然的嗓音演绎。"
                "[0.0s:6.0s]柔和舒缓的钢琴与弦乐铺底，背景是安静的室内环境声与细微金属轻响。"
                "旁白说道：“出发那天，我只带走了一只箱子，和这块表。”"
                "[8.0s:15.0s]音乐渐暖，旁白温柔地继续说道：“后来它陪我走过很多年，也陪我回到家的方向。”"
            ),
        },
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "video_url"
            "type": "video_url",

            # 【video_url】(object, 必填) 参考视频对象
            "video_url": {
                # 【url】(string, 必填) 参考视频公网 HTTP(S) URL（<= 200 MB，不支持 Base64）
                "url": video_source,
            },

            # 【role】(string, 必填) 视频用途，多模态参考生音频固定为 "reference_video"
            "role": "reference_video",
        },
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "audio_url"
            "type": "audio_url",

            # 【audio_url】(object, 必填) 参考音频对象
            "audio_url": {
                # 【url】(string, 必填) 参考音频 HTTP(S) URL / Base64 Data URI / speaker://<SPEAKER_ID>
                "url": _resolve_audio(audio_source),
            },

            # 【role】(string, 必填) 音频用途，多模态参考生音频固定为 "reference_audio"
            "role": "reference_audio",
        },
        # 如需使用图片参考（TI2A），请移除上方 video_url 与 audio_url 两项，启用下方 image_url 项:
        # {
        #     # 【type】(string, 必填) 内容类型，此处固定为 "image_url"
        #     "type": "image_url",
        #     # 【image_url】(object, 必填) 参考图片对象
        #     "image_url": {
        #         # 【url】(string, 必填) 图片 HTTP(S) URL 或 data:image/<小写格式>;base64,<data>
        #         "url": _resolve_image(image_source),
        #     },
        #     # 【role】(string, 必填) 图片用途，固定为 "reference_image"
        #     "role": "reference_image",
        # },
    ],

    # 【output_format】(string, 可选，默认值 "wav") 输出音频格式
    # 可选值: "wav" / "mp3" / "pcm" / "ogg_opus"
    "output_format": "wav",

    # 【audio_config】(object, 可选) 输出音频参数配置
    "audio_config": {
        # 【sample_rate】(integer, 可选) 输出采样率；wav/mp3/pcm 默认 44100（可选 8000~48000），ogg_opus 仅支持 48000
        "sample_rate": 44100,

        # 【speech_rate】(integer, 可选，默认值 0) 语速，范围 [-50, 100]（输出视频时建议保持 0）
        "speech_rate": 0,

        # 【loudness_rate】(integer, 可选，默认值 0) 音量，范围 [-50, 100]
        "loudness_rate": 0,

        # 【pitch_rate】(integer, 可选，默认值 0) 音调，范围 [-12, 12]
        "pitch_rate": 0,
    },

    # 【include】(string[], 可选) 额外返回的产物列表
    #   - "video_url": 返回替换音轨后的成品视频（仅含 reference_video 时支持，格式与输入视频一致）
    #   - "subtitles.srt": 生成音频对应的 SRT 字幕（句级时间戳）
    #   - "subtitles.jsonl": 生成音频对应的 JSONL 字幕（字级时间戳）
    "include": [
        "video_url",
        "subtitles.srt",
        "subtitles.jsonl",
    ],

    # 【watermark】(boolean, 可选，默认值 False) 是否在生成音频末尾添加音频节奏水印标识
    "watermark": True,
}

# ===============================================================
# 步骤5: 发送请求并保存生成产物
# ===============================================================

def _detect_video_ext(video_url, content_type="", fallback_source=""):
    url_ext = os.path.splitext(urlparse(video_url or "").path)[1].lower()
    if url_ext in (".mp4", ".mov"):
        return url_ext.lstrip(".")
    ct = (content_type or "").lower()
    if "quicktime" in ct:
        return "mov"
    if "mp4" in ct:
        return "mp4"
    src_ext = os.path.splitext(urlparse(fallback_source or "").path)[1].lower()
    if src_ext in (".mp4", ".mov"):
        return src_ext.lstrip(".")
    return "mp4"


def _download_file(file_url, save_path, fallback_video_source=None):
    resp = requests.get(file_url, timeout=180)
    resp.raise_for_status()
    content_type = (resp.headers.get("Content-Type") or "").lower()
    if "text/html" in content_type or not resp.content:
        raise RuntimeError(f"下载内容异常: {file_url} (Content-Type={content_type}, bytes={len(resp.content)})")
    if fallback_video_source is not None:
        video_ext = _detect_video_ext(file_url, content_type, fallback_video_source)
        save_path = f"{save_path}.{video_ext}"
    with open(save_path, "wb") as f:
        f.write(resp.content)
    print(f"saved {save_path} ({len(resp.content)} bytes)")


def main():
    os.makedirs(output_dir, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")

    response = requests.post(url, headers=headers, json=payload, timeout=900)
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError:
        print(response.text)
        response.raise_for_status()
        return

    print(json.dumps(data, ensure_ascii=False, indent=2))
    response.raise_for_status()

    ext = "ogg" if data.get("output_format") == "ogg_opus" else (data.get("output_format") or "wav")
    content = data.get("content") or {}
    for idx, audio in enumerate(content.get("audios") or [], start=1):
        if audio.get("url"):
            _download_file(audio["url"], os.path.join(output_dir, f"audio_{ts}_{idx}.{ext}"))

    if content.get("video_url"):
        _download_file(
            content["video_url"],
            os.path.join(output_dir, f"video_{ts}"),
            fallback_video_source=globals().get("video_source", ""),
        )

    for idx, sub in enumerate(content.get("subtitles") or [], start=1):
        if sub.get("url"):
            sub_fmt = sub.get("format") or "srt"
            _download_file(sub["url"], os.path.join(output_dir, f"subtitle_{ts}_{idx}.{sub_fmt}"))


if __name__ == "__main__":
    main()
```

## 返回示例

```json
{
  "audio_config": {
    "loudness_rate": 0,
    "pitch_rate": 0,
    "sample_rate": 44100,
    "speech_rate": 0
  },
  "content": {
    "audios": [
      {
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/aef57e9c825b8cbe6e5116829b1c22d37e7e81445829582697120/14426048608533151936.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081919Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "subtitles": [
      {
        "format": "srt",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/aef57e9c825b8cbe6e5116829b1c22d37e7e81445829582697120/13754686383399942385.srt?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081912Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "format": "jsonl",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/aef57e9c825b8cbe6e5116829b1c22d37e7e81445829582697120/14211497898070154892.jsonl?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081912Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "video_url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Video/aef57e9c825b8cbe6e5116829b1c22d37e7e81445829582697120/18702048906818793.mp4?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081943Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
  },
  "created": 1796285928,
  "id": "02179628592854418e7e73d22c1b9286115e6ebc8b528c9e75fea",
  "model": "doubao-seed-audio-1-5-261128",
  "output_format": "wav",
  "usage": {
    "duration_ms": 30080,
    "final_duration_ms": 30968,
    "cost": "¥3.008"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seed-audio-1-5-261128 多模态参考生音频</small>
</p>
