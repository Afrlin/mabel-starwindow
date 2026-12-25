"""User-launched, per-process theme. No TCP listener, persistent debugger or copy of Codex."""

import ctypes
import datetime
import json
import os
import queue
import subprocess
import sys
import time
from ctypes import wintypes
from pathlib import Path

from engine import Rooms, here
from startup_log import StartupLog
from transport import Pipes, WindowListTimeout, quiet
from winclient import package_exe, package_version, store_client

K = ctypes.WinDLL("kernel32", use_last_error=True)
K.CreateMutexW.restype = K.OpenEventW.restype = ctypes.c_void_p
K.CreateMutexW.argtypes = [ctypes.c_void_p, wintypes.BOOL, wintypes.LPCWSTR]
K.CloseHandle.argtypes = K.SetEvent.argtypes = [ctypes.c_void_p]
OWNER = r"Local\MabelSunroomV1"
MANAGED = r"Local\MabelSunroom.Theme."
PAINT = r"Local\MabelSunroom.Paint."


def claim(name):
    """Existence lock compatible with the previous launcher's lifetime handle.
    Drop a duplicate before waiting, or we would hold our predecessor alive."""
    ctypes.set_last_error(0)
    handle = K.CreateMutexW(None, False, name)
    err = ctypes.get_last_error()
    if not handle:
        raise ctypes.WinError(err)
    if err != 183:
        return handle
    K.CloseHandle(handle)
    return None


def acquire(report, seconds=8.0):
    deadline = time.monotonic() + seconds
    waited = False
    while True:
        handle = claim(OWNER)
        if handle:
            if waited:
                report("previous-released")
            return handle
        if not waited:
            report("previous-exiting")
            waited = True
        if time.monotonic() >= deadline:
            return None
        time.sleep(0.12)


def wait_quiet(spec, report, seconds=5.0):
    # The Store app may still be draining its subprocesses after the last
    # frame disappears. Wait for the whole group, even with a free lock.
    if not spec["running"]:
        return spec
    report("waiting-for-exit", running=spec["running"])
    until = time.monotonic() + seconds
    while spec["running"] and time.monotonic() < until:
        time.sleep(0.18)
        spec = client()
    if not spec["running"]:
        report("all-closed")
    return spec


def notice(msg, mode=64):
    return ctypes.windll.user32.MessageBoxW(None, msg, "梅贝尔 · 星窗 · Codex", mode | 0x10000)


def log(text):
    try:
        (here / "state.txt").write_text(
            datetime.datetime.now().isoformat(timespec="seconds") + " " + text, encoding="utf8"
        )
    except OSError:
        pass


def client():
    try:
        return store_client()
    except (OSError, AttributeError):
        return appx_client()


def appx_client():
    script = r"""
$ErrorActionPreference='Stop'
$env:PSModulePath="$PSHOME\Modules;"+$env:PSModulePath
$items=@(Get-AppxPackage -Name OpenAI.Codex)
if($items.Count -ne 1){throw 'package'}
$p=$items[0]
if($p.SignatureKind -ne 'Store' -or $p.PackageFamilyName -ne 'OpenAI.Codex_2p2nqsd0c76g0'){throw 'package'}
$running=@(Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | Where-Object {$_.Path -like '*\WindowsApps\OpenAI.Codex_*__2p2nqsd0c76g0\app\ChatGPT.exe'}).Count
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
[pscustomobject]@{location=$p.InstallLocation;name=$p.PackageFullName;running=$running}|ConvertTo-Json -Compress
"""
    shell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
    info = json.loads(
        subprocess.check_output(
            [str(shell), "-NonInteractive", "-NoProfile", "-Command", script],
            creationflags=subprocess.CREATE_NO_WINDOW,
            stderr=subprocess.DEVNULL,
            timeout=18,
        ).decode("utf-8-sig")
    )
    return dict(
        exe=str(package_exe(info["location"], info["name"])), running=info["running"], lookup="appx"
    )


STARTUP_REPLY_SECONDS = 30
LAUNCH_READY_SECONDS = 90
WINDOW_APPEAR_SECONDS = 180


