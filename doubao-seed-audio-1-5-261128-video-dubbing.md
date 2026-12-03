# doubao-seed-audio-1-5-261128 视频翻配 API 使用文档

基于火山方舟 Doubao Seed Audio 1.5（`doubao-seed-audio-1-5-261128`）的视频翻配接口，通过 `/api/v3/contents/generations` 端点同步非流式调用：传入 1 段带音轨的中文或英文源视频（`role` 设为 `dubbing_video`），模型自动克隆原说话人音色、情绪与副语言特征并翻配至 30 个目标语种，仅替换音轨、保持画面不变。支持自动翻译配音（可配术语词与热词 `glossaries`）或按外部目标语言 SRT 字幕配音（`custom_subtitle`），免费支持人声增强（`dialogue_enhancement`），并可同步输出翻配成品视频与源/目标语言句级字幕。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 视频翻配 | POST | `https://www.dmxapi.cn/api/v3/contents/generations` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

:::warning 超时与产物有效期说明
较长视频的翻配处理耗时可达数分钟，请为客户端请求设置充足的 `timeout`（如 `600`~`900` 秒）。响应返回的音频、视频与字幕链接有效期为 **24 小时**（最多下载 100 次），请及时转存；翻配字幕不支持自动烧录回原视频。
:::

## 模型名称

- `doubao-seed-audio-1-5-261128`

## 视频翻配 示例代码

