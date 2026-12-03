# doubao-seed-audio-1-5-261128 预置音色列表

本页整理火山方舟 Doubao Seed Audio 1.5（`doubao-seed-audio-1-5-261128`）支持的 **豆包语音合成 2.0 平台预置音色**（共 473 个，其中中文 / 方言 / 多语种音色 283 个、外语音色 190 个）。

使用方式：在 [多模态参考生音频](/doubao-seed-audio-1-5-261128-reference-to-audio) 请求的 `content[].audio_url.url` 中，为表中 `speaker_id` 拼接 `speaker://` 前缀并将 `role` 设为 `reference_audio`（每个预置音色占用 1 个参考音频名额，单次请求音频与音色合计最多 6 个）：

```json
{
  "type": "audio_url",
  "audio_url": {
    "url": "speaker://zh_female_vv_uranus_bigtts"
  },
  "role": "reference_audio"
}
```

:::tip
中文音色同时具备一定英文能力，但纯外语场景建议优先选用下方「外语预置音色」；如单次请求引用多个预置音色，在提示词中按出现顺序用 `@音频1`、`@音频2` 绑定角色。
:::

## 中文 / 方言 / 多语种预置音色（283 个）

| 序号 | 场景 | 音色名称 | `speaker_id`（调用时加 `speaker://` 前缀） | 语种 / 方言 | 特殊标签 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 通用场景 | 团子 2.0 | `zh_female_tuanzi_uranus_bigtts` | 中文 | — |
| 2 | 通用场景 | Vivi 2.0 | `zh_female_vv_uranus_bigtts` | 语种：中文、日文、印尼、墨西哥西班牙语、支持30+语种识别；方言：粤语、上海、河南、北京、天津、四川、陕西、东北 | — |
| 3 | 通用场景 | 小何 2.0 | `zh_female_xiaohe_uranus_bigtts` | 语种：中文、支持30+语种识别；方言：粤语、上海、河南、北京、天津、四川、陕西、东北 | — |
| 4 | 通用场景 | 云舟 2.0 | `zh_male_m191_uranus_bigtts` | 语种：中文、支持30+语种识别；方言：粤语、上海、河南、北京、天津、四川、陕西、东北 | — |
| 5 | 通用场景 | 小天 2.0 | `zh_male_taocheng_uranus_bigtts` | 语种：中文、支持30+语种识别；方言：粤语、上海、河南、北京、天津、四川、陕西、东北 | — |
| 6 | 通用场景 | 刘飞 2.0 | `zh_male_liufei_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 7 | 通用场景 | 魅力苏菲 2.0 | `zh_female_sophie_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 8 | 通用场景 | 清新女声 2.0 | `zh_female_qingxinnvsheng_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 9 | 角色扮演 | 知性灿灿 2.0 | `zh_female_cancan_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 10 | 角色扮演 | 撒娇学妹 2.0 | `zh_female_sajiaoxuemei_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 11 | 通用场景 | 甜美小源 2.0 | `zh_female_tianmeixiaoyuan_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 12 | 通用场景 | 甜美桃子 2.0 | `zh_female_tianmeitaozi_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 13 | 通用场景 | 爽快思思 2.0 | `zh_female_shuangkuaisisi_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 14 | 视频配音 | 佩奇猪 2.0 | `zh_female_peiqi_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 15 | 通用场景 | 邻家女孩 2.0 | `zh_female_linjianvhai_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 16 | 通用场景 | 少年梓辛 2.0 | `zh_male_shaonianzixin_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 17 | 视频配音 | 猴哥 2.0 | `zh_male_sunwukong_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 18 | 教育场景 | Tina老师 2.0 | `zh_female_yingyujiaoxue_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 19 | 客服场景 | 暖阳女声 2.0 | `zh_female_kefunvsheng_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 20 | 有声阅读 | 儿童绘本 2.0 | `zh_female_xiaoxue_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 21 | 视频配音 | 大壹 2.0 | `zh_male_dayi_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 22 | 视频配音 | 黑猫侦探社咪仔 2.0 | `zh_female_mizai_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 23 | 视频配音 | 鸡汤女 2.0 | `zh_female_jitangnv_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 24 | 通用场景 | 魅力女友 2.0 | `zh_female_meilinvyou_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 25 | 视频配音 | 流畅女声 2.0 | `zh_female_liuchangnv_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 26 | 视频配音 | 儒雅逸辰 2.0 | `zh_male_ruyayichen_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 27 | 通用场景 | 温柔妈妈 2.0 | `zh_female_wenroumama_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 28 | 通用场景 | 解说小明 2.0 | `zh_male_jieshuoxiaoming_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 29 | 通用场景 | TVB女声 2.0 | `zh_female_tvbnv_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 30 | 通用场景 | 译制片男 2.0 | `zh_male_yizhipiannan_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 31 | 通用场景 | 俏皮女声 2.0 | `zh_female_qiaopinv_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 32 | 角色扮演 | 直率英子 2.0 | `zh_female_zhishuaiyingzi_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 33 | 通用场景 | 邻家男孩 2.0 | `zh_male_linjiananhai_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 34 | 角色扮演 | 四郎 2.0 | `zh_male_silang_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 35 | 通用场景 | 儒雅青年 2.0 | `zh_male_ruyaqingnian_uranus_bigtts` | 中文、支持30+语种识别 | 番茄小说同款,豆包同款,剪映同款 |
| 36 | 角色扮演 | 擎苍 2.0 | `zh_male_qingcang_uranus_bigtts` | 中文、支持30+语种识别 | 番茄小说同款,豆包同款,抖音同款,剪映同款 |
| 37 | 角色扮演 | 熊二 2.0 | `zh_male_xionger_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 38 | 角色扮演 | 樱桃丸子 2.0 | `zh_female_yingtaowanzi_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 39 | 通用场景 | 温暖阿虎 2.0 | `zh_male_wennuanahu_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 40 | 通用场景 | 奶气萌娃 2.0 | `zh_male_naiqimengwa_uranus_bigtts` | 中文、支持30+语种识别 | 剪映同款,豆包同款 |
| 41 | 通用场景 | 婆婆 2.0 | `zh_female_popo_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 42 | 通用场景 | 高冷御姐 2.0 | `zh_female_gaolengyujie_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 43 | 通用场景 | 傲娇霸总 2.0 | `zh_male_aojiaobazong_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 44 | 角色扮演 | 懒音绵宝 2.0 | `zh_male_lanyinmianbao_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 45 | 通用场景 | 反卷青年 2.0 | `zh_male_fanjuanqingnian_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 46 | 通用场景 | 温柔淑女 2.0 | `zh_female_wenroushunv_uranus_bigtts` | 中文、支持30+语种识别 | 番茄小说同款,豆包同款,剪映同款 |
| 47 | 角色扮演 | 古风少御 2.0 | `zh_female_gufengshaoyu_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 48 | 通用场景 | 活力小哥 2.0 | `zh_male_huolixiaoge_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 49 | 有声阅读 | 霸气青叔 2.0 | `zh_male_baqiqingshu_uranus_bigtts` | 中文、支持30+语种识别 | 番茄小说同款,豆包同款,剪映同款 |
| 50 | 有声阅读 | 悬疑解说 2.0 | `zh_male_xuanyijieshuo_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 51 | 通用场景 | 萌丫头 2.0 | `zh_female_mengyatou_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 52 | 通用场景 | 贴心女声 2.0 | `zh_female_tiexinnvsheng_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 53 | 通用场景 | 鸡汤妹妹 2.0 | `zh_female_jitangmei_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款 |
| 54 | 通用场景 | 磁性解说男声 2.0 | `zh_male_cixingjieshuonan_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 55 | 通用场景 | 亮嗓萌仔 2.0 | `zh_male_liangsangmengzai_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 56 | 通用场景 | 开朗姐姐 2.0 | `zh_female_kailangjiejie_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 57 | 通用场景 | 高冷沉稳 2.0 | `zh_male_gaolengchenwen_uranus_bigtts` | 中文、支持30+语种识别 | 猫箱同款 |
| 58 | 通用场景 | 深夜播客 2.0 | `zh_male_shenyeboke_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 59 | 角色扮演 | 鲁班七号 2.0 | `zh_male_lubanqihao_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 60 | 通用场景 | 娇喘女声 2.0 | `zh_female_jiaochuannv_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 61 | 角色扮演 | 林潇 2.0 | `zh_female_linxiao_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 62 | 角色扮演 | 玲玲姐姐 2.0 | `zh_female_lingling_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 63 | 角色扮演 | 春日部姐姐 2.0 | `zh_female_chunribu_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款,剪映同款 |
| 64 | 角色扮演 | 唐僧 2.0 | `zh_male_tangseng_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,豆包同款 |
| 65 | 角色扮演 | 庄周 2.0 | `zh_male_zhuangzhou_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 66 | 通用场景 | 开朗弟弟 2.0 | `zh_male_kailangdidi_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 67 | 角色扮演 | 猪八戒 2.0 | `zh_male_zhubajie_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款,剪映同款 |
| 68 | 角色扮演 | 感冒电音姐姐 2.0 | `zh_female_ganmaodianyin_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 69 | 通用场景 | 谄媚女声 2.0 | `zh_female_chanmeinv_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 70 | 角色扮演 | 女雷神 2.0 | `zh_female_nvleishen_uranus_bigtts` | 中文、支持30+语种识别 | 剪映同款,豆包同款 |
| 71 | 通用场景 | 亲切女声 2.0 | `zh_female_qinqienv_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 72 | 通用场景 | 快乐小东 2.0 | `zh_male_kuailexiaodong_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 73 | 通用场景 | 开朗学长 2.0 | `zh_male_kailangxuezhang_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 74 | 通用场景 | 悠悠君子 2.0 | `zh_male_youyoujunzi_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 75 | 通用场景 | 文静毛毛 2.0 | `zh_female_wenjingmaomao_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 76 | 通用场景 | 知性女声 2.0 | `zh_female_zhixingnv_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 77 | 通用场景 | 清爽男大 2.0 | `zh_male_qingshuangnanda_uranus_bigtts` | 中文、支持30+语种识别 | 豆包同款 |
| 78 | 通用场景 | 渊博小叔 2.0 | `zh_male_yuanboxiaoshu_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 79 | 通用场景 | 阳光青年 2.0 | `zh_male_yangguangqingnian_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 80 | 通用场景 | 清澈梓梓 2.0 | `zh_female_qingchezizi_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 81 | 通用场景 | 甜美悦悦 2.0 | `zh_female_tianmeiyueyue_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 82 | 通用场景 | 心灵鸡汤 2.0 | `zh_female_xinlingjitang_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 83 | 通用场景 | 温柔小哥 2.0 | `zh_male_wenrouxiaoge_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 84 | 通用场景 | 柔美女友 2.0 | `zh_female_roumeinvyou_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 85 | 通用场景 | 东方浩然 2.0 | `zh_male_dongfanghaoran_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 86 | 通用场景 | 温柔小雅 2.0 | `zh_female_wenrouxiaoya_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 87 | 通用场景 | 天才童声 2.0 | `zh_male_tiancaitongsheng_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 88 | 角色扮演 | 武则天 2.0 | `zh_female_wuzetian_uranus_bigtts` | 中文、支持30+语种识别 | 剪映同款 |
| 89 | 角色扮演 | 顾姐 2.0 | `zh_female_gujie_uranus_bigtts` | 中文、支持30+语种识别 | 抖音同款,剪映同款 |
| 90 | 通用场景 | 广告解说 2.0 | `zh_male_guanggaojieshuo_uranus_bigtts` | 中文、支持30+语种识别 | 剪映同款 |
| 91 | 有声阅读 | 少儿故事 2.0 | `zh_female_shaoergushi_uranus_bigtts` | 中文、支持30+语种识别 | — |
| 92 | 客服场景 | 客服婉君 2.0 | `ICL_uranus_zh_female_kefuwanjun_tob` | 中文 | — |
| 93 | 客服场景 | 营销小楠 2.0 | `ICL_uranus_zh_female_yingxiaokefu_v2_tob` | 中文 | — |
| 94 | 客服场景 | 客服阿诚 2.0 | `ICL_uranus_zh_male_zhuanyefuwu_xiaodai_tob` | 中文 | — |
| 95 | 客服场景 | 沉稳悠悠 2.0 | `ICL_uranus_zh_female_cuishouxieshang_tob` | 中文 | — |
| 96 | 客服场景 | 外呼阿明 2.0 | `ICL_uranus_zh_male_cuishoutixing_dongbei_tob` | 中文 | — |
| 97 | 客服场景 | 活力小满 2.0 | `ICL_uranus_zh_female_kefuhuoliyingxiao_v1_tob` | 中文 | — |
| 98 | 客服场景 | 凌厉霜霜 2.0 | `ICL_uranus_zh_female_kefuyanlicuishou_v1_tob` | 中文 | — |
| 99 | 客服场景 | 客服书涵 2.0 | `ICL_uranus_zh_female_guwenzhuanhua_4vo_v1_tob` | 中文 | — |
| 100 | 角色扮演,S2S-SC | 傲娇女友 2.0 | `ICL_uranus_zh_female_aojiaonvyou_tob` | 中文 | 豆包同款,猫箱同款 |
| 101 | 角色扮演 | 傲慢娇声 2.0 | `ICL_uranus_zh_female_aomanjiaosheng_tob` | 中文 | 猫箱同款 |
| 102 | 角色扮演 | 邪魅女王 2.0 | `ICL_uranus_zh_female_xiemeinvwang_tob` | 中文 | — |
| 103 | 角色扮演,S2S-SC | 病娇姐姐 2.0 | `ICL_uranus_zh_female_bingjiaojiejie_tob` | 中文 | 豆包同款,猫箱同款 |
| 104 | 角色扮演 | 病娇萌妹 2.0 | `ICL_uranus_zh_female_bingjiaomengmei_tob` | 中文 | 猫箱同款 |
| 105 | 角色扮演 | 病弱少女 2.0 | `ICL_uranus_zh_female_bingruoshaonv_tob` | 中文 | — |
| 106 | 角色扮演 | 成熟温柔 2.0 | `ICL_uranus_zh_female_chengshuwenrou_tob` | 中文 | 猫箱同款 |
| 107 | 角色扮演,S2S-SC | 成熟姐姐 2.0 | `ICL_uranus_zh_female_chengshujiejie_tob` | 中文 | 豆包同款,猫箱同款 |
| 108 | 角色扮演 | 纯真少女 2.0 | `ICL_uranus_zh_female_chunzhenshaonv_tob` | 中文 | 豆包同款 |
| 109 | 通用场景 | 纯澈女生 2.0 | `ICL_uranus_zh_female_chunchenvsheng_tob` | 中文 | — |
| 110 | 角色扮演 | 妩媚可人 2.0 | `ICL_uranus_zh_female_wumeikeren_tob` | 中文 | — |
| 111 | 客服场景 | 乖巧可儿 2.0 | `ICL_uranus_zh_female_guaiqiaokeer_tob` | 中文 | — |
| 112 | 视频配音 | 和蔼奶奶 2.0 | `ICL_uranus_zh_female_heainainai_tob` | 中文 | — |
| 113 | 角色扮演 | 活泼刁蛮 2.0 | `ICL_uranus_zh_female_huopodiaoman_tob` | 中文 | 猫箱同款 |
| 114 | 角色扮演 | 活泼女孩 2.0 | `ICL_uranus_zh_female_huoponvhai_tob` | 中文 | — |
| 115 | 角色扮演 | 娇憨女王 2.0 | `ICL_uranus_zh_female_jiaohannvwang_tob` | 中文 | 猫箱同款 |
| 116 | 角色扮演 | 娇弱萝莉 2.0 | `ICL_uranus_zh_female_jiaoruoluoli_tob` | 中文 | 猫箱同款 |
| 117 | 角色扮演 | 假小子 2.0 | `ICL_uranus_zh_female_jiaxiaozi_tob` | 中文 | 豆包同款,猫箱同款 |
| 118 | 角色扮演 | 精灵向导 2.0 | `ICL_uranus_zh_female_jinglingxiangdao_tob` | 中文 | 豆包同款 |
| 119 | 客服场景 | 开朗婷婷 2.0 | `ICL_uranus_zh_female_kailangtingting_tob` | 中文 | — |
| 120 | 客服场景 | 外呼凌凌 2.0 | `ICL_uranus_zh_female_kefunvshengwenhecuishou_tob` | 中文 | — |
| 121 | 客服场景 | 开心小鸿 2.0 | `ICL_uranus_zh_female_kaixinxiaohong_tob` | 中文 | — |
| 122 | 角色扮演,S2S-SC | 可爱女生 2.0 | `ICL_uranus_zh_female_keainvsheng_tob` | 中文 | 猫箱同款 |
| 123 | 客服场景 | 灵动欣欣 2.0 | `ICL_uranus_zh_female_lingdongxinxin_tob` | 中文 | — |
| 124 | 视频配音 | 邻居阿姨 2.0 | `ICL_uranus_zh_female_linjuayi_tob` | 中文 | — |
| 125 | 角色扮演 | 甜美娇俏 2.0 | `ICL_uranus_zh_female_tianmeijiaoqiao_tob` | 中文 | 猫箱同款 |
| 126 | 角色扮演 | 清冷高雅 2.0 | `ICL_uranus_zh_female_qinglenggaoya_tob` | 中文 | 猫箱同款 |
| 127 | 客服场景 | 理性圆子 2.0 | `ICL_uranus_zh_female_lixingyuanzi_tob` | 中文 | — |
| 128 | 角色扮演 | 性感魅惑 2.0 | `ICL_uranus_zh_female_xingganmeihuo_tob` | 中文 | — |
| 129 | 客服场景 | 暖心茜茜 2.0 | `ICL_uranus_zh_female_nuanxinqianqian_tob` | 中文 | — |
| 130 | 角色扮演,S2S-SC | 暖心学姐 2.0 | `ICL_uranus_zh_female_nuanxinxuejie_tob` | 中文 | 猫箱同款 |
| 131 | 客服场景 | 清甜莓莓 2.0 | `ICL_uranus_zh_female_qingtianmeimei_tob` | 中文 | — |
| 132 | 客服场景 | 清甜桃桃 2.0 | `ICL_uranus_zh_female_qingtiantaotao_tob` | 中文 | — |
| 133 | 客服场景 | 清晰小雪 2.0 | `ICL_uranus_zh_female_qingxixiaoxue_tob` | 中文 | — |
| 134 | 视频配音 | 倾心少女 2.0 | `ICL_uranus_zh_female_qingxinshaonv_tob` | 中文 | — |
| 135 | 角色扮演 | 柔骨魂师 2.0 | `ICL_uranus_zh_female_rouguhunshi_tob` | 中文 | 猫箱同款 |
| 136 | 客服场景 | 软萌糖糖 2.0 | `ICL_uranus_zh_female_ruanmengtangtang_tob` | 中文 | — |
| 137 | 客服场景 | 软萌团子 2.0 | `ICL_uranus_zh_female_ruanmengtuanzi_tob` | 中文 | — |
| 138 | 角色扮演 | 甜美活泼 2.0 | `ICL_uranus_zh_female_tianmeihuopo_tob` | 中文 | 猫箱同款 |
| 139 | 客服场景 | 甜美小橘 2.0 | `ICL_uranus_zh_female_tianmeixiaoju_tob` | 中文 | — |
| 140 | 客服场景 | 甜美小雨 2.0 | `ICL_uranus_zh_female_tianmeixiaoyu_tob` | 中文 | — |
| 141 | 角色扮演 | 调皮公主 2.0 | `ICL_uranus_zh_female_tiaopigongzhu_tob` | 中文 | 猫箱同款 |
| 142 | 角色扮演,S2S-SC | 贴心女友 2.0 | `ICL_uranus_zh_female_tiexinnvyou_tob` | 中文 | 豆包同款,猫箱同款 |
| 143 | 通用场景 | 温柔女神 2.0 | `ICL_uranus_zh_female_wenrounvshen_tob` | 中文 | 豆包同款 |
| 144 | 通用场景,S2S-SC | 温柔文雅 2.0 | `ICL_uranus_zh_female_wenrouwenya_tob` | 中文 | 猫箱同款 |
| 145 | 通用场景 | 知心姐姐 2.0 | `ICL_uranus_zh_female_zhixinjiejie_tob` | 中文 | — |
| 146 | 角色扮演,S2S-SC | 妩媚御姐 2.0 | `ICL_uranus_zh_female_wumeiyujie_tob` | 中文 | 豆包同款 |
| 147 | 通用场景 | 元气甜妹 2.0 | `ICL_uranus_zh_female_yuanqitianmei_tob` | 中文 | — |
| 148 | 角色扮演 | 邪魅御姐 2.0 | `ICL_uranus_zh_female_xiemeiyujie_tob` | 中文 | — |
| 149 | 角色扮演,S2S-SC | 性感御姐 2.0 | `ICL_uranus_zh_female_xingganyujie_tob` | 中文 | 豆包同款,猫箱同款 |
| 150 | 客服场景 | 秀丽倩倩 2.0 | `ICL_uranus_zh_female_xiuliqianqian_tob` | 中文 | — |
| 151 | 通用场景 | 贴心闺蜜 2.0 | `ICL_uranus_zh_female_tiexinguimi_tob` | 中文 | — |
| 152 | 通用场景 | 贴心妹妹 2.0 | `ICL_uranus_zh_female_tiexinmeimei_tob` | 中文 | — |
| 153 | 通用场景 | 温柔白月光 2.0 | `ICL_uranus_zh_female_wenroubaiyueguang_tob` | 中文 | — |
| 154 | 通用场景 | 初恋女友 2.0 | `ICL_uranus_zh_female_chuliannvyou_tob` | 中文 | — |
| 155 | 通用场景 | 知性温婉 2.0 | `ICL_uranus_zh_female_zhixingwenwan_tob` | 中文 | 猫箱同款 |
| 156 | 角色扮演,S2S-SC | 傲气凌人 2.0 | `ICL_uranus_zh_male_aoqilingren_tob` | 中文 | 猫箱同款 |
| 157 | 角色扮演 | 黯刃秦主 2.0 | `ICL_uranus_zh_male_anrenqinzhu_tob` | 中文 | 豆包同款 |
| 158 | 角色扮演,S2S-SC | 傲娇公子 2.0 | `ICL_uranus_zh_male_aojiaogongzi_tob` | 中文 | — |
| 159 | 角色扮演,S2S-SC | 傲娇精英 2.0 | `ICL_uranus_zh_male_aojiaojingying_tob` | 中文 | — |
| 160 | 角色扮演 | 傲慢青年 2.0 | `ICL_uranus_zh_male_aomanqingnian_tob` | 中文 | — |
| 161 | 角色扮演,S2S-SC | 傲慢少爷 2.0 | `ICL_uranus_zh_male_aomanshaoye_tob` | 中文 | 豆包同款,猫箱同款 |
| 162 | 角色扮演 | 枕边低语 2.0 | `ICL_uranus_zh_male_zhenbiandiyu_tob` | 中文 | 抖音同款 |
| 163 | 角色扮演,S2S-SC | 霸道少爷 2.0 | `ICL_uranus_zh_male_badaoshaoye_tob` | 中文 | — |
| 164 | 角色扮演 | 霸道总裁 2.0 | `ICL_uranus_zh_male_badaozongcai_tob` | 中文 | — |
| 165 | 角色扮演,S2S-SC | 病娇白莲 2.0 | `ICL_uranus_zh_male_bingjiaobailian_tob` | 中文 | 猫箱同款 |
| 166 | 角色扮演,S2S-SC | 病娇弟弟 2.0 | `ICL_uranus_zh_male_bingjiaodidi_tob` | 中文 | 豆包同款,猫箱同款 |
| 167 | 角色扮演 | 病娇哥哥 2.0 | `ICL_uranus_zh_male_bingjiaogege_tob` | 中文 | 豆包同款,猫箱同款 |
| 168 | 角色扮演 | 病娇男友 2.0 | `ICL_uranus_zh_male_bingjiaonanyou_tob` | 中文 | — |
| 169 | 角色扮演 | 病娇少年 2.0 | `ICL_uranus_zh_male_bingjiaoshaonian_tob` | 中文 | — |
| 170 | 角色扮演 | 病弱公子 2.0 | `ICL_uranus_zh_male_bingruogongzi_tob` | 中文 | 豆包同款 |
| 171 | 角色扮演 | 病弱少年 2.0 | `ICL_uranus_zh_male_bingruoshaonian_tob` | 中文 | — |
| 172 | 角色扮演 | 不羁青年 2.0 | `ICL_uranus_zh_male_bujiqingnian_tob` | 中文 | — |
| 173 | 视频配音 | 醇厚低音 2.0 | `ICL_uranus_zh_male_chunhoudiyin_tob` | 中文 | — |
| 174 | 视频配音 | 咆哮小哥 2.0 | `ICL_uranus_zh_male_paoxiaoxiaoge_tob` | 中文 | — |
| 175 | 通用场景 | 炀炀 2.0 | `ICL_uranus_zh_male_yangyang_tob` | 中文 | — |
| 176 | 角色扮演 | 孱弱少爷 2.0 | `ICL_uranus_zh_male_chanruoshaoye_tob` | 中文 | — |
| 177 | 角色扮演,S2S-SC | 成熟总裁 2.0 | `ICL_uranus_zh_male_chengshuzongcai_tob` | 中文 | — |
| 178 | 客服场景 | 沉稳明仔 2.0 | `ICL_uranus_zh_male_chenwenmingzai_tob` | 中文 | — |
| 179 | 角色扮演 | 清逸苏感 2.0 | `ICL_uranus_zh_male_qingyisugan_tob` | 中文 | 猫箱同款 |
| 180 | 角色扮演 | 纯真学弟 2.0 | `ICL_uranus_zh_male_chunzhenxuedi_tob` | 中文 | 豆包同款,猫箱同款 |
| 181 | 角色扮演,S2S-SC | 磁性男嗓 2.0 | `ICL_uranus_zh_male_cixingnansang_tob` | 中文 | — |
| 182 | 角色扮演 | 醋精男生 2.0 | `ICL_uranus_zh_male_cujingnansheng_tob` | 中文 | — |
| 183 | 角色扮演,S2S-SC | 醋精男友 2.0 | `ICL_uranus_zh_male_cujingnanyou_tob` | 中文 | — |
| 184 | 角色扮演 | 低音沉郁 2.0 | `ICL_uranus_zh_male_diyinchenyu_tob` | 中文 | — |
| 185 | 角色扮演,S2S-SC | 风发少年 2.0 | `ICL_uranus_zh_male_fengfashaonian_tob` | 中文 | — |
| 186 | 有声阅读 | 儒雅公子 2.0 | `ICL_uranus_zh_male_ruyagongzi_tob` | 中文 | — |
| 187 | 角色扮演,S2S-SC | 腹黑公子 2.0 | `ICL_uranus_zh_male_fuheigongzi_tob` | 中文 | 猫箱同款 |
| 188 | 角色扮演 | 干净少年 2.0 | `ICL_uranus_zh_male_ganjingshaonian_tob` | 中文 | — |
| 189 | 角色扮演 | 高冷总裁 2.0 | `ICL_uranus_zh_male_gaolengzongcai_tob` | 中文 | — |
| 190 | 角色扮演 | 孤傲公子 2.0 | `ICL_uranus_zh_male_guaogongzi_tob` | 中文 | 豆包同款 |
| 191 | 角色扮演 | 孤高公子 2.0 | `ICL_uranus_zh_male_gugaogongzi_tob` | 中文 | — |
| 192 | 角色扮演 | 诡异神秘 2.0 | `ICL_uranus_zh_male_guiyishenmi_tob` | 中文 | 猫箱同款 |
| 193 | 角色扮演 | 固执病娇 2.0 | `ICL_uranus_zh_male_guzhibingjiao_tob` | 中文 | 猫箱同款 |
| 194 | 角色扮演 | 憨厚敦实 2.0 | `ICL_uranus_zh_male_hanhoudunshi_tob` | 中文 | 猫箱同款 |
| 195 | 角色扮演 | 活力青年 2.0 | `ICL_uranus_zh_male_huoliqingnian_tob` | 中文 | — |
| 196 | 角色扮演 | 活泼男友 2.0 | `ICL_uranus_zh_male_huoponanyou_tob` | 中文 | — |
| 197 | 通用场景 | 活泼爽朗 2.0 | `ICL_uranus_zh_male_huoposhuanglang_tob` | 中文 | 猫箱同款 |
| 198 | 角色扮演 | 胡子叔叔 2.0 | `ICL_uranus_zh_male_huzishushu_tob` | 中文 | — |
| 199 | 角色扮演 | 机甲智能 2.0 | `ICL_uranus_zh_male_jijiazhineng_tob` | 中文 | — |
| 200 | 角色扮演 | 精英青年 2.0 | `ICL_uranus_zh_male_jingyingqingnian_tob` | 中文 | — |
| 201 | 角色扮演 | 俊逸公子 2.0 | `ICL_uranus_zh_male_junyigongzi_tob` | 中文 | — |
| 202 | 通用场景 | 开朗轻快 2.0 | `ICL_uranus_zh_male_kailangqingkuai_tob` | 中文 | 猫箱同款 |
| 203 | 角色扮演 | 开朗青年 2.0 | `ICL_uranus_zh_male_kailangqingnian_tob` | 中文 | — |
| 204 | 角色扮演 | 蓝银草魂师 2.0 | `ICL_uranus_zh_male_lanyincaohunshi_tob` | 中文 | 猫箱同款 |
| 205 | 角色扮演 | 冷傲总裁 2.0 | `ICL_uranus_zh_male_lengaozongcai_tob` | 中文 | — |
| 206 | 角色扮演 | 冷淡疏离 2.0 | `ICL_uranus_zh_male_lengdanshuli_tob` | 中文 | 猫箱同款 |
| 207 | 角色扮演 | 冷峻高智 2.0 | `ICL_uranus_zh_male_lengjungaozhi_tob` | 中文 | — |
| 208 | 角色扮演 | 冷峻上司 2.0 | `ICL_uranus_zh_male_lengjunshangsi_tob` | 中文 | 豆包同款,猫箱同款 |
| 209 | 通用场景 | 冷酷哥哥 2.0 | `ICL_uranus_zh_male_lengkugege_tob` | 中文 | 豆包同款 |
| 210 | 角色扮演 | 冷脸兄长 2.0 | `ICL_uranus_zh_male_lenglianxiongzhang_tob` | 中文 | — |
| 211 | 角色扮演 | 冷脸学霸 2.0 | `ICL_uranus_zh_male_lenglianxueba_tob` | 中文 | — |
| 212 | 角色扮演 | 冷漠男友 2.0 | `ICL_uranus_zh_male_lengmonanyou_tob` | 中文 | — |
| 213 | 角色扮演 | 冷漠兄长 2.0 | `ICL_uranus_zh_male_lengmoxiongzhang_tob` | 中文 | — |
| 214 | 角色扮演 | 凌云青年 2.0 | `ICL_uranus_zh_male_lingyunqingnian_tob` | 中文 | — |
| 215 | 角色扮演 | 清冷矜贵 2.0 | `ICL_uranus_zh_male_qinglengjingui_tob` | 中文 | 猫箱同款 |
| 216 | 角色扮演 | 绿茶小哥 2.0 | `ICL_uranus_zh_male_lvchaxiaoge_tob` | 中文 | 猫箱同款 |
| 217 | 角色扮演 | 懵懂青年 2.0 | `ICL_uranus_zh_male_mengdongqingnian_tob` | 中文 | — |
| 218 | 角色扮演 | 闷油瓶小哥 2.0 | `ICL_uranus_zh_male_menyoupingxiaoge_tob` | 中文 | 豆包同款 |
| 219 | 角色扮演 | 嚣张小哥 2.0 | `ICL_uranus_zh_male_xiaozhangxiaoge_tob` | 中文 | — |
| 220 | 角色扮演 | 粘人男友 2.0 | `ICL_uranus_zh_male_nianrennanyou_tob` | 中文 | — |
| 221 | 有声阅读 | 内敛才俊 2.0 | `ICL_uranus_zh_male_neiliancaijun_tob` | 中文 | — |
| 222 | 通用场景 | 暖心体贴 2.0 | `ICL_uranus_zh_male_nuanxintitie_tob` | 中文 | 猫箱同款 |
| 223 | 角色扮演 | 翩翩公子 2.0 | `ICL_uranus_zh_male_pianpiangongzi_tob` | 中文 | — |
| 224 | 角色扮演 | 沉稳优雅 2.0 | `ICL_uranus_zh_male_chenwenyouya_tob` | 中文 | 猫箱同款 |
| 225 | 角色扮演 | 青涩小生 2.0 | `ICL_uranus_zh_male_qingsexiaosheng_tob` | 中文 | 猫箱同款 |
| 226 | 角色扮演 | 青涩青年 2.0 | `ICL_uranus_zh_male_qingseqingnian_tob` | 中文 | — |
| 227 | 角色扮演 | 清爽少年 2.0 | `ICL_uranus_zh_male_qingshuangshaonian_tob` | 中文 | — |
| 228 | 客服场景 | 清新波波 2.0 | `ICL_uranus_zh_male_qingxinbobo_tob` | 中文 | — |
| 229 | 角色扮演 | 亲切青年 2.0 | `ICL_uranus_zh_male_qinqieqingnian_tob` | 中文 | — |
| 230 | 客服场景 | 亲切小卓 2.0 | `ICL_uranus_zh_male_qinqiexiaozhuo_tob` | 中文 | — |
| 231 | 角色扮演 | 清朗温润 2.0 | `ICL_uranus_zh_male_qinglangwenrun_tob` | 中文 | 猫箱同款 |
| 232 | 角色扮演 | 热血少年 2.0 | `ICL_uranus_zh_male_rexueshaonian_tob` | 中文 | — |
| 233 | 角色扮演 | 儒雅才俊 2.0 | `ICL_uranus_zh_male_ruyacaijun_tob` | 中文 | 猫箱同款 |
| 234 | 角色扮演 | 儒雅君子 2.0 | `ICL_uranus_zh_male_ruyajunzi_tob` | 中文 | — |
| 235 | 角色扮演 | 儒雅总裁 2.0 | `ICL_uranus_zh_male_ruyazongcai_tob` | 中文 | — |
| 236 | 角色扮演 | 撒娇男生 2.0 | `ICL_uranus_zh_male_sajiaonansheng_tob` | 中文 | — |
| 237 | 角色扮演 | 撒娇男友 2.0 | `ICL_uranus_zh_male_sajiaonanyou_tob` | 中文 | — |
| 238 | 角色扮演 | 撒娇粘人 2.0 | `ICL_uranus_zh_male_sajiaonianren_tob` | 中文 | 猫箱同款 |
| 239 | 角色扮演 | 洒脱青年 2.0 | `ICL_uranus_zh_male_satuoqingnian_tob` | 中文 | — |
| 240 | 角色扮演 | 少年将军 2.0 | `ICL_uranus_zh_male_shaonianjiangjun_tob` | 中文 | 豆包同款,猫箱同款 |
| 241 | 角色扮演 | 深沉总裁 2.0 | `ICL_uranus_zh_male_shenchenzongcai_tob` | 中文 | — |
| 242 | 通用场景 | 机灵小伙 2.0 | `ICL_uranus_zh_male_jilingxiaohuo_tob` | 中文 | — |
| 243 | 角色扮演 | 神秘法师 2.0 | `ICL_uranus_zh_male_shenmifashi_tob` | 中文 | 豆包同款,猫箱同款 |
| 244 | 通用场景 | 率真小伙 2.0 | `ICL_uranus_zh_male_shuaizhenxiaohuo_tob` | 中文 | 猫箱同款 |
| 245 | 客服场景 | 爽朗小阳 2.0 | `ICL_uranus_zh_male_shuanglangxiaoyang_tob` | 中文 | — |
| 246 | 角色扮演 | 低沉缱绻 2.0 | `ICL_uranus_zh_male_dichenqianquan_tob` | 中文 | 猫箱同款 |
| 247 | 角色扮演 | 斯文青年 2.0 | `ICL_uranus_zh_male_siwenqingnian_tob` | 中文 | — |
| 248 | 角色扮演 | 甜系男友 2.0 | `ICL_uranus_zh_male_tianxinanyou_tob` | 中文 | — |
| 249 | 角色扮演 | 贴心男友 2.0 | `ICL_uranus_zh_male_tiexinnanyou_tob` | 中文 | 豆包同款,猫箱同款 |
| 250 | 角色扮演 | 温柔男同桌 2.0 | `ICL_uranus_zh_male_wenrounantongzhuo_tob` | 中文 | 豆包同款,猫箱同款 |
| 251 | 角色扮演 | 温柔男友 2.0 | `ICL_uranus_zh_male_wenrounanyou_tob` | 中文 | — |
| 252 | 角色扮演 | 温柔学长 2.0 | `ICL_uranus_zh_male_wenrouxuezhang_tob` | 中文 | — |
| 253 | 角色扮演 | 温润学者 2.0 | `ICL_uranus_zh_male_wenrunxuezhe_tob` | 中文 | — |
| 254 | 角色扮演 | 温顺少年 2.0 | `ICL_uranus_zh_male_wenshunshaonian_tob` | 中文 | — |
| 255 | 角色扮演 | 寡言小哥 2.0 | `ICL_uranus_zh_male_guayanxiaoge_tob` | 中文 | 猫箱同款 |
| 256 | 角色扮演 | 小侯爷 2.0 | `ICL_uranus_zh_male_xiaohouye_tob` | 中文 | — |
| 257 | 角色扮演 | 奶气小生 2.0 | `ICL_uranus_zh_male_naiqixiaosheng_tob` | 中文 | 豆包同款 |
| 258 | 角色扮演 | 潇洒随性 2.0 | `ICL_uranus_zh_male_xiaosasuixing_tob` | 中文 | 猫箱同款 |
| 259 | 角色扮演 | 温柔内敛 2.0 | `ICL_uranus_zh_male_wenrouneilian_tob` | 中文 | 猫箱同款 |
| 260 | 角色扮演 | 学霸男同桌 2.0 | `ICL_uranus_zh_male_xuebanantongzhuo_tob` | 中文 | 豆包同款,猫箱同款 |
| 261 | 角色扮演 | 学霸同桌 2.0 | `ICL_uranus_zh_male_xuebatongzhuo_tob` | 中文 | — |
| 262 | 客服场景 | 阳光洋洋 2.0 | `ICL_uranus_zh_male_yangguangyangyang_tob` | 中文 | — |
| 263 | 有声阅读 | 温暖少年 2.0 | `ICL_uranus_zh_male_wennuanshaonian_tob` | 中文 | — |
| 264 | 角色扮演 | 意气少年 2.0 | `ICL_uranus_zh_male_yiqishaonian_tob` | 中文 | — |
| 265 | 角色扮演 | 油腻大叔 2.0 | `ICL_uranus_zh_male_younidashu_tob` | 中文 | — |
| 266 | 角色扮演 | 幽默大爷 2.0 | `ICL_uranus_zh_male_youmodaye_tob` | 中文 | 豆包同款,猫箱同款 |
| 267 | 角色扮演 | 幽默叔叔 2.0 | `ICL_uranus_zh_male_youmoshushu_tob` | 中文 | 豆包同款,猫箱同款 |
| 268 | 角色扮演 | 优柔帮主 2.0 | `ICL_uranus_zh_male_youroubangzhu_tob` | 中文 | 猫箱同款 |
| 269 | 角色扮演 | 优柔公子 2.0 | `ICL_uranus_zh_male_yourougongzi_tob` | 中文 | 豆包同款,猫箱同款 |
| 270 | 角色扮演 | 元气少年 2.0 | `ICL_uranus_zh_male_yuanqishaonian_tob` | 中文 | — |
| 271 | 角色扮演 | 仗剑君子 2.0 | `ICL_uranus_zh_male_zhangjianjunzi_tob` | 中文 | — |
| 272 | 角色扮演 | 仗剑侠客 2.0 | `ICL_uranus_zh_male_zhangjianxiake_tob` | 中文 | — |
| 273 | 角色扮演 | 正直青年 2.0 | `ICL_uranus_zh_male_zhengzhiqingnian_tob` | 中文 | 猫箱同款 |
| 274 | 角色扮演 | 直率青年 2.0 | `ICL_uranus_zh_male_zhishuaiqingnian_tob` | 中文 | — |
| 275 | 角色扮演 | 中二青年 2.0 | `ICL_uranus_zh_male_zhongerqingnian_tob` | 中文 | — |
| 276 | 角色扮演 | 自负青年 2.0 | `ICL_uranus_zh_male_zifuqingnian_tob` | 中文 | — |
| 277 | 角色扮演 | 自信青年 2.0 | `ICL_uranus_zh_male_zixinqingnian_tob` | 中文 | — |
| 278 | 角色扮演 | 天才同桌 2.0 | `ICL_uranus_zh_male_tiancaitongzhuo_tob` | 中文 | — |
| 279 | 客服场景 | 清新沐沐 2.0 | `ICL_uranus_zh_male_qingxinmumu_tob` | 中文 | — |
| 280 | 客服场景 | 温婉珊珊 2.0 | `ICL_uranus_zh_female_wenwanshanshan_tob` | 中文 | — |
| 281 | 客服场景 | 热情艾娜 2.0 | `ICL_uranus_zh_female_reqingaina_tob` | 中文 | — |
| 282 | 角色扮演 | 爽朗少年 2.0 | `ICL_uranus_zh_male_shuanglangshaonian_tob` | 中文 | — |
| 283 | 客服场景 | 轻盈朵朵 2.0 | `ICL_uranus_zh_female_qingyingduoduo_tob` | 中文 | — |

