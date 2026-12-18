# PixVerse V7 全能参考生视频 API 使用文档

V7 可以用图片确定主体和场景，用视频参考动作或运镜，用音频控制节奏。可单独使用任一类素材，也可以组合两类或三类素材，输出 3～60 秒视频。

::: warning 先上传参考素材
图片按 [V7 图片上传](/pixverse-v7-image-upload) 获取 `img_id`。视频和音频均按 [V7 视频与音频上传](/pixverse-v7-media-upload) 获取 `media_id`。每段素材单独上传，生成请求中填整数 ID。
:::

## 接口地址

| 操作 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/openapi/v2/video/fusion/generate` |
| 查询任务 | GET | `https://www.dmxapi.cn/openapi/v2/video/result/{video_id}` |

::: warning API Key
请将示例中的 `api_key` 替换为自己的 DMXAPI 令牌，并妥善保管。
:::

::: warning 异步任务，请保存任务 ID
提交成功后，复制 `Resp.video_id` 的完整字符串。关闭脚本后仍可用同一个 ID 查询进度，重复提交将创建新任务。
:::

## 模型名称

`v7`

## 请求参数

每次生成至少提供一种参考素材。下表的数量和时长按单次生成请求计算，成片时长由 `duration` 指定。

| 素材数组 | 每项必填的整数 ID | 每个文件的限制 | 每次生成的上限 |
| --- | --- | --- | --- |
| `image_references` | `img_id` | 每张最大 20 MB，宽和高均不得超过 10,000 像素，长短边之比不得超过 4:1 | 30 张 |
| `video_references` | `video_media_id` | 每段最大 50 MB，3～30 秒，最长边不得超过 1920 像素，长短边之比不得超过 4:1 | 5 段，合计最多 30 秒 |
| `audio_references` | `audio_media_id` | 每段最大 15 MB，3～30 秒 | 5 段，合计最多 30 秒 |

视频和音频分别累计时长。例如，一次生成可以同时引用 20 秒视频和 15 秒音频。

每一项都可填写字符串 `ref_name`。名称区分大小写，同一请求中须唯一。填写名称时省略 `@`，在提示词中用 `@名称` 加空格引用。例如，设置 `"ref_name": "boat"` 后，可以写“让 @boat 缓缓驶入海湾”。

| 字段 | 类型 | 必填 | 用法 |
| --- | --- | --- | --- |
| `model` | string | 是 | 固定填 `v7` |
| `quality` | string | 是 | `480p`、`720p`、`1080p`、`2k` |
| `prompt` | string | 条件必填 | 有图片或视频时须提供非空提示词。只用音频时可省略或留空 |
| `duration` | integer | 条件必填 | 3～60 秒。只用音频时可省略，默认输出 5 秒 |
| `aspect_ratio` | string | 是 | 固定画幅为 `16:9`、`9:16`、`4:3`、`3:4`、`1:1`、`2:3`、`3:2`、`21:9`。含图片或视频时还可填 `auto` |
| `seed` | integer | 否 | 非负整数，`0` 表示随机 |
| `generate_audio_switch` | boolean | 否 | `true` 开启声音，`false` 生成无声视频 |

**计费时长**包括输出视频的秒数和参考视频总时长。多段参考视频先合计，再统一向上取整。例如，3.20 秒和 4.32 秒合计按 8 秒计算，输出 10 秒共按 18 秒计费。参考图片和音频免费，有声与无声同价。

### 纯音频参考 {#audio-only}

