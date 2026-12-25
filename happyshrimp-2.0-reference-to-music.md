# happyshrimp-2.0 参考生音乐 API 使用文档

用 1～3 条已获授权的音频提供节奏、配器或演唱风格，在 `input.prompt` 中描述希望创作的新作品。本例通过公网 MP3 链接取前 15 秒作为参考，要求长笛和指弹吉他演奏新旋律。提交后异步查询，可下载 MP3 和 WAV。

## 接口地址

| 接口 | 请求方式 | URL |
| --- | --- | --- |
| <span style="white-space: nowrap">提交</span> | POST | <code style="overflow-wrap: anywhere">https://www.dmxapi.cn/api/v1/services/aigc/music-generation/music-synthesis</code> |
| <span style="white-space: nowrap">查询</span> | GET | <code style="overflow-wrap: anywhere">https://www.dmxapi.cn/api/v1/tasks/{task_id}</code> |

:::warning 请妥善保管 API Key
将两段代码中的 `api_key` 占位符替换为自己的 DMXAPI 密钥。请勿公开密钥或含临时下载链接的 `result.json`。
:::

:::warning 异步任务，请妥善保存任务 ID
提交成功后请保存 `output.task_id`。丢失后无法用 `request_id` 找回任务。查询超时可以继续使用原任务号，重新提交会创建新的计费任务。
:::

## 模型名称

- `happyshrimp-2.0`

## 参考生音乐示例代码

本例把 `start_ms` 设为 `0`，把 `end_ms` 设为 `15000`，请选用至少 15 秒的音频。这两个值截取输入素材，成品的期望时长在 `prompt` 中指定。要用整段音频，请同时删除两个字段。若目标是修改原曲的乐器或编曲，请看[音乐编辑](/happyshrimp-2.0-music-edit)。

每条参考音频应为 MP3 或 WAV，大小 320 KB～25 MB，采样率 16～48 kHz，时长 10～600 秒。请使用您有权用于生成的素材。无需事先上传音频，选择一种方式填写 `audio_source` 即可。

| 音频来源 | 填写方法 |
| --- | --- |
| 公网链接 | 填写服务端可直接下载的 HTTP(S) 地址，保留查询参数。请确保任务运行时链接仍然有效。 |
| 本地文件 | 填写路径。脚本检查文件大小和文件头，然后将文件转成完整的 Base64 Data URI，前缀为 `data:audio/mpeg;base64,` 或 `data:audio/wav;base64,`。 |

如需多条素材，请在 `ref_audios` 中为每条素材分别填写 `url` 和可选配置。在提示词中按数组顺序称作“音频1”“音频2”“音频3”。

先运行 `python -m pip install requests` 安装依赖。请将 `audio_source` 替换为自己的公网音频链接。运行下面的脚本，终端会打印任务号，提交结果保存在 `happyshrimp/<任务号>/submit.json`。

