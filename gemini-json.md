# Gemini 结构化 JSON 输出

给 `gemini-4-neon` 两道菜的名称和食材，用 `responseMimeType` 指定 JSON 输出，再用 `responseSchema` 约束数组中每个对象的必填字段。

## 请求地址

```text
POST https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent
```

## 运行准备

安装依赖 `python -m pip install -U requests`。将示例中 `API_KEY` 的 `sk-...` 整段替换为自己的 [DMXAPI 密钥](/gemini-3#安装依赖并设置密钥)。

## Python 请求示例

这里要解析两层 JSON。`response.json()` 读取接口响应，拼接 `parts` 中的正文后，再用 `json.loads(answer)` 得到 Python 列表。

```python
import json
import requests

API_KEY = "sk-..."  # 替换为你的完整 DMXAPI 密钥

schema = {
    "type": "ARRAY",
    "items": {
        "type": "OBJECT",
        "properties": {
            "recipeName": {"type": "STRING"},
            "ingredients": {"type": "ARRAY", "items": {"type": "STRING"}},
        },
        "required": ["recipeName", "ingredients"],
    },
}
payload = {
    "contents": [{
        "role": "user",
        "parts": [{"text": "按原顺序提取两道菜的菜名和食材，不补充内容。番茄炒蛋用番茄、鸡蛋。拍黄瓜用黄瓜、蒜。"}],
    }],
    "generationConfig": {
        "responseMimeType": "application/json",
        "responseSchema": schema,
    },
}
response = requests.post(
    "https://www.dmxapi.cn/v1beta/models/gemini-4-neon:generateContent",
    headers={"x-goog-api-key": API_KEY},
    json=payload,
    timeout=(10, 120),
)
response.raise_for_status()
data = response.json()
if data.get("usageMetadata", {}).get("totalTokenCount") == 0:
    raise RuntimeError("Token 用量为零，请核对服务状态和返回内容")
if not data.get("candidates"):
    raise RuntimeError(f"没有候选回答，反馈为 {data.get('promptFeedback')}")
candidate = data["candidates"][0]
if candidate.get("finishReason") != "STOP":
    raise RuntimeError(f"回答未正常结束，原因是 {candidate.get('finishReason')}")
parts = candidate.get("content", {}).get("parts", [])
answer = "".join(part.get("text", "") for part in parts if not part.get("thought"))
if not answer.strip():
    raise RuntimeError("没有返回正文")
recipes = json.loads(answer)
print(json.dumps(recipes, ensure_ascii=False, indent=2))
```

## 实测输出

下方是程序解析并格式化后的菜谱数组，保留了输入顺序。

```json
[
  {
    "recipeName": "番茄炒蛋",
    "ingredients": [
      "番茄",
      "鸡蛋"
    ]
  },
  {
    "recipeName": "拍黄瓜",
    "ingredients": [
      "黄瓜",
      "蒜"
    ]
  }
]
```

## 如何使用结果

`recipes[0]["recipeName"]` 取出第一道菜名，`recipes[0]["ingredients"]` 取出它的食材列表。`required` 约束字段是否存在，应用仍需核对条目数量和内容。若项目使用 Pydantic，可参考[发票字段提取](/gemini-3#用-pydantic-提取发票字段)。

<p align="center">
  <small>© 2026 DMXAPI Gemini 结构化 JSON 输出</small>
</p>
