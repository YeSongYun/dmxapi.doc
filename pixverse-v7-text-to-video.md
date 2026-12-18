# PixVerse V7 文生视频 API 使用文档

用文字描述场景、主体动作和镜头运动，即可生成 3～60 秒的视频，最高支持 2K。需要多个镜头时，在 `prompt` 中按顺序写明各段画面和转场方式。

## 接口地址

| 操作 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/openapi/v2/video/text/generate` |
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

| 字段 | 类型 | 必填 | 用法 |
| --- | --- | --- | --- |
| `model` | string | 是 | 固定填 `v7` |
| `quality` | string | 是 | `480p`、`720p`、`1080p`、`2k` |
| `prompt` | string | 是 | 非空提示词，可同时描述环境音或配乐 |
| `duration` | integer | 是 | 输出时长，3～60 秒 |
| `aspect_ratio` | string | 是 | `16:9`、`9:16`、`4:3`、`3:4`、`1:1`、`2:3`、`3:2`、`21:9` |
| `seed` | integer | 否 | 非负整数，`0` 表示随机 |
| `generate_audio_switch` | boolean | 否 | `true` 开启声音，`false` 生成无声视频 |

文生视频按分辨率和输出时长计费。需要用已有音乐控制节奏时，请改用[全能参考生视频](/pixverse-v7-reference-to-video#audio-only)。

## 文生视频示例代码

下面的请求生成一段 3 秒的横屏视频，从海面远景切到船头近景，并开启音频。

```python
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/openapi/v2/video/text/generate"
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
    # 【prompt】(string，必填) 描述画面和动作，在这里写明镜头顺序与转场。
    "prompt": (
        "镜头一，清晨的海面反射金光，一艘橙帆小船穿过波纹。"
        "切到镜头二，镜头沿着船头滑行，水滴飞溅。"
        "海浪声和清脆的风铃声，画面明亮，电影质感，无文字。"
    ),
    # 【duration】(integer，必填) 输出时长，取 3～60 之间的整数秒。
    "duration": 3,
    # 【quality】(string，必填) 可选 480p、720p、1080p、2k。
    "quality": "480p",
    # 【aspect_ratio】(string，必填) 16:9、9:16、4:3、3:4、1:1、2:3、3:2、21:9。
    "aspect_ratio": "16:9",
    # 【seed】(integer，可选) 随机种子，0 表示随机。
    "seed": 317,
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
    "credits": 24,
    "video_id": "task_30Baxxxxxxxxxxxxxxxxxxxxxxxxlyow"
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

下方与提交示例来自同一次任务。`Resp.id` 对应提交时的 `Resp.video_id`。本次成片为 854 × 480 像素、3 秒有声视频。

```json
{
  "ErrCode": 0,
  "ErrMsg": "Success",
  "Resp": {
    "aspect_ratio": "16:9",
    "create_time": "2026-12-16T09:41:30Z",
    "credits": 24,
    "customer_paths": null,
    "duration": 3,
    "has_audio": true,
    "id": "task_30Baxxxxxxxxxxxxxxxxxxxxxxxxlyow",
    "modify_time": "2026-12-16T09:42:05Z",
    "negative_prompt": "",
    "outputHeight": 480,
    "outputWidth": 854,
    "prompt": "镜头一，清晨的海面反射金光，一艘橙帆小船穿过波纹。切到镜头二，镜头沿着船头滑行，水滴飞溅。海浪声和清脆的风铃声，画面明亮，电影质感，无文字。",
    "quality": "480p",
    "resolution_ratio": 0,
    "seed": 317,
    "size": 3,
    "status": 1,
    "style": "",
    "url": "https://example.com/pixverse/v7-11.mp4"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI PixVerse V7 文生视频</small>
</p>