```python
import base64
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

import requests

# ===============================================================
# API 配置
# ===============================================================
url = "https://www.dmxapi.cn/api/v1/services/aigc/music-generation/music-synthesis"
api_key = "sk-*****************************************"

# ===============================================================
# 请求头
# ===============================================================
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 参考音频来源，二选一
# ===============================================================
# 方式一，填写可直接访问的公网 HTTP(S) 地址，保留签名与查询参数。
audio_source = "https://example.com/your-audio.mp3"
# 方式二，注释上一行，填写本地文件路径。脚本会构造完整的 Base64 Data URI。
# audio_source = r"C:\Music\demo.wav"

# ===============================================================
# 请求参数
# ===============================================================
payload = {
    # 【model】(字符串，必填) 固定为 happyshrimp-2.0。
    "model": "happyshrimp-2.0",
    # 【input】(对象，必填) 本次音乐创作的输入。
    "input": {
        # 【prompt】(字符串，必填) 支持任意语言，超过 5000 个字符时截断。
        # 可描述曲风、乐器、唱法、结构、段落起点和期望时长（10～600 秒），实际时间可能有偏差。
        "prompt": "参考音频1的律动和配器，新写一段约 25 秒的原创纯音乐。换用全新旋律，加入长笛与指弹吉他的问答，无人声。",
        # 【title】(字符串，可选) 歌名，最长 50 个字符。省略时由模型生成。
        "title": "岸边的风",
        # 【lyrics】(字符串，可选) 最长 5000 个字符，可使用段落标签，传入后保留歌词原文。
        # 本例生成纯音乐，省略此字段。若想填词演唱，需同时修改 prompt 中的无人声要求。
        # "lyrics": "[Verse]\n街灯眨眼，晚风写信",
        # 【ref_audios】(对象数组，可选) 参考创作和编辑时填 1～3 条，按顺序称为音频1、音频2、音频3。
        # 每条限 MP3 或 WAV，320 KB～25 MB，16～48 kHz，10～600 秒。文生音乐省略整个数组。
        "ref_audios": [
            {
                # 【url】(字符串，必填) 公网 HTTP(S) 地址或完整 Base64 Data URI。下方函数会将本地文件转为 Data URI。
                "url": audio_source,
                # 【tags】(字符串数组，可选) 标注素材类型，如人声、完整歌曲、歌曲小样、乐器分轨。
                # 每条音频最多 3 个标签，每个最多 10 个字符。
                "tags": ["歌曲小样"],
                # 【start_ms】(整数，可选) 片段起点，单位毫秒，最小为 0。必须和 end_ms 成对设置或一起省略。
                "start_ms": 0,
                # 【end_ms】(整数，可选) 片段终点，毫秒。须大于 start_ms，不超过原曲时长及 600000 毫秒。
                "end_ms": 15000,
            },
        ],
    },
    # 【parameters】(对象，可选) 输出设置，可省略整个对象。
    "parameters": {
        # 【enable_aigc_watermark】(布尔值，可选) 默认 True，片尾会播放“当前内容由AI生成”。False 关闭这段语音。
        "enable_aigc_watermark": False,
    },
}


_MEDIA_RULES = {".mp3": "audio/mpeg", ".wav": "audio/wav"}


def _resolve_media(source):
    value = str(source).strip()
    if value.startswith(("https://", "http://")):
        parsed = urlsplit(value)
        if not parsed.hostname or parsed.hostname == "example.com" or parsed.username or parsed.password:
            raise ValueError("请在顶部填写可直接读取的公网音频链接")
        return value
    if value.startswith("data:"):
        header, sep, encoded = value.partition(",")
        if not sep or header not in {f"data:{mime};base64" for mime in _MEDIA_RULES.values()}:
            raise ValueError("仅接受完整的 MP3 或 WAV Data URI")
        data = base64.b64decode(encoded, validate=True)
        mime = header.split(";")[0][5:]
    else:
        path = Path(value).expanduser()
        mime = _MEDIA_RULES.get(path.suffix.lower())
        if not mime or not path.is_file():
            raise ValueError("请填写存在的 MP3 或 WAV 文件路径")
        if not 320 * 1024 <= path.stat().st_size <= 25 * 1024 * 1024:
            raise ValueError("本地音频应为 320 KB～25 MB")
        data = path.read_bytes()
    if not 320 * 1024 <= len(data) <= 25 * 1024 * 1024:
        raise ValueError("参考音频应为 320 KB～25 MB")
    if mime == "audio/wav":
        valid = data[:4] == b"RIFF" and data[8:12] == b"WAVE"
    else:
        valid = data[:3] == b"ID3" or (data[0] == 255 and data[1] & 224 == 224)
    if not valid:
        raise ValueError("文件头与音频类型不一致")
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请填写 DMXAPI 密钥")
    for item in payload["input"]["ref_audios"]:
        item["url"] = _resolve_media(item["url"])
    # 每次提交都会创建新任务。若网络中断，先查任务记录再决定是否重新提交。
    response = requests.post(url, headers=headers, json=payload, timeout=(10, 180), allow_redirects=False)
    print("status:", response.status_code)
    response.raise_for_status()
    result = response.json()
    task_id = result.get("output", {}).get("task_id", "")
    if not isinstance(task_id, str) or not re.fullmatch(r"task_[A-Za-z0-9_-]+", task_id):
        raise RuntimeError(f"未获得有效任务号，请核对提交记录。request_id={result.get('request_id')}")
    print("task_id:", task_id)
    directory = Path("happyshrimp") / task_id
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / "submit.json"
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("saved", path.resolve())


if __name__ == "__main__":
    main()
```