## 外语预置音色（190 个）

| 序号 | 场景 | 音色名称 | `speaker_id`（调用时加 `speaker://` 前缀） | 语种 / 方言 | 特殊标签 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 外语音色 | Tim | `en_male_tim_uranus_bigtts` | 美式英语 | — |
| 2 | 外语音色 | Dacey | `en_female_dacey_uranus_bigtts` | 美式英语 | — |
| 3 | 外语音色 | Stokie | `en_female_stokie_uranus_bigtts` | 美式英语 | — |
| 4 | 外语音色 | Charlie 2.0 | `ICL_uranus_en_female_charlie_tob` | 美式英语 | — |
| 5 | 外语音色 | Ethan 2.0 | `ICL_uranus_en_male_ethan_tob` | 澳洲英语 | — |
| 6 | 外语音色 | Alastor 2.0 | `ICL_uranus_en_male_alastor_tob` | 英式英语 | — |
| 7 | 外语音色 | Chucky 2.0 | `ICL_uranus_en_male_chucky_tob` | 美式英语 | — |
| 8 | 外语音色 | Noah 2.0 | `ICL_uranus_en_male_noah_tob` | 美式英语 | — |
| 9 | 外语音色 | Jigsaw 2.0 | `ICL_uranus_en_male_jigsaw_tob` | 美式英语 | — |
| 10 | 外语音色 | Clown Man 2.0 | `ICL_uranus_en_male_clown_man_tob` | 美式英语 | — |
| 11 | 外语音色 | Cartoon Chef 2.0 | `ICL_uranus_en_male_cartoon_chef_tob` | 美式英语 | — |
| 12 | 外语音色 | Frosty Man 2.0 | `ICL_uranus_en_male_frosty_man_tob` | 美式英语 | 豆包同款 |
| 13 | 外语音色 | The Grinch 2.0 | `ICL_uranus_en_male_the_grinch_tob` | 美式英语 | 豆包同款 |
| 14 | 外语音色 | Kevin McCallister 2.0 | `ICL_uranus_en_male_kevin_mccallister_tob` | 美式英语 | 豆包同款 |
| 15 | 外语音色 | Michael 2.0 | `ICL_uranus_en_male_michael_tob` | 美式英语 | 豆包同款 |
| 16 | 外语音色 | Big Boogie 2.0 | `ICL_uranus_en_male_big_boogie_tob` | 美式英语 | 豆包同款 |
| 17 | 外语音色 | Xavier 2.0 | `ICL_uranus_en_male_xavier_tob` | 美式英语 | — |
| 18 | 外语音色 | Zayne 2.0 | `ICL_uranus_en_male_zayne_tob` | 美式英语 | — |
| 19 | 通用场景,客服场景,外语音色,印尼语 | Cesna | `id_female_cesna_uranus_bigtts` | 印尼语 | — |
| 20 | 通用场景,客服场景,外语音色,印尼语 | Ikbal | `id_male_ikbal_uranus_bigtts` | 印尼语 | — |
| 21 | 通用场景,客服场景,外语音色,越南语 | Hannah | `vi_female_f01507b_uranus_bigtts` | 越南语 | — |
| 22 | 通用场景,外语音色,西班牙语 | Mariano | `es_male_mariano_uranus_bigtts` | 西班牙语 | — |
| 23 | 通用场景,外语音色,西班牙语 | Romina | `es_female_romina_uranus_bigtts` | 西班牙语 | — |
| 24 | 通用场景,外语音色,马来语 | Hazeem | `ms_male_hazeem_uranus_bigtts` | 马来语 | — |
| 25 | 通用场景,外语音色,马来语 | Qis | `ms_female_qis_uranus_bigtts` | 马来语 | — |
| 26 | 通用场景,外语音色,泰语 | Angpao | `th_male_angpao_uranus_bigtts` | 泰语 | — |
| 27 | 通用场景,外语音色,泰语 | Elle | `th_female_elle_uranus_bigtts` | 泰语 | — |
| 28 | 有声阅读,外语音色,泰语 | Cake | `th_female_cake_uranus_bigtts` | 泰语 | — |
| 29 | 有声阅读,外语音色,泰语 | Paran | `th_male_paran_uranus_bigtts` | 泰语 | — |
| 30 | 有声阅读,外语音色,印尼语 | Prisma | `id_female_prisma_uranus_bigtts` | 印尼语 | — |
| 31 | 有声阅读,外语音色,美式英语 | Ryan | `en_male_ryan_uranus_bigtts` | 美式英语 | — |
| 32 | 有声阅读,外语音色,日语 | Yusuke | `ja_male_yusuke_uranus_bigtts` | 日语 | — |
| 33 | 有声阅读,外语音色,菲律宾语 | Jonathan-Palad | `tl_male_jonathan-palad_uranus_bigtts` | 菲律宾语 | — |
| 34 | 有声阅读,外语音色,墨西哥西语 | Migu | `mx_male_migu_uranus_bigtts` | 墨西哥西语 | — |
| 35 | 有声阅读,外语音色,意大利语 | Luca | `it_male_luca_uranus_bigtts` | 意大利语 | — |
| 36 | 有声阅读,外语音色,意大利语 | Enzo2 | `it_male_enzo2_uranus_bigtts` | 意大利语 | — |
| 37 | 有声阅读,外语音色,巴西葡萄牙语 | Eduardo-S | `pt_male_eduardo-s_uranus_bigtts` | 巴西葡萄牙语 | — |
| 38 | 有声阅读,外语音色,西班牙语 | Angel | `es_male_angel_uranus_bigtts` | 西班牙语 | — |
| 39 | 有声阅读,外语音色,西班牙语 | Francisc | `es_male_francisc_uranus_bigtts` | 西班牙语 | — |
| 40 | 通用场景, 视频配音,外语音色,阿拉伯语 | Dina | `ar_female_dina_uranus_bigtts` | 阿拉伯语（埃及口音） | — |
| 41 | 趣味口音,外语音色,阿拉伯语 | Fatma | `ar_female_fatma_uranus_bigtts` | 阿拉伯语 | — |
| 42 | 通用场景,有声阅读,外语音色,阿拉伯语 | Youssef | `ar_male_youssef_uranus_bigtts` | 阿拉伯语 | — |
| 43 | 教学场景, 客服场景,外语音色,德语 | Stella | `de_female_bv081_uranus_bigtts` | 德语 | — |
| 44 | 通用场景, 教学场景,外语音色,德语 | Sven | `de_male_sven_uranus_bigtts` | 德语 | — |
| 45 | 通用场景,有声阅读,美式英语,外语音色 | Rowan | `en_male_adam-imitation_uranus_bigtts` | 美式英语 | — |
| 46 | 通用场景, 教学场景,美式英语,外语音色 | Alberto | `en_male_alberto_uranus_bigtts` | 美式英语 | — |
| 47 | 通用场景, 视频配音,美式英语,外语音色 | Alex | `en_male_alex_uranus_bigtts` | 美式英语 | — |
| 48 | 视频配音,美式英语,外语音色 | Allison | `en_female_allison_uranus_bigtts` | 美式英语 | — |
| 49 | 教学场景, 视频配音,英式英语,外语音色 | Charlotte | `en_female_authoritative-british_uranus_bigtts` | 英式英语 | — |
| 50 | 通用场景,有声阅读,美式英语,外语音色 | Margaret | `en_female_authoritative-informative_uranus_bigtts` | 美式英语 | — |
| 51 | 趣味口音,美式英语,外语音色 | Jones | `en_male_bill-jones_uranus_bigtts` | 美式英语 | — |
| 52 | 通用场景, 视频配音,美式英语,外语音色 | Bill | `en_male_bill_jones_corey_uranus_bigtts` | 美式英语 | — |
| 53 | 通用场景, 视频配音,美式英语,外语音色 | Brad_Pitt | `en_male_brad_pitt_p1_uranus_bigtts` | 美式英语 | — |
| 54 | 通用场景, 视频配音,美式英语,外语音色 | Brittney | `en_female_brittney_uranus_bigtts` | 美式英语 | — |
| 55 | 有声阅读, 客服场景,美式英语,外语音色 | Zoe | `en_female_brittney_pimintel_uranus_bigtts` | 美式英语 | — |
| 56 | 通用场景, 视频配音,美式英语,外语音色 | Adrian | `en_male_bruce_uranus_bigtts` | 美式英语 | — |
| 57 | 趣味口音,美式英语,外语音色 | Leo | `en_male_chandler_p1_uranus_bigtts` | 美式英语 | — |
| 58 | 通用场景, 教学场景,美式英语,外语音色 | Bob | `en_male_cowboy-bob_uranus_bigtts` | 美式英语 | — |
| 59 | 趣味口音, 角色扮演,美式英语,外语音色 | John | `en_male_cowboy_john_b_uranus_bigtts` | 美式英语 | — |
| 60 | 通用场景,有声阅读,美式英语,外语音色 | David | `en_male_david_uranus_bigtts` | 美式英语 | — |
| 61 | 趣味口音, 角色扮演,美式英语,外语音色 | Orion | `en_male_deep-voice_uranus_bigtts` | 美式英语 | — |
| 62 | 有声阅读,美式英语,外语音色 | Julian | `en_male_diyuwenrounan_uranus_bigtts` | 美式英语 | — |
| 63 | 视频配音,美式英语,外语音色 | Harrison | `en_male_evil-guy-oxley_uranus_bigtts` | 美式英语 | — |
| 64 | 趣味口音,美式英语,外语音色 | Jasper | `en_male_excited-male-voice_uranus_bigtts` | 美式英语 | — |
| 65 | 通用场景,有声阅读, 视频配音,英式英语,外语音色 | Alfred | `en_male_father-christmas_uranus_bigtts` | 英式英语 | — |
| 66 | 教学场景, 视频配音,美式英语,外语音色 | Holly | `en_female_female_tutor_ms-jenny_uranus_bigtts` | 美式英语 | — |
| 67 | 通用场景, 教学场景,美式英语,外语音色 | Felix | `en_male_fernando-martinez_uranus_bigtts` | 美式英语 | — |
| 68 | 有声阅读, 角色扮演,美式英语,外语音色 | Godfather | `en_male_godfather_uranus_bigtts` | 美式英语 | — |
| 69 | 角色扮演,美式英语,外语音色 | Gollum | `en_male_gollum_uranus_bigtts` | 美式英语 | — |
| 70 | 通用场景, 视频配音,美式英语,外语音色 | Beau | `en_male_hades_uranus_bigtts` | 美式英语 | — |
| 71 | 教学场景, 视频配音,美式英语,外语音色 | Hayley | `en_female_hayley_uranus_bigtts` | 美式英语 | — |
| 72 | 通用场景, 教学场景, 视频配音,美式英语,外语音色 | Jamie | `en_male_jamie_uranus_bigtts` | 美式英语 | — |
| 73 | 视频配音,美式英语,外语音色 | Jane | `en_female_jane_uranus_bigtts` | 美式英语 | — |
| 74 | 通用场景, 客服场景,美式英语,外语音色 | Jenny | `en_female_jenny_uranus_bigtts` | 美式英语 | — |
| 75 | 趣味口音, 角色扮演,美式英语,外语音色 | Blaze | `en_male_jidongchuanjiaoshi_uranus_bigtts` | 美式英语 | — |
| 76 | 通用场景, 视频配音,美式英语,外语音色 | Jimmy | `en_male_jimmy_uranus_bigtts` | 美式英语 | — |
| 77 | 通用场景,有声阅读, 视频配音,美式英语,外语音色 | Joanne | `en_female_joanne_uranus_bigtts` | 美式英语 | — |
| 78 | 趣味口音, 视频配音,美式英语,外语音色 | Joker | `en_male_joker_uranus_bigtts` | 美式英语 | — |
| 79 | 视频配音,美式英语,外语音色 | Josh | `en_male_josh_uranus_bigtts` | 美式英语 | — |
| 80 | 教学场景, 视频配音,美式英语,外语音色 | Josiah | `en_male_josh_coery_uranus_bigtts` | 美式英语 | — |
| 81 | 教学场景, 视频配音,美式英语,外语音色 | Kevin | `en_male_kevin_uranus_bigtts` | 美式英语 | — |
| 82 | 有声阅读,英式英语,外语音色 | Knightley | `en_male_knightley_uranus_bigtts` | 英式英语 | — |
| 83 | 角色扮演,美式英语,外语音色 | Lynn | `en_female_lana_del_rey_kelley_d_p1_uranus_bigtts` | 美式英语 | — |
| 84 | 客服场景,美式英语,外语音色 | Ivy | `en_female_lana_del_rey_parky_s_p1_uranus_bigtts` | 美式英语 | — |
| 85 | 通用场景,有声阅读,美式英语,外语音色 | Marcus | `en_male_marcus_uranus_bigtts` | 美式英语 | — |
| 86 | 教学场景, 客服场景,美式英语,外语音色 | Mel | `en_female_mel_uranus_bigtts` | 美式英语 | — |
| 87 | 通用场景, 教学场景,美式英语,外语音色 | Hank | `en_male_michael_uranus_bigtts` | 美式英语 | — |
| 88 | 趣味口音, 角色扮演,美式英语,外语音色 | Chip | `en_male_michael-mouse_uranus_bigtts` | 美式英语 | — |
| 89 | 通用场景, 教学场景,美式英语,外语音色 | Michael_Kevin | `en_male_michael_kevin_uranus_bigtts` | 美式英语 | — |
| 90 | 趣味口音, 视频配音,美式英语,外语音色 | Rory | `en_male_motivational-coach_uranus_bigtts` | 美式英语 | — |
| 91 | 教学场景,美式英语,外语音色 | Myra | `en_female_myra_uranus_bigtts` | 美式英语 | — |
| 92 | 教学场景, 客服场景,美式英语,外语音色 | Sunny | `en_female_myra_cmb_uranus_bigtts` | 美式英语 | — |
| 93 | 通用场景, 视频配音,美式英语,外语音色 | Blair | `en_female_nadia_uranus_bigtts` | 美式英语 | — |
| 94 | 通用场景, 视频配音,美式英语,外语音色 | Natasha | `en_female_natasha_uranus_bigtts` | 美式英语 | — |
| 95 | 有声阅读,视频配音,美式英语,外语音色 | Elaine | `en_female_pleasant-female_uranus_bigtts` | 美式英语 | — |
| 96 | 趣味口音,美式英语,外语音色 | Rachel | `en_female_rachel_p1_uranus_bigtts` | 美式英语 | — |
| 97 | 有声阅读,美式英语,外语音色 | Ronald | `en_male_ronald_uranus_bigtts` | 美式英语 | — |
| 98 | 通用场景, 教学场景,英式英语,外语音色 | Russell | `en_male_russell_uranus_bigtts` | 英式英语 | — |
| 99 | 客服场景,美式英语,外语音色 | Scarlet | `en_female_scarlet_p1_uranus_bigtts` | 美式英语 | — |
| 100 | 趣味口音,美式英语,外语音色 | Sharron | `en_female_sharron_uranus_bigtts` | 美式英语 | — |
| 101 | 通用场景, 视频配音,美式英语,外语音色 | Simba | `en_male_simba_p1_uranus_bigtts` | 美式英语 | — |
| 102 | 通用场景,美式英语,外语音色 | Skye | `en_female_skye_uranus_bigtts` | 美式英语 | — |
| 103 | 通用场景,有声阅读,美式英语,外语音色 | Tom | `en_male_tom_hiddleston_p1_uranus_bigtts` | 美式英语 | — |
| 104 | 通用场景, 视频配音,美式英语,外语音色 | Valentino | `en_male_valentino_uranus_bigtts` | 美式英语 | — |
| 105 | 视频配音,美式英语,外语音色 | Clark | `en_male_valentino_corey_uranus_bigtts` | 美式英语 | — |
| 106 | 客服场景,美式英语,外语音色 | Megan | `en_female_wenrouzhishijieshuonv_uranus_bigtts` | 美式英语 | — |
| 107 | 角色扮演,美式英语,外语音色 | Kayla | `en_female_xinwenjieshuonv_uranus_bigtts` | 美式英语 | — |
| 108 | 通用场景, 视频配音,美式英语,外语音色 | Dylan | `en_male_yangguangjieshuonan_uranus_bigtts` | 美式英语 | — |
| 109 | 教学场景, 客服场景,美式英语,外语音色 | Zendaya | `en_female_zendaya_p1_uranus_bigtts` | 美式英语 | — |
| 110 | 通用场景, 客服场景,外语音色,西班牙语 | Gracie | `es_female_bv084_uranus_bigtts` | 西班牙语 | — |
| 111 | 有声阅读,视频配音,外语音色,西班牙语 | Dani | `es_male_dani_uranus_bigtts` | 西班牙语 | — |
| 112 | 有声阅读,外语音色,西班牙语 | Guillem | `es_male_guillem_uranus_bigtts` | 西班牙语 | — |
| 113 | 通用场景, 视频配音,外语音色,西班牙语 | Marisol | `es_female_ht_mx_f6_uranus_bigtts` | 西班牙语 | — |
| 114 | 通用场景, 视频配音,外语音色,法语 | Simone | `fr_female_fr_bv078_uranus_bigtts` | 法语 | — |
| 115 | 教学场景, 客服场景,外语音色,法语 | Camille | `fr_female_fr_f47_uranus_bigtts` | 法语 | — |
| 116 | 有声阅读,视频配音,外语音色,法语 | Maurice | `fr_male_fr_m29_uranus_bigtts` | 法语 | — |
| 117 | 通用场景, 客服场景,外语音色,法语 | Usseau | `fr_male_usseau_uranus_bigtts` | 法语 | — |
| 118 | 通用场景, 视频配音,外语音色,印尼语 | Rocco | `id_male_bv160_uranus_bigtts` | 印尼语 | — |
| 119 | 通用场景, 视频配音,外语音色,印尼语 | Jude | `id_male_bv160dialogue_uranus_bigtts` | 印尼语 | — |
| 120 | 有声阅读,视频配音,外语音色,印尼语 | Hugo | `id_male_bv160narration_uranus_bigtts` | 印尼语 | — |
| 121 | 通用场景, 视频配音,外语音色,印尼语 | Clara | `id_female_bv161_uranus_bigtts` | 印尼语 | — |
| 122 | 通用场景, 视频配音,外语音色,印尼语 | Sylvia | `id_female_bv161dialogue_uranus_bigtts` | 印尼语 | — |
| 123 | 通用场景, 视频配音,外语音色,印尼语 | Celeste | `id_female_bv161narration_uranus_bigtts` | 印尼语 | — |
| 124 | 通用场景, 视频配音,外语音色,印尼语 | Crew | `id_female_bv164_uranus_bigtts` | 印尼语 | — |
| 125 | 视频配音,外语音色,印尼语 | Elian | `id_male_bv164dialogue_uranus_bigtts` | 印尼语 | — |
| 126 | 有声阅读,视频配音,外语音色,印尼语 | Ronan | `id_male_bv164narration_uranus_bigtts` | 印尼语 | — |
| 127 | 视频配音,外语音色,印尼语 | Chloe | `id_female_f20_uranus_bigtts` | 印尼语 | — |
| 128 | 通用场景,外语音色,印尼语 | Han | `id_male_han_uranus_bigtts` | 印尼语 | — |
| 129 | 通用场景, 教学场景,外语音色,印尼语 | Kyle | `id_male_m08_uranus_bigtts` | 印尼语 | — |
| 130 | 通用场景, 视频配音,外语音色,印尼语 | Phulia | `id_female_phulia_uranus_bigtts` | 印尼语 | — |
| 131 | 通用场景, 教学场景,外语音色,日语 | Bonnie | `ja_female_bv024_uranus_bigtts` | 日语 | — |
| 132 | 视频配音, 角色扮演,外语音色,日语 | Poppy | `ja_female_bv520_uranus_bigtts` | 日语 | — |
| 133 | 趣味口音, 角色扮演,外语音色,日语 | Aoi | `ja_female_bv521_uranus_bigtts` | 日语 | — |
| 134 | 通用场景, 教学场景, 客服场景,外语音色,日语 | Hana | `ja_female_bv522_uranus_bigtts` | 日语 | — |
| 135 | 趣味口音, 角色扮演,外语音色,日语 | Lily | `ja_female_bv523_uranus_bigtts` | 日语 | — |
| 136 | 通用场景, 视频配音,外语音色,日语 | Ken | `ja_male_bv524_uranus_bigtts` | 日语 | — |
| 137 | 通用场景, 视频配音,外语音色,日语 | Minimi | `ja_female_minimi_uranus_bigtts` | 日语 | — |
| 138 | 视频配音, 角色扮演,外语音色,日语 | Shirou | `ja_female_shirou_uranus_bigtts` | 日语 | — |
| 139 | 通用场景, 视频配音,外语音色,韩语 | Jay | `ko_male_bv545_uranus_bigtts` | 韩语 | — |
| 140 | 视频配音, 角色扮演,外语音色,韩语 | Momo | `ko_female_bv546_uranus_bigtts` | 韩语 | — |
| 141 | 通用场景, 客服场景,外语音色,韩语 | Minho | `ko_male_m03_uranus_bigtts` | 韩语 | — |
| 142 | 有声阅读, 教学场景, 视频配音,外语音色,韩语 | Shane | `ko_male_shane_uranus_bigtts` | 韩语 | — |
| 143 | 通用场景, 教学场景,外语音色,马来语 | Ham | `ms_male_ham_uranus_bigtts` | 马来语 | — |
| 144 | 通用场景, 客服场景,外语音色,马来语 | Naim | `ms_male_naim_uranus_bigtts` | 马来语 | — |
| 145 | 教学场景, 视频配音,外语音色,墨西哥西语 | Irene | `mx_female_bv065_uranus_bigtts` | 墨西哥西语 | — |
| 146 | 有声阅读,视频配音,外语音色,墨西哥西语 | Diego | `mx_male_bv165dialogue_uranus_bigtts` | 墨西哥西语 | — |
| 147 | 有声阅读,视频配音,外语音色,墨西哥西语 | Marcos | `mx_male_bv165narrator_uranus_bigtts` | 墨西哥西语 | — |
| 148 | 通用场景, 视频配音,外语音色,墨西哥西语 | Lucy | `mx_female_bv166dialogue_uranus_bigtts` | 墨西哥西语 | — |
| 149 | 通用场景, 视频配音,外语音色,墨西哥西语 | Rosa | `mx_female_bv166emotion_uranus_bigtts` | 墨西哥西语 | — |
| 150 | 有声阅读, 视频配音, 客服场景,外语音色,墨西哥西语 | Freya | `mx_female_bv166narrator_uranus_bigtts` | 墨西哥西语 | — |
| 151 | 通用场景,有声阅读,外语音色,墨西哥西语 | Felipe | `mx_male_felipe_uranus_bigtts` | 墨西哥西语 | — |
| 152 | 教学场景, 视频配音,外语音色,墨西哥西语 | Derek | `mx_male_ht_mx_m012_uranus_bigtts` | 墨西哥西语 | — |
| 153 | 通用场景, 客服场景,外语音色,墨西哥西语 | Leslie | `mx_female_leslie_uranus_bigtts` | 墨西哥西语 | — |
| 154 | 通用场景, 视频配音,外语音色,墨西哥西语 | Marcelo | `mx_male_marcelo_uranus_bigtts` | 墨西哥西语 | — |
| 155 | 通用场景, 客服场景,外语音色,巴西葡萄牙语 | Sam | `pt_male_bv172_uranus_bigtts` | 巴西葡萄牙语 | — |
| 156 | 视频配音,外语音色,巴西葡萄牙语 | Walter | `pt_male_bv172dialogue_uranus_bigtts` | 巴西葡萄牙语 | — |
| 157 | 教学场景, 视频配音,外语音色,巴西葡萄牙语 | Vincent | `pt_male_bv172emotion_uranus_bigtts` | 巴西葡萄牙语 | — |
| 158 | 有声阅读, 角色扮演,外语音色,巴西葡萄牙语 | Miles | `pt_male_bv172narrator_uranus_bigtts` | 巴西葡萄牙语 | — |
| 159 | 通用场景, 教学场景,外语音色,巴西葡萄牙语 | Diana | `pt_female_bv173_uranus_bigtts` | 巴西葡萄牙语 | — |
| 160 | 视频配音, 客服场景,外语音色,巴西葡萄牙语 | Elena | `pt_female_bv173dialogue_uranus_bigtts` | 巴西葡萄牙语 | — |
| 161 | 通用场景, 教学场景,外语音色,巴西葡萄牙语 | Lola | `pt_female_bv173emotion_uranus_bigtts` | 巴西葡萄牙语 | — |
| 162 | 视频配音, 客服场景,外语音色,巴西葡萄牙语 | Emma | `pt_female_bv173narrator_uranus_bigtts` | 巴西葡萄牙语 | — |
| 163 | 通用场景, 视频配音,外语音色,巴西葡萄牙语 | Sofia | `pt_female_bv530_uranus_bigtts` | 巴西葡萄牙语 | — |
| 164 | 通用场景, 教学场景,外语音色,巴西葡萄牙语 | Arthur | `pt_male_bv531_uranus_bigtts` | 巴西葡萄牙语 | — |
| 165 | 教学场景, 视频配音,外语音色,巴西葡萄牙语 | Mari | `pt_female_mari_uranus_bigtts` | 巴西葡萄牙语 | — |
| 166 | 通用场景, 教学场景,外语音色,巴西葡萄牙语 | Toby | `pt_male_martins_uranus_bigtts` | 巴西葡萄牙语 | — |
| 167 | 教学场景, 视频配音,外语音色,巴西葡萄牙语 | Rael | `pt_male_rael_uranus_bigtts` | 巴西葡萄牙语 | — |
| 168 | 有声阅读,视频配音,外语音色,俄语 | Amelia | `ru_female_af07_uranus_bigtts` | 俄语 | — |
| 169 | 有声阅读,视频配音,外语音色,俄语 | Irinae | `ru_female_irinae_uranus_bigtts` | 俄语 | — |
| 170 | 通用场景, 视频配音,外语音色,俄语 | Pavel | `ru_male_pavel_uranus_bigtts` | 俄语 | — |
| 171 | 通用场景,外语音色,俄语 | Ksenia | `ru_female_sophie_uranus_bigtts` | 俄语 | — |
| 172 | 趣味口音,外语音色,俄语 | Silas | `ru_male_vlad_uranus_bigtts` | 俄语 | — |
| 173 | 教学场景, 视频配音,外语音色,泰语 | Valeria | `th_female_bv568_angry_uranus_bigtts` | 泰语 | — |
| 174 | 有声阅读,视频配音,外语音色,泰语 | Iris | `th_female_bv568_fear_uranus_bigtts` | 泰语 | — |
| 175 | 通用场景, 视频配音,外语音色,泰语 | Zara | `th_female_bv568_happy_uranus_bigtts` | 泰语 | — |
| 176 | 通用场景, 视频配音,外语音色,泰语 | Valentina | `th_female_bv568_hate_uranus_bigtts` | 泰语 | — |
| 177 | 通用场景, 视频配音,外语音色,泰语 | Mildred | `th_female_bv568_neutral_uranus_bigtts` | 泰语 | — |
| 178 | 视频配音, 客服场景,外语音色,泰语 | Lydia | `th_female_bv568_sad_uranus_bigtts` | 泰语 | — |
| 179 | 有声阅读,视频配音,外语音色,泰语 | Phoebe | `th_female_bv568_suprise_uranus_bigtts` | 泰语 | — |
| 180 | 通用场景, 视频配音,外语音色,菲律宾语 | Annika | `tl_female_annika_uranus_bigtts` | 菲律宾语 | — |
| 181 | 通用场景, 视频配音,外语音色,菲律宾语 | Ed | `tl_male_ed_uranus_bigtts` | 菲律宾语 | — |
| 182 | 有声阅读, 视频配音, 客服场景,外语音色,菲律宾语 | Hervie | `tl_female_hervie_uranus_bigtts` | 菲律宾语 | — |
| 183 | 通用场景, 客服场景,外语音色,越南语 | Hong | `vi_female_hong_uranus_bigtts` | 越南语 | — |
| 184 | 通用场景, 视频配音,外语音色,越南语 | Ling | `vi_female_ling_uranus_bigtts` | 越南语 | — |
| 185 | 视频配音,外语音色,越南语 | Linh | `vi_female_linh_uranus_bigtts` | 越南语 | — |
| 186 | 视频配音, 客服场景,外语音色,越南语 | Partner | `vi_female_partner_uranus_bigtts` | 越南语 | — |
| 187 | 通用场景,有声阅读, 角色扮演,外语音色,越南语 | Ruan | `vi_female_ruan_uranus_bigtts` | 越南语 | — |
| 188 | 通用场景, 视频配音,外语音色,越南语 | Wu | `vi_female_wu_uranus_bigtts` | 越南语 | — |
| 189 | 通用场景, 客服场景,外语音色,越南语 | Wumg | `vi_male_wumg_uranus_bigtts` | 越南语 | — |
| 190 | 通用场景, 教学场景,外语音色,意大利语 | Enzo | `it_male_enzo_uranus_bigtts` | 意大利语 | — |

<p align="center">
  <small>© 2026 DMXAPI doubao-seed-audio-1-5-261128 预置音色列表</small>
</p>
