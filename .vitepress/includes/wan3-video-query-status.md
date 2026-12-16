查询 `wan3.0-get` 时，先读取 HTTP 状态和响应体中的 `error`，再判断任务状态。**查询超时后，用原任务 ID 继续查询。** 重复提交生成请求会创建新任务。

| 任务状态 | 出现位置与含义 | 客户端处理 |
| --- | --- | --- |
| `PENDING` | 提交时已排队 | 保存任务 ID，调用 `wan3.0-get` |
| `RUNNING` | 服务端正在生成视频 | 等待当前查询返回 |
| `SUCCEEDED` | 查询成功，HTTP 200 | 从 `output[0].content[0].text` 读取视频地址 |
| `FAILED` | 生成失败或审核未通过，HTTP 400 | 停止查询，查看 `error.message` |
| `CANCELED` | 任务已取消，HTTP 400 | 停止查询 |
| `UNKNOWN` | 任务不存在、已过期或状态未知，HTTP 400 | 停止查询，核对任务 ID 和提交时间 |

服务端遇到 `PENDING` 或 `RUNNING` 时每隔 30 秒查询一次，单次请求最多等待 10 分钟。客户端通常直接收到最终结果。**部分错误响应只有 `error` 对象**，此时可通过 `error.code` 和 `error.message` 判断原因。收到 `upstream_failed` 时停止轮询。

### 审核未通过

以下是查询时生成视频未通过审核的示例（HTTP 400）。`error.param` 指向查询时提交的 `input` 字段。具体被拒的是输入内容还是生成结果，见 `error.message`。

```json
{
  "status": "FAILED",
  "error": {
    "type": "dmxapi_error",
    "code": "upstream_failed",
    "message": "DataInspectionFailed: Green net check rejected video (output)",
    "param": "input"
  }
}
```

| `error.message` 中的关键词 | 含义与处理 |
| --- | --- |
| `DataInspectionFailed`，含 `text (input)` | 提示词未通过审核，请检查文本内容 |
| `image (input)` 或 `media (input)` | 输入素材未通过审核。若提示 `media[1]`，请检查素材列表的第 2 项 |
| `video (output)` | 生成的视频未通过审核，请检查提示词和素材后再决定是否重新生成 |
| `FaceDetectionSuspect` | 输入素材疑似包含真人面部，请检查图片是否符合要求 |
| `InternalError.DataInspection` | 审核服务发生异常，可稍后重试 |

### 提交时请求体过大

HTTP 413 表示整份请求超过大小限制。使用 Base64 上传多张图片时，各张图片编码后的数据都计入请求体。以下为示例响应。

```json
{
  "error": {
    "type": "dmxapi_error",
    "code": "dmxapi_invalid_request",
    "message": "请求体过大（HTTP 413）。请压缩参考图等素材或缩短提示词后重试。若使用 Base64 传图，建议改用可直接访问的 HTTPS 图片链接。",
    "param": "body"
  }
}
```

### 如何排查其他错误

`error.code` 是网关错误分类，`error.message` 会尽量保留上游业务码和具体原因。例如，下方提交请求收到 HTTP 502，消息中的 `上游 HTTP 400` 和 `InvalidParameter` 指出第 2 项素材的类型有误。应先修正该项，再重新提交。

```json
{
  "error": {
    "type": "dmxapi_error",
    "code": "dmxapi_upstream_error",
    "message": "上游 HTTP 400，InvalidParameter: media[1] must be a reference_image"
  }
}
```

| 错误信号 | 处理方法 |
| --- | --- |
| HTTP 400，`dmxapi_invalid_request` 或 `dmxapi_invalid_value` | 按 `error.param` 检查字段。查询时将任务 ID 字符串直接填入 `input` |
| 上游 400、415、422，`InvalidParameter` 或 `BadRequest.UnsupportedFileFormat` | 根据报错检查参数组合、素材类型、文件格式和编码 |
| `InvalidFile.DownloadFailed` 或 `GatewayTimeout.InputDownload` | 检查素材链接能否直接访问、签名是否过期、文件是否能完整下载 |
| 上游 401、403，`InvalidApiKey` 或 `AccessDenied` | 上游鉴权或模型权限异常，请联系平台支持。若 DMXAPI 直接返回 401，请先检查自己的 API Key |
| 上游 404、405 或 `ModelNotFound` | 核对接口路径、POST 方法、模型名和资源地址 |
| 上游 409 | 请求与当前资源状态冲突，请核对已有任务 |
| 429、`Throttling.RateQuota` 或 `Throttling.AllocationQuota` | 频率受限时降低并发、延长请求间隔。额度不足时先核对可用配额 |
| 408、500、502、503、504 或 `dmxapi_upstream_timeout` | 查询遇到临时错误时，稍后用原 ID 重试。提交超时时先核实是否已创建任务，避免重复生成 |