## 提交返回示例

`PENDING` 表示任务正在排队。下一步请使用您实际收到的 `output.task_id`。

```json
{
  "output": {
    "task_id": "task_OEd2u0NaDAguOMc5x2LlEyDeGGg5GnrG",
    "task_status": "PENDING"
  },
  "request_id": "315970d7-9e8c-97e8-a834-a0dffa6c4c9a"
}
```

## 获取生成音乐示例代码

将自己的任务号填入 `task_id`，使用提交时的密钥运行以下脚本。默认每 5 秒查询一次，最多等待 20 分钟。任务结束时，脚本保存 `result.json`，成功后按返回的链接下载 `music.mp3` 和 `music.wav`，文件都保存在当前目录下的 `happyshrimp/<任务号>/` 中。

| `output.task_status` | 处理方式 |
| --- | --- |
| `PENDING`、`RUNNING` | 排队或生成中，继续轮询。 |
| `SUCCEEDED` | 生成成功。请在 **24 小时内** 下载作品。 |
| `FAILED`、`CANCELED` | 生成失败或任务已取消。检查返回的 `output.code` 和 `output.message`。 |
| `UNKNOWN` | 任务不存在或已无法查询。先核对任务号和提交时使用的密钥。 |

```python
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

import requests

# ===============================================================
# API 配置
# ===============================================================
url = "https://www.dmxapi.cn/api/v1/tasks/"
api_key = "sk-*****************************************"

# ===============================================================
# 请求头
# ===============================================================
headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 请求参数
# ===============================================================
# 【task_id】(字符串，必填) 提交响应中的 output.task_id。用同一个密钥继续查询。
task_id = "请填写任务号"
# 【poll_interval】(整数，可选) 本地轮询间隔，默认 5 秒。
poll_interval = 5
# 【wait_timeout】(整数，可选) 脚本等待上限，默认 1200 秒。到期后可继续用原任务号查询。
wait_timeout = 1200


def download(link, ext, directory):
    parsed = urlsplit(link)
    if parsed.scheme not in ("https", "http") or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("下载链接无效")
    path = directory / f"music.{ext}"
    temp = directory / f"music.{ext}.part"
    for attempt in range(3):
        try:
            # 直接下载返回的签名链接。此请求不传 DMXAPI 密钥。
            with requests.get(link, stream=True, timeout=(10, 120)) as response:
                print("download", ext, "status:", response.status_code)
                response.raise_for_status()
                mime = response.headers.get("Content-Type", "").split(";")[0].strip().lower()
                if response.status_code != 200 or "json" in mime or "html" in mime or mime.startswith("text/"):
                    raise ValueError("下载响应未返回音频")
                with temp.open("wb") as file:
                    for chunk in response.iter_content(256 * 1024):
                        file.write(chunk)
            with temp.open("rb") as file:
                head = file.read(12)
            if ext == "wav":
                valid = head[:4] == b"RIFF" and head[8:12] == b"WAVE"
            else:
                valid = head[:3] == b"ID3" or (len(head) >= 2 and head[0] == 255 and head[1] & 224 == 224)
            if temp.stat().st_size <= 44 or not valid:
                raise ValueError(f"{ext} 文件为空或格式不符")
            temp.replace(path)
            print("saved", path.resolve())
            return
        except requests.RequestException:
            if attempt == 2:
                raise RuntimeError(f"下载 {ext} 失败，请检查网络和链接有效期") from None
            time.sleep(2 ** attempt)
        finally:
            temp.unlink(missing_ok=True)


def main():
    if not api_key.strip() or "*" in api_key:
        raise ValueError("请填写 DMXAPI 密钥")
    if not re.fullmatch(r"task_[A-Za-z0-9_-]+", task_id):
        raise ValueError("请填写提交响应中的 output.task_id")
    if poll_interval <= 0 or wait_timeout <= 0:
        raise ValueError("轮询间隔和等待上限必须大于 0")
    directory = Path("happyshrimp") / task_id
    directory.mkdir(parents=True, exist_ok=True)
    deadline = time.monotonic() + wait_timeout
    delay = 0
    while time.monotonic() < deadline:
        time.sleep(min(delay, max(0, deadline - time.monotonic())))
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        delay = poll_interval
        try:
            response = requests.get(
                url + task_id, headers=headers, timeout=(min(10, remaining), min(45, remaining)),
                allow_redirects=False,
            )
        except requests.RequestException:
            print("查询遇到网络波动，稍后重试")
            continue
        print("status:", response.status_code)
        if response.status_code in (429, 500, 502, 503, 504):
            retry = response.headers.get("Retry-After", "")
            if retry.isdecimal():
                delay = max(delay, int(retry))
            continue
        response.raise_for_status()
        result = response.json()
        output = result.get("output") or {}
        if output.get("task_id") != task_id:
            raise RuntimeError("查询返回的任务号缺失或不一致，请核对任务号")
        status = output.get("task_status")
        print("task_id:", task_id, "task_status:", status)
        if status in ("PENDING", "RUNNING"):
            continue
        if status not in ("SUCCEEDED", "FAILED", "CANCELED", "UNKNOWN"):
            raise RuntimeError(f"未识别的任务状态 {status}，请保留任务号复查")

        path = directory / "result.json"
        path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        print("saved", path.resolve())
        # 完整链接仅保存在本地，终端输出隐藏临时凭证。
        display = {**result, "output": output.copy()}
        for key in ("audio_url", "raw_audio_url"):
            if output.get(key):
                display["output"][key] = "请在 result.json 查看下载地址"
        print(json.dumps(display, ensure_ascii=False, indent=2))
        if status != "SUCCEEDED":
            reason = output.get("message") or output.get("code") or "请核对任务号和任务状态"
            raise RuntimeError(f"任务 {status}，{reason}")
        if not output.get("audio_url") and not output.get("raw_audio_url"):
            raise RuntimeError("成功响应中缺少音频地址，请保留任务号")
        for key, ext in (("audio_url", "mp3"), ("raw_audio_url", "wav")):
            if output.get(key):
                download(output[key], ext, directory)
        return
    raise TimeoutError(f"等待超时，请用原任务号 {task_id} 继续查询，无需再次提交")


if __name__ == "__main__":
    main()
```