def visible_process_window(pid):
    """Observe visible top-level windows owned by this PID, without reading their titles."""
    user = ctypes.WinDLL("user32", use_last_error=True)
    callback_type = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    user.EnumWindows.argtypes = [callback_type, wintypes.LPARAM]
    user.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    user.IsWindowVisible.argtypes = [wintypes.HWND]
    found = False

    @callback_type
    def inspect(hwnd, unused):
        nonlocal found
        owner = wintypes.DWORD()
        user.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
        if owner.value == pid and user.IsWindowVisible(hwnd):
            found = True
            return False
        return True

    completed = user.EnumWindows(inspect, 0)
    if found:
        return True
    if completed:
        return False
    return None


def wait_for_desktop_window(proc, until):
    log(f"等待本次 Codex 进程显示窗口 pid={proc.pid}")
    while True:
        code = proc.poll()
        if code is not None:
            raise StartupError(f"等待窗口期间 Codex 启动进程已退出，退出码 {code}")
        visible = visible_process_window(proc.pid)
        if visible is not False:
            return visible
        remaining = until - time.monotonic()
        if remaining <= 0:
            raise StartupError(f"启动后 {WINDOW_APPEAR_SECONDS} 秒内，仍未观察到本次 Codex 进程的可见窗口")
        time.sleep(min(0.5, remaining))


class StartupError(Exception):
    pass


def initial_targets(p):
    try:
        return p.call("Target.getTargets", timeout=STARTUP_REPLY_SECONDS)["targetInfos"]
    except (queue.Empty, EOFError, OSError) as err:
        code = p.proc.poll()
        if code is not None:
            detail = f"Codex 启动进程已退出（退出码 {code}）"
        elif isinstance(err, queue.Empty):
            detail = f"等待 {STARTUP_REPLY_SECONDS} 秒仍未收到回复，启动进程仍在运行"
        else:
            detail = "启动通信管道已断开或读写失败"
        raise StartupError("获取窗口列表（Target.getTargets）失败：" + detail) from None


