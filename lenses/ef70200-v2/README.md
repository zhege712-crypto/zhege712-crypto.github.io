# 网页镜头模型

作品页镜头区第一张图片进入三维预览。拖动旋转、滚轮/双指缩放；「展开零件」与滑杆控制拆解，「重置视角」恢复取景。方向键旋转，`+` / `-` 缩放，Escape 关闭。

`lens.glb` 源自 `models/canon_ef70_200_f28l_usm_v2/canon_ef70_200_f28l_usm.blend`。原模型 740 个网格合并成 33 个装配组、101 个材质图元，以 Draco 压缩到约 2.5 MB，保留一个同步动画、33 条装配位移轨道。网页滑杆使用原时间线帧 1–125；相机按实际可见尺寸自动取景。

模型在点击后加载；关闭时停止动画、终止加载并释放 WebGL 资源。页面隐藏时暂停动画。减少动态效果偏好生效时直接切换展开状态。无 WebGL 或加载失败时保留预览图片，可重试或通过本地 MP4 查看动画。

所有运行文件和 Draco 解码器均在仓库中，无第三方运行时 CDN。直接部署仓库到 GitHub Pages 即可，不要求在线构建。修改 `scripts/lens-viewer.mjs` 后运行 `npm run build:lens`，并一同部署生成的 `assets/` 文件。重新导出网页模型可执行：

```powershell
& 'D:\Program Files\blender.exe' --background 'models/canon_ef70_200_f28l_usm_v2/canon_ef70_200_f28l_usm.blend' --disable-autoexec --python 'models/canon_ef70_200_f28l_usm_v2/export_web.py'
```

原 `.blend` 不会被网页导出脚本改写。模型基于 1995 年非 IS 版 EF70-200mm f/2.8L USM，主板主要器件参考原厂资料，但尺寸、线路连接、镜片曲率等仍为视觉近似，不用于维修或电气/光学仿真。原始参考出处及精度说明见模型目录 README。

Three.js 采用 MIT 许可，许可证位于 `assets/THREE-LICENSE.txt`。Draco 解码器采用 Apache 2.0 许可，许可证位于 `assets/draco/LICENSE.txt`。
