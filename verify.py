"""Read-only portable check. No client launch, sign-in or profile inspection."""

import hashlib
import subprocess
import sys
from pathlib import Path

THEME = Path(__file__).resolve().parent
ROOT = THEME.parent
sys.path.insert(0, str(THEME))


def check_files():
    checked = set()
    manifest = (ROOT / "SHA256SUMS.txt").read_text(encoding="ascii")
    for line in manifest.splitlines():
        expected, rel = line.split("  ", 1)
        target = (ROOT / rel).resolve()
        if not target.is_relative_to(ROOT) or rel in checked:
            raise ValueError("清单路径无效")
        if not target.is_file():
            raise ValueError("缺少 " + rel)
        with target.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != expected:
                raise ValueError("文件有变动 " + rel)
        checked.add(rel)
    essential = {"Mabel.exe", "runtime/pythonw.exe", "theme/StarGate.mp4", "theme/start.py"}
    if not essential <= checked:
        raise ValueError("清单不完整")
    return len(checked)


def main():
    print("梅贝尔 · 星窗  1.0.0   |   便携版自检")
    print("本次仅检查文件、客户端识别与开场解码，不会启动或关闭 ChatGPT / Codex。\n")
    try:
        number = check_files()
        print(f"[通过] {number} 个文件与随包清单一致。")
    except (OSError, ValueError) as e:
        print("[未通过]", str(e) if isinstance(e, ValueError) else "无法读取清单或文件。")
        print("请重新下载，完整解压到一个新的本地文件夹，勿覆盖旧版。")
        return 1
    try:
        import engine
        import launch

        script = engine.Rooms(None).code
        if "__RIG__" in script or script.count("data:image/png;base64,") < 2:
            raise ValueError("资源不完整")
        print("[通过] 运行环境、动画脚本与两张背景均能加载。")
    except Exception as exc:
        print("[未通过] 运行环境或主题加载异常。", type(exc).__name__)
        return 2
    status = 0
    try:
        client = launch.client()
        print("[通过] 已识别微软商店版 OpenAI.Codex", launch.package_version(client["exe"]))
        if client["running"]:
            print("[提示] 检测到客户端在运行。首次启用请保存工作并从系统托盘完全退出。")
    except Exception as exc:
        status = 3
        print("[未通过] 无法识别此电脑上的 OpenAI.Codex 商店包。", type(exc).__name__)
        print("请先用官方入口正常启动一次，并核对安装的客户端版本。")
    try:
        result = subprocess.run([str(ROOT / "Mabel.exe"), "--check"], timeout=12, cwd=ROOT, check=False)
        if result.returncode:
            raise ValueError(result.returncode)
        print("[通过] 12 秒启动动画可以解码。")
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        status = status or 4
        print("[提示] 未能正常解码开场，可试 SkipIntro.cmd。", type(exc).__name__)
    print("\n自检完成。界面效果请在启动后进入对话页查看。")
    return status


if __name__ == "__main__":
    raise SystemExit(main())
