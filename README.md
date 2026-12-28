# 月亮来信 PWA

服务小红书「月亮与潜意识」粉丝的塔罗抽牌应用。纯静态站点，无构建步骤、无外部请求，部署到任意静态托管即可。手机优先、平板适配，可装到桌面、离线抽牌。

## 功能

- 今日一牌（按日期固定，同一天同一张）、三张牌阵（过去/现在/未来自选三张）、带着问题抽（感情/事业/情绪/选择，抽一或三张，解读引用问题原文）
- 78 张牌预置正逆位解读与关键词（非 AI 现场生成），逆位牌面旋转 180 度
- 历史记录（localStorage，可查看可清空）
- 1080×1440 分享图（长按保存 + 下载按钮）
- PWA：manifest、离线缓存、安装按钮、iOS 添加到主屏幕引导、微信内提示用浏览器打开
- 安装提示在抽完牌看到结果后才出现，不打扰首次打开

## 牌面来源与许可

牌面为 1909 年 Rider-Waite-Smith 塔罗原版（Pamela Colman Smith 绘制），取自 Wikimedia Commons「Category:Rider-Waite-Smith tarot deck (Geldard)」78 张扫描图，许可为 Public domain（公共领域），经 API 核对每张 LicenseShortName 均为 Public domain。本地已统一压缩为宽 600px 的 JPG，单张 150KB 以内。牌背为本项目 SVG 原创绘制。

## 文件结构

- index.html / styles.css / app.js / cards.js（78 张牌数据）
- manifest.webmanifest / sw.js（外壳预缓存、HTML network-first、牌面运行时缓存）
- icons/（192、512、maskable 512）
- assets/cards/（78 张牌面 JPG，抽到的牌才缓存，不拖慢首装）

## 部署（任选其一，均为免费档）

1. Cloudflare Pages：注册后 Create project → Upload assets，把本目录全部文件拖进去部署，得到 *.pages.dev 链接；有域名可在 Custom domains 绑定。
2. GitHub Pages：把本目录推到仓库，Settings → Pages 选择分支根目录，得到 *.github.io 链接。
3. 其他任意静态托管（Vercel、Netlify、国内云存储静态网站等）：上传本目录全部文件，保证 index.html 在根目录、HTTPS 开启（PWA 安装与离线缓存要求 HTTPS，localhost 除外）。

注意：境外免费托管在国内打开速度与稳定性需用真机实测（不同网络差异大）；若不稳，再考虑绑定自有域名、换香港或国内托管（国内服务器需 ICP 备案）。

## 更新版本

改内容后把 sw.js 里的 VERSION 改一个新号（如 v2）再部署，用户下次联网打开会自动拿到新版并清理旧缓存。
