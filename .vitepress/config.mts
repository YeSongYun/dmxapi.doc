import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config

// VitePress 会在当前页命中某个分组时把 collapsed 改成 false。
// 文档要求侧栏默认全部折叠，只在用户点击后展开。
function keepSidebarCollapsedByDefault() {
  return {
    name: 'keep-sidebar-collapsed-by-default',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      const normalized = id.replace(/\\/g, '/')
      if (!normalized.includes('/vitepress/dist/client/theme-default/composables/sidebar.js')) {
        return null
      }
      const pattern =
        /watchPostEffect\(\(\) => \{\s*;\s*\(isActiveLink\.value \|\| hasActiveLink\.value\) && \(collapsed\.value = false\);\s*\}\);/
      if (!pattern.test(code)) return null
      return code.replace(
        pattern,
        '/* 当前页所在分组保持配置里的 collapsed，不因命中链接而自动展开 */'
      )
    }
  }
}

// 第三方主题：https://www.escook.cn/index.php/2024/05/06/escook-vitepress-theme-doc/

// 主题设置：https://vitepress.dev/reference/default-theme-config

export default defineConfig({
  //主题设置
  title: "DMXAPI 文档",
  description: "DMXAPI 大模型API接口使用教程文档",

  // 本地验证资料不生成页面；向量文档暂时隐藏，正文保留便于恢复。
  srcExclude: ['output/**', 'test/**', 'gemini-embedding-2-preview.md'],

  vite: {
    plugins: [keepSidebarCollapsedByDefault()],
    ssr: { noExternal: ['@escook/vitepress-theme', 'vitepress'] },
    build: {
      chunkSizeWarningLimit: 2048
    }
  }, //第三方主题生产HTML需要的设置

  appearance: 'dark', // 默认使用深色主题

  lastUpdated: true, // 启用文档最后更新时间显示

  themeConfig: {

    search: {
      provider: 'local'
    },
    siteTitle: 'DMXAPI',
    logo: '/D.png',
    lastUpdatedText: '最后更新',

    footer: {
      message: '一个 <span class="key-gradient">Key</span> 用全球大模型',
      copyright: 'Copyright © 2026 DMXAPI 版权所有'
    },

    //顶部菜单
    nav: [
      { text: '文档首页', link: '/' },
      { text: '联系我们', link: '/lianxi' },
      { text: '|', link: '' },
      { text: '📗更新', link: 'https://www.dmxapi.cn/dmxapi/iframe/222d7ede-55d2-41d8-a4e2-f0bc02758962' },
      { text: '💰模型价格', link: 'https://www.dmxapi.cn/rmb' },
      { text: '🐍Claude Code', link: '/claude-code-new' },
      // { text: '🔧模型参数', link: 'http://models.dmxapi.cn/' },
      { text: '🎫开发票', link: 'https://www.dmxapi.cn/fapiao' },
      { text: '🗏 返回DMXAPI', link: 'https://dmxapi.cn' },
    ],

    //左侧导航
    sidebar: [
      {
        text: 'DMXAPI介绍',
        collapsed: true,
        items: [
          { text: 'DMXAPI介绍', link: '/about' },
          { text: '平台优势/特色', link: '/youshi' },
          { text: '使命·价值观', link: '/values' },
          { text: '团队介绍', link: '/teams' },
          { text: 'AI探索路', link: '/qiyuan' },
          { text: '《用户协议》', link: '/user-agreement' },
          { text: '《隐私协议》', link: '/tiaokuan' },
          { text: '《ZDR协议》', link: '/ZDR' },
          { text: '《服务承诺》', link: '/chengnuo' },
          // { text: '商务资料下载', link: '/pptpdf' },
        ],
      },
      {
        text: '平台管理接口',
        collapsed: true,
        items: [
          { text: '系统令牌&用户ID', link: '/security_token_ID' },
          { text: '余额查询', link: '/yuer' },
          { text: '单请求消费（cost）', link: '/dmxapi-cost' },
          // {
          //   text: '余额不足预警',
          //   collapsed: true,
          //   items: [
          //     { text: '飞书通知配置', link: '/warn_feishu' },
          //     { text: '企业微信通知配置', link: '/warn_qw' },
          //   ],
          // },
          { text: '模型列表', link: '/model-list' },
          { text: '模型统计', link: '/Model-statistics' },
          {
                text: '日志查询',
                collapsed: true,
                items: [
                  { text: '总消耗查询', link: '/log_query' },
                  { text: '消耗细化查询', link: '/log_query_all' }
                ],
          },
          {
                text: '令牌相关',
                collapsed: true,
                items: [
                  { text: '创建令牌', link: '/Create_token' },
                  { text: '获取所有令牌', link: '/Get_all_tokens' },
                  { text: '搜索令牌', link: '/Search_token' },
                  { text: '更新令牌', link: '/Update_token' },
                  { text: '查询令牌余额', link: '/key-yuer' },
                  { text: '批量删除令牌', link: '/Batch_token_deletion' },
                ],
          },
          // { text: '多 Key 用量监控', link: '/Multi_key_usage' },
        ],
      },
      {
        text: 'API调用',
        collapsed: false,
        items: [
          { text: '欢迎使用', link: '/jichu' },
          {
            text: '快速入门 DMXAPI',
            collapsed: true,
            items: [
              { text: '快速开始', link: '/kaishi' },
              { text: '注册教程', link: '/ZC' },
              { text: '如何新建令牌Key', link: '/lingpai' },
              { text: '充值教程', link: '/CZ' },
              { text: '开票教程', link: '/fapiao' },
              { text: '余额警告教程', link: '/yve-jg' },
              { text: '重置密码教程', link: '/forget-password' },
              { text: '系统访问令牌教程', link: '/system-key' },
              { text: '获得 Base url', link: '/baseurl' },
              { text: '支持官方SDK', link: '/sdk' },
             
              
              {
                text: '计费方式',
                collapsed: true,
                items: [
                  { text: '计费规则', link: '/jijia' },
                  { text: '豆包计费明细', link: '/usage-tokens' },
                  // { text: '豆包 Seedance 2.x 计费明细', link: '/doubao-seedance-2-billing' },
                  { text: 'vidu计费规则', link: '/viduJF' },
                ],
              },
              { text: '常见报错码', link: '/error-nub' },

              {
                text: '-thinking思考功能的开关',
                collapsed: true,
                items: [
                  { text: 'Claude 推理开关', link: '/thinking-claude' },
                  { text: 'Gemini 推理开关', link: '/thinking-gemini' },
                  { text: 'Qwen 千问推理开关', link: '/thinking-qwen' },
                  { text: 'Doubao 豆包推理开关', link: '/thinking-doubao' },
                  { text: 'DeepSeek 推理开关', link: '/thinking-deepseek' },
                ],
              },

               { text: 'DMXAPI 搜索模型选型指南', link: '/research' }
            ],
          },
          {
            text: 'Openai 请求格式（通用）',
            collapsed: true,
            items: [
              { text: '适用范围与兼容性', link: '/fanwei' },
              { text: '普通文本对话（非流）', link: '/openai-chat' },
              { text: '普通文本对话（流式输出）', link: '/openai-chat-stream' },
              { text: '固定格式化输出Json', link: '/openai-json' },
              { text: 'embedding代码例子', link: '/embedding' },
              { text: '视频分析（网络）', link: '/Qwen3-VL-235B-A22B-Thinking' },
              { text: '图片分析（网络）', link: '/url-image' },
              { text: '图片分析（本地）', link: '/base64-image'},
              { text: '函数调用FunctionCall', link: '/function-call' },
              { text: 'whisper-stt', link: '/opneai-stt' },
              { text: 'gpt-tts', link: '/openai-tts' },
              { text: 'Pro 系列（Responses）', link: '/gpt-5.2-pro' },
              { text: 'openai绘图模型', link: '/gpt-image' },
              { text: 'openai多轮对话', link: '/gpt-5.4_Multi-turn-dialogue' }
            ],
          },
          {
            text: 'Openai 请求格式（新）',
            collapsed: true,
            items: [
              { text: 'Responses 接口介绍', link: '/responses' },
              { text: 'gpt模型缓存创建和读取', link: '/gpt-5.6-sol-automatic-prompt-caching' },
              { text: '普通文本对话（非流）', link: '/OpenAI_request_Text' },
              { text: '普通文本对话（流式输出）', link: '/res-chat-stream' },
              { text: '图片分析（网络）', link: '/res-url-image' },
              { text: '图片分析（本地）', link: '/res-base64-image' },
              { text: '文件分析', link: '/res-file' },
              { text: '函数调用FunctionCall', link: '/res-function-call' },
              { text: 'gpt思考内容', link: '/gpt-thinking' },
              {
                text: 'GPT模型指南',
                collapsed: true,
                items: [
                  { text: 'GPT-5.1 指南', link: '/GPT-5.1' },
                  { text: 'GPT-5.2 指南', link: '/gpt-5.2' },
                  { text: 'GPT-5.4 指南', link: '/GPT-5.4' },
                  { text: 'GPT-5.6 指南', link: '/GPT-5.6' },
                  { text: 'GPT-6 指南', link: '/GPT-6' },
                ],
              },
              // { text: 'GPT-5.4 Computer Use', link: '/gpt-5.4_computer_use' },
            ],
          },
          {
            text: 'Gemini 请求格式',
            collapsed: true,
            items: [
              { text: '文本对话（非流式输出）', link: '/gemini-chat' },
              { text: '文本对话（流式输出）', link: '/gemini-chat-stream' },
              { text: 'PDF 分析', link: '/gemini-pdf' },
              { text: '视频分析（本地）', link: '/gemini-video' },
              { text: '视频分析（网络）', link: '/gemini-video1' },
              { text: '音频转写（本地）', link: '/gemini-stt' },
              { text: '图片分析（本地）', link: '/gemini-image' },
              { text: '图片分析（网络）', link: '/gemini-image1' },
              { text: '结构化 JSON 输出', link: '/gemini-json' },
              { text: '多轮对话', link: '/duolunduihua' },
              { text: '联网搜索', link: '/gemini-internet' },
              { text: 'Gemini 4 Neon 开发者指南', link: '/gemini-3' },
              { text: 'Gemini 4 Neon 思考摘要', link: '/gemini3-thinking-summary' },
              // { text: '多模态向量化', link: '/gemini-embedding-2-preview' },
            ],
          },
          {
            text: 'Claude 请求格式',
            collapsed: true,
            items: [
              { text: '文本对话', link: '/claude-chat' },
              { text: '图片分析', link: '/claude-image' }, 
              { text: '函数调用', link: '/claude-fc' },
              { text: 'sdk使用', link: '/claude-sdk' },
              { text: '缓存创建', link: '/claude-hc' },
              { text: '联网搜索', link: '/claude-serch' },
              { text: 'claude agent sdk', link: '/claude_agent_sdk' },
              {
                text: 'claude 新特性',
                collapsed: true,
                items: [
                  { text: 'Claude-Opus-4.7 使用指南', link: '/claude_opus_4_7' },
                  { text: 'Claude-Sonnet-5.5-调整与破坏性更新', link: '/claude_sonnet_5_5' },
                ],
              },
            ],
          },
          {
            text: '🎨绘图模型',
            collapsed: true,
            items: [
              {
                text: 'openai绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'gpt-image-2.6',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/gpt-image-2.6-text-to-image' },
                      { text: '图片编辑', link: '/gpt-image-2.6-image-edit' }
                    ],
                  },
                  {
                    text: 'gpt-image-2.5',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/gpt-image-2.5-text-to-image' },
                      { text: '图片编辑', link: '/gpt-image-2.5-image-edit' }
                    ],
                  },
                  {
                    text: 'gpt-image-2',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/gpt-image-2-text-to-image' },
                      { text: '图片编辑', link: '/gpt-image-2-image-edit' }
                    ],
                  },
                  {
                    text: 'gpt-image-1.5',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/img-gpt-image-1' },
                      { text: '图片编辑', link: '/gpt-image-edit' }
                    ],
                  },
                ],
              },
              {
                text: 'Microsoft绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'MAI-Image-2.7',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/mai-image-2.7-text-to-image' },
                      { text: '图片编辑', link: '/mai-image-2.7-image-edit' }
                    ],
                  },
                  {
                    text: 'MAI-Image-2.7-Flash',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/mai-image-2.7-flash-text-to-image' },
                      { text: '图片编辑', link: '/mai-image-2.7-flash-image-edit' }
                    ],
                  },
                ],
              },
              {
                text: 'Gemini绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'gemini-nano-banana-3',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/gemini-nano-banana-3' },
                      { text: '图片编辑', link: '/gemini-nano-banana-3-edit' },
                      { text: '多图融合', link: '/gemini-nano-banana-3-images' },
                      { text: '多轮对话改图', link: '/gemini-nano-banana-3-duolun' },
                      { text: '硬蒙版编辑', link: '/gemini-nano-banana-3-mask' },
                      { text: '直接超分放大', link: '/gemini-nano-banana-3-upscale' },
                      { text: '分层 SVG 生成', link: '/gemini-nano-banana-3-svg' },
                      { text: '图层拆分与抠图', link: '/gemini-nano-banana-3-layers' },
                      { text: '密集视觉感知', link: '/gemini-nano-banana-3-perception' },
                      { text: '视频参考生图', link: '/gemini-nano-banana-3-video' },
                    ],
                  },
                  {
                    text: 'gemini-nano-banana-2.1',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/gemini-nano-banana-2.1' },
                      { text: '图片编辑', link: '/gemini-nano-banana-2.1-edit' },
                      { text: '多图融合', link: '/gemini-nano-banana-2.1-images' },
                      { text: '多轮对话改图', link: '/gemini-nano-banana-2.1-duolun' },
                    ],
                  },
                  {
                text: 'gemini-3.1-flash-image',
                collapsed: true,
                items: [
                  { text: '文生图', link: '/gemini-3.1-flash-image-preview' },
                  { text: '图片编辑', link: '/gemini-3.1-flash-image-preview-edit' },
                  { text: '多图融合', link: '/gemini-3.1-flash-image-preview-images' },
                  { text: '多轮对话改图', link: '/gemini-3.1-flash-image-preview-duolun' },
                ],
                },

                  {
                text: 'gemini-3.1-flash-lite-image',
                collapsed: true,
                items: [
                  { text: '文生图', link: '/gemini-3.1-flash-lite-image' },
                  { text: '图片编辑', link: '/gemini-3.1-flash-lite-image-edit' },
                  { text: '多图融合', link: '/gemini-3.1-flash-lite-image-images' },
                  { text: '多轮对话改图', link: '/gemini-3.1-flash-lite-image-duolun' },
                ],
                },

                  {
                text: 'gemini-3-pro-image',
                collapsed: true,
                items: [
                  { text: '文生图', link: '/img-3pro-t2i' },
                  { text: '图片编辑', link: '/img-3pro-edit' },
                  { text: '多图融合', link: '/img-3pro-images' },
                  { text: '多轮对话改图', link: '/img-3pro-duolun' },
                  { text: '返回格式变化的说明', link: '/gemini-3-pro-image-preview' }
                ],
                },
                //  {
                // text: 'gemini-2.5-flash-image',
                // collapsed: true,
                // items: [
                //   { text: '文生图', link: '/img-25flash-t2i' },
                //   { text: '图片编辑', link: '/img-25flash-edit' },
                //   { text: '多图融合', link: '/img-25flash-images' },
                //   { text: '多轮对话改图', link: '/img-25flash-duolun' },
                // ],
                // },
                  
                //    {
                // text: 'nano-banana-2',
                // collapsed: true,
                // items: [
                //   { text: '文生图', link: '/nano-banana-2-01' },
                //   { text: '图片编辑', link: '/nano-banana-2-02' },
                //   { text: '多图融合', link: '/nano-banana-2-03' },
                //   { text: 'Gemini image 香蕉多轮对话改图文档', link: '/duolun' },
                //   { text: 'cherry studio', link: '/nano-banana-2-cherry'}
                // ],
                // },
                 
                 
                ],
                
              },
              
              {
                text: '豆包即梦绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'doubao-seedream-5-5-261028',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/doubao-seedream-5-5-261028-text-to-image' },
                      { text: '图生图', link: '/doubao-seedream-5-5-261028-image-to-image' },
                      { text: '图层拆分', link: '/doubao-seedream-5-5-261028-layer-decomposition' },
                    ],
                  },
                  {
                    text: 'doubao-seedream-5-0-pro-260628',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/doubao-seedream-5-0-pro-260628-text-to-image' },
                      { text: '图生图', link: '/doubao-seedream-5-0-pro-260628-image-to-image' },
                      { text: '多图融合', link: '/doubao-seedream-5-0-pro-260628-multi-image-fusion' },
                      { text: '图层拆分', link: '/doubao-seedream-5-0-pro-260628-layer-decomposition' },
                    ],
                  },
                  {
                    text: 'doubao-seedream-5-0-flash-260915',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/doubao-seedream-5-0-flash-260915-text-to-image' },
                      { text: '图生图', link: '/doubao-seedream-5-0-flash-260915-image-to-image' },
                      { text: '多图融合', link: '/doubao-seedream-5-0-flash-260915-multi-image-fusion' },
                      { text: '图层拆分', link: '/doubao-seedream-5-0-flash-260915-layer-decomposition' },
                    ],
                  },
                  {
                    text: 'doubao-seedream-5.0-lite',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/doubao-seedream-5.0-lite-t2i' },
                      { text: '图片编辑', link: '/doubao-seedream-5.0-lite-img-edit' },
                      { text: '多图融合', link: '/doubao-seedream-5.0-lite-Multi-image-fusion' },
                    ],
                  },
                  // {
                  //   text: 'doubao-seedream-4-5-251128',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生图', link: '/img-seedream-45-t2i' },
                  //     { text: '图生图', link: '/img-seedream-45-i2i' },
                  //     { text: '多图融合', link: '/img-seedream-45-images' },
                  //   ],
                  // },
                  {
                    text: 'doubao-seedream-4-0-20260415',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/img-seedream-40-t2i' },
                      { text: '图生图', link: '/img-seedream-40-i2i' },
                      { text: '多图融合', link: '/img-seedream-40-images' },
                    ],
                  },
                ],
              },

              {
                text: 'MiniMax绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'MiniMax-H3-Image',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/MiniMax-H3-Image_Text_to_image' },
                      { text: '图片编辑', link: '/MiniMax-H3-Image_Image_editing' },
                      { text: '提示词增强', link: '/MiniMax-H3-Image_Prompt_enhancement' },
                    ],
                  },
                ],
              },

              //  { text: '百度绘图模型', link: '/baidu'},

               
              // {
              //   text: 'Flux绘图模型',
              //   collapsed: true,
              //   items: [
              //     { text: 'flux-2-flex', link: '/flux-2-flex' },
              //     { text: 'flux-2-pro', link: '/flux-2-pro' },
              //   ],
              // },

              {
                text: '阿里万相绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'wan2.7-image-pro',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/wan2.7-image-pro-text-to-image' },
                      { text: '图片编辑', link: '/wan2.7-image-pro-image-editing' },
                      { text: '组图生成', link: '/wan2.7-image-pro-group-image-generation' },
                      { text: '交互式编辑', link: '/wan2.7-image-pro-interactive-edit' },
                    ],
                  },
                  {
                    text: 'wan2.7-image',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/wan2.7-image-text-to-image' },
                      { text: '图片编辑', link: '/wan2.7-image-image-editing' },
                      { text: '组图生成', link: '/wan2.7-image-group-generation' },
                      { text: '交互式编辑', link: '/wan2.7-image-interactive-edit' },
                    ],
                  },
                  {
                    text: 'wan2.6-image',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/wan2.6-t2i' },
                      { text: '图文混排', link: '/wan2.6-image-interleave' },
                      { text: '图片编辑', link: '/wan2.6-image-edit' },
                    ],
                  },
                ],
              },

              {
                text: '腾讯混元绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'hy-image-v3.5-preview',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/hy-image-v3.5-preview-text-to-image' },
                      { text: '图片编辑', link: '/hy-image-v3.5-preview-image-edit' },
                      { text: '多轮对话', link: '/hy-image-v3.5-preview-multi-turn-dialogue' },
                    ],
                  },
                ],
              },

              {
                text: '腾讯WAND绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'wand-vega-image',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/wand-vega-image-text-to-image' },
                      { text: '图生图', link: '/wand-vega-image-image-to-image' },
                    ],
                  },
                  {
                    text: 'wand-vega-image-2.0-pro',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/wand-vega-image-2-0-pro-text-to-image' },
                      { text: '图生图', link: '/wand-vega-image-2-0-pro-image-to-image' },
                      { text: '图片编辑', link: '/wand-vega-image-2-0-pro-image-edit' },
                      { text: 'GIF 动图', link: '/wand-vega-image-2-0-pro-gif' },
                      { text: 'SVG 矢量图', link: '/wand-vega-image-2-0-pro-svg' },
                    ],
                  },
                ],
              },

              {
                text: '千问绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'qwen-image-3.5',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-3.5-text-to-image' },
                      { text: '图生图', link: '/qwen-image-3.5-image-to-image' },
                    ],
                  },
                  {
                    text: 'qwen-image-2.1-pro',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-2.1-pro-text-to-image' },
                      { text: '图生图', link: '/qwen-image-2.1-pro-image-to-image' },
                    ],
                  },
                  {
                    text: 'qwen-image-2.1-turbo',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-2.1-turbo-text-to-image' },
                      { text: '图生图', link: '/qwen-image-2.1-turbo-image-to-image' },
                    ],
                  },
                  {
                    text: 'qwen-image-3.0-pro',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-3.0-pro-text-to-image' },
                      { text: '图生图-图片编辑', link: '/qwen-image-3.0-pro-image-edit' },
                    ],
                  },
                  {
                    text: 'qwen-image-3.0',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-3.0-text-to-image' },
                      { text: '图生图-图片编辑', link: '/qwen-image-3.0-image-editing' },
                    ],
                  },
                  {
                    text: 'qwen-image-2.0-pro',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-2.0-pro-text-to-image' },
                      { text: '图片编辑', link: '/qwen-image-2.0-pro-image-edit' },
                      { text: '多图融合', link: '/qwen-image-2.0-pro-multi-image-fusion' },
                    ],
                  },
                  {
                    text: 'qwen-image-2.0',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/qwen-image-2.0-text-to-image' },
                      { text: '图片编辑', link: '/qwen-image-2.0-image-editing' },
                      { text: '多图融合', link: '/qwen-image-2.0-multi-image-fusion' },
                    ],
                  },
                  // {
                  //   text: 'qwen-image-edit-plus-20260226',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '图片编辑', link: '/qwen-image-edit-plus-20260226-img-edit' },
                  //     { text: '多图融合', link: '/qwen-image-edit-plus-20260226-mul' },
                  //   ],
                  // },
                  // {
                  //   text: 'qwen-image-edit-max-2026-01-16',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '图片编辑', link: '/qwen-image-edit-max-2026-01-16-img-edit' },
                  //     { text: '多图融合', link: '/qwen-image-edit-max-2026-01-16-mul' },
                  //   ],
                  // },
                  // { text: 'qwen-image-plus-2026-01-09', link: '/qwen-image-plus-2026-01-09' },
                  // { text: 'qwen-image-max', link: '/qwen-image-max' },
                  // { text: 'qwen-image-edit', link: '/img-qwen-image-edit' },
                  // { text: 'qwen-image', link: '/img-qwen-image' },

                ],
              },

              {
                text: 'Z-Image',
                collapsed: true,
                items: [
                  { text: '文生图 Z-Image', link: '/z-image-turbo-t2i' },
                ],
              },

              {
                text: 'Recraft 矢量图模型',
                collapsed: true,
                items: [
                  { text: 'recraft-v4.1-pro-vector-vector-image', link: '/recraft-v4.1-pro-vector-vector-image' },
                ],
              },

              {
                text: 'Agnes 绘图模型',
                collapsed: true,
                items: [
                  {
                    text: 'agnes-image-2.5-flash',
                    collapsed: true,
                    items: [
                      { text: '文生图', link: '/agnes-image-25-flash-t2i' },
                      { text: '图生图', link: '/agnes-image-25-flash-i2i' },
                    ],
                  },
                  // {
                  //   text: 'agnes-image-2.1-flash',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生图', link: '/agnes-image-21-flash-t2i' },
                  //     { text: '图生图', link: '/agnes-image-21-flash-i2i' },
                  //   ],
                  // },
                  // {
                  //   text: 'agnes-image-2.0-flash',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生图', link: '/agnes-image-20-flash-t2i' },
                  //     { text: '图生图', link: '/agnes-image-20-flash-i2i' },
                  //     { text: '多图合成', link: '/agnes-image-20-flash-images' },
                  //   ],
                  // },
                ],
              },

              {
                text: 'SciDraw AI专业绘图模型',
                collapsed: true,
                items: [
                  { text: '图片生成', link: '/scidraw01-image-generation' },
                  { text: '图片编辑', link: '/scidraw01-image-edit' },
                  { text: '图片转换', link: '/scidraw01-image-conversion' },
                ],
              },

            ],
          },
          {
            text: '🎥视频模型 video',
            collapsed: true,
            items: [
              // {
              //   text: '豆包视频模型',
              //   collapsed: true,
              //   items: [
              //     {
              //       text: 'AICC-Doubao-Seedance-2.0',
              //       collapsed: true,
              //       items: [
              //         { text: '文生视频', link: '/aicc-doubao-seedance-2-0-text-to-video' },
              //         { text: '首帧生视频', link: '/aicc-doubao-seedance-2-0-first-frame-to-video' },
              //         { text: '首尾帧生视频', link: '/aicc-doubao-seedance-2-0-first-last-frame-video' },
              //         { text: '视频编辑', link: '/aicc-doubao-seedance-2-0-video-edit' },
              //         { text: '视频延长', link: '/aicc-doubao-seedance-2-0-video-extend' },
              //         { text: '多模态参考生视频', link: '/aicc-doubao-seedance-2-0-multimodal-reference-video' },
              //       ],
              //     },
              //     {
              //       text: 'AICC-Doubao-Seedance-2.0 真人方案',
              //       collapsed: true,
              //       items: [
              //         { text: '方案一 · 信任产物', link: '/aicc-doubao-seedance-2-0-real-person-plan1-trusted-output' },
              //         { text: '方案二 · 预置虚拟人像', link: '/aicc-doubao-seedance-2-0-real-person-plan2-preset-portrait' },
              //         { text: '方案三 · 授权真人', link: '/aicc-doubao-seedance-2-0-real-person-plan3-authorized-real-person' },
              //       ],
              //     },
              //   ],
              // },
              {
                text: '豆包视频模型 ',
                collapsed: true,
                items: [
                  // {
                  //   text: 'seedance 1.5',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生视频', link: '/doubao-seedance-1-5-pro-responses01' },
                  //     { text: '图生视频', link: '/doubao-seedance-1-5-pro-responses02' },
                  //     { text: '首尾帧生成视频', link: '/doubao-seedance-1-5-pro-responses03' },
                  //   ],
                  // },
                  {
                    text: 'Seedance 2.6',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-6-261215-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-6-261215-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-6-261215-first-last-frame-to-video' },
                      { text: '视频编辑', link: '/doubao-seedance-2-6-261215-video-edit' },
                      { text: '视频延长', link: '/doubao-seedance-2-6-261215-video-extend' },
                      { text: '全模态参考生视频', link: '/doubao-seedance-2-6-261215-multimodal-reference-to-video' },
                    ],
                  },
                  {
                    text: 'Seedance 2.6 Flash',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-6-flash-261215-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-6-flash-261215-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-6-flash-261215-first-last-frame-to-video' },
                      { text: '视频编辑', link: '/doubao-seedance-2-6-flash-261215-video-edit' },
                      { text: '视频延长', link: '/doubao-seedance-2-6-flash-261215-video-extend' },
                      { text: '全模态参考生视频', link: '/doubao-seedance-2-6-flash-261215-multimodal-reference-to-video' },
                    ],
                  },
                  {
                    text: 'seedance 2.5',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-5-260628-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-5-260628-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-5-260628-first-last-frame-to-video' },
                      { text: '视频编辑', link: '/doubao-seedance-2-5-260628-video-edit' },
                      { text: '视频延长', link: '/doubao-seedance-2-5-260628-video-extend' },
                      { text: '多模态参考生视频', link: '/doubao-seedance-2-5-260628-multimodal-reference-to-video' }
                    ],
                  },
                  {
                    text: 'doubao-seedance-2-5-flash',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/seedance2.5-flash-text-to-video' },
                      { text: '首帧图生视频', link: '/seedance2.5-flash-first-frame-image-to-video' },
                      { text: '首尾帧生视频', link: '/seedance2.5-flash-first-last-frame-to-video' },
                      { text: '视频编辑', link: '/seedance2.5-flash-instruction-video-editing' },
                      { text: '视频延长', link: '/seedance2.5-flash-video-extension' },
                      { text: '全模态参考生视频', link: '/seedance2.5-flash-omni-reference-video-generation' },
                    ],
                  },
                  {
                    text: 'seedance 2.0-mini',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-0-mini-260615-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-0-mini-260615-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-0-mini-260615-first-last-frame' },
                      { text: '视频编辑', link: '/doubao-seedance-2-0-mini-260615-video-editing' },
                      { text: '视频延长', link: '/doubao-seedance-2-0-mini-260615-video-extend' },
                      { text: '多模态参考生视频', link: '/doubao-seedance-2-0-mini-260615-multimodal-reference-video' }
                    ],
                  },
                  {
                    text: 'seedance 2.0-fast',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-0-fast-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-0-fast-260128-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-0-fast-260128-first-last-frame' },
                      { text: '视频编辑', link: '/doubao-seedance-2-0-fast-260128-video-editing' },
                      { text: '视频延长', link: '/doubao-seedance-2-0-fast-260128-video-extend' },
                      { text: '多模态参考生视频', link: '/doubao-seedance-2-0-fast-260128-video' }
                    ],
                  },
                  {
                    text: 'seedance 2.0',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/doubao-seedance-2-0-text-to-video' },
                      { text: '首帧生视频', link: '/doubao-seedance-2-0-260128-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/doubao-seedance-2-0-first-last-frame-video' },
                      { text: '视频编辑', link: '/doubao-seedance-2-0-260128-video-edit' },
                      { text: '视频延长', link: '/doubao-seedance-2-0-video-extend' },
                      { text: '多模态参考生视频', link: '/doubao-seedance-2-0-multimodal-reference-video' }
                    ],
                  },
                  {
                    text: 'seedance系列真人方案',
                    collapsed: true,
                    items: [
                      { text: '方案一 · 信任产物', link: '/seedance-2-0-real-person-plan1-trusted-output' },
                      { text: '方案二 · 预置虚拟人像', link: '/seedance-2-0-real-person-plan2-preset-portrait' },
                      { text: '方案三 · 授权真人', link: '/seedance-2-0-real-person-plan3-authorized-real-person' },
                    ],
                  },
                  {
                    text: 'seedance系列私域虚拟人像素材方案',
                    collapsed: true,
                    items: [
                      { text: '方案指南', link: '/seedance-create-virtual-human-asset-group' },
                    ],
                  },
                ],
              },

              {
                text: '阿里 HappyWan 视频模型',
                collapsed: true,
                items: [
                  {
                    text: 'happywan',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/happywan-text-to-video' },
                      { text: '首帧生视频', link: '/happywan-first-frame-to-video' },
                      { text: '尾帧生视频', link: '/happywan-last-frame-to-video' },
                      { text: '首尾帧生视频', link: '/happywan-first-last-frame-to-video' },
                      { text: '参考生视频', link: '/happywan-reference-to-video' },
                      { text: '视频编辑', link: '/happywan-video-edit' },
                      { text: '视频延长', link: '/happywan-video-extend' },
                    ],
                  },
                  {
                    text: 'happywan-prime',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/happywan-prime-text-to-video' },
                      { text: '首帧生视频', link: '/happywan-prime-first-frame-to-video' },
                      { text: '尾帧生视频', link: '/happywan-prime-last-frame-to-video' },
                      { text: '首尾帧生视频', link: '/happywan-prime-first-last-frame-to-video' },
                      { text: '参考生视频', link: '/happywan-prime-reference-to-video' },
                      { text: '视频编辑', link: '/happywan-prime-video-edit' },
                      { text: '视频延长', link: '/happywan-prime-video-extend' },
                    ],
                  },
                ],
              },

               {
                text: 'Kling 视频模型 ',
                collapsed: true,
                items: [
                  {
                    text: 'kling-4.5-preview',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/kling-4.5-preview-text-to-video' },
                      { text: '首帧图生视频', link: '/kling-4.5-preview-first-frame-to-video' },
                      { text: '首尾帧图生视频', link: '/kling-4.5-preview-first-last-frame-to-video' },
                      { text: '样片生正片', link: '/kling-4.5-preview-draft-to-video' },
                    ],
                  },
                  /* 已隐藏：kling-v3-video-generation（保留配置与 .md 文件，删除本块注释即可恢复）
                  {
                    text: 'kling-v3-video-generation',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/kling-v3-video-generation-t2v' },
                      { text: '文生视频（智能分镜）', link: '/kling-v3-video-generation-text-to-video' },
                      { text: '首帧生视频', link: '/kling-v3-video-generation-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/kling-v3-video-generation-first-last-frame' },
                    ],
                  },
                  */
                  // 文档链接已在侧栏第 6 层（VitePress 上限），下面三个分组里不要再加子分组。
                  {
                    text: 'kling-4.0 系列',
                    collapsed: true,
                    items: [
                      {
                        text: 'kling-4.0',
                        collapsed: true,
                        items: [
                          { text: '文生视频', link: '/kling-4.0_Text_to_Video' },
                          { text: '图生视频', link: '/kling-4.0_Image_to_Video' },
                          { text: '全能参考生视频', link: '/kling-4.0_Omni_Video' },
                          { text: '音色创建', link: '/kling-4.0_Custom_Voice' },
                          { text: '官方音色列表', link: '/kling-4.0_Official_Voice_List' },
                        ],
                      },
                      {
                        text: 'kling-4.0-flash',
                        collapsed: true,
                        items: [
                          { text: '文生视频', link: '/kling-4.0-flash_Text_to_Video' },
                          { text: '图生视频', link: '/kling-4.0-flash_Image_to_Video' },
                          { text: '全能参考生视频', link: '/kling-4.0-flash_Omni_Video' },
                        ],
                      },
                      {
                        text: '公用资产（主体/音色）',
                        collapsed: true,
                        items: [
                          { text: '图片主体创建', link: '/kling-4.0_Image_Element_Create' },
                          { text: '视频主体创建', link: '/kling-4.0_Video_Element_Create' },
                          { text: '官方主体列表', link: '/kling-4.0_Official_Element_List' },
                        ],
                      },
                    ],
                  },
                  {
                    text: 'kling-v3',
                    collapsed: true,
                    items: [
                      { text: '文生视频（单镜头）', link: '/kling-v3-text-to-video-single-shot' },
                      { text: '文生视频（多镜头）', link: '/kling-v3-text-to-video-multishot' },
                      { text: '单镜头视频生成（仅首帧）', link: '/kling-v3-image-to-video-first-frame' },
                      { text: '首尾帧生视频（一镜到底）', link: '/kling-v3-first-last-frame-to-video' },
                      { text: '图生视频(主体控制)', link: '/kling-v3-subject-control-image-to-video' },
                      { text: '图生视频(多镜头)', link: '/kling-v3-image-to-video-multishot' },
                    ],
                  },
                  // { text: 'kling-v2-6-text2video', link: '/kling-v2-6-text2video' },
                  // { text: 'kling-v2-6-image2video', link: '/kling-v2-6-image2video' },
                ],
              },

              // {
              //   text: 'MiniMax 海螺视频 Hailuo ',
              //   collapsed: true,
              //   items: [
              //     { text: '文生视频', link: '/hailuo-txt2video' },
              //     { text: '图生视频', link: '/hailuo-img2video' },
              //     { text: '首尾帧生成视频', link: '/hailuo-task' }
              //   ],
              // },
              {
                text: 'MiniMax 海螺视频 Hailuo',
                collapsed: true,
                items: [
                  {
                    text: 'MiniMax-H3-Context-IR',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/MiniMax-H3-Context-IR-text-to-video' },
                      { text: '图生视频', link: '/MiniMax-H3-Context-IR-image-to-video' },
                      { text: '多模态参考生视频', link: '/MiniMax-H3-Context-IR-multimodal-reference-to-video' },
                    ],
                  },
                  {
                    text: 'MiniMax-H3-Max',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/MiniMax-H3-Max-text-to-video' },
                      { text: '图生视频(首帧-尾帧)', link: '/MiniMax-H3-Max-image-to-video-first-last-frame' },
                    ],
                  },
                  {
                    text: 'MiniMax-H3',
                    collapsed: true,
                    items: [
                      {
                        text: '视频生成',
                        collapsed: true,
                        items: [
                          { text: '文生视频', link: '/MiniMax-H3-text-to-video' },
                          { text: '图生视频', link: '/MiniMax-H3-image-to-video' },
                          { text: '多模态参考生视频', link: '/MiniMax-H3-multimodal-reference-to-video' },
                        ],
                      },
                      {
                        text: '视频再生成',
                        collapsed: true,
                        items: [
                          { text: '文生视频', link: '/MiniMax-H3-video-regeneration-text-to-video' },
                          { text: '图生视频', link: '/MiniMax-H3-video-regeneration-image-to-video' },
                          { text: '多模态参考生视频', link: '/MiniMax-H3-video-regeneration-multimodal-reference-to-video' },
                        ],
                      },
                    ],
                  },
                  // {
                  //   text: 'MiniMax-Hailuo-2.3-Fast',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '图生视频', link: '/MiniMax-Hailuo-2.3-Fast-i2v' },
                  //   ],
                  // },
                  // {
                  //   text: 'MiniMax-Hailuo-2.3',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生视频', link: '/MiniMax-Hailuo-2.3-text-to-video' },
                  //     { text: '图生视频', link: '/MiniMax-Hailuo-2.3-i2v' },
                  //   ],
                  // },
                  // {
                  //   text: 'MiniMax-Hailuo-02',
                  //   collapsed: true,
                  //   items: [
                  //     { text: '文生视频', link: '/MiniMax-Hailuo-02-text-to-video' },
                  //     { text: '图生视频', link: '/MiniMax-Hailuo-02-i2v' },
                  //     { text: '首尾帧生成视频', link: '/MiniMax-Hailuo-02-fl2v' },
                  //   ],
                  // },
                ],
              },

              {
                text: 'Agnes视频模型',
                collapsed: true,
                items: [
                  {
                    text: 'agnes-video-2.5',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/agnes-video-2.5_Text-to-Video' },
                      { text: '首尾帧生视频', link: '/agnes-video-2.5_First-Last_Frame' },
                      { text: '图片参考', link: '/agnes-video-2.5_Image_Reference' },
                      { text: '图片与音频参考', link: '/agnes-video-2.5_Image_and_Audio_Reference' },
                      { text: '视频参考', link: '/agnes-video-2.5_Video_Reference' },
                    ],
                  },
                ],
              },

              //  {
              //   text: 'Sora视频模型',
              //   collapsed: true,
              //   items: [
              
              //     { text: 'sora2文生视频', link: '/sora2_t2v' },
              //     { text: 'sora2-pro文生视频', link: '/sora2-pro_t2v' },
              //   ],
              // },
