# doubao-seed-audio-1-5-261128 文生音频 API 使用文档

基于火山方舟 Doubao Seed Audio 1.5（`doubao-seed-audio-1-5-261128`）的文生音频接口，通过 `/api/v3/contents/generations` 端点同步非流式调用：仅传入 1 条文本提示词，即可端到端生成包含多角色对白、情绪表达、副语言（笑声、叹息、停顿）、环境音、音效与配乐的完整音频。支持 21 个语种、全要素时间戳控制及单次最长 6 分钟输出，并可同步返回句级 SRT 与字级 JSONL 字幕文件，适合旁白、广告配音、广播剧、有声书与播客创作。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 音频生成 | POST | `https://www.dmxapi.cn/api/v3/contents/generations` |

:::warning
请妥善保管您的 API Key！严禁将密钥泄露给他人、硬编码到代码中或提交到公开的代码仓库。如果怀疑密钥已泄露，请立即前往 DMXAPI 官网重新生成。
:::

:::warning 产物链接有效期说明
响应中返回的音频与字幕下载链接（`url`）有效期为 **24 小时**，且单链接最多支持下载 **100 次**，请在收到响应后及时下载并转存。暂不支持生成纯音乐，提示词中必须包含具体台词。
:::

## 模型名称

- `doubao-seed-audio-1-5-261128`

## 文生音频 示例代码

```python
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
output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs", "text_to_audio")

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",      # 指定请求体为 JSON 格式
    "Authorization": f"Bearer {api_key}",    # Bearer token 认证方式
}

# ===============================================================
# 步骤3: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 调用的模型 ID，固定为 doubao-seed-audio-1-5-261128
    "model": "doubao-seed-audio-1-5-261128",

    # 【content】(object[], 必填) 输入内容列表
    # 文生音频任务仅传入 1 条 type="text" 的文本提示词，不传入参考音频、图片或视频
    "content": [
        {
            # 【type】(string, 必填) 内容类型，此处固定为 "text"
            "type": "text",

            # 【text】(string, 必填) 文本提示词，每次请求最多 1 条，最长支持 10000 字符（超过部分自动截断）
            # 支持 21 个生成语种: zh / en / ja / ko / es-MX / de / fr / pt-BR / th / id / vi / ms /
            #                    ar / es-ES / pt-PT / fil / it / ru / nl / pl / tr
            # 注意: 暂不支持生成纯音乐，必须在提示词中指定具体台词；模型仅按指定台词生成人声，不自动补写台词
            # 可用 [起始s:结束s] 控制人声出现时机，单次输出音频上限 6 分钟（usage.duration_ms <= 360000）
            "text": (
                "音频以轻柔温暖的钢琴前奏开场，伴随细微的清晨鸟鸣环境音。"
                "广告播音员（二十五岁左右年轻女子，声音甜美自然，普通话吐字清晰）以温和有亲和力的语调说道："
                "[1.0s:5.5s]“早安，欢迎体验豆包语音创作模型，开启你的灵感新一天。”"
                "结尾钢琴轻柔收尾并自然淡出，总时长约 7 秒。"
            ),
        }
    ],

    # 【output_format】(string, 可选，默认值 "wav") 输出音频格式
    # 可选值: "wav" / "mp3" / "pcm" / "ogg_opus"
    "output_format": "wav",

    # 【audio_config】(object, 可选) 输出音频参数配置
    "audio_config": {
        # 【sample_rate】(integer, 可选) 输出音频采样率（Hz）
        # output_format 为 wav / mp3 / pcm 时默认 44100，可选 8000 / 16000 / 24000 / 32000 / 44100 / 48000
        # output_format 为 ogg_opus 时默认且仅支持 48000
        "sample_rate": 44100,

        # 【speech_rate】(integer, 可选，默认值 0) 语速调整，取值范围 [-50, 100]
        # 100 约为 2 倍速，-50 约为 0.5 倍速，0 表示不调整（倍速不影响计费时长）
        "speech_rate": 0,

        # 【loudness_rate】(integer, 可选，默认值 0) 音量调整，取值范围 [-50, 100]
        # 100 约为 2 倍音量，-50 约为 0.5 倍音量，0 表示不调整
        "loudness_rate": 0,

        # 【pitch_rate】(integer, 可选，默认值 0) 音调调整，取值范围 [-12, 12]
        # 取值越大音调越高，0 表示不调整
        "pitch_rate": 0,
    },

    # 【include】(string[], 可选) 额外返回的产物列表
    # 文生音频任务支持:
    #   - "subtitles.srt": 生成音频对应的 SRT 字幕（句级时间戳）
    #   - "subtitles.jsonl": 生成音频对应的 JSONL 字幕（字级时间戳）
    "include": [
        "subtitles.srt",
        "subtitles.jsonl",
    ],

    # 【watermark】(boolean, 可选，默认值 False) 是否在生成音频末尾添加音频节奏水印标识
    # True 添加水印，False 不添加水印
    "watermark": True,
}

# ===============================================================
# 步骤4: 发送请求并保存生成产物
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

    response = requests.post(url, headers=headers, json=payload, timeout=600)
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
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Audio/a8c8735669c1a9632597a266abec6dce2d97cf308236582697120/8577077651710438755.wav?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081401Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ],
    "subtitles": [
      {
        "format": "srt",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/a8c8735669c1a9632597a266abec6dce2d97cf308236582697120/14728727295856093775.srt?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081358Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      },
      {
        "format": "jsonl",
        "url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seed-audio-1-5/1234567890/Text/a8c8735669c1a9632597a266abec6dce2d97cf308236582697120/15579546194292318073.jsonl?X-Tos-Algorithm=TOS4-HMAC-SHA256&X-Tos-Credential=YOUR_ACCESS_KEY_ID%2F20261203%2Fcn-beijing%2Ftos%2Frequest&X-Tos-Date=20261203T081358Z&X-Tos-Expires=86400&X-Tos-Max-Requests=100&X-Tos-Signature=EXAMPLE_SIGNATURE&X-Tos-SignedHeaders=host"
      }
    ]
  },
  "created": 1796285632,
  "id": "021796285632803fc79d2ecd6ceba662a7952369a1c9665378c8a",
  "model": "doubao-seed-audio-1-5-261128",
  "output_format": "wav",
  "usage": {
    "duration_ms": 7000,
    "final_duration_ms": 7200,
    "cost": "¥0.116666"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI doubao-seed-audio-1-5-261128 文生音频</small>
</p>