## 查询返回示例

以下是同一任务的最终响应。下载地址和签名已替换为示例值，请使用您自己查询到的完整链接。

```json
{
  "output": {
    "audio_url": "https://example.com/happyshrimp/03/music.mp3?Signature=EXAMPLE_SIGNATURE",
    "end_time": "2026-12-25 20:04:21.724",
    "raw_audio_url": "https://example.com/happyshrimp/03/music.wav?Signature=EXAMPLE_SIGNATURE",
    "scheduled_time": "2026-12-25 20:04:02.050",
    "submit_time": "2026-12-25 20:04:01.909",
    "task_id": "task_OEd2u0NaDAguOMc5x2LlEyDeGGg5GnrG",
    "task_status": "SUCCEEDED",
    "title": "岸边的风"
  },
  "request_id": "25f7f620-eb4d-9493-ad7b-51a7182953d2",
  "usage": {
    "output_audio_duration": 25.03,
    "ref_audio_count": 1,
    "song_count": 1
  }
}
```

## 如何使用结果

本例选取 15 秒参考片段，生成《岸边的风》，时长 25.03 秒。`usage.ref_audio_count` 为 `1`，表示使用了 1 条参考音频。

`output.audio_url` 对应 MP3（默认 192 kbps），`output.raw_audio_url` 对应 WAV（16 位 PCM）。两种格式均为 44.1 kHz 双声道。下载时直接访问返回的链接，无需附加 DMXAPI 密钥。

### 计费说明

每次成功生成 1 首，`usage.song_count` 为 `1`。本例提供参考音频，按参考生音乐档计费。使用 1～3 条素材的单价相同。两种文件格式合计 1 首，`usage.output_audio_duration` 以秒为单位，仅供查看时长。

消费日志可能同时显示同一任务的“生成中”和“生成成功”记录。前者记录预扣，后者记录结算。请按任务号核对最终实收金额，避免将两行相加。

<p align="center">
  <small>© 2026 DMXAPI happyshrimp-2.0 参考生音乐</small>
</p>