// 
              // {
              //   text: 'Veo视频模型',
              //   collapsed: true,
              //   items: [
              
              //     { text: 'veo-3.1-fast-generate-preview文生视频', link: '/veo-3.1-fast-generate-preview' },
              //     { text: 'veo-3.1-generate-preview文生视频', link: '/veo-3.1-generate-preview' },
              //   ],
              // },

               {
                text: 'Vidu视频模型',
                collapsed: true,
                items: [
                  // { text: 'viduq2-pro（首尾帧）', link: '/viduq2-pro' },
                  // { text: 'viduq2（多图参考）', link: '/vidu-ptv' },
                  {
                    text: 'viduq4-preview',
                    collapsed: true,
                    items: [
                      { text: '图生视频', link: '/viduq4-preview-image-to-video' },
                      { text: '参考生视频', link: '/viduq4-preview-reference-to-video' },
                    ],
                  },
                  {
                    text: 'viduq3-pro',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/viduq3-pro-text-to-video' },
                      { text: '图生视频', link: '/viduq3-pro-image-to-video' },
                      { text: '首尾帧生视频', link: '/viduq3-pro-start-end-to-video' },

                    ],
                  },
                  {
                    text: 'viduq2-pro',
                    collapsed: true,
                    items: [
                      { text: '首尾帧', link: '/viduq2-pro' },
                      { text: '多图参考', link: '/vidu-ptv' },
                    ],
                  },
                
                ],
              },

               {
                text: 'Pixverse 视频模型 ',
                collapsed: true,
                items: [
                  {
                    text: 'PixVerse V7',
                    collapsed: true,
                    items: [
                      { text: '图片上传', link: '/pixverse-v7-image-upload' },
                      { text: '视频与音频上传', link: '/pixverse-v7-media-upload' },
                      { text: '文生视频', link: '/pixverse-v7-text-to-video' },
                      { text: '图生视频', link: '/pixverse-v7-image-to-video' },
                      { text: '全能参考生视频', link: '/pixverse-v7-reference-to-video' },
                      { text: '错误码说明', link: '/pixverse-v7-errors' },
                    ],
                  },
                  { text: '图片上传', link: '/paiwo_image_upload' },
                  { text: '音频上传', link: '/paiwo-audio-upload' },
                  { text: '视频上传', link: '/paiwo-video-upload' },
                  {
                    text: 'v6-max',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/PixVerse-V6-Max_文生视频' },
                      { text: '图生视频', link: '/PixVerse-V6-Max_图生视频' },
                    ],
                  },
                  {
                    text: 'PixVerse-V6',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/pixverse-v6-text-to-video' },
                      { text: '图生视频', link: '/pixverse-v6-img-to-video' },
                      { text: '首尾帧生成视频', link: '/pixverse-v6-first-last-frame' },
                      { text: '视频延长', link: '/pixverse-v6-video-extend' },
                    ],
                  },
                  {
                    text: 'paiwo-v5.6',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/paiwo-v5.6-ttv' },
                      { text: '图生视频', link: '/paiwo-v5.6-itv' },
                      { text: '首尾帧生成视频', link: '/paiwo-v5.6-itv2' },
                    ],
                  },
                  {
                    text: 'PixVerse-C1',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/PixVerse-C1-text-to-video' },
                      { text: '图生视频', link: '/PixVerse-C1-image-to-video' },
                      { text: '首尾帧生成视频', link: '/PixVerse-C1-first-last-frame-to-video' },
                      { text: '参考生视频', link: '/PixVerse-C1-reference-to-video' },
                    ],
                  },
                  { text: '数字人 Lipsync', link: '/paiwo-itv-hd-lipsync' },

                ],
              },

              {
                text: '阿里万相视频模型',
                collapsed: true,
                items: [
              {
                text: 'wan3.0-video',
                collapsed: true,
                items: [
                  { text: '文生视频', link: '/wan3.0-video-text-to-video' },
                  { text: '首帧生视频', link: '/wan3.0-video-first-frame-to-video' },
                  { text: '首尾帧生视频', link: '/wan3.0-video-first-last-frame-to-video' },
                  { text: '参考生视频', link: '/wan3.0-video-reference-to-video' },
                  { text: '参考文件生视频', link: '/wan3.0-video-file-to-video' },
                ],
              },
              {
                text: 'wan3.0-video-prime',
                collapsed: true,
                items: [
                  { text: '文生视频', link: '/wan3.0-video-prime-text-to-video' },
                  { text: '首帧生视频', link: '/wan3.0-video-prime-first-frame-to-video' },
                  { text: '首尾帧生视频', link: '/wan3.0-video-prime-first-last-frame-to-video' },
                  { text: '参考生视频', link: '/wan3.0-video-prime-reference-to-video' },
                  { text: '参考文件生视频', link: '/wan3.0-video-prime-file-to-video' },
                ],
              },
              {
                text: 'wan2.7',
                collapsed: true,
                items: [
                  { text: '文生视频', link: '/wan2.7-t2v-2026-06-12-text-to-video' },
                  {
                    text: '图生视频',
                    collapsed: true,
                    items: [
                      { text: '首帧生视频', link: '/wan2.7-i2v-2026-04-25-first-frame-to-video' },
                      { text: '首尾帧生视频', link: '/wan2.7-i2v-2026-04-25-first-last-frame-to-video' },
                      { text: '视频续写', link: '/wan2.7-i2v-2026-04-25-video-continuation' },
                    ],
                  },
                  {
                    text: '参考生视频',
                    collapsed: true,
                    items: [
                      { text: '单图参考(多宫格图像)', link: '/wan2.7-r2v-2026-06-12-single-image-storyboard-to-video' },
                      { text: '多主体参考(图像+视频+音色)', link: '/wan2.7-r2v-2026-06-12-multi-subject-reference-to-video' },
                    ],
                  },
                  {
                    text: '视频编辑',
                    collapsed: true,
                    items: [
                      { text: '纯指令编辑(修改视频风格)', link: '/wan2.7-videoedit-instruction-video-editing' },
                      { text: '指令+参考图编辑(局部替换)', link: '/wan2.7-videoedit-instruction-reference-image-editing' },
                    ],
                  },
                ],
              },
              {
                text: 'wan2.6',
                collapsed: true,
                items: [
                  { text: '文生视频', link: '/wan2.6-t2v' },
                  { text: '首帧生视频', link: '/wan2.6-i2v' },
                  // { text: '参考生视频', link: '/wan2.6-r2v' }
                ],
              },
            ],
          },

              {
                text: '阿里 快乐马视频模型',
                collapsed: true,
                items: [
                  {
                    text: 'happyhorse-1.1',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/happyhorse-1.1-t2v-text-to-video' },
                      { text: '首帧生视频', link: '/happyhorse-1.1-i2v-image-to-video' },
                      { text: '参考生视频', link: '/happyhorse-1.1-r2v-reference-to-video' },
                    ],
                  },
                  {
                    text: 'happyhorse-1.0',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/happyhorse-1.0-t2v-text-to-video' },
                      { text: '首帧生视频', link: '/happyhorse-1.0-i2v-image-to-video' },
                      { text: '参考生视频', link: '/happyhorse-1.0-r2v-reference-to-video' },
                      { text: '视频编辑', link: '/happyhorse-1.0-video-edit-video-editing' },
                    ],
                  },
                ],
              },

              {
                text: 'Magi / Sand.ai',
                collapsed: true,
                items: [
                  {
                    text: 'magi-2-5',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/magi-2-5-text-to-video' },
                      { text: '图生视频', link: '/magi-2-5-image-to-video' },
                      { text: '首尾帧生视频', link: '/magi-2-5-first-last-frame-to-video' },
                      { text: '参考生视频', link: '/magi-2-5-reference-to-video' },
                    ],
                  },
                  {
                    text: 'magi-2',
                    collapsed: true,
                    items: [
                      { text: '文生视频', link: '/magi-2-text-to-video' },
                      { text: '图生视频', link: '/magi-2-image-to-video' },
                      { text: '首尾帧生视频', link: '/magi-2-first-last-frame-to-video' },
                      { text: '参考生视频', link: '/magi-2-reference-to-video' },
                    ],
                  },
                ],
              },

              { text: '更多视频模型正在赶来...', link: '/video-more' },
            ],
          },
          {
            text: '🔊️音频模型 TTS & STT',
            collapsed: true,
            items: [
              {
                text: 'MOSS API',
                link: '/moss-api',
                collapsed: true,
                items: [
                  {
                    text: '1. 语音转文字',
                    collapsed: true,
                    items: [
                      { text: '音频 URL 转文字', link: '/moss-audio-url-to-text' },
                      { text: '本地音频转文字', link: '/moss-local-audio-to-text' },
                      { text: '上传文件并使用 file_id 转文字', link: '/moss-file-id-to-text' },
                    ],
                  },
                  {
                    text: '2. 音色生成',
                    collapsed: true,
                    items: [
                      { text: '创建音色', link: '/moss-create-voice' },
                      { text: '音色生成', link: '/moss-voice-generation' },
                    ],
                  },
                  {
                    text: '3. 文字转语音',
                    collapsed: true,
                    items: [
                      { text: '单人朗读', link: '/moss-single-speaker-tts' },
                      { text: '多人对话', link: '/moss-multi-speaker-tts' },
                    ],
                  },
                ],
              },
              {
                text: 'VUI Labs api',
                link: '/luna-tts-1.5-text-to-speech',
              },
              // { text: 'TTS模型Gemini系列', link: '/gemini-2.5-pro-preview-tts' },
              { text: 'TTS模型 MinMax-speech', link: '/minimax-speech' },
              {
                text: 'TTS模型 mimo-v2.5-tts',
                collapsed: true,
                items: [
                  { text: '预置音色语音合成', link: '/mimo-v2.5-tts-speech-synthesis' },
                  { text: '文本设计音色', link: '/mimo-v2.5-tts-voicedesign-speech-synthesis' },
                  { text: '音色复刻', link: '/mimo-v2.5-tts-voiceclone-speech-synthesis' },
                ],
              },
              {
                text: 'TTS模型 doubao-seed-tts-3.0',
                collapsed: true,
                items: [
                  { text: '语音合成', link: '/doubao-seed-tts-3.0-text-to-speech' },
                  { text: '官方音色列表', link: '/doubao-seed-tts-3.0-voice-list' },
                  { text: '语种与方言列表', link: '/doubao-seed-tts-3.0-language-list' },
                  { text: '音频情感标签列表', link: '/doubao-seed-tts-3.0-inline-tags' },
                ],
              },
              {
                text: 'doubao-seed-audio-1-5-261128',
                collapsed: true,
                items: [
                  { text: '文生音频', link: '/doubao-seed-audio-1-5-261128-text-to-audio' },
                  { text: '多模态参考生音频', link: '/doubao-seed-audio-1-5-261128-reference-to-audio' },
                  { text: '音频分轨', link: '/doubao-seed-audio-1-5-261128-audio-separation' },
                  { text: '视频翻配', link: '/doubao-seed-audio-1-5-261128-video-dubbing' },
                  { text: '预置音色列表', link: '/doubao-seed-audio-1-5-261128-voice-list' },
                ],
              },
              // { text: 'STT模型 whisper', link: '/opneai-stt' },
              { text: 'TTS模型 mimo-v2-tts', link: '/mimo-v2-tts' },
              { text: 'STT模型 gpt-4o-transcribe', link: '/gpt-4o-transcribe' },
              { text: 'STT模型 qwen3.8-omni-flash', link: '/Qwen3-Omni-Captioner' },
              
              {
                text: 'Minimax 声音克隆 ',
                collapsed: true,
                items: [
                  { text: '音频文件上传', link: '/minimax-clone' },
                  { text: '声音克隆', link: '/minimax-clone-lastversion' },
                  { text: '同步语音合成', link: '/speech-2.8-hd' },
                ],
              },
            ],
          },

          {
            text: '🎵音乐模型',
            collapsed: true,
            items: [
              {
                text: '阿里云百炼',
                collapsed: true,
                items: [
                  {
                    text: 'happyshrimp-2.0',
                    collapsed: true,
                    items: [
                      { text: '生成纯音乐', link: '/happyshrimp-2.0-music-generation' },
                      { text: '歌词生歌', link: '/happyshrimp-2.0-lyrics-to-song' },
                      { text: '参考生音乐', link: '/happyshrimp-2.0-reference-to-music' },
                      { text: '音乐编辑', link: '/happyshrimp-2.0-music-edit' },
                    ],
                  },
                ],
              },
              {
                text: '音潮',
                collapsed: true,
                items: [
                  {
                    text: 'yinchao-v4.5',
                    collapsed: true,
                    items: [
                      { text: '提示词生成歌曲', link: '/yinchao-v4.5-prompt-to-song' },
                      { text: '生成纯音乐', link: '/yinchao-v4.5-instrumental' },
                      { text: '独立作词', link: '/yinchao-v4.5-generate-lyric' },
                    ],
                  },
                  {
                    text: 'yinchao-v3.5',
                    collapsed: true,
                    items: [
                      { text: '提示词生成歌曲', link: '/yinchao-v3.5-prompt-to-song' },
                      { text: '上传参考音频', link: '/yinchao-v3.5-reference-upload' },
                      { text: '参考音频仿写', link: '/yinchao-v3.5-reference-to-song' },
                      { text: '独立作词', link: '/yinchao-v3.5-generate-lyric' },
                    ],
                  },
                ],
              },
              {
                text: 'mureka',
                collapsed: true,
                items: [
                  {
                    text: 'mureka-9.5',
                    collapsed: true,
                    items: [
                      { text: '提示词生成歌曲', link: '/mureka-9.5-prompt-to-song' },
                      { text: '歌词生成歌曲', link: '/mureka-9.5-lyrics-to-song' }
                    ],
                  },
                  {
                    text: 'mureka-9.5-pure',
                    collapsed: true,
                    items: [
                      { text: '生成纯音乐', link: '/mureka-9.5-pure-instrumental-generation' }
                    ],
                  }
                ],
              },

              // {
              //   text: 'suno-music',
              //   collapsed: true,
              //   items: [
              //     { text: 'suno音乐生成', link: '/suno-music-all' },
              //     // { text: 'chirp-v5使用指南', link: '/suno-music' }
             
                  
              //   ],
              // },

              {
                text: 'MiniMax-music',
                collapsed: true,
                items: [
                  { text: 'music-3.0', link: '/music-3.0-text-to-music' },
                  {
                    text: 'music-cover',
                    collapsed: true,
                    items: [
                      { text: '翻唱前处理', link: '/music-cover-preprocess' },
                      { text: '音乐生成', link: '/music-cover-music-generation' }
                    ],
                  },
                  { text: 'music-2.6', link: '/music-2.6-music-generation' },
                  {
                    text: 'music-2.5',
                    collapsed: true,
                    items: [
                      { text: 'music-2.5非流式输出', link: '/music-2.5-feiliushi' },
                      { text: 'music-2.5流式输出', link: '/music-2.5-liushi' }

                    ],
                  },
                  { text: 'music-2.0', link: '/music-2.0' },
                  {
                    text: '歌词生成',
                    collapsed: true,
                    items: [
                      { text: 'lyric_generation', link: '/lyric_generation-lyrics-generation' }
                    ],
                  }
                ],
              },
            ],
          },


          {
            text: '📚RAG-向量/重排序',
            collapsed: true,
            items: [
              { text: 'jina-reranker', link: '/rerank-jina-reranker' },
              // { text: 'qwen3-reranker-8b', link: '/rerank-qwen3-reranker-8b' },
              { text: 'bge-reranker-v2-m3-free', link: '/rerank-bge-reranker-v2-m3' },
              { text: 'doubao-embedding-large-text', link: '/emb-doubao-embedding-large-text' },
              { text: '阿里 text-embedding-v4', link: '/emb-text-embedding-v4' },
              { text: '阿里 qwen3-vl-embedding', link: '/qwen3-vl-embedding' },
              { text: 'OpenAi 向量模型', link: '/embedding' },
              { text: 'doubao-embedding-vision-251215', link: '/doubao-embedding-vision-251215' },
              // { text: 'gemini-embedding-2-preview', link: '/gemini-embedding-2-preview' },
            ],
          },
          

         {
            text: '🌐翻译模型',
            collapsed: true,
            items: [
              { text: 'Qwen-MT系列翻译模型', link: '/Qwen-MT' },
             
            ],
          },

          {
            text: '🔍搜索模型',
            collapsed: true,
            items: [
              { text: 'DeepSeek 网页搜索与抓取', link: '/deepseek-search-fetch' },
              {
                text: 'Perplexity Sonar 系列 ',
                collapsed: true,
                items: [
                  { text: 'perplexity-deep-research-ssvip', link: '/perplexity-deep-research-ssvip' },
                  { text: 'perplexity-sonar-pro-ssvip', link: '/perplexity-sonar-pro-ssvip' },
                  { text: 'perplexity-sonar-reasoning-pro-ssvip', link: '/perplexity-sonar-reasoning-pro-ssvip' },
                  { text: 'perplexity-sonar-pro-search-ssvip', link: '/perplexity-sonar-pro-search-ssvip' },
                  { text: 'perplexity-sonar-ssvip', link: '/perplexity-sonar-ssvip' },
                ],
              },
              { text: 'Tencent-Search 联网搜索', link: '/tencent-search-web-search' },
              {
                text: 'AnySearch',
                collapsed: true,
                items: [
                  { text: '使用说明', link: '/anysearch' },
                  { text: '搜索', link: '/anysearch-search' },
                  { text: '能力发现', link: '/anysearch-sub-domains' },
                  { text: '网页正文提取', link: '/anysearch-extract' },
                  { text: '垂直搜索 tag 速查表', link: '/anysearch-tags' },
                ],
              },
            ],
          },


         {
            text: '🚀全模态模型',
            collapsed: true,
            items: [
              {
                text: 'qwen3.8-omni-flash全模态模型',
                collapsed: true,
                items: [
                  { text: '文本输入', link: '/qwen3.8-omni-flash-text-input' },
                  { text: '多模态输入', link: '/qwen3.8-omni-flash-multimodal-input' },
                  { text: '多轮对话', link: '/qwen3.8-omni-flash-multi-turn-dialogue' },
                ],
              },
              {
                text: 'qwen3.5-omni-plus-all全模态模型',
                collapsed: true,
                items: [
                  { text: '文 生 文+音频', link: '/qwen3.5-omni-plus-all-text-to-text-audio' },
                  { text: '文+音频 生 文+音频', link: '/qwen3.5-omni-plus-all-text-audio-to-text-audio' },
                  { text: '文+本地音频 生 文+音频', link: '/qwen3.5-omni-plus-all-audio-to-text-audio' },
                  { text: '文本+本地图片 生 文本+音频', link: '/qwen3.5-omni-plus-all-local-image-to-text-audio' },
                  { text: '文+图 生 文+音频', link: '/qwen3.5-omni-plus-all-text-image-to-text-audio' },
                  { text: '文+视频 生 文+音频', link: '/qwen3.5-omni-plus-all-video-text-to-text-audio' },
                  { text: '文本+本地视频 生 文本+音频', link: '/qwen3.5-omni-plus-all-video-to-text-audio' },
                  { text: '多轮对话', link: '/qwen3.5-omni-plus-all-multi-turn-dialog' },
                  { text: '多模态组合输入', link: '/qwen3.5-omni-plus-all-multimodal-combined' },
                ],
              },
              { text: 'qwen3-omni-flash全模态模型', link: '/qwen3-omni-flash' },
              // {
              //   text: 'mimo-v2-omni全模态模型 ',
              //   collapsed: true,
              //   items: [
              //     { text: '视频分析', link: '/mimo-v2-omni-Video_understanding' },
              //     { text: '图片分析', link: '/mimo-v2-omni-pic_understanding' },
              //     { text: '音频分析', link: '/mimo-v2-omni-Audio_understanding' },
              //   ],
              // },

            ],
          },



          {
            text: '📄数据处理（文档/PDF/OCR）',
            collapsed: true,
            items: [
              { text: 'jev 结构化判研', link: '/jev-typesafe-structured-judgment' },
              { text: 'deepseek-ocr', link: '/deepseek-ocr' },
              { text: 'qwen-vl-ocr-latest', link: '/qwen-vl-ocr-latest' },
              { text: 'somark', link: '/somark' },
              { text: '合合文档解析模型', link: '/hehe' }
              
            ],
          },

          {
            text: '🩺医疗模型',
            collapsed: true,
            items: [
              {
                text: 'WiseDiag 医疗大模型',
                collapsed: true,
                items: [
                  { text: 'wisediag-large-latest', link: '/wisediag-large-latest' },
                  {
                    text: 'zzkj-chat',
                    collapsed: true,
                    items: [
                      { text: '热量识别', link: '/zzkj-chat_Calories_Identify' },
                      { text: '报告解读', link: '/zzkj-chat_Report_Interpretation' },
                      { text: '智能问诊', link: '/zzkj-chat_Smart_Consultation' },
                    ],
                  },
                ],
              },
            ],
          },

          {
            text: '🧊3D大模型',
            collapsed: true,
            items: [
              {
                text: 'Neural4D-2.5',
                collapsed: true,
                items: [
                  { text: '文生3D模型', link: '/neural4d-2.5-text-to-3d' },
                  { text: '单图生3D模型', link: '/neural4d-2.5-image-to-3d' },
                  { text: '批量图生3D模型', link: '/neural4d-2.5-batch-image-to-3d' },
                  { text: '多视图生3D模型', link: '/neural4d-2.5-multi-view-to-3d' },
                ],
              },
              {
                text: 'Meshy-7.1',
                collapsed: true,
                items: [
                  { text: '文生3D模型', link: '/meshy-7.1-text-to-3d' },
                  { text: '单图生3D模型', link: '/meshy-7.1-image-to-3d' },
                  { text: '多图生3D模型', link: '/meshy-7.1-multi-image-to-3d' },
                ],
              },
              {
                text: 'Tripo-P1.0',
                collapsed: true,
                items: [
                  { text: '文生3D模型（无贴图）', link: '/Tripo-P1.0_Text-to-3D_Model(Without Texture)' },
                  { text: '文生3D模型（有贴图）', link: '/Tripo-P1.0_Text-to-3D_Model(with Textures)' },
                  { text: '单图生3D模型（无贴图）', link: '/Tripo-P1.0_Single_Image_to_3D_Model(No Texture)' },
                  { text: '单图生3D模型（有贴图）', link: '/Tripo-P1.0_Single_Image_to_3D_Model(with Texture)' },
                  { text: '多图生3D模型（2张图）', link: '/Tripo-P1.0_Multi-image_to_3D_model(2 images)' },
                  { text: '多图生3D模型（无贴图）', link: '/Tripo-P1.0_Multi-image_to_3D_model(without textures)' },
                  { text: '多图生3D模型（有贴图）', link: '/Tripo-P1.0_Multi-image_to_3D_model_generation(with textures)' },
                ],
              },
              {
                text: 'doubao-seed3d-2-0-260328',
                collapsed: true,
                items: [
                  { text: '图生3D模型', link: '/doubao-seed3d-2-0-260328-image-to-3d' },
                ],
              },
              {
                text: 'hitem3d-2-0-251223',
                collapsed: true,
                items: [
                  { text: '多图生3D模型', link: '/hitem3d-2-0-251223-image-to-3d' },
                ],
              },
              {
                text: 'hyper3d-gen2-260112',
                collapsed: true,
                items: [
                  { text: '文生3D模型', link: '/hyper3d-gen2-260112-text-to-3d' },
                  { text: '图生3D模型', link: '/hyper3d-gen2-260112-image-to-3d' },
                ],
              },
              {
                text: 'hy-3d-3.6',
                collapsed: true,
                items: [
                  { text: '文生3D模型', link: '/hy-3d-3.6-text-to-3d' },
                  { text: '单图生3D模型', link: '/hy-3d-3.6-image-to-3d' },
                  { text: '多视图生3D模型', link: '/hy-3d-3.6-multi-view-to-3d' },
                ],
              },
            ],
          },

          {
            text: '其他示例',
            collapsed: true,
            items: [
              { text: 'LangChain', link: '/langchain' },
              { text: 'qwen-deep-research', link: '/qwen-deep-research' },
              { text: '界面交互模型gui-plus', link: '/gui-plus' },
              { text: 'qwen-plus-character角色扮演模型', link: '/qwen-plus-character' },
              { text: 'qwen3-max-2026-01-23', link: '/qwen3-max-2026-01-23' },
              {
                text: 'M2-her',
                collapsed: true,
                items: [
                  { text: '普通对话', link: '/m2-her-nc' },
                  { text: '多轮对话', link: '/m2-her_multi-dia' },
                ],
              },
            ],
          },

  
        ]
      },
      {
        text: '各类第三方应用配置',
        collapsed: true,
        items: [

          {
            text: 'Claude Code',
            collapsed: true,
            items: [
              {
                text: 'Claude Code CLI',
                collapsed: true,
                items: [
                  // { text: 'Claude code(推荐)', link: '/claude-code' },
                  { text: 'DMXAPI Claude Code 配置工具', link: '/claude-code-new' },
                  { text: 'cc switch配置', link: '/claude-code-cli-cc-switch' },
                  // { text: 'cc switch配置claude code', link: '/cc_switch_to_claude code' },
                ],
              },
              {
                text: 'Claude Code 桌面端',
                collapsed: true,
                items: [
                  { text: 'cc switch配置', link: '/claude-code-desktop-cc-switch' },
                  // { text: 'Claude-Desktop', link: '/claude_code_desktop' },
                ],
              },
            ],
          },
          {
            text: 'Codex',
            collapsed: true,
            items: [
              {
                text: 'Codex CLI',
                collapsed: true,
                items: [
                  { text: 'config配置文件修改', link: '/codex' },
                  { text: 'cc switch配置', link: '/cc-switch-codex-cli' },
                ],
              },
              {
                text: 'Codex 桌面端',
                collapsed: true,
                items: [
                  { text: 'cc switch配置', link: '/cc-switch-codex-desktop' },
                ],
              },
            ],
          },
          { text: 'Antigravity', link: '/antigravity-cc-switch' },
          {
            text: 'Cherry Studio',
            collapsed: true,
            items: [
              {
                text: 'Cherry Studio 桌面端',
                collapsed: true,
                items: [
                  { text: '快速开始', link: '/cherry-studio-fast-start' },
                  { text: '对话模型格式切换', link: '/cherry-studio-model-format' },
                  // { text: 'Cherry Studio', link: '/cherry-studio' },
                  // { text: 'Cherry Studio调用gpt-5.2-pro', link: '/cherry-studio-gpt-5.2-pro' },
                  { text: '调用 Perplexity Sonar 系列搜索模型', link: '/cherry_perplexity' },
                  // { text: 'Cherry Studio 使用 Gemini 模型联网搜索', link: '/cherry_gemini_web' },
                  // { text: 'Cherry Studio 配置 Anthropic 格式模型', link: '/cherry_claude_web' },
                ],
              },
              {
                text: 'Cherry Studio 移动端',
                collapsed: true,
                items: [
                  { text: '同步桌面端配置', link: '/cherry-studio-mobile-sync' },
                  { text: '手动配置', link: '/cherry-studio-mobile-manual-config' },
                ],
              },
            ],
          },
          { text: 'workbuddy', link: '/workbuddy' },
          {
            text: 'opencode CLI',
            collapsed: true,
            items: [
              { text: 'DMXAPI opencode 配置工具', link: '/opencode' },
              { text: 'cc switch配置', link: '/opencode-cc-switch' },
            ],
          },
          { text: 'ZCode', link: '/zcode' },
          { text: 'DeepSeek Harness 桌面端', link: '/deepseek-harness-desktop' },
          {
            text: 'OpenClaw',
            collapsed: true,
            items: [
              { text: 'OpenClaw官方版配置DMXAPI', link: '/openclaw_config' },
              // { text: 'OpenClaw(DMXAPI汉化版)', link: '/clawdbot' },
              { text: '腾讯云openclaw', link: '/Tencent_openclaw' },
            ],
          },
          { text: 'Magpie', link: '/magpie' },
          { text: 'Trae', link: '/Trae' },
          { text: 'Reasonix Studio', link: '/reasonix-studio' },
          { text: 'pi_agent', link: '/pi_agent' },
          { text: 'hermes', link: '/hermes_agent' },
          { text: 'Cursor', link: '/cursor' },
          { text: 'Octop', link: '/octop' },
          { text: '沉浸式翻译', link: '/chenjinshifanyi' },
          { text: 'cc switch余额查询', link: '/cc-switch-balance-query' },
          { text: 'n8n', link: '/n8n' },
          { text: 'Dify', link: '/dify' },
          { text: 'coze', link: '/coze-llm-plug' },
          { text: 'codebuddy', link: '/codebuddy' },
          { text: 'VSCode CLine', link: '/Cline' },
          { text: 'AnythingLLM', link: '/AnythingLLM' },
          { text: '宝塔AI对话', link: '/baota-ai' },
          { text: '思源笔记', link: '/siyuanbiji' },
          { text: 'chatbox', link: '/chatbox' },
          { text: '提示词优化器', link: '/prompt-optimizer' },
          // { text: 'GitHub Copilot', link: '/GitHub Copilot' },
          { text: 'omp', link: '/omp' },
          { text: 'Codex++', link: '/codex-plus-plus' },
          { text: 'Qwen3 coder', link: '/qwen-coder' },
          { text: 'kilo_code', link: '/kilo_code' },
          { text: 'Typing Mind', link: '/typingmind' },
          { text: 'Roo_Code', link: '/roo_code' },
          { text: 'magic_resume', link: '/magic_resume' },
          { text: 'fluentread', link: '/fluentread' },
          { text: 'ONLYOFFICE', link: '/onlyoffice' },
          { text: 'Chatwise', link: '/chatwise' },
        ],
      },
      {
        text: '服务条款',
        items: [
          { text: '隐私条款', link: '/tiaokuan' },
          { text: '服务承诺', link: '/chengnuo' },
          { text: '帮助中心', link: '/help-center' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/vuejs/vitepress' } 
    ]
  }
})