def theme(exe, report=quiet):
    report("prepare")
    p = Pipes(exe, report=report)
    started = time.monotonic()
    launch_time = datetime.datetime.now().isoformat(timespec="seconds")
    managed_handle = paint_handle = None
    renderer = None
    try:
        last = ""
        loaded = False
        reason = "closed"
        results = []
        report("created", identity=getattr(p, "identity", "unknown"))
        first_targets = initial_targets(p)
        report("targets")
        waiting_for_window = visible_process_window(p.proc.pid) is False
        p.reply_timeout = STARTUP_REPLY_SECONDS
        p.reply_deadline = time.monotonic() + LAUNCH_READY_SECONDS
        report("assets")
        renderer = Rooms(p)
        report("theme-loading")
        while p.proc.poll() is None:
            try:
                targets, first_targets = first_targets, None
                results = renderer.tick(targets)
                active = any(isinstance(r, dict) and r.get("active") and r.get("painted") for r in results)
                ready = any(isinstance(r, dict) and r.get("css") for r in results)
                if not loaded and (ready or active):
                    report("theme-ready", pid=p.proc.pid)
                    managed_handle = claim(MANAGED + str(p.proc.pid))
                loaded |= ready or active
                if loaded:
                    p.reply_timeout = p.DEFAULT_REPLY_SECONDS
                    p.reply_deadline = None
                state = "active" if active else "theme-ready" if ready else "away" if loaded else "waiting"
                if paint_handle and not any(
                    isinstance(r, dict) and r.get("active") and r.get("painted") and not r.get("covered")
                    for r in results
                ):
                    K.CloseHandle(paint_handle)
                    paint_handle = None
                if active:
                    page = min(
                        (
                            r
                            for r in results
                            if isinstance(r, dict) and r.get("active") and r.get("painted")
                        ),
                        key=lambda r: bool(r.get("covered")),
                    )
                    if not paint_handle and not page.get("covered"):
                        paint_handle = claim(PAINT + str(p.proc.pid))
                    slot = page.get("settingsSlot")
                    if slot not in ("sidebar", "compact", "appearance"):
                        slot = "none"
                    known = {
                        "attach",
                        "copy",
                        "new-chat",
                        "search",
                        "send",
                        "settings",
                        "sidebar",
                        "stop",
                        "home",
                        "library",
                        "scheduled",
                        "filter",
                        "folder",
                        "folder-open",
                        "more",
                        "share",
                        "panel",
                        "like",
                        "listen",
                        "mic",
                        "voice",
                        "select",
                        "permissions",
                        "reasoning",
                        "dislike",
                        "space",
                        "plugins",
                        "branches",
                        "orbit",
                        "outline",
                        "back",
                        "forward",
                        "activity",
                    }
                    kinds = sorted(known.intersection(page.get("iconKinds", [])))
                    state += f" settings={slot} composer={int(bool(page.get('composerStyled')))} editor={int(bool(page.get('editorReady')))}"
                    state += f" background={7 if page.get('busy') else 1} rig={int(bool(page.get('rig')))} covered={int(bool(page.get('covered')))}"
                    if "iconKinds" in page:
                        state += " icons=" + (",".join(kinds) or "none")
                if state != last:
                    log(state + " pid=" + str(p.proc.pid))
                    if active and not last.startswith("active"):
                        report(
                            "background-ready",
                            pid=p.proc.pid,
                            covered=int(bool(page.get("covered"))),
                            rig=int(bool(page.get("rig"))),
                        )
                    last = state
                if not loaded and time.monotonic() >= p.reply_deadline and not renderer.saw_theme_page:
                    raise WindowListTimeout("尚未发现可加载主题的页面")
            except (ValueError, RuntimeError, KeyError):
                renderer.seen.clear()
            except (BrokenPipeError, EOFError, OSError, queue.Empty) as err:
                if waiting_for_window and not loaded and isinstance(err, WindowListTimeout):
                    waiting_for_window = False
                    try:
                        visible = wait_for_desktop_window(p.proc, started + WINDOW_APPEAR_SECONDS)
                    except StartupError as window_err:
                        raise StartupError(f"{err}。{window_err}") from None
                    if visible:
                        p.reply_deadline = time.monotonic() + LAUNCH_READY_SECONDS
                        continue
                if isinstance(err, queue.Empty) and not loaded:
                    progress = (
                        "已识别到可加载主题的页面"
                        if renderer.saw_theme_page
                        else "此前的窗口列表里尚无可加载主题的页面"
                    )
                    raise StartupError(f"{progress}。主题初始化超时：{err}") from None
                reason = "closed pipe" if loaded else "closed before ready"
                if isinstance(err, queue.Empty) and p.proc.poll() is None:
                    time.sleep(0.7)
                    continue
                break
            if p.reply_deadline is not None and time.monotonic() >= p.reply_deadline:
                detail = (
                    "已识别到可加载主题的页面，但主题未就绪"
                    if renderer.saw_theme_page
                    else "尚未发现可加载主题的页面"
                )
                raise StartupError("已收到窗口列表，启动等待结束：" + detail)
            time.sleep(
                0.2 if not loaded and time.monotonic() - started < 6 else 0.7 if last == "waiting" else 1.2
            )
        if not loaded:
            code = p.proc.poll()
            detail = "通信管道已关闭" if code is None else f"启动进程退出码 {code}"
            raise StartupError("已收到窗口列表，但主题就绪前连接结束：" + detail)
    except StartupError as err:
        code = p.proc.poll()
        report("startup-ended", code=code)
        if code is None:
            visible = visible_process_window(p.proc.pid)
            state = {True: "此进程有可见窗口", False: "未观察到此进程的可见窗口", None: "窗口状态未知"}[
                visible
            ]
        else:
            state = f"进程已退出，退出码 {code}"
        raise StartupError(f"{err}。本次启动 {launch_time}，PID {p.proc.pid}，{state}") from None
    finally:
        if paint_handle:
            K.CloseHandle(paint_handle)
        if managed_handle:
            K.CloseHandle(managed_handle)
        try:
            if loaded and p.proc.poll() is None:
                p.proc.wait()
        finally:
            p.close()
        code = p.proc.poll()
        if loaded:
            report("exit" if code is not None else "disconnected", code=code)
        if code:
            reason += f" exit={code}"
        log(reason)


