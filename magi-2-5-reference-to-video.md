# magi-2-5 参考生视频 API 使用文档

通过图片、视频和音频指定画面主体、动态和语音节奏，生成 4–30 秒的 1080p 视频。示例把参考图中的人物与视频中的花朵放在同一个镜头中，并加入短句旁白。提交后用任务 ID 轮询，完成后下载 MP4。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/api/v3/contents/generations/tasks` |
| 查询任务 | GET | `https://www.dmxapi.cn/api/v3/contents/generations/tasks/{task_id}` |

:::warning
请将提交和查询脚本中的 `api_key` 替换为自己的 DMXAPI 密钥。请勿把真实密钥放进公开仓库或发送给素材服务器。
:::

:::warning 异步任务，请妥善保存任务 ID
提交成功只返回 `id`，查询时请将它填入 `task_id`。本示例会把 ID 保存到 `submit.json`。丢失 ID 后无法通过查询接口找回任务，重复提交会创建新任务。
:::

## 模型名称

- `magi-2-5`

## 参考生视频 示例代码

```python
import json
import re
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================
# API 配置
url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================
# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# ===============================================================
# 步骤3: 配置公网 HTTPS 素材地址
# ===============================================================
# 输入素材
# 素材地址请填写可直接下载的公网 HTTPS 链接。
# 链接最长 8192 个字符，可带签名查询参数，不能包含用户名、密码、空白或 # 片段。
# 请确保无需 Cookie 或额外请求头即可下载。文件大小按 1 MB = 1,000,000 字节计算。
image_url = "https://arkdocs.tos-cn-beijing.volces.com/images/video-generation/seepro_first_frame.jpeg"  # 参考图片
video_url = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"  # 参考视频
audio_url = "https://arkdocs.tos-cn-beijing.volces.com/files/audio-generation/seed-audio-1-5-tav2a-reference-audio.wav"  # 参考音频

# ===============================================================
# 步骤4: 配置请求参数
# ===============================================================
# 请求参数
payload = {
    # 【model】(string，必填) 模型 ID，固定为 "magi-2-5"。
    "model": "magi-2-5",

    # 【content】(array，必填) 普通参考模式至少提供一个素材，可混用图片、视频和音频。
    # 最多 70 个普通参考素材，包括最多 50 张图片、10 段视频、10 段音频，另可附一条文本。
    # 每个素材单独占一项。重复引用按出现次数累计数量和时长，不能混用 first_frame 或 last_frame。
    "content": [
        {
            # 【type】(string，必填) 文本项填写 "text"。如不提供提示词，请移除整个文本项。
            "type": "text",
            # 【text】(string，文本项必填) 提示词最多 20,000 个 Unicode 码点，不能为空或全为空白。
            # 文本项不填 role。时长、宽高比和分辨率以请求顶层字段为准。
            "text": "保留参考图中成年女性的造型和夜色。前景是参考视频中的花朵，花瓣随微风轻轻摇动，焦点从花瓣移到她微笑的脸。参考音频的说话节奏，配一句普通话旁白“你看，花开了”。只保留人声和轻微风声，不加字幕或配乐。",
        },
        {
            # 【type】(string，必填) 参考图片填写 "image_url"。
            "type": "image_url",
            # 【image_url】(object，必填) 参考图片地址信息。
            "image_url": {
                # 【url】(string，必填) 可直接下载的公网 HTTPS 直链。
                # JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC 或 HEIF，单张小于 30 MB。
                # 宽高各 16–10000 像素，总像素不超过 1600 万，长边不超过短边的 100 倍。
                "url": image_url,
            },
            # 【role】(string，必填) 普通参考图必须填写 "reference_image"。
            # 仅传一张图且没有其他媒体时，省略 role 或传 None 会被当成首帧。
            "role": "reference_image",
        },
        {
            # 【type】(string，必填) 参考视频填写 "video_url"。
            "type": "video_url",
            # 【video_url】(object，必填) 参考视频地址信息。
            "video_url": {
                # 【url】(string，必填) 可直接下载的公网 HTTPS 直链。
                # MP4 或 MOV，视频编码 H.264 或 H.265，每段不超过 200 MB。
                # 允许无音轨。内嵌音轨支持 AAC、MP3，MOV 还支持 PCM。
                # 最多 10 段，每段 2–30 秒，全部参考视频合计不超过 30 秒。
                "url": video_url,
            },
            # 【role】(string，必填) 参考视频填写 "reference_video"。
            "role": "reference_video",
        },
        {
            # 【type】(string，必填) 参考音频填写 "audio_url"。
            "type": "audio_url",
            # 【audio_url】(object，必填) 参考音频地址信息。
            "audio_url": {
                # 【url】(string，必填) 可直接下载的公网 HTTPS 直链。
                # WAV 或 MP3，每段不超过 15 MB。
                # 最多 10 段，每段 2–30 秒，独立音频合计不超过 30 秒。
                # 音频和视频分别计算时长，视频内嵌音轨不计入独立音频时长。
                "url": audio_url,
            },
            # 【role】(string，必填) 参考音频填写 "reference_audio"。
            "role": "reference_audio",
        },
    ],

    # 【duration】(integer，必填) 输出时长为 4–30 秒，取整数。传 -1 时由模型在此范围内自动选择时长。
    # 自动时长按 30 秒预扣输出费用，完成后按实际计费秒数结算。若未返回有效时长，
    # 输出费用仍按预扣值计算，请保留任务 ID 以便核对。
    "duration": 4,

    # 【ratio】(string，必填) 输出宽高比，支持 "21:9"、"16:9"、"4:3"、"1:1"、
    # "3:4"、"9:16" 和 "adaptive"。选择 "adaptive" 时由模型自动决定画面比例。
    "ratio": "3:4",

    # 【resolution】(string，可选) 分辨率仅支持 "1080p"，省略或传 None 时默认使用该规格。
    # 实际像素尺寸随宽高比变化。
    "resolution": "1080p",

    # 【generate_audio】(boolean，可选) 是否生成输出音轨，默认 True。设为 False 时成片静音。
    "generate_audio": True,

    # 【seed】(integer，可选) 省略或传 -1 时随机选取一个正整数，也可指定 0–4294967295 的整数，含两端。
    # 固定种子便于对比不同参数的效果，不能保证每次生成结果完全一致。
    "seed": 42,

    # 【watermark】(boolean，可选) 是否添加显式水印，默认 False。设为 True 时添加水印。
    # "watermark": True,

    # 【enhance_prompt】(boolean，可选) 是否增强提示词。省略或传 None 时默认开启（True）。
    # 如需保留详细分镜的原始表述，可取消下一行的注释，设为 False 关闭增强。
    # "enhance_prompt": False,

    # 【omni_reference_task_type】(string，可选) 参考任务类型，仅支持 "auto"，可省略。
    # "omni_reference_task_type": "auto",
}


# ===============================================================
# 步骤5: 提交任务并保存任务 ID
# ===============================================================
def main():
    # 提交超时后先核对任务记录，重复提交会创建新任务。
    response = requests.post(url, headers=headers, json=payload, timeout=(10, 120))
    print("status:", response.status_code)
    if not response.ok:
        print("request_id:", response.headers.get("X-Oneapi-Request-Id", ""))
        print(response.text[:500])
    response.raise_for_status()
    result = response.json()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    task_id = result.get("id")
    if not isinstance(task_id, str) or not re.fullmatch(r"task_[A-Za-z0-9_-]+", task_id):
        raise ValueError("提交响应缺少有效的任务 id")

    folder = Path("output_magi_2_5") / task_id
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / "submit.json"
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("saved", path.resolve())


if __name__ == "__main__":
    main()
```

