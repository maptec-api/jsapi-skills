# 地图截图与下载

`map.printScreen(options?)` 截取当前视口。需要指定地理范围时先调整相机，等待画面稳定后再调用。不要为截图自动改变用户当前视角。无需开启 preserveDrawingBuffer。

```js
async function downloadMap(map) {
  try {
    const {data} = await map.printScreen({format: "png", scale: 2});
    const url = URL.createObjectURL(data);
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = "map.png";
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  } catch (error) {
    console.error("地图导出失败", error);
  }
}
```

返回 `{data, width, height, mimeType}`。默认 PNG Blob，宽高为实际图片像素。需要文件字节时使用以下选项，示例假设选区完全位于视口内。

```js
const result = await map.printScreen({
  region: {x: 20, y: 20, width: 320, height: 240},
  format: "webp", quality: 0.9, scale: 2, returnType: "arrayBuffer"
}); // result.data 为 640 × 480 图片的编码字节
```

## Agent 规则

- region 默认全视口，单位为相对地图左上角的 CSS 像素，可传矩形或简单多边形坐标数组。部分越界裁剪，完全越界、零面积、自交或带孔多边形不可用。
- scale 只接受 1（默认）或 2。format 为 png、jpeg 或 webp。quality 取 0～1，适用于 JPEG/WebP。returnType 为 blob 或 arrayBuffer。
- 保留地图 Logo。包含画布和 SDK 默认 Marker，排除 Popup 和其他 DOM 控件。选区内存在自定义 HTML Marker 时会报错。
- 跨域资源须允许 Canvas 导出。地图销毁、上下文丢失、超出显存限制或编码失败时处理 Promise 拒绝，必要时缩小选区或降低倍率。
