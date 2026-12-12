# 浏览器装箱单模块

仅在客户选择单据后按需导入 `/freight/packing.js`，调用 `window.HPFreadPacking(file, lang, signal)`。第三个参数可选。返回 `{text,fields,warning}`，其中字段均为可修改的字符串。文档按不可信文本处理，在表单中用 value 或 textContent 显示。原件无需上传，本模块没有提交接口，加载的是同源静态资源。

## 范围

- 文件上限 10 MB，CSV / TXT 另限 1 MB。XLSX 仅读首张工作表中不超过 500 行、100 列的数据。只取缓存值，不执行公式、宏或外部引用。仅解压共享字符串、工作簿索引及工作表 XML，限制压缩包条目和解压大小。
- PDF 最多 3 页，文字不足的页面按图片识别。PNG、JPEG、WebP 支持最多 2400 万像素。浏览器本机识别总时限为 75 秒，取消后释放已创建的工作线程。文字预览最多 5000 字符。
- 表头可识别常见中英俄标签，但同名重复字段、带合并单元格、多套装箱明细、复杂计量单位和小数格式均应人工核实。数量、总重量、地名须由用户确认。扫描件受光线、清晰度和版式影响。中文识别引擎会输出旧训练参数警告，样例识别正常。
- 仅检查三种界面语言下的生成样本，不等于母语校对或实际货主验证。离线网络不可用且静态依赖尚未加载时，改用手工填写。

## 复现

站点静态目录包含可直接部署的浏览器文件，无需修改根依赖。源文件及许可证在 `public/freight/vendor`。更新依赖时可使用临时目录，先核验版本，再替换并回归测试。

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" --ignore-scripts --omit=optional fflate@0.8.4 pdfjs-dist@6.5.438 tesseract.js@7.0.0 tesseract.js-core@7.0.0 @tesseract.js-data/chi_sim@1.0.0 @tesseract.js-data/eng@1.0.0 @tesseract.js-data/rus@1.0.0
node scripts/packing-vendor.mjs "$deps/node_modules"
npm install --prefix "$deps" --ignore-scripts playwright-core
PLAYWRIGHT_CORE="$deps/node_modules/playwright-core/index.mjs" node scripts/packing-tests.mjs "$HOME/Developer/HPFKZ/website/design-demos/home-20261212/fixtures/sample.xlsx"
```

测试需安装 Chrome，随机绑定本机端口，禁止站外和非 GET 请求。覆盖样例 XLSX、英文 CSV、俄文 TXT、文字 PDF、扫描 PDF、英文 PNG、中文 JPEG、俄文 WebP 和异常格式、大小检测。不访问销售系统。
