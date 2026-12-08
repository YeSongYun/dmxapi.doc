# hy-3d-3.6 文生 3D API 使用文档

本文介绍如何通过 DMXAPI 代理调用腾讯混元生 3D `hy-3d-3.6`，将中文文本提示词异步生成为高精度 3D 模型。调用分为两步：先调用 `/v1/api/3d/submit` 提交任务并获取任务 ID，再使用 `/v1/api/3d/query` 轮询任务终态，直接从返回的 `data[].url` 与 `preview_image_url` 下载模型文件与预览图（默认返回 `obj` 压缩包与 `glb` 格式及预览图，支持 `stl`/`usdz`/`fbx`、最高 200 万面及 2K/4K/8K PBR 纹理）。

## 接口地址

| 接口 | 请求方式 | URL |
|---|---|---|
| 提交任务 | POST | `https://www.dmxapi.cn/v1/api/3d/submit` |
| 查询任务 | POST | `https://www.dmxapi.cn/v1/api/3d/query` |

:::warning
请妥善保管您的 DMXAPI API Key！严禁向他人泄露、在公开代码中使用真实密钥或将其提交到公开仓库。文档中的密钥已替换为占位符，调用前请更换为您自己的密钥。
:::

:::warning 异步任务，请妥善保存任务 ID
本模型为**异步任务**接口：提交接口只返回任务 ID（响应中的 `id` 字段），不会直接返回 3D 模型。请在提交成功后立即妥善保存该任务 ID，用于后续查询结果与下载产物。任务 ID 及生成的模型下载链接有效期均为 24 小时，请及时查询并下载保存产物。
:::

## 模型名称

- `hy-3d-3.6`

## 文生 3D 示例代码

```python
import json
import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# DMXAPI 3D 任务提交端点地址
url = "https://www.dmxapi.cn/v1/api/3d/submit"

# DMXAPI 密钥，请替换为您自己的密钥
api_key = "sk-*****************************************"

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 配置请求参数
# ===============================================================

payload = {
    # 【model】(string, 必填) 模型名称
    # 当前接口固定填写 hy-3d-3.6。
    "model": "hy-3d-3.6",

    # 【prompt】(string, 必填) 文生 3D 中文正向提示词
    # 最多支持 1024 个 UTF-8 字符；与 image_url、image_base64 互斥，三选一必填。
    "prompt": "一只坐在木桌上的可爱橘猫",

    # 【generate_type】(string, 可选) 生成任务类型
    # 默认值: "Normal"；可选值: "Normal"（生成带纹理的几何模型）/ "Geometry"（仅生成白模）。
    # 区分大小写；设为 "Geometry" 时，纹理类参数（enable_pbr、seam_less、tex_res、tex_fmt、bake_lighting）不生效。
    "generate_type": "Normal",

    # 【style】(string, 可选) 3D 模型纹理风格
    # 默认值: ""（不带风格）；仅文本输入支持，Normal 与 Geometry 模式均可用。
    # 可选值: "qinghuaci"（青花瓷）/ "china_style"（国风）/ "sculpture"（雕塑）/ "cartoon"（卡通）/ "cyberpunk"（赛博朋克）。
    # "style": "cartoon",

    # 【face_count】(integer, 可选) 生成几何模型的目标面数建议值
    # 默认值: 2000000；取值范围: [1000, 2000000]。
    # "face_count": 500000,

    # 【face_strict_mode】(boolean, 可选) 是否按照目标面数强制生成
    # false 时模型会根据几何误差自动调整面数（官方文档未明确说明默认值）。
    # "face_strict_mode": False,

    # 【enable_pbr】(boolean, 可选) 是否生成 PBR 物理渲染纹理结果
    # 默认值: false；仅 generate_type="Normal" 时生效。
    # "enable_pbr": False,

    # 【seam_less】(boolean, 可选) 生成纹理贴图偏好
    # 默认值: false；true 表示优先减少接缝，false 表示优先保留细节；仅 generate_type="Normal" 时生效。
    # "seam_less": False,

    # 【tex_res】(string, 可选) 生成纹理贴图分辨率
    # 默认值: "4k"；可选值: "2k" / "4k" / "8k"；仅 generate_type="Normal" 时生效。
    "tex_res": "4k",

    # 【tex_fmt】(string, 可选) 生成纹理贴图格式
    # 默认值: "jpeg"；可选值: "png" / "jpeg" / "jpg" / "webp"；仅 generate_type="Normal" 时生效。
    # "tex_fmt": "jpeg",

    # 【bake_lighting】(boolean, 可选) 是否将光照效果烘焙到贴图
    # 默认值: false；开启后保留光影效果，关闭时生成固有色贴图；仅 generate_type="Normal" 时生效。
    # "bake_lighting": False,

    # 【result_format】(string, 可选) 指定单一输出模型格式
    # 不传时默认返回 obj 与 glb（generate_type="Geometry" 时默认返回 glb）；可选值: "stl" / "usdz" / "fbx"。
    # "result_format": "stl",
}


# ===============================================================
# 步骤4: 发送请求并输出结果
# ===============================================================

def main():
    # 提交超时或断线时，任务可能已经创建并扣费；请勿直接重复提交。
    response = requests.post(url, headers=headers, json=payload, timeout=120)
    print("status:", response.status_code)
    if not response.ok:
        print(response.text)
        response.raise_for_status()
    result = response.json()
    print(json.dumps(result, indent=2, ensure_ascii=False))
    task_id = result.get("id")
    if task_id:
        print("task_id:", task_id)


if __name__ == "__main__":
    main()
```