## 提交返回示例

```json
{
  "id": "task_J4zhxNTTszim7veFRO9dZ8ORc9vKNOgF"
}
```

## 获取生成视频 示例代码

```python
import json
import re
import time
from pathlib import Path

import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================
# API 配置
url = "https://www.dmxapi.cn/api/v3/contents/generations/tasks"
api_key = "sk-*****************************************"
# 【task_id】(string，必填) 提交接口返回的 id，换成要查询的任务 ID。
task_id = "task_请替换为提交返回的ID"
# 【poll_interval】(integer，可选) 本地查询间隔，单位为秒。示例设为 12 秒，建议 10–15 秒。
poll_interval = 12
# 【wait_timeout】(integer，可选) 本地轮询上限，示例为 1800 秒。超时不取消任务，可用原 ID 继续查询。
wait_timeout = 1800

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================
# 请求头
headers = {"Authorization": f"Bearer {api_key}"}

# ===============================================================
# 步骤3: 配置请求参数
# ===============================================================
# 请求参数
# GET 请求只需把任务 ID 拼接到路径，不需要请求体。
retry_statuses = {429, 500, 502, 503, 504}
terminal_statuses = {"succeeded", "failed", "expired", "cancelled", "canceled"}


# ===============================================================
# 步骤4: 下载并校验视频
# ===============================================================
def download_video(video_url, folder):
    # 【content.video_url】(string，成功时返回) 临时下载地址，请及时保存成片。
    # 下载视频时无需携带 API 密钥。
    path = folder / "video.mp4"
    partial = folder / "video.mp4.part"
    try:
        with requests.get(video_url, stream=True, timeout=(15, 180)) as response:
            print("status:", response.status_code)
            if response.status_code != 200:
                raise RuntimeError(f"下载失败（HTTP {response.status_code}），请重新查询原任务")
            mime = response.headers.get("Content-Type", "").split(";")[0].strip().lower()
            if mime.startswith("text/") or "json" in mime or "xml" in mime:
                raise ValueError(f"成片地址返回了 {mime}")
            with partial.open("wb") as f:
                for chunk in response.iter_content(1024 * 256):
                    if chunk:
                        f.write(chunk)
        with partial.open("rb") as f:
            if f.read(12)[4:8] != b"ftyp":
                raise ValueError("下载结果为空或缺少 MP4 文件标识")
        partial.replace(path)
    finally:
        partial.unlink(missing_ok=True)
    print("saved", path.resolve())


# ===============================================================
# 步骤5: 轮询任务并保存结果
# ===============================================================
def main():
    if not re.fullmatch(r"task_[A-Za-z0-9_-]+", task_id):
        raise ValueError("请填写提交响应中的任务 id")
    folder = Path("output_magi_2_5") / task_id
    folder.mkdir(parents=True, exist_ok=True)
    deadline = time.monotonic() + wait_timeout

    while time.monotonic() < deadline:
        try:
            response = requests.get(f"{url}/{task_id}", headers=headers, timeout=(10, 60))
        except requests.RequestException as exc:
            print("查询网络异常，稍后重试", type(exc).__name__)
        else:
            print("status:", response.status_code)
            if not response.ok:
                print("request_id:", response.headers.get("X-Oneapi-Request-Id", ""))
            if response.status_code not in retry_statuses:
                response.raise_for_status()
                result = response.json()
                if result.get("id") != task_id:
                    raise ValueError("查询响应与当前任务 ID 不一致")
                # 【status】(string) queued 排队中，running 生成中，succeeded 成功。
                # failed 失败、expired 过期、cancelled 取消时停止查询，错误信息见 error。
                status = result.get("status")
                print(task_id, status)
                if status in terminal_statuses:
                    # 【created_at / updated_at】(integer) 创建与更新时间，均为 Unix 时间戳，单位为秒。
                    # 成功时可返回 duration（整秒）、framespersecond（帧/秒）、seed、ratio、resolution、generate_audio。
                    # 【usage.details】(object，可选) 成功任务的计费用量，早期任务可能没有该对象。
                    # input_image_count 和 input_video_count 为输入图片与视频数量，均为整数。
                    # input_video_duration 为输入视频计费秒数，最多 3 位小数。无视频时为 0，
                    # 有视频但未按时长计费时可省略该字段，此时不返回 null。
                    # output_video_duration 为输出计费秒数（整数），可能与文件播放时长有差异。
                    text = json.dumps(result, ensure_ascii=False, indent=2)
                    print(text)
                    path = folder / "result.json"
                    path.write_text(text, encoding="utf-8")
                    print("saved", path.resolve())
                    if status != "succeeded":
                        raise RuntimeError(f"任务{status}，{result.get('error')}")
                    video_url = (result.get("content") or {}).get("video_url")
                    if not video_url:
                        raise ValueError("任务已完成，但未返回 content.video_url")
                    download_video(video_url, folder)
                    return
        time.sleep(min(poll_interval, max(0, deadline - time.monotonic())))
    raise TimeoutError(f"等待超时，请继续用原任务 {task_id} 查询，无需重新提交")


if __name__ == "__main__":
    main()
```