def lookup(report):
    report("lookup")
    spec = client()
    resources = Path(spec["exe"]).parent / "resources"

    def available(name):
        try:
            return int((resources / name).is_file())
        except OSError:
            return -1

    report(
        "package",
        source=spec.get("lookup", "appx"),
        version=package_version(spec["exe"]),
        running=spec["running"],
        cli=available("codex.exe"),
        rg=available("rg.exe"),
        node=available("cua_node/bin/node.exe"),
    )
    return spec


def main(report=quiet):
    # A new request during shutdown must never create an unthemed process.
    # Re-check the lock after old windows vanish, instead of shell-activating
    # the Store entry while the outgoing controller is still shutting down.
    lock = acquire(report)
    while not lock:
        report("already-running")
        if (
            notice(
                "星窗仍在运行。可从任务栏或托盘回到已有窗口。\n\n若要重启主题，请保存工作并从托盘退出 ChatGPT / Codex，再点“重试”。",
                0x35,
            )
            != 4
        ):
            report("cancelled")
            return
        lock = acquire(report)
    try:
        spec = wait_quiet(lookup(report), report)
        while spec["running"]:
            if (
                notice(
                    "已有普通窗口在运行，无法直接加上主题。请保存工作并从托盘退出 ChatGPT / Codex，再点“重试”。\n\n选择“取消”会保留已有窗口和任务。",
                    0x35,
                )
                != 4
            ):
                report("cancelled")
                return
            spec = wait_quiet(lookup(report), report)
        theme(spec["exe"], report=report)
    finally:
        K.CloseHandle(lock)


def run():
    report = StartupLog(here)
    report(
        "start",
        python=".".join(map(str, sys.version_info[:3])),
        isolated=sys.flags.isolated,
        entry="pythonw" if Path(sys.executable).stem.lower() == "pythonw" else "python",
    )
    try:
        main(report)
    except StartupError as e:
        report.failure(e)
        log(str(e))
        notice(str(e) + "。可用原图标打开 Codex。", 48)
    except Exception as e:
        stage = report.stage
        report.failure(e)
        winerror = getattr(e, "winerror", None)
        detail = type(e).__name__ + (f" WinError {winerror}" if winerror is not None else "")
        log(f"error {stage} {detail}")
        if stage == "spawn" and isinstance(e, PermissionError):
            entry = "商店桌面别名" if report.route == "alias" else "商店程序路径"
            msg = f"Windows 拒绝从{entry}启动 Codex（{detail}）。请先用官方图标打开，检查“管理应用执行别名”中的 chatgpt-desktop.exe 是否启用。无需修改 WindowsApps 权限。"
        elif stage == "assets" and isinstance(e, PermissionError):
            msg = f"无法读取梅贝尔 · 星窗的主题文件（{detail}）。请保存工作并从托盘退出 Codex，再将完整压缩包解压到本地可写文件夹。"
        elif stage == "identity-mismatch":
            msg = "未能确认启动的程序属于当前商店安装（identity-mismatch）。请保存工作，从托盘退出 ChatGPT / Codex，用官方图标打开一次，完全退出后再试。若仍失败，请反馈商店版本号和安装盘符，无需更改 WindowsApps 权限。"
        elif stage == "lookup":
            msg = f"未能确认当前用户的微软商店版 Codex（{detail}）。请先用官方图标打开并检查商店安装状态。"
        elif stage == "already-running":
            msg = f"梅贝尔 · 星窗已在运行，未能切回 Codex（{detail}）。请从任务栏或系统托盘打开已有窗口。"
        else:
            msg = f"主题未能启动（{stage}，{detail}）。可用原图标打开 Codex。"
        notice(msg, 48)


if __name__ == "__main__":
    run()