## 提交返回示例

```json
{
  "created_at": 1796632721,
  "id": "task_YmqLpBiXAO10UQquIBMqoqLDqDSIYjdE",
  "object": "3d_job",
  "request_id": "0acc71a7-ba43-46f2-a389-dec3f87d4633",
  "status": "queued"
}
```

## 获取生成 3D 模型示例代码

```python
import json
from pathlib import Path
import time
from urllib.parse import urlparse
import requests

# ===============================================================
# 步骤1: 配置 API 连接信息
# ===============================================================

# DMXAPI 3D 任务查询端点地址
query_url = "https://www.dmxapi.cn/v1/api/3d/query"

# DMXAPI 密钥，请替换为您自己的密钥
api_key = "sk-*****************************************"

# 产物保存目录（文件保存在 输出/<task_id>/ 下）
output_dir = Path("输出")

# 轮询间隔与最长等待超时时间（单位: 秒）
poll_interval = 5
wait_timeout = 900

# ===============================================================
# 步骤2: 配置请求头
# ===============================================================

headers = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {api_key}",
}

# ===============================================================
# 步骤3: 配置查询参数
# ===============================================================

payload = {
    # 【model】(string, 可选) 模型名称
    # 当前接口填写 hy-3d-3.6。
    "model": "hy-3d-3.6",

    # 【id】(string, 必填) 上方提交返回的任务 ID
    "id": "task_YmqLpBiXAO10UQquIBMqoqLDqDSIYjdE",
}

_EXT_BY_MIME = {
    "model/gltf-binary": ".glb",
    "model/obj": ".obj",
    "model/stl": ".stl",
    "model/vnd.usdz+zip": ".usdz",
    "application/zip": ".zip",
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
}


def _poll_until_terminal():
    deadline = time.monotonic() + wait_timeout
    while time.monotonic() < deadline:
        try:
            response = requests.post(query_url, headers=headers, json=payload, timeout=60)
        except requests.RequestException:
            # 网络抖动时稍后重试，不中断轮询
            time.sleep(poll_interval)
            continue
        if response.status_code in (429, 500, 502, 503, 504):
            time.sleep(poll_interval)
            continue
        if not response.ok:
            print("status:", response.status_code)
            print(response.text)
            response.raise_for_status()
        result = response.json()
        status = result.get("status")
        if status in ("completed", "failed"):
            return response.status_code, result
        print("status:", status)
        time.sleep(poll_interval)
    raise TimeoutError(f"等待超时，可用原任务 ID {payload['id']} 再次查询。")


def _infer_ext(file_url, http_mime, fallback_type=""):
    url_ext = Path(urlparse(file_url).path).suffix.lower()
    if 2 <= len(url_ext) <= 9 and url_ext[1:].isalnum():
        return url_ext
    mime_ext = _EXT_BY_MIME.get(http_mime)
    if mime_ext:
        return mime_ext
    clean_type = str(fallback_type or "").strip().lower()
    if 1 <= len(clean_type) <= 8 and clean_type.isalnum():
        return f".{clean_type}"
    return ".bin"


def _download_file(name, file_url, task_dir, fallback_type=""):
    # 上游返回的预签名下载链接直接 GET，不要附带 DMXAPI 的 Authorization 头
    file_resp = requests.get(file_url, timeout=180)
    if file_resp.status_code != 200:
        raise RuntimeError(f"下载 {name} 失败，HTTP {file_resp.status_code}")

    http_mime = (file_resp.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
    if (
        http_mime.startswith(("text/html", "application/xml", "text/xml"))
        or http_mime == "application/json"
        or not file_resp.content
    ):
        raise ValueError(f"{name} 响应异常（Content-Type={http_mime}），未保存为文件。")

    ext = _infer_ext(file_url, http_mime, fallback_type)
    out_path = task_dir / f"{name}{ext}"
    out_path.write_bytes(file_resp.content)
    print("saved:", out_path, "bytes:", len(file_resp.content), "mime:", http_mime)


def _download_outputs(task_dir, result):
    items = result.get("data") or []
    if not items:
        raise RuntimeError("任务已完成，但 data 列表为空。")

    saved_previews = set()
    for idx, entry in enumerate(items, start=1):
        if not isinstance(entry, dict):
            continue
        model_url = (entry.get("url") or "").strip()
        if model_url:
            _download_file(f"model-{idx}", model_url, task_dir, entry.get("type") or "")
        preview_url = (entry.get("preview_image_url") or "").strip()
        if preview_url and preview_url not in saved_previews:
            saved_previews.add(preview_url)
            _download_file(f"preview-{len(saved_previews)}", preview_url, task_dir)


# ===============================================================
# 步骤4: 发送查询请求并下载产物
# ===============================================================

def main():
    task_id = payload["id"].strip()
    if not task_id:
        raise ValueError("payload['id'] 不能为空")

    status_code, result = _poll_until_terminal()
    print("status:", status_code)
    formatted = json.dumps(result, indent=2, ensure_ascii=False)
    print(formatted)

    task_dir = output_dir / task_id
    task_dir.mkdir(parents=True, exist_ok=True)
    (task_dir / "result.json").write_text(formatted, encoding="utf-8")

    if result.get("status") == "failed":
        err = result.get("error") or {}
        raise RuntimeError(err.get("message") or "任务执行失败，详情见 result.json。")

    _download_outputs(task_dir, result)


if __name__ == "__main__":
    main()
```