## 查询返回示例

本次成片为 1248×1664，带 AAC 音轨。输入视频的文件时长为 5.055 秒，其中视频流为 5.005 秒。返回的 `usage.details.input_video_duration` 为 5.005 秒，结算时保留小数。含参考视频的任务会先按输入合计 30 秒预扣，完成后按上游返回的输入计费秒数结算。本次输出计费时长 `usage.details.output_video_duration` 为 4 秒，MP4 文件时长为 4.24 秒。下方视频路径和签名已替换，请使用自己查询到的链接。

```json
{
  "content": {
    "video_url": "https://cdn.sandai.cn/example/output.mp4?auth_key=EXAMPLE_SIGNATURE"
  },
  "created_at": 1798620341,
  "duration": 4,
  "framespersecond": 25,
  "generate_audio": true,
  "id": "task_J4zhxNTTszim7veFRO9dZ8ORc9vKNOgF",
  "model": "magi-2-5",
  "ratio": "3:4",
  "resolution": "1080p",
  "seed": 42,
  "status": "succeeded",
  "updated_at": 1798620426,
  "usage": {
    "details": {
      "input_image_count": 1,
      "input_video_count": 1,
      "input_video_duration": 5.005,
      "output_video_duration": 4
    }
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI magi-2-5 参考生视频</small>
</p>
