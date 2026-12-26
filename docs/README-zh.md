# Xiaobo Wang 个人主页维护说明

[主页](https://xiaobowang.com/) · [全部论文](https://xiaobowang.com/pages/all-publications.html) · [全部动态](https://xiaobowang.com/pages/all-news.html) · [Beneath the Surface 项目页](https://xiaobowang.com/projects/beneath-the-surface/)

网站使用 HTML、CSS、JavaScript 和 JSON，四个页面共用简洁单栏样式。GitHub Pages 从 `main` 分支的根目录发布。[English documentation](../README.md)。

## 修改内容

| 文件 | 用途 |
| --- | --- |
| `index.html` | 简介、研究兴趣和方向、项目、教育、经历、学术服务及联系方式 |
| `data/publications.json` | 论文标题、作者、会议或期刊、年份、第一作者标记及资源链接 |
| `data/news.json` | 按时间从新到旧排列的动态；首页显示前三条，完整动态页显示全部 |
| `pages/all-publications.html` | 完整论文列表和筛选入口，论文内容从 JSON 加载 |
| `pages/all-news.html` | 完整动态页，内容从 JSON 加载 |
| `projects/beneath-the-surface/index.html` | Beneath the Surface 项目介绍、示意图、实验结果、资源链接和 BibTeX |
| `homepage.css` | 四个页面共用的布局和样式 |
| `script.js` | 共用的数据加载、论文筛选、链接处理和年份更新 |
| `assets/`、`images/` | 头像、机构 logo、论文资源和网站图标 |

论文和动态的内容统一在 JSON 文件中维护，首页及完整列表页会同步读取。修改论文数据后运行 `python3 scripts/render_publication_index.py`，并一起提交生成的首页和论文列表页，使抓取器能从 HTML 直接读取论文。动态按时间从新到旧排列。修改共用样式或脚本时，同步更新所有引用该文件的 HTML 页面中的版本号。

## 本地预览

无需安装 Jekyll 或运行构建。在仓库目录执行：

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

打开[本地预览](http://127.0.0.1:8000/)，检查主页、两个列表页和 Beneath the Surface 项目页的桌面及手机布局，同时确认论文筛选、返回链接和图片加载正常。

## 发布

提交修改并推送到 `main`，GitHub Pages 会自动部署。确认最新的 **pages build and deployment** 运行成功，再打开对应的线上页面核对更新。

## 学术引用爬虫

`.github/workflows/google_scholar_crawler.yaml` 每天 03:00、15:00 UTC（北京时间 11:00、23:00）运行，较汇总更新提前一小时，也支持手动运行。结果以 JSON 写入 `google-scholar-stats` 分支。爬虫使用 `GOOGLE_SCHOLAR_ID` secret，并支持可选的 `SCRAPERAPI_KEY` secret。

## 引用与 Star 标签

个人链接下方的小标签与 [GitHub 主页](https://github.com/Yofuria/Yofuria) 共用一份数据。GitHub 主页仓库每天北京时间 00:00、12:00（UTC 16:00、04:00）运行。每次更新都比较 Google Scholar 缓存和 Semantic Scholar 作者 API 的引用次数，取较大值显示为 `Scholar citations`，不在标签上标注来源。点击标签跳转到对应的 Scholar 页面；两者相同时优先 Google Scholar。每次打开、刷新或通过浏览器前进后退返回个人主页时，页面都会重新请求共享 JSON。引用数和项目星数各自在本次请求取得有效数据后才显示。某个 Scholar 取数失败时保留该来源上次有效的数据，不写成 0。

`Project stars` 汇总两处主页列出的开源项目，包含组织仓库；按 GitHub 稳定仓库 ID 去重。点击标签跳转到 [GitHub 主页](https://github.com/Yofuria)。维护时可查看[统计范围和各项目明细](https://github.com/Yofuria/Yofuria/blob/main/metrics/README.md)；增删项目时，在 GitHub 主页仓库修改 `metrics/config.json`。某个来源获取失败时，保留其上次成功的数值和时间，不写成 0。

## 模板致谢

网站保留了 [AcaNova-X](https://github.com/yihangtao/AcaNova-X) 的署名。原 AcadHomepage 模板的致谢如下：

- AcadHomepage incorporates Font Awesome, which is distributed under the terms of the SIL OFL 1.1 and MIT License.
- AcadHomepage is influenced by the github repo [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes), which is distributed under the MIT License.
- AcadHomepage is influenced by the github repo [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io), which is distributed under the MIT License.