## 查询返回示例

```json
{
  "completed_at": 1796633074,
  "created_at": 1796633074,
  "data": [
    {
      "preview_image_url": "https://hunyuan-prod-1258344699.cos.ap-guangzhou.tencentcos.cn/3d/output/1300000000/preview_0acc71a7-ba43-46f2-a389-dec3f87d4633_0.png?q-sign-algorithm=sha1&q-ak=YOUR_ACCESS_KEY_ID&q-sign-time=1796633074%3B1796719474&q-key-time=1796633074%3B1796719474&q-header-list=host&q-url-param-list=&q-signature=EXAMPLE_SIGNATURE",
      "type": "obj",
      "url": "https://hunyuan-prod-1258344699.cos.ap-guangzhou.tencentcos.cn/3d/output/1300000000/0acc71a7-ba43-46f2-a389-dec3f87d4633_0.zip?q-sign-algorithm=sha1&q-ak=YOUR_ACCESS_KEY_ID&q-sign-time=1796633074%3B1796719474&q-key-time=1796633074%3B1796719474&q-header-list=host&q-url-param-list=&q-signature=EXAMPLE_SIGNATURE"
    },
    {
      "preview_image_url": "https://hunyuan-prod-1258344699.cos.ap-guangzhou.tencentcos.cn/3d/output/1300000000/preview_0acc71a7-ba43-46f2-a389-dec3f87d4633_0.png?q-sign-algorithm=sha1&q-ak=YOUR_ACCESS_KEY_ID&q-sign-time=1796633074%3B1796719474&q-key-time=1796633074%3B1796719474&q-header-list=host&q-url-param-list=&q-signature=EXAMPLE_SIGNATURE",
      "type": "glb",
      "url": "https://hunyuan-prod-1258344699.cos.ap-guangzhou.tencentcos.cn/3d/output/1300000000/0acc71a7-ba43-46f2-a389-dec3f87d4633_0.glb?q-sign-algorithm=sha1&q-ak=YOUR_ACCESS_KEY_ID&q-sign-time=1796633074%3B1796719474&q-key-time=1796633074%3B1796719474&q-header-list=host&q-url-param-list=&q-signature=EXAMPLE_SIGNATURE"
    }
  ],
  "object": "3d_job",
  "request_id": "e5b14c89-cabd-490d-9daf-20fe6acb87da",
  "status": "completed"
}
```

<p align="center">
  <small>© 2026 DMXAPI hy-3d-3.6 文生 3D</small>
</p>