```python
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
output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs", "video_dubbing")

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",    # Bearer token 认证方式
}

# ===============================================================
# 步骤3: 配置待翻配视频来源
# ===============================================================

# 待翻配视频（支持中文或英文源视频，建议带音轨以克隆原说话人音色）
# 仅支持公网 HTTP(S) URL（<= 200 MB），不支持 Base64
# 格式: mp4 / mov；分辨率: 360p / 480p / 720p / 1080p；时长: [4, 360] s；
# 宽高比: [0.4, 2.5]；宽高长度: [300, 6000] px；总像素: [172800, 2086876]；帧率: [12, 60] FPS
video_source = "https://arkdocs.tos-cn-beijing.volces.com/videos/audio-generation/seed-audio-1-5-dubbing-input-en.mp4"

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 调用的模型 ID，固定为 doubao-seed-audio-1-5-261128
    "model": "doubao-seed-audio-1-5-261128",

    # 【content】(object[], 必填) 输入内容列表
    # 视频翻配仅支持传入 1 段 role="dubbing_video" 的视频，不支持传入文本提示词、图片或音频
    "content": [
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "video_url"
            "type": "video_url",

            # 【video_url】(object, 必填) 待翻配视频对象
            "video_url": {
                # 【url】(string, 必填) 待翻配视频公网 HTTP(S) URL（<= 200 MB，不支持 Base64）
                "url": video_source,
            },

            # 【role】(string, 必填) 视频用途，视频翻配固定为 "dubbing_video"
            "role": "dubbing_video",
        }
    ],

    # 【dubbing_config】(object, 必填) 视频翻配配置（仅视频翻配任务支持且必填）
    "dubbing_config": {
        # 【target_language】(string, 必填) 目标语种，支持 30 种语言:
        # zh / en / ja / ko / de / fr / pt-BR / th / id / vi / ms / fil / it / ru / nl /
        # pl / tr / sv / es-ES / es-MX / ar / pt-PT / fi / da / no / cs / hu / el / ro / hi
        "target_language": "fr",

        # 【dialogue_enhancement】(string, 可选，默认值 "off") 人声增强档位（无额外计费）
        # 可选值:
        #   - "off": 不做人声增强（口播、棚拍等人声清晰素材）
        #   - "low": 轻度压低背景（背景音乐略大、环境安静素材）
        #   - "medium": 有人声时减弱背景、停顿时恢复背景（人声与背景明显竞争素材）
        #   - "high": 大幅压低背景但不完全移除（街头、展会等嘈杂现场素材）
        "dialogue_enhancement": "medium",

        # 【glossaries】(object[], 可选，与 custom_subtitle 互斥) 术语词或热词列表，最多 20 个词对
        # 每项包含:
        #   - 【source】(string, 必填) 源词，单个词 <= 50 字符或 5 个单词
        #   - 【target】(string, 可选) 目标译词，<= 50 字符或 5 个单词；source != target 为术语词，省略或等于 source 为热词
        # "glossaries": [
        #     {"source": "火山方舟", "target": "ModelArk"},
        #     {"source": "Seed"},
        # ],

        # 【custom_subtitle】(object, 可选，与 glossaries 互斥) 外部目标语言字幕
        # 传入后跳过翻译，严格按字幕文本与时间轴配音，响应不再返回 subtitles / subtitles_source
        # 要求 UTF-8 编码 SRT 文件，单条字幕时长 <= 15 秒，时间戳顺序且不重叠、不超视频时长
        # "custom_subtitle": {
        #     # 【format】(string, 必填) 字幕格式，固定为 "srt"
        #     "format": "srt",
        #     # 【url】(string, 必填) SRT 文件公网 HTTP(S) URL（不支持 Base64）
        #     "url": "https://example.com/target.srt",
        # },
    },

    # 【output_format】(string, 可选，默认值 "wav") 输出音频格式
    # 可选值: "wav" / "mp3" / "pcm" / "ogg_opus"
    "output_format": "wav",

    # 【audio_config】(object, 可选) 音频参数配置
    # 注意: 视频翻配仅支持 sample_rate，不支持 speech_rate / loudness_rate / pitch_rate
    "audio_config": {
        # 【sample_rate】(integer, 可选) 输出采样率
        # wav / mp3 / pcm 默认 44100（可选 8000 / 16000 / 24000 / 32000 / 44100 / 48000）；ogg_opus 仅支持 48000
        "sample_rate": 44100,
    },

    # 【include】(string[], 可选) 额外返回的产物列表（配置 custom_subtitle 时不返回字幕文件）
    #   - "video_url": 替换音轨后的翻配成品视频（格式与输入视频一致）
    #   - "subtitles.srt" / "subtitles.jsonl": 目标语言句级字幕
    #   - "subtitles_source.srt" / "subtitles_source.jsonl": 源语言句级字幕（仅视频翻配支持）
    "include": [
        "video_url",
        "subtitles.srt",
        "subtitles.jsonl",
        "subtitles_source.srt",
        "subtitles_source.jsonl",
    ],

    # 【watermark】(boolean, 可选，默认值 False) 是否在生成音频末尾添加音频节奏水印标识
    "watermark": True,
}

# ===============================================================
# 步骤5: 发送请求并保存翻配产物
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
            fallback_video_source=video_source,
        )

    for idx, sub in enumerate(content.get("subtitles") or [], start=1):
        if sub.get("url"):
            sub_fmt = sub.get("format") or "srt"
            _download_file(sub["url"], os.path.join(output_dir, f"subtitle_target_{ts}_{idx}.{sub_fmt}"))

    for idx, sub in enumerate(content.get("subtitles_source") or [], start=1):
        if sub.get("url"):
            sub_fmt = sub.get("format") or "srt"
            _download_file(sub["url"], os.path.join(output_dir, f"subtitle_source_{ts}_{idx}.{sub_fmt}"))


if __name__ == "__main__":
    main()
```

## 返回示例

```json
{
  "audio_config": {
    "sample_rate": 44100
  },
  "content": {
    "audios": [
      {
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/16988744885168581093.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082019Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "subtitles": [
      {
        "format": "srt",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/10516569499357827086.srt?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082016Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "format": "jsonl",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/9516626847717550278.jsonl?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082016Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "subtitles_source": [
      {
        "format": "srt",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/3432774572154538294.srt?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082016Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "format": "jsonl",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/2110894420775828888.jsonl?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082016Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "video_url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Video/dc34169c825b8cbe6e5116829b1c22d37e7e81978789582697120/18702048906818793.mp4?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T082034Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
  },
  "created": 1796285987,
  "dubbing_config": {
    "target_language": "fr"
  },
  "id": "02179628598787918e7e73d22c1b9286115e6ebc8b528c96143cd",
  "model": "doubao-seed-audio-1-5-261128",
  "output_format": "wav",
  "usage": {
    "duration_ms": 18080,
    "final_duration_ms": 18968,
    "cost": "¥1.205334"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seed-audio-1-5-261128 视频翻配</small>
</p>