把下方的 `30001` 换成[音频上传](/pixverse-v7-media-upload#upload-audio)返回的 `Resp.media_id`。示例指定固定画幅，省略提示词和时长，生成 5 秒有声视频。输入音频通过 `audio_references` 提供，输出音轨由 `generate_audio_switch` 控制。

```json
{
  "model": "v7",
  "audio_references": [
    {
      "audio_media_id": 30001
    }
  ],
  "quality": "480p",
  "aspect_ratio": "16:9",
  "generate_audio_switch": true
}
```

### 其他素材组合

下方各标签提供同一个接口的 JSON 请求体。单图作为参考时，模型可按指定画幅重新构图。若需让原图直接动起来，可使用[图生视频](/pixverse-v7-image-to-video)。

::: code-group

```json [单图]
{
  "model": "v7",
  "prompt": "将帆船的帆做成纸张折叠的质感，变成微缩模型。镜头环绕小船。",
  "image_references": [
    {
      "img_id": 10001
    }
  ],
  "quality": "480p",
  "duration": 3,
  "aspect_ratio": "9:16",
  "generate_audio_switch": false
}
```

```json [多图]
{
  "model": "v7",
  "prompt": "将 @boat 的橙色帆船放入 @coast 的灯塔海湾，近景小船乘风破浪，远处灯塔保持稳定，画面干净通透。",
  "image_references": [
    {
      "img_id": 10001,
      "ref_name": "boat"
    },
    {
      "img_id": 10003,
      "ref_name": "coast"
    }
  ],
  "quality": "2k",
  "duration": 3,
  "aspect_ratio": "16:9",
  "generate_audio_switch": false
}
```

```json [视频]
{
  "model": "v7",
  "prompt": "沿用 @motion 的移动轨迹。橙色三角帆船越过湖面，远处山谷亮起晨光，写实电影风格。",
  "video_references": [
    {
      "video_media_id": 20002,
      "ref_name": "motion"
    }
  ],
  "quality": "480p",
  "aspect_ratio": "auto",
  "duration": 3,
  "generate_audio_switch": false
}
```

```json [图像与音频]
{
  "model": "v7",
  "prompt": "以 @harbor 的夕阳海港为背景，随着 @music 的节拍，灯塔的灯光明灭，海浪轻轻拍打礁石。",
  "image_references": [
    {
      "img_id": 10003,
      "ref_name": "harbor"
    }
  ],
  "audio_references": [
    {
      "audio_media_id": 30002,
      "ref_name": "music"
    }
  ],
  "quality": "480p",
  "aspect_ratio": "auto",
  "duration": 4,
  "generate_audio_switch": true
}
```

```json [图像与视频]
{
  "model": "v7",
  "prompt": "保留 @sail 中的橙色三角帆，跟随 @guide 的移动方向，镜头平稳追随小船，水波闪烁。",
  "image_references": [
    {
      "img_id": 10001,
      "ref_name": "sail"
    }
  ],
  "video_references": [
    {
      "video_media_id": 20003,
      "ref_name": "guide"
    }
  ],
  "quality": "480p",
  "aspect_ratio": "auto",
  "duration": 3,
  "generate_audio_switch": false
}
```

```json [视频与音频]
{
  "model": "v7",
  "prompt": "保持 @wave 中帆船在水面上的运动轨迹。以 @bells 的清脆音符为节奏，湖面出现一圈圈小涟漪。",
  "video_references": [
    {
      "video_media_id": 20001,
      "ref_name": "wave"
    }
  ],
  "audio_references": [
    {
      "audio_media_id": 30001,
      "ref_name": "bells"
    }
  ],
  "quality": "480p",
  "aspect_ratio": "16:9",
  "duration": 3,
  "generate_audio_switch": true
}
```

:::

## 全能参考生视频示例代码

下面的 Python 脚本使用两张图片、两段视频和两段音频制作一段 10 秒的短片。请替换全部示例 ID。只用部分素材时，删除多余的数组或数组项，并同步调整提示词中的引用。

```python
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/openapi/v2/video/fusion/generate"
api_key = "sk-*****************************************"

# 请求头
headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
}

# 请求参数
payload = {
    # 【model】(string，必填) 固定为小写 v7。
    "model": "v7",
    # 【prompt】(string，条件必填) 含图片或视频时必填，@名称 后留空格。纯音频可省略。
    "prompt": (
        "第一镜头，@boat 的橙色帆船沿着 @east 的轨迹从左向右划过晨光中的海面，伴随 @tune 的铃音。"
        "第二镜头，切到 @coast 的落日灯塔，小船按照 @west 的方向缓缓返航，响起 @echo 的旋律。"
        "保留平面插画的色彩与线条。"
    ),
    # 【image_references】(array，按需填写) 最多 30 张，每项 img_id 为图片 ID，ref_name 为可选引用名。
    "image_references": [
        {"img_id": 10001, "ref_name": "boat"},
        {"img_id": 10002, "ref_name": "coast"},
    ],
    # 【video_references】(array，按需填写) 最多 5 段，每项 video_media_id 为视频 ID，ref_name 为可选引用名。
    "video_references": [
        {"video_media_id": 20002, "ref_name": "east"},
        {"video_media_id": 20001, "ref_name": "west"},
    ],
    # 【audio_references】(array，按需填写) 最多 5 段，每项 audio_media_id 为音频 ID，ref_name 为可选引用名。
    "audio_references": [
        {"audio_media_id": 30001, "ref_name": "tune"},
        {"audio_media_id": 30002, "ref_name": "echo"},
    ],
    # 【quality】(string，必填) 可选 480p、720p、1080p、2k。
    "quality": "720p",
    # 【duration】(integer，条件必填) 输出 3～60 秒，纯音频参考省略时默认 5 秒。
    "duration": 10,
    # 【aspect_ratio】(string，必填) 固定画幅见上表，含图像或视频时也可选 auto。
    "aspect_ratio": "auto",
    # 【seed】(integer，可选) 随机种子，0 表示随机。
    "seed": 398,
    # 【generate_audio_switch】(boolean，可选) True 输出有声视频，False 输出无声视频。
    "generate_audio_switch": True,
}


def main():
    response = requests.post(url, headers=headers, json=payload, timeout=(12, 120))
    print("status:", response.status_code)
    try:
        data = response.json()
    except ValueError as exc:
        response.raise_for_status()
        raise RuntimeError("响应应为 JSON，请检查接口地址") from exc

    print(json.dumps(data, ensure_ascii=False, indent=2))
    if not response.ok or data.get("ErrCode") != 0:
        detail = data.get("Error") or data.get("error") or {}
        if not isinstance(detail, dict):
            detail = {}
        code = data.get("ErrCode", detail.get("code", response.status_code))
        message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
        raise RuntimeError(f"HTTP {response.status_code}，错误码 {code}，{message or response.reason}")
    print("video_id =", data["Resp"]["video_id"])


if __name__ == "__main__":
    main()
```

## 提交返回示例

示例中的 ID 和资源地址已替换。

```json
{
  "ErrCode": 0,
  "ErrMsg": "Success",
  "Resp": {
    "credits": 288,
    "video_id": "task_N7myxxxxxxxxxxxxxxxxxxxxxxxxHa5p"
  }
}
```

## 查询并下载视频 {#query-status}

<!--@include: /.vitepress/includes/pixverse-v7-query-status.md-->

将提交返回的 `Resp.video_id` 填入 `video_id`。脚本最多等待 20 分钟，将任务结果保存为 `result.json`，成功后下载 `video.mp4`。

```python
import json
import time
from pathlib import Path
from urllib.parse import quote, urlsplit

import requests

# API 配置
url = "https://www.dmxapi.cn/openapi/v2/video/result/"
api_key = "sk-*****************************************"
# 【video_id】(string，必填) 复制提交响应中的 Resp.video_id，保留 task_ 前缀。
video_id = "YOUR_VIDEO_ID"
poll_interval = 5
wait_timeout = 1200
output_dir = Path("pixverse-v7") / quote(video_id, safe="")

# 请求头
headers = {"Authorization": f"Bearer {api_key}"}


def download(link):
    parts = urlsplit(link)
    if parts.scheme not in ("https", "http") or not parts.hostname or parts.username:
        raise ValueError("成片地址无效")
    output = output_dir / "video.mp4"
    temp = output.with_suffix(".part")
    try:
        # 从成片地址直接下载，网关令牌仅用于查询。
        with requests.get(link, stream=True, timeout=(12, 180)) as response:
            response.raise_for_status()
            mime = response.headers.get("Content-Type", "").split(";")[0].lower()
            if response.status_code != 200 or mime in ("text/html", "application/json", "text/plain"):
                raise ValueError("下载响应无效，请检查成片地址")
            with temp.open("wb") as file:
                for chunk in response.iter_content(128 * 1024):
                    file.write(chunk)
        with temp.open("rb") as file:
            if file.read(12)[4:8] != b"ftyp" or temp.stat().st_size < 128:
                raise ValueError("MP4 文件校验失败")
        temp.replace(output)
        print("saved", output)
    finally:
        temp.unlink(missing_ok=True)


def main():
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        try:
            response = requests.get(url + quote(video_id, safe=""), headers=headers, timeout=(12, 60))
        except requests.RequestException:
            time.sleep(poll_interval)
            continue

        print("status:", response.status_code)
        if response.status_code in (429, 500, 502, 503, 504):
            print("查询暂时失败，稍后重试同一任务", video_id)
            time.sleep(2 * poll_interval if response.status_code == 429 else poll_interval)
            continue
        try:
            data = response.json()
        except ValueError as exc:
            response.raise_for_status()
            raise RuntimeError("查询响应应为 JSON，请检查接口地址") from exc

        code = data.get("ErrCode")
        if not response.ok or code != 0:
            detail = data.get("Error") or data.get("error") or {}
            if not isinstance(detail, dict):
                detail = {}
            code = code if code is not None else detail.get("code", response.status_code)
            message = detail.get("Message") or detail.get("message") or data.get("ErrMsg") or data.get("message")
            reason = message or response.reason or "查询失败"
            print(json.dumps(data, ensure_ascii=False, indent=2))
            if code == 712008:
                time.sleep(2 * poll_interval)
                continue
            raise RuntimeError(f"任务 {video_id}，HTTP {response.status_code}，错误码 {code}，{reason}")

        result = data.get("Resp") or {}
        if result.get("id") != video_id:
            raise ValueError("返回的任务 ID 与查询 ID 不一致")

        status = result.get("status")
        print("Resp.status =", status)
        if status in (3, 4, 5, 9, 10):
            time.sleep(poll_interval)
            continue

        output_dir.mkdir(parents=True, exist_ok=True)
        raw = json.dumps(data, ensure_ascii=False, indent=2)
        (output_dir / "result.json").write_text(raw, encoding="utf-8")
        print(raw)
        if status in (0, 7, 8):
            # 保留原始响应。仅在上游缺少失败详情时，用状态含义提示调用者。
            error = data.get("Error") or {}
            moderation = (error.get("Param") or {}).get("Moderation") or {}
            reason = error.get("Message") or moderation.get("LabelName") or data.get("ErrMsg")
            if not reason or reason.strip().lower() == "success":
                fallback = {0: "视频已删除", 7: "视频已禁用或审核未通过", 8: "视频生成失败"}
                reason = error.get("Type") or fallback[status]
            raise RuntimeError(f"任务 {video_id}，状态 {status}，{reason}")
        if status != 1:
            raise RuntimeError(f"任务 {video_id} 的状态未知，收到 {status}，请检查 result.json")
        if not result.get("url"):
            raise RuntimeError(f"任务 {video_id} 返回成功，但缺少成片地址 Resp.url")
        download(result["url"])
        return

    raise TimeoutError(f"等待超时，稍后用同一个 ID 继续查询 {video_id}")


if __name__ == "__main__":
    main()
```

## 查询返回示例

下方与提交示例来自同一次任务。`Resp.id` 对应提交时的 `Resp.video_id`。本次成片为 1280 × 720 像素、10 秒有声视频。

```json
{
  "ErrCode": 0,
  "ErrMsg": "Success",
  "Resp": {
    "aspect_ratio": "auto",
    "create_time": "2026-12-16T09:43:49Z",
    "credits": 288,
    "customer_paths": {
      "ext_info": null,
      "fusion_img_ids": [
        10001,
        10002
      ],
      "fusion_media_video_ids": [
        20002,
        20001
      ],
      "fusion_name_list": [
        "boat",
        "coast"
      ],
      "fusion_type_list": [
        "",
        ""
      ],
      "fusion_video_name_list": [
        "east",
        "west"
      ],
      "original_prompt": "第一镜头，@boat 的橙色帆船沿着 @east 的轨迹从左向右划过晨光中的海面，伴随 @tune 的铃音。第二镜头，切到 @coast 的落日灯塔，小船按照 @west 的方向缓缓返航，响起 @echo 的旋律。保留平面插画的色彩与线条。"
    },
    "duration": 10,
    "has_audio": true,
    "id": "task_N7myxxxxxxxxxxxxxxxxxxxxxxxxHa5p",
    "modify_time": "2026-12-16T09:45:30Z",
    "negative_prompt": "",
    "outputHeight": 720,
    "outputWidth": 1280,
    "prompt": "第一镜头，@image1 的橙色帆船沿着 @video1 的轨迹从左向右划过晨光中的海面，伴随 @audio1 的铃音。第二镜头，切到 @image2 的落日灯塔，小船按照 @video2 的方向缓缓返航，响起 @audio2 的旋律。保留平面插画的色彩与线条。",
    "quality": "720p",
    "resolution_ratio": 0,
    "seed": 398,
    "size": 10,
    "status": 1,
    "style": "",
    "url": "https://example.com/pixverse/v7-21.mp4"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI PixVerse V7 全能参考生视频</small>
</p>
