# doubao-seed-audio-1-5-261128 音频分轨 API 使用文档

基于火山方舟 Doubao Seed Audio 1.5（`doubao-seed-audio-1-5-261128`）的音频分轨接口，通过 `/api/v3/contents/generations` 端点同步非流式调用：传入 1 段待分轨音频（`role` 设为 `separate_audio`）与自然语言拆分说明，即可将混音音频拆分为人声（`speaker`）、音效（`sfx`）、背景音乐（`bgm`）或自定义合并的复合轨（`composite`），最多输出 6 条独立音轨，单轨最长 6 分钟、累计最长 36 分钟，适合影视后期、重新混音与素材二次剪辑。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 音频分轨 | POST | `https://www.dmxapi.cn/api/v3/contents/generations` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

:::warning 音频分轨限制与计费说明
音频分轨仅支持传入 1 段 `wav` / `mp3` 音频（2~360 秒，≤ 90 MB），不支持 `speaker://` 预置音色、图片、视频、`include` 字幕及语速/音量/音调调节。平台按全部输出音轨累计时长（`usage.duration_ms`）计费，复合轨按 1 条音轨计算不重复叠加；输出链接有效期为 24 小时（最多下载 100 次）。
:::

## 模型名称

- `doubao-seed-audio-1-5-261128`

## 音频分轨 示例代码

```python
import base64
import json
import os
from datetime import datetime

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
output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs", "audio_separation")

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",    # Bearer token 认证方式
}

# ===============================================================
# 步骤3: 配置待分轨音频来源（选择一种即可）
# ===============================================================

# 【方式一】公网音频 URL（支持 wav / mp3，时长 [2, 360] s，单文件 <= 90 MB）
audio_source = "https://arkdocs.tos-cn-beijing.volces.com/audio/audio-generation/seed-audio-1-5-separate-input.mp3"

# 【方式二】本地音频路径（脚本自动转为 data:audio/<格式>;base64,...，请求体总上限 128 MB，大文件建议用 URL）
# audio_source = "C:/path/mix_audio.mp3"

# ===============================================================
# 媒体处理逻辑（无需修改）
# ===============================================================

_AUDIO_MIME = {".wav": "audio/wav", ".mp3": "audio/mp3"}


def _resolve_separate_audio(source):
    src = source.strip()
    if src.lower().startswith(("http://", "https://", "data:audio/")):
        return src
    if not os.path.isfile(src):
        raise FileNotFoundError(f"本地待分轨音频不存在: {src}")
    ext = os.path.splitext(src)[1].lower()
    mime = _AUDIO_MIME.get(ext)
    if not mime:
        raise ValueError(f"待分轨音频仅支持 wav / mp3，当前扩展名: {ext}")
    size = os.path.getsize(src)
    if size > 90 * 1024 * 1024:
        raise ValueError(f"待分轨音频超过 90 MB 上限: {size} bytes")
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
    # 音频分轨仅支持 1 条 text 提示词 + 1 段 role="separate_audio" 的待分轨音频
    # 最多输出 6 条音轨（type 可为 speaker / sfx / bgm / composite，并附带 description 说明）
    "content": [
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "text"
            "type": "text",

            # 【text】(string, 必填) 分轨需求描述，最长支持 10000 字符（超过部分自动截断）
            # 若明确要求将多个音频类别合并输出（如“音乐和音效一轨”），对应音轨的 type 将返回 composite
            "text": "帮我分轨：所有人声一轨，背景音乐一轨，所有音效一轨。",
        },
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "audio_url"
            "type": "audio_url",

            # 【audio_url】(object, 必填) 待分轨音频对象
            "audio_url": {
                # 【url】(string, 必填) 待分轨音频公网 HTTP(S) URL 或 data:audio/<wav|mp3>;base64,<data>
                # 不支持 speaker:// 预置音色引用
                "url": _resolve_separate_audio(audio_source),
            },

            # 【role】(string, 必填) 音频用途，音频分轨固定为 "separate_audio"
            "role": "separate_audio",
        },
    ],

    # 【output_format】(string, 可选，默认值 "wav") 输出音频格式
    # 可选值: "wav" / "mp3" / "pcm" / "ogg_opus"
    "output_format": "wav",

    # 【audio_config】(object, 可选) 音频参数配置
    # 注意: 音频分轨仅支持 sample_rate，不支持 speech_rate / loudness_rate / pitch_rate
    "audio_config": {
        # 【sample_rate】(integer, 可选) 输出音频采样率（Hz）
        # wav / mp3 / pcm 默认 44100（可选 8000 / 16000 / 24000 / 32000 / 44100 / 48000）；ogg_opus 仅支持 48000
        "sample_rate": 44100,
    },

    # 【watermark】(boolean, 可选，默认值 False) 是否在输出音频末尾添加音频节奏水印标识
    "watermark": True,
}

# ===============================================================
# 步骤5: 发送请求并保存各条分离音轨
# ===============================================================

def _download_file(file_url, save_path):
    resp = requests.get(file_url, timeout=120)
    resp.raise_for_status()
    content_type = (resp.headers.get("Content-Type") or "").lower()
    if "text/html" in content_type or not resp.content:
        raise RuntimeError(f"下载内容异常: {file_url} (Content-Type={content_type}, bytes={len(resp.content)})")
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
        track_type = audio.get("type") or "track"
        track_desc = audio.get("description") or ""
        print(f"track {idx}: type={track_type}, description={track_desc}")
        if audio.get("url"):
            _download_file(audio["url"], os.path.join(output_dir, f"track_{ts}_{idx}_{track_type}.{ext}"))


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
        "description": "所有人声",
        "type": "speaker",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/7126dd5669c1a9632597a266abec6dce2d97cf158408582697120/9046889554544897265.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081742Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "description": "所有音效",
        "type": "sfx",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/7126dd5669c1a9632597a266abec6dce2d97cf158408582697120/16270528080797077047.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081743Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "description": "背景音乐",
        "type": "bgm",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/7126dd5669c1a9632597a266abec6dce2d97cf158408582697120/17714619169351408403.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081743Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ]
  },
  "created": 1796285804,
  "id": "021796285804851fc79d2ecd6ceba662a7952369a1c9665dd6217",
  "model": "doubao-seed-audio-1-5-261128",
  "output_format": "wav",
  "subtitle": false,
  "usage": {
    "duration_ms": 90120,
    "final_duration_ms": 92784,
    "cost": "¥0.5257"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seed-audio-1-5-261128 音频分轨</small>
</p>