如果响应为纯文本或缺少具体原因，请记录请求时间、HTTP 状态码、任务 ID 和响应头中的 `X-Oneapi-Request-Id`（如有），便于排查。分享日志前请遮盖 API Key、Base64 素材和下载链接的签名参数。

::: details 使用 Python 自动重试查询并下载视频

此示例只查询已有任务。脚本遇到网络异常或临时服务错误时会等待后再查，最多等待 20 分钟。最终响应保存在任务目录下的 `result.json` 中，成功后下载 `video.mp4`。下载时直接使用返回的视频链接，API Key 仅用于查询。

```python
import json
import time
from pathlib import Path
from urllib.parse import quote, urlsplit

import requests

url = "https://www.dmxapi.cn/v1/responses"
api_key = "sk-*****************************************"
task_id = "YOUR_TASK_ID"  # 填写提交成功后保存的任务 ID
poll_interval = 30
wait_timeout = 1200
output_dir = Path("wan3-results") / ("task-" + quote(task_id, safe=""))
headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
payload = {"model": "wan3.0-get", "input": task_id}


def download(link):
    parts = urlsplit(link)
    if parts.scheme not in ("https", "http") or not parts.hostname or parts.username:
        raise ValueError("视频地址无效，请检查 result.json")

    target = output_dir / "video.mp4"
    temp = output_dir / "video.part"
    try:
        with requests.get(link, stream=True, timeout=(10, 180)) as response:
            mime = response.headers.get("Content-Type", "").split(";")[0].strip().lower()
            if response.status_code != 200 or mime in ("text/html", "application/json", "text/plain"):
                raise RuntimeError(f"下载失败，HTTP {response.status_code}，请检查视频地址")
            with temp.open("wb") as file:
                for chunk in response.iter_content(128 * 1024):
                    file.write(chunk)
        with temp.open("rb") as file:
            if file.read(12)[4:8] != b"ftyp":
                raise ValueError("下载文件缺少 MP4 文件头")
        temp.replace(target)
        print("视频已保存到", target)
    finally:
        temp.unlink(missing_ok=True)


def query(remaining):
    try:
        response = requests.post(url, headers=headers, json=payload, timeout=(10, min(630, remaining)))
    except requests.RequestException:
        print("网络异常，稍后继续查询任务", task_id)
        return None

    print("HTTP", response.status_code)
    try:
        result = response.json()
    except ValueError:
        result = {}
    status = result.get("status")
    error = result.get("error") or {}
    reason = error.get("message") or status or response.reason
    failed = status in ("FAILED", "CANCELED", "UNKNOWN") or error.get("code") == "upstream_failed"

    if not failed and response.status_code in (429, 500, 502, 503, 504):
        print("稍后重试查询", task_id, reason)
        return None
    if response.status_code == 200 and not error and status in ("PENDING", "RUNNING"):
        return None

    output_dir.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(result, indent=2, ensure_ascii=False)
    (output_dir / "result.json").write_text(raw, encoding="utf-8")
    print(raw)
    if failed or response.status_code != 200 or error:
        raise RuntimeError(f"任务 {task_id}，HTTP {response.status_code}，{reason}")
    if status != "SUCCEEDED":
        raise RuntimeError(f"任务 {task_id} 缺少成功状态，请检查 result.json")
    return result["output"][0]["content"][0]["text"]


def main():
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        link = query(max(1, deadline - time.monotonic()))
        if link is not None:
            download(link)
            return
        time.sleep(min(poll_interval, max(0, deadline - time.monotonic())))
    raise TimeoutError(f"等待超时，请保留任务 ID {task_id} 并稍后查询")


if __name__ == "__main__":
    main()
```

:::
