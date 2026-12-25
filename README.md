# 梅贝尔 · 星窗

空闲时，侧栏里的梅贝尔会打瞌睡。发送消息后，她睁开眼，背景也切换到下一幅画。

**[下载 Windows x64 便携版](https://github.com/Afrlin/mabel-starwindow/releases/latest/download/Mabel-Starwindow-Windows-x64.zip)**　·　[发布页与校验值](https://github.com/Afrlin/mabel-starwindow/releases/latest)　·　[看 36 秒演示](https://www.bilibili.com/video/BV1vdSuz8EUC/)

> 适用于 **Windows x64 微软商店版 ChatGPT / Codex**，要求包名为 `OpenAI.Codex`、主程序为 `ChatGPT.exe`。网页、手机、macOS 及其他包名的客户端不适用。当前版本 v1.0.0，约 40 MB。

## 安装与启动

1. **下载并全部解压。** 选上方的便携版，文件名是 `Mabel-Starwindow-Windows-x64.zip`。右键选择「全部解压」，放进自己的本地文件夹。保留 `Mabel.exe` 旁边的 `theme` 和 `runtime` 两个文件夹。发布页的 `Source code` 是源码，不含运行环境。
2. **完全退出客户端。** 首次使用先从官方图标确认应用能正常打开，保存工作后从右下角系统托盘退出 ChatGPT / Codex。只点窗口右上角的 × 可能仍会留在后台。
3. **双击 `Mabel.exe`。** 金色四角星图标会带你进入 12 秒的静音开场。按 `Esc` 或播放半秒后单击可以跳过。进入对话页，左下角出现「空闲 · 01」就成功了。

之后从 `Mabel.exe` 打开即可。想放在桌面，右键程序 → 显示更多选项 → 发送到 → 桌面快捷方式。**只创建快捷方式，不要把程序单独搬出文件夹。** 便携版已带 Python，无需管理员权限。

[![绯红侧栏和左下角控制条的实际演示画面](preview.jpg)](https://www.bilibili.com/video/BV1vdSuz8EUC/?t=20)

## 让梅贝尔动起来

把鼠标移到对话区左下角的 **「空闲 · 01」或「处理任务 · 07」** 上，展开控制条。下表中的时间可跳转到对应演示片段。

| 位置 | 可以做什么 | 视频 |
| --- | --- | --- |
| 启动入口 | 每次播放开场，双击 `SkipIntro.cmd` 可以直接进入主题 | [00:00](https://www.bilibili.com/video/BV1vdSuz8EUC/) |
| 对话背景 | 发送后切到任务图，结束或停止后切回空闲图。点 Ⅱ 暂停动态，点 ▷ 恢复 | [00:12](https://www.bilibili.com/video/BV1vdSuz8EUC/?t=12) |
| 左栏色点 | 依次是浅绯红、蝴蝶结红、裙褶红，默认选中间的蝴蝶结红 | [00:20](https://www.bilibili.com/video/BV1vdSuz8EUC/?t=20) |
| 右栏和对话滑杆 | 两处底色分别调节。向右更实，向左更透，默认分别为 36% 和 24% | [00:25](https://www.bilibili.com/video/BV1vdSuz8EUC/?t=25) |

演示中的原画图集、对话和「模拟任务」按钮只用于预览。便携版使用你自己的客户端，实际布局取决于客户端版本和窗口大小。

## 恢复、更新和排错

**恢复原界面**　保存工作，从托盘完全退出，再用官方图标启动。要移除主题，删除解压文件夹和自己创建的快捷方式即可。无需删除应用数据或修改 `.codex`。更新请把新版解压到新文件夹，再调整快捷方式。

| 遇到的情况 | 处理方法 |
| --- | --- |
| 不确定版本，或解压后没反应 | 确认来源后运行 `Check.cmd`，它会检查文件完整性、客户端识别和视频解码，不会启动或关闭客户端 |
| 提示已有窗口 | 保存工作，从托盘退出，等几秒再点「重试」。点「取消」会保留原窗口 |
| 只有开场，没有背景 | 确认用 `Mabel.exe` 启动，并进入对话页。客户端更新可能改变页面结构，遇到不兼容请暂时改用官方入口 |
| 只有静态画面 | 查看暂停按钮与系统的减少动画设置。缺少 WebGL 时会显示静态背景。高对比度模式下优先保留系统可读性 |
| 开场无法播放 | 直接打开 `theme/StarGate.mp4` 测试解码，或用 `SkipIntro.cmd` 跳过。宣传片配乐不在启动动画中 |

本地验证过的商店包版本为 `26.1218.6710.0`。如需反馈，提供错误提示和版本号即可，请勿上传账号、聊天或配置文件。

<details>
<summary>文件校验与工作原理</summary>

启动器是未签名的同人程序。请仅使用本仓库发布的文件，核对校验值后再运行。如果系统阻止运行或来源存疑，请停下核对，不要关闭系统防护。可在下载目录打开 PowerShell 计算 ZIP 的 SHA-256，与同一版本发布页的值比较。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\Mabel-Starwindow-Windows-x64.zip'
```

启动器通过仅供本次启动进程使用的本地调试管道，在客户端应用页内加载样式、动画和状态检测代码。主题根据界面控件判断任务状态，不开放 TCP 调试端口，不改写官方客户端安装文件或 `config.toml`，不设置开机启动。客户端本身仍会正常联网。

控制条偏好保存在客户端本地存储中。便携包的 `theme` 目录可能生成 `state.txt` 和 `startup.log`，用于记录版本、耗时、进程号和加载状态。建议仅使用自己可控的本地目录，并保持文件完整。

</details>

<details>
<summary>从源码构建 Windows x64 便携包</summary>

在有 .NET Framework 4.x 编译器的 Windows x64 电脑上解压本仓库源码，将 [Python 3.14.11 x64 嵌入式 ZIP](https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip) 原样放在 `build.ps1` 旁。在源码目录的 PowerShell 中运行以下命令。

```powershell
.\build.ps1
```

脚本会比对 Python 官方 ZIP 的 SHA-256，在新建的 `dist` 目录编译 WPF 启动器并生成便携包和校验文件。可用 `-Out .\dist2` 另选新目录。编译结果可用 `Mabel.exe --check` 检查动画解码，或用 `Mabel.exe --preview` 仅预览开场。自行编译产生的二进制文件哈希可能不同。

</details>

## 鸣谢

角色来自《BLACK SOULS II》。启动代码部分源于 [Codex Sunroom Theme](https://github.com/sunmy0619/codex-sunroom-theme)，开场手势参考 [Dragon Codex Boot](https://github.com/yushua0808-cpu/dragon-codex-boot)。非官方同人美化，仅供个人桌面体验。上游代码的 MIT 许可不涵盖角色、图像、视频或商标。详见[组件与素材说明](NOTICES.md)。
