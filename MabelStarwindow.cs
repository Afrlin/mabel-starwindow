// Mabel · Starwindow. Per-launch, portable Windows x64 edition.
// Build from source with build.ps1. No system-wide installation.
using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Media.Animation;
using System.Windows.Threading;
using Screen = System.Windows.Forms.Screen;
using Bounds = System.Drawing.Rectangle;

[assembly:System.Reflection.AssemblyTitle("梅贝尔 · 星窗")]
[assembly:System.Reflection.AssemblyProduct("Mabel Starwindow")]
[assembly:System.Reflection.AssemblyDescription("非官方桌面主题 · Windows 便携版")]
[assembly:System.Reflection.AssemblyVersion("1.0.0.0")]
[assembly:System.Reflection.AssemblyFileVersion("1.0.0.0")]
namespace MabelBoot {
    internal static class Host {
        const string Family = "OpenAI.Codex_2p2nqsd0c76g0";
        static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
        static readonly string Theme = Path.Combine(Root, "theme");
        static readonly string Video = Path.Combine(Theme, "StarGate.mp4");
        internal static readonly string Poster = Path.Combine(Theme, "StarGate.png");
        static readonly string Python = Path.Combine(Root, "runtime", "pythonw.exe");
        static readonly string ThemeEntry = Path.Combine(Theme, "start.py");
        static readonly string[] Core = { "start.py", "engine.py", "launch.py", "transport.py", 
            "winclient.py", "startup_log.py", "mabel.css", "mabel.js", "rig.js", "art1.png", "art7.png" };
        internal static bool Ready() {
            if (!File.Exists(Python) || !File.Exists(Path.Combine(Root,"runtime","python314.dll")) ||
                !File.Exists(Path.Combine(Root,"runtime","python314._pth")) ||
                !File.Exists(Path.Combine(Root,"runtime","python314.zip"))) return false;
            foreach (var file in Core) if (!File.Exists(Path.Combine(Theme,file))) return false;
            return true;
        }
        static readonly int Session = Process.GetCurrentProcess().SessionId;
        static readonly Regex AppPath = new Regex(
            @"\\WindowsApps\\OpenAI\.Codex_[0-9.]+_[a-z0-9]+__2p2nqsd0c76g0\\app\\ChatGPT\.exe$",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern int GetPackageFamilyName(
            IntPtr process, ref uint size, StringBuilder family);
        [DllImport("user32.dll")] internal static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")] internal static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int mode);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out int pid);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT rc);
        [StructLayout(LayoutKind.Sequential)] struct RECT {public int L,T,R,B;}

        internal struct Target {
            public bool Running;
            public IntPtr Handle;
            public int Pid;
            public bool Available { get {return Handle!=IntPtr.Zero && IsWindowVisible(Handle);} }
            public bool Themed { get {return Marked("Theme",Pid);} }
            public bool Painted { get {return Marked("Paint",Pid);} }
            public bool Owns(IntPtr h) {
                int pid;
                return Pid>0 && h!=IntPtr.Zero && GetWindowThreadProcessId(h,out pid)!=0 && pid==Pid;
            }
            public void Reveal() {
                if (!Available || !Owns(Handle)) return;
                if (IsIconic(Handle)) ShowWindowAsync(Handle,9);
                SetForegroundWindow(Handle);
            }
        }
        // Only the launcher that prepared this exact client creates these
        // lifetime markers. Never trust yesterday's state.txt or an old PID.
        static bool Marked(string kind,int pid) {
            if(pid<=0)return false;
            Mutex marker;
            try {
                if(!Mutex.TryOpenExisting(@"Local\MabelSunroom."+kind+"."+pid,out marker))return false;
                marker.Dispose();
                return true;
            } catch(UnauthorizedAccessException){return false;}
              catch(WaitHandleCannotBeOpenedException){return false;}
        }
        static bool Match(Process p) {
            if (p.SessionId!=Session) return false;
            // Both the Store package and its main executable must match.
            var family=new StringBuilder(128);
            uint size=(uint)family.Capacity;
            if (GetPackageFamilyName(p.Handle,ref size,family)==0)
                return string.Equals(family.ToString(),Family,StringComparison.OrdinalIgnoreCase);
            return AppPath.IsMatch(p.MainModule.FileName);
        }
        public static Target Find() {
            var hit=new Target();
            long largest=0;
            foreach (var p in Process.GetProcessesByName("ChatGPT")) using(p) {
                try {
                    if (!Match(p)) continue;
                    hit.Running=true;
                    var h=p.MainWindowHandle;
                    RECT b;
                    if (h==IntPtr.Zero || !IsWindowVisible(h) || !GetWindowRect(h,out b)) continue;
                    long area=(long)(b.R-b.L)*(b.B-b.T);
                    if (IsIconic(h)) area=1;
                    if (area>largest) {hit.Handle=h;hit.Pid=p.Id;largest=area;}
                } catch (System.ComponentModel.Win32Exception) {}
                  catch (InvalidOperationException) {}
            }
            return hit;
        }
        static ProcessStartInfo LaunchInfo() {
            return new ProcessStartInfo(Python) {
                Arguments = "-I -B \"" + ThemeEntry + "\"",
                WorkingDirectory = Theme, UseShellExecute = false, ErrorDialog = false
            };
        }
        internal static bool StartClient() {
            if (!Ready()) return false;
            try {
                using (var controller=Process.Start(LaunchInfo())) { return controller!=null; }
            } catch (System.ComponentModel.Win32Exception) {return false;}
              catch (InvalidOperationException) {return false;}
        }
        public static Bounds Fit(Bounds area) {
            // The native film is 1920 x 1080. Leave the desktop visible on
            // all four sides, including on smaller high-DPI laptop screens.
            int unit=Math.Max(1,Math.Min(120,Math.Min(area.Width*3/64,area.Height*4/45)));
            return new Bounds(area.Left+(area.Width-16*unit)/2,area.Top+(area.Height-9*unit)/2,16*unit,9*unit);
        }
        // Decode without creating a window, launching the client, or changing focus.
        static int Check(string path) {
            if (!File.Exists(path)) return 2;
            var player=new MediaPlayer {IsMuted=true,Volume=0};
            var frame=new DispatcherFrame();
            int status=5;
            var timer=new DispatcherTimer {Interval=TimeSpan.FromMilliseconds(60)};
            var watch=Stopwatch.StartNew();
            bool opened=false;
            player.MediaFailed+=delegate {status=3;frame.Continue=false;};
            player.MediaOpened+=delegate {
                double seconds=player.NaturalDuration.HasTimeSpan?
                    player.NaturalDuration.TimeSpan.TotalSeconds:0;
                opened=player.HasVideo && player.NaturalVideoWidth==1920 &&
                    player.NaturalVideoHeight==1080 &&
                    Math.Abs(seconds-Intro.EndAt)<.08;
                if(!opened) {status=4;frame.Continue=false;}
            };
            timer.Tick+=delegate {
                if(opened && player.Position.TotalMilliseconds>=100) {
                    status=0;frame.Continue=false;
                } else if (watch.Elapsed.TotalSeconds>6) frame.Continue=false;
            };
            try {
                timer.Start();player.Open(new Uri(Path.GetFullPath(path)));player.Play();
                Dispatcher.PushFrame(frame);
            } finally {timer.Stop();player.Close();}
            return status;
        }
        [STAThread] static int Main(string[] args) {
            string mode=args.Length==0?"":args.Length==1?args[0]:"?";
            if(mode=="--check-host" || mode=="--check-theme") {
                var hit=Find();
                if(!Ready())return 10;
                if(!hit.Running)return 11;
                if(!hit.Available)return 12;
                if(mode=="--check-theme")return !hit.Themed?13:!hit.Painted?14:0;
                return 0;
            }
            if(mode=="--check")return !Ready()?10:!File.Exists(Poster)?8:Check(Video);
            if(mode=="--no-intro") {
                var prior=Find();
                if(prior.Available && prior.Themed){prior.Reveal();return 0;}
                if(StartClient())return 0;
                Missing();
                return 6;
            }
            bool test=mode=="--check-intro" || mode=="--check-skip";
            bool preview=mode=="--preview" || test;
            if(args.Length!=0 && !preview)return 1;
            if(!preview && !Ready()){Missing();return 10;}
            bool first;
            string key=@"Local\MabelStarWindowBoot"+(test?"Test":preview?"Preview":"");
            using(var single=new Mutex(true,key,out first)) {
                if (!first)return test?19:0;
                try {
                    var current=preview?new Target():Find();
                    if (!File.Exists(Video)||!File.Exists(Poster)) {
                        if(!preview) {
                            if(current.Themed && current.Available)current.Reveal();
                            else if(!StartClient())Missing();
                        }
                        return 2;
                    }
                    var app=new Application {ShutdownMode=ShutdownMode.OnMainWindowClose};
                    var window=new Intro(Video,current,preview,test,mode=="--check-skip");
                    app.Run(window);
                    return window.Result;
                } catch(Exception ex) {
                    if(test)File.WriteAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"check-error.txt"),
                      ex.GetType().Name+" "+ex.Message);
                    if(!preview)MessageBox.Show("开场无法显示。可以双击同一文件夹内的 SkipIntro.cmd 跳过开场。",
                      "梅贝尔 · 星窗",MessageBoxButton.OK,MessageBoxImage.Warning);
                    return 7;
                } finally {single.ReleaseMutex();}
            }
        }
        internal static void Missing(){
            MessageBox.Show("主题文件不完整或无法启动。请把整个 ZIP 解压到本地文件夹，保留 runtime 和 theme，再双击 Mabel.exe。可用 Check.cmd 自检。",
              "梅贝尔 · 星窗",MessageBoxButton.OK,MessageBoxImage.Warning);
        }
    }

    internal sealed class Intro : Window {
        internal const double EndAt=12.0;
        const double Prefix=EndAt-9.0, WaitAt=7.60+Prefix, BlendAt=7.65+Prefix;
        readonly bool preview, testing, shortTest;
        readonly Uri video;
        readonly MediaElement movie;
        readonly Image poster;
        readonly DispatcherTimer tick;
        readonly Stopwatch clock=new Stopwatch();
        Host.Target client;
        IntPtr own;
        Bounds area;
        double lastPosition, changedAt, pollAt, waitStarted=-1;
        int requests;
        bool opening=true, requested, started, waiting, passedWait, fading, done, testedPlayback, reusing, unmasking;
        internal int Result;
        [DllImport("user32.dll",EntryPoint="GetWindowLongW")] static extern int GetStyle(IntPtr h,int index);
        [DllImport("user32.dll",EntryPoint="SetWindowLongW")] static extern int SetStyle(IntPtr h,int index,int value);
        [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h,uint key,byte alpha,uint flags);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr next,int x,int y,int w,int height,uint flags);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out RECT rc);
        [StructLayout(LayoutKind.Sequential)] struct RECT {public int L,T,R,B;}

        public Intro(string path,Host.Target existing,bool justPreview,bool test,bool skipTest) {
            preview=justPreview;testing=test;shortTest=skipTest;
            client=existing;video=new Uri(path);
            Title="梅贝尔 · 星窗";WindowStyle=WindowStyle.None;WindowState=WindowState.Normal;
            ResizeMode=ResizeMode.NoResize;WindowStartupLocation=WindowStartupLocation.Manual;
            ShowActivated=!testing;ShowInTaskbar=!testing;Topmost=!preview;UseLayoutRounding=true;
            Background=Brushes.White;
            var monitor=existing.Available&&!Host.IsIconic(existing.Handle)?
                Screen.FromHandle(existing.Handle):Screen.FromPoint(System.Windows.Forms.Cursor.Position);
            area=Host.Fit(monitor.WorkingArea);
            if(testing) {
                var desk=System.Windows.Forms.SystemInformation.VirtualScreen;
                area=new Bounds(desk.Left-area.Width-144,desk.Top-area.Height-110,area.Width,area.Height);
                Left=desk.Left-3600;Top=desk.Top-2400;
            }
            SourceInitialized+=delegate {
                own=new WindowInteropHelper(this).Handle;
                Place();
            };
            var grid=new Grid {ClipToBounds=true,Background=Brushes.White};
            movie=new MediaElement {
                LoadedBehavior=MediaState.Manual, UnloadedBehavior=MediaState.Close,
                Volume=0,IsMuted=true,Stretch=Stretch.Uniform,Focusable=false,IsHitTestVisible=false
            };
            poster=new Image {Stretch=Stretch.Uniform,Focusable=false,IsHitTestVisible=false};
            using(var stream=File.OpenRead(Host.Poster)) {
                var image=new PngBitmapDecoder(stream,BitmapCreateOptions.None,BitmapCacheOption.OnLoad).Frames[0];
                if(image.CanFreeze)image.Freeze();
                poster.Source=image;
            }
            RenderOptions.SetBitmapScalingMode(poster,BitmapScalingMode.HighQuality);
            grid.Children.Add(movie);grid.Children.Add(poster);Content=grid;
            tick=new DispatcherTimer {Interval=TimeSpan.FromMilliseconds(20)};
            tick.Tick+=Step;
            movie.MediaOpened+=delegate {opening=false;if(!movie.HasVideo)Finish(3,true);};
            movie.MediaFailed+=delegate {Finish(3,true);};
            movie.MediaEnded+=delegate {Finish(testing && !testedPlayback?23:0,true);};
            PreviewKeyDown+=delegate(object sender,KeyEventArgs e) {
                if(e.Key==Key.Escape){e.Handled=true;if(!e.IsRepeat)Finish(0,true);}
            };
            PreviewMouseLeftButtonUp+=delegate(object sender,MouseButtonEventArgs e) {
                e.Handled=true;
                // Ignore the tail of the desktop double-click that opened us.
                if(started && clock.Elapsed.TotalMilliseconds>=540 && movie.Position.TotalSeconds>=.25)
                    Finish(0,true);
            };
            Loaded+=delegate {
                // The finger press is part of the film. Do not create a button
                // or wait for physical input to start playback or the client.
                if(started || done)return;
                started=true;
                WindowState=WindowState.Normal;Place();
                if(!Request())return;
                clock.Restart();tick.Start();movie.Source=video;movie.Play();
            };
            Closed+=delegate {done=true;tick.Stop();movie.Close();};
        }
        void Place(){
            SetWindowPos(own,IntPtr.Zero,area.Left,area.Top,area.Width,area.Height,0x14);
        }
        bool AtExpectedSize(){
            RECT r;
            return GetWindowRect(own,out r) && r.R-r.L==area.Width && r.B-r.T==area.Height &&
                r.L==area.Left && r.T==area.Top && area.Width*9==area.Height*16 &&
                area.Width<=1920 && area.Height<=1080 && WindowState==WindowState.Normal;
        }
        bool Request() {
            if(requested)return true;
            requested=true;requests++;
            if(preview)return true;
            client=Host.Find();
            if(client.Available && client.Themed){reusing=true;return true;}
            if(Host.StartClient())return true;
            Topmost=false;
            Host.Missing();Finish(6,false);return false;
        }
        void Step(object sender,EventArgs args) {
            if(done)return;
            double now=clock.Elapsed.TotalSeconds,pos=movie.Position.TotalSeconds;
            if(now>23){Finish(5,true);return;}
            if(testing && now>.45){
                if(!AtExpectedSize()){Finish(21,false);return;}
                if(!started || movie.Source==null || requests!=1){Finish(22,false);return;}
                if(shortTest && pos>.70){Finish(0,false);return;}
            }
            if(!preview && now>=pollAt) {
                pollAt=now+.28;
                client=Host.Find();
                if(reusing && !client.Running && !fading) {
                    reusing=false;requested=false;
                    if(!Request())return;
                }
                var focus=Host.GetForegroundWindow();
                if(now>.95 && focus!=IntPtr.Zero && focus!=own && !client.Owns(focus)){
                    Finish(0,false);return;
                }
                if(!fading && client.Owns(focus) && !IsActive)Activate();
            }
            if(!opening && pos>.008 && !unmasking) {
                unmasking=true;
                var fadeIn=new DoubleAnimation(0,TimeSpan.FromMilliseconds(125));
                fadeIn.Completed+=delegate {poster.Visibility=Visibility.Collapsed;};
                poster.BeginAnimation(UIElement.OpacityProperty,fadeIn);
            }
            if(testing && pos>EndAt-.22 && !opening && poster.Visibility==Visibility.Collapsed && requests==1)
                testedPlayback=true;
            if(!preview && !passedWait && pos>=WaitAt) {
                bool ready=client.Available && client.Themed && client.Painted;
                if(!ready && !waiting){waiting=true;waitStarted=now;movie.Pause();}
                double grace=client.Available && client.Themed?1.35:4.5;
                if(waiting && !ready && now-waitStarted<grace)return;
                passedWait=true;
                if(waiting){waiting=false;changedAt=now;movie.Play();}
            }
            if(pos>lastPosition+.005){lastPosition=pos;changedAt=now;}
            if(now-changedAt>4.8){Finish(5,true);return;}
            if(preview || pos<BlendAt || !client.Available || !client.Themed)return;
            if(!fading) {
                fading=true;
                SetStyle(own,-20,GetStyle(own,-20)|0x80000);
                if(Host.GetForegroundWindow()==own)client.Reveal();
            }
            double u=Math.Min(1,Math.Max(0,(pos-BlendAt)/(EndAt-BlendAt)));
            double fade=u*u*(3-2*u);
            SetLayeredWindowAttributes(own,0,(byte)Math.Round(255*(1-fade)),2);
            if(u>=.99)Finish(0,true);
        }
        void Finish(int result,bool handoff) {
            if(done)return;
            done=true;Result=result;tick.Stop();
            if(!preview && handoff && Host.GetForegroundWindow()==own) {
                if(!client.Available)client=Host.Find();
                if(client.Themed)client.Reveal();
            }
            Close();
        }
    }
}
