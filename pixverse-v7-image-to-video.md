# PixVerse V7 图生视频 API 使用文档

用一张图片生成 3～60 秒的视频。画幅由原图决定，可以省略提示词，也可以通过 `prompt` 指定主体动作和镜头变化。

::: warning 先上传原图
按 [V7 图片上传](/pixverse-v7-image-upload) 获取 `Resp.img_id`。把这个正整数直接填入 `img_id`。需要组合多张图片、视频或音频时，请用[全能参考生视频](/pixverse-v7-reference-to-video)。
:::

## 接口地址

| 操作 | 请求方式 | URL |
| --- | --- | --- |
| 提交任务 | POST | `https://www.dmxapi.cn/openapi/v2/video/img/generate` |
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
| `img_id` | integer | 是 | 单张图片的上传 ID。原图最大 20 MB，宽和高均不得超过 10,000 像素，最长边不得超过最短边的 4 倍（4:1） |
| `prompt` | string | 否 | 省略时模型根据图片内容安排运动 |
| `duration` | integer | 是 | 输出时长，3～60 秒 |
| `seed` | integer | 否 | 非负整数，`0` 表示随机 |
| `generate_audio_switch` | boolean | 否 | `true` 开启声音，`false` 生成无声视频 |

请按目标画幅准备原图，提交时省略 `aspect_ratio`。图生视频按分辨率和输出时长计费。

## 图生视频示例代码

把 `10003` 换成自己的图片 ID。下面的示例让灯塔的光束旋转，保留原图构图。若想由模型自动安排运动，删除 `prompt` 字段即可。

```python
import json

import requests

# API 配置
url = "https://www.dmxapi.cn/openapi/v2/video/img/generate"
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
    # 【img_id】(integer，必填) 填写本人上传图片返回的 Resp.img_id，限一张。
    "img_id": 10003,
    # 【prompt】(string，可选) 描述希望发生的动作或镜头变化。省略时由图片引导生成。
    "prompt": (
        "固定构图，白色灯塔的灯光缓缓旋转，远处海鸟飞过，落日和浪花的倒影随风摇晃，延续原图插画风格。"
    ),
    # 【quality】(string，必填) 可选 480p、720p、1080p、2k。
    "quality": "1080p",
    # 【duration】(integer，必填) 输出时长，取 3～60 之间的整数秒。
    "duration": 3,
    # 【seed】(integer，可选) 随机种子，0 表示随机。
    "seed": 137,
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
    "credits": 96,
    "video_id": "task_k6jExxxxxxxxxxxxxxxxxxxxxxxxAw2O"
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

下方与提交示例来自同一次任务。`Resp.id` 对应提交时的 `Resp.video_id`。本次成片为 1920 × 1080 像素、3 秒有声视频。

```json
{
  "ErrCode": 0,
  "ErrMsg": "Success",
  "Resp": {
    "aspect_ratio": "auto",
    "create_time": "2026-12-16T09:43:50Z",
    "credits": 96,
    "customer_paths": null,
    "duration": 3,
    "has_audio": true,
    "id": "task_k6jExxxxxxxxxxxxxxxxxxxxxxxxAw2O",
    "modify_time": "2026-12-16T09:45:01Z",
    "negative_prompt": "",
    "outputHeight": 1080,
    "outputWidth": 1920,
    "prompt": "固定构图，白色灯塔的灯光缓缓旋转，远处海鸟飞过，落日和浪花的倒影随风摇晃，延续原图插画风格。",
    "quality": "1080p",
    "resolution_ratio": 0,
    "seed": 137,
    "size": 3,
    "status": 1,
    "style": "",
    "url": "https://example.com/pixverse/v7-16.mp4"
  }
}
```

<p align="center">
  <small>© 2026 DMXAPI PixVerse V7 图生视频</small>
</p>
