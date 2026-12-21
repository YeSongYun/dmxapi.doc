# OpenAI Responses API 请求格式介绍

## 🔗 请求地址

```text
https://www.dmxapi.cn/v1/responses
```

本专题的完整 Python 请求示例都在代码开头设置 `API_KEY`。复制一段完整示例，将 `sk-...` 整段替换为自己的 DMXAPI 密钥，保留引号。SDK 通过 `api_key=API_KEY` 接收密钥，直接发送 HTTP 请求时使用 `Authorization: Bearer <密钥>`。请勿将填好密钥的脚本上传到代码仓库。

初次使用时，可以从[非流式文本对话](/OpenAI_request_Text)或[流式文本对话](/res-chat-stream)开始。选择一种写法，按对应代码开头的注释在终端安装依赖即可。

:::tip 缓存命中必要点
在[四轮退货咨询示例](/gpt-5.6-sol-automatic-prompt-caching#缓存命中必要点)中，**每轮都必须在请求体顶层传入相同的 `prompt_cache_key`**，示例值为 `"dmxapi_0001"`。

四轮使用同一模型。从第二轮开始，每次都保留上一轮的全部输入，依次追加上一轮的完整 `output` 和新问题。服务端会自动创建并读取符合条件的提示词缓存。关于标识的填写位置及何时更换，请参阅 [prompt_cache_key 参数说明](/gpt-5.6-sol-automatic-prompt-caching#prompt-cache-key-参数说明)。
:::

## 📖 简介

OpenAI 在 **2025 年 3 月 11 日**推出了全新的 **Responses API**，定位为 Chat Completions 的继任者。该 API 旨在简化开发流程并增强多模态能力，主要特性包括：

- ✅ 支持文本和图像输入，以及文本输出
- ✅ 创建与模型的有状态交互，将先前响应的输出用作输入
- ✅ 通过文件搜索、网络搜索、计算机使用等内置工具扩展模型的能力
- ✅ 使用函数调用允许模型访问外部系统和数据


## 🎯 为什么推出 `/v1/responses` 接口？

### 1. 功能更全面
两种接口都支持文本对话、结构化输出和函数调用。Responses 以 `input` 和 `output` 列表组织消息、工具调用和工具结果，还支持网页搜索、文件搜索等内置工具。具体能力取决于模型和接入渠道。

### 2. 如何执行工具
- 网页搜索和文件搜索由服务端执行。启用网页搜索后，服务端可以在同一次请求中完成检索和回答。
- [计算机操作](/GPT-5.4#内置-computer-use)由应用检查并执行，之后需要回传新的截图。
- [自定义函数](/res-function-call)由应用执行。程序先校验模型给出的函数名和参数，再把结果作为 `function_call_output` 发回，使用同一个 `call_id` 关联调用和结果。

### 3. 迁移 Assistants API
OpenAI 已于 2026 年 8 月 26 日停用 Assistants API。已有应用可参阅[官方迁移指南](https://developers.openai.com/api/docs/assistants/migration)。

### 4. 官方 SDK 推广主打
- 最新 OpenAI SDK 已优先推荐 `client.responses.create(...)`
- Chat Completions 接口保留兼容性


## 📊 `/v1/chat/completions` 对比 `/v1/responses`

| 对比项 | `/v1/chat/completions` | `/v1/responses` |
|:------|:---------------------|:---------------|
| **推出时间** | 行业标准接口，早在 2023 年已广泛使用 | **2025 年 3 月**正式发布 |
| **状态管理** | 应用通过 `messages` 传回历史 | 可传回完整历史。渠道支持保存响应时，也可使用 `previous_response_id` |
| **工具集成** | 通过 `tools` 定义函数，应用执行并回传结果 | 可使用 `web_search`、`file_search` 等内置工具和自定义函数 |
| **多模态支持** | 支持视觉的模型可在 `messages` 中接收图像 | 可在 `input` 中混合文本、图像和文件 |
| **流式能力** | 读取 `choices[].delta` | 按 `type` 区分正文、工具调用和完成事件 |
| **兼容性** | 继续支持已有应用 | 新项目可参考 [OpenAI 接口迁移说明](https://developers.openai.com/api/docs/guides/migrate-to-responses) |
| **推荐使用场景** | 简单对话和已有的函数调用流程 | 多轮交互、内置工具或多种输入类型的任务 |

---

## 📅 `/v1/responses` 接口发展时间线

| 时间 | 重要事件 |
|:-----|:---------|
| **2025 年 3 月 11 日** | OpenAI 正式发布 Responses API，宣布替代 Assistants API，并提供 web search、file search、computer-use 等工具 |
| **2025 年 3 月中旬** | 开发者论坛及社区（如 Simon Willison 博客）推出详细对比和说明文章 |
| **2025 年 5 月 21 日** | OpenAI 宣布进一步扩展 Responses API 工具集（图像生成、代码解释、MCP 支持等） |
| **2025 年 7 月 10 日** | Azure OpenAI 版本作为 Preview 上线 Responses API |

---
<p align="center">
  <small>© 2026 Responses API 请求格式介绍</small>
</p>
