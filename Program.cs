using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace TibyanQuranDesktop
{
    static class Program
    {
        private static string logFile;
        private static string serverLogFile;
        private static readonly object serverLogLock = new object();
        private static StreamWriter serverLogWriter;

        private static void RotateServerLogIfLarge(string path, long maxBytes)
        {
            try
            {
                if (File.Exists(path))
                {
                    FileInfo fi = new FileInfo(path);
                    if (fi.Length > maxBytes)
                    {
                        string oldPath = path + ".old";
                        if (File.Exists(oldPath)) File.Delete(oldPath);
                        File.Move(path, oldPath);
                    }
                }
            }
            catch { }
        }

        private static void InitServerLogWriter(string path)
        {
            try
            {
                RotateServerLogIfLarge(path, 512 * 1024);
                var fs = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
                serverLogWriter = new StreamWriter(fs, new UTF8Encoding(false)) { AutoFlush = true };
            }
            catch
            {
                serverLogWriter = null;
            }
        }

        private static void WriteServerLogLine(string line)
        {
            if (line == null) return;
            lock (serverLogLock)
            {
                try
                {
                    if (serverLogWriter != null)
                    {
                        serverLogWriter.WriteLine(line);
                    }
                }
                catch { }
            }
        }

        private static void CloseServerLogWriter()
        {
            lock (serverLogLock)
            {
                try
                {
                    if (serverLogWriter != null)
                    {
                        serverLogWriter.Dispose();
                        serverLogWriter = null;
                    }
                }
                catch { }
            }
        }

        private static void Log(string msg)
        {
            try
            {
                File.AppendAllText(logFile, string.Format("[{0:HH:mm:ss.fff}] {1}\r\n", DateTime.Now, msg));
            }
            catch { }
        }

        [STAThread]
        static void Main(string[] args)
        {
            // Disable WPAD proxy lookup to prevent 15-20s latency on WebRequests
            WebRequest.DefaultWebProxy = null;

            string appDir = AppDomain.CurrentDomain.BaseDirectory;
            Directory.SetCurrentDirectory(appDir);
            logFile = Path.Combine(appDir, "launcher.log");
            serverLogFile = Path.Combine(appDir, "data", "server.log");

            try
            {
                string dataDir = Path.Combine(appDir, "data");
                if (!Directory.Exists(dataDir)) Directory.CreateDirectory(dataDir);
                File.WriteAllText(logFile, "=== Tibyan Quran Desktop App Starting ===\r\n");
            }
            catch { }

            // 1. Single Instance Protection
            bool isNewInstance;
            using (Mutex mutex = new Mutex(true, "TibyanQuranDesktopApp_Unique_Mutex", out isNewInstance))
            {
                if (!isNewInstance)
                {
                    Log("Another instance is already running. Exiting silently.");
                    return;
                }

                // 2. Discover available port (default 8000; skips if in use by QuranTajweedManager)
                int port = FindAvailablePort(8000, 8030);
                string targetUrl = "http://127.0.0.1:" + port;
                Log("Discovered available port: " + port);

                // 3. Start Python Backend Silently
                string pythonExe = Path.Combine(appDir, "python_runtime", "python.exe");
                if (!File.Exists(pythonExe))
                {
                    pythonExe = Path.Combine(appDir, "python_runtime", "pythonw.exe");
                }
                if (!File.Exists(pythonExe))
                {
                    pythonExe = "python.exe";
                }
                Log("Using Python executable: " + pythonExe);

                ProcessStartInfo psiServer = new ProcessStartInfo
                {
                    FileName = pythonExe,
                    Arguments = "app.py",
                    WorkingDirectory = appDir,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true
                };
                psiServer.EnvironmentVariables["TIBYAN_PORT"] = port.ToString();
                psiServer.EnvironmentVariables["DESKTOP_LAUNCHER"] = "1";

                InitServerLogWriter(serverLogFile);

                Process serverProcess = new Process();
                serverProcess.StartInfo = psiServer;

                serverProcess.OutputDataReceived += (s, e) => WriteServerLogLine(e.Data);
                serverProcess.ErrorDataReceived += (s, e) => WriteServerLogLine(e.Data);

                try
                {
                    serverProcess.Start();
                    serverProcess.BeginOutputReadLine();
                    serverProcess.BeginErrorReadLine();
                    Log("Started server process with PID: " + serverProcess.Id);
                }
                catch (Exception ex)
                {
                    Log("Error starting server: " + ex.Message);
                }

                // 4. Wait for server readiness via TCP socket (fast, zero proxy overhead)
                Log("Waiting for server at " + targetUrl + " ...");
                bool serverReady = WaitForServer(port, 15000);
                Log("Server readiness status: " + serverReady);

                // 5. Locate Edge for Dedicated Desktop App Mode
                string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
                if (!File.Exists(edgePath))
                {
                    edgePath = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
                }
                if (!File.Exists(edgePath))
                {
                    edgePath = "msedge.exe";
                }
                Log("Using Edge path: " + edgePath);

                string userDataDir = Path.Combine(appDir, "data", ".app_profile");
                string windowStatePath = Path.Combine(appDir, "data", "window_state.json");
                DisableEdgeTranslateInProfile(userDataDir);
                WindowState savedWinState = LoadWindowState(windowStatePath);
                string winBoundsArgs = BuildEdgeWindowArgs(savedWinState);
                string edgeArgs = string.Format(
                    "--app=\"{0}\" --user-data-dir=\"{1}\" {2} --app-id=\"TibyanQuranDesktopApp\" --disable-translate --disable-component-update --disable-features=Translate,TranslateUI,msEdgeEntityExtraction,msEdgeShopping,msEdgeWallet,msEdgeProvenanceData --disable-extensions --disable-background-mode --no-first-run --no-default-browser-check",
                    targetUrl, userDataDir, winBoundsArgs
                );
                Log("Launching Edge with args: " + edgeArgs);

                ProcessStartInfo psiWindow = new ProcessStartInfo
                {
                    FileName = edgePath,
                    Arguments = edgeArgs,
                    UseShellExecute = false
                };

                Process windowProc = null;
                try
                {
                    windowProc = Process.Start(psiWindow);
                    Log("Edge process started with PID: " + (windowProc != null ? windowProc.Id.ToString() : "null"));
                }
                catch (Exception ex)
                {
                    Log("Error launching Edge: " + ex.Message);
                    try { Process.Start(targetUrl); } catch { }
                }

                // 6. Give the window 3.5 seconds to establish its processes
                Thread.Sleep(3500);
                Log("Initial wait finished. Beginning monitoring loop...");

                // 7. Monitor Window Lifecycle & Persist Last Window Size/Position
                int checks = 0;
                WindowState lastRecordedState = savedWinState;
                while (true)
                {
                    Thread.Sleep(1000);
                    checks++;
                    HashSet<uint> profilePids = GetAppProfilePids(userDataDir);
                    if (profilePids.Count == 0)
                    {
                        Log("App window closed by user after " + checks + " checks. Initiating shutdown.");
                        break;
                    }

                    lastRecordedState = CaptureAndSaveWindowState(profilePids, windowStatePath, lastRecordedState);
                }

                // 8. Graceful Server Shutdown & Database Release
                Log("Shutting down server gracefully...");
                ShutdownServerGracefully(targetUrl, serverProcess);
                CloseServerLogWriter();
                Log("Desktop app shutdown complete.");
            }
        }

        private static int FindAvailablePort(int startPort, int maxPort)
        {
            for (int p = startPort; p <= maxPort; p++)
            {
                if (IsPortAvailable(p))
                {
                    return p;
                }
            }
            return startPort;
        }

        private static bool IsPortAvailable(int port)
        {
            try
            {
                TcpListener listener = new TcpListener(IPAddress.Loopback, port);
                listener.Start();
                listener.Stop();
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static bool WaitForServer(int port, int timeoutMs)
        {
            int elapsed = 0;
            int interval = 80;
            while (elapsed < timeoutMs)
            {
                try
                {
                    using (TcpClient client = new TcpClient())
                    {
                        IAsyncResult ar = client.BeginConnect("127.0.0.1", port, null, null);
                        bool connected = ar.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(150));
                        if (connected && client.Connected)
                        {
                            client.EndConnect(ar);
                            return true;
                        }
                    }
                }
                catch { }

                Thread.Sleep(interval);
                elapsed += interval;
            }
            return false;
        }

        private static bool IsAppProfileRunning(string profilePath)
        {
            try
            {
                using (ManagementObjectSearcher searcher = new ManagementObjectSearcher(
                    "SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'msedge.exe'"))
                {
                    foreach (ManagementObject obj in searcher.Get())
                    {
                        string cmd = obj["CommandLine"] as string;
                        if (!string.IsNullOrEmpty(cmd) && cmd.IndexOf(profilePath, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            return true;
                        }
                    }
                }
            }
            catch
            {
                return false;
            }
            return false;
        }

        private static void ShutdownServerGracefully(string targetUrl, Process serverProcess)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(targetUrl + "/api/system/shutdown");
                req.Method = "POST";
                req.Timeout = 3000;
                req.Proxy = null;
                using (var resp = req.GetResponse()) { }
            }
            catch { }

            if (serverProcess != null && !serverProcess.HasExited)
            {
                try
                {
                    if (!serverProcess.WaitForExit(5000))
                    {
                        serverProcess.Kill();
                    }
                }
                catch { }
            }
        }

        private static void DisableEdgeTranslateInProfile(string userDataDir)
        {
            try
            {
                string defaultDir = Path.Combine(userDataDir, "Default");
                if (!Directory.Exists(defaultDir))
                {
                    Directory.CreateDirectory(defaultDir);
                }

                string prefsPath = Path.Combine(defaultDir, "Preferences");
                var serializer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                Dictionary<string, object> prefs = null;

                if (File.Exists(prefsPath))
                {
                    string raw = File.ReadAllText(prefsPath, Encoding.UTF8);
                    if (!string.IsNullOrWhiteSpace(raw))
                    {
                        prefs = serializer.Deserialize<Dictionary<string, object>>(raw);
                    }
                }

                if (prefs == null)
                {
                    prefs = new Dictionary<string, object>();
                }

                prefs["translate"] = new Dictionary<string, object> { { "enabled", false } };
                prefs["translate_blocked_languages"] = new string[] { "ar", "en", "fr", "es", "tr", "id", "ur", "ms", "bn", "ru", "zh" };

                File.WriteAllText(prefsPath, serializer.Serialize(prefs), new UTF8Encoding(false));
                Log("Disabled Edge auto-translate in isolated profile Preferences.");
            }
            catch (Exception ex)
            {
                Log("Warning updating Edge Preferences: " + ex.Message);
            }
        }

        private class WindowState
        {
            public int x { get; set; }
            public int y { get; set; }
            public int width { get; set; }
            public int height { get; set; }
            public bool maximized { get; set; }
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct POINT
        {
            public int X;
            public int Y;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct WINDOWPLACEMENT
        {
            public int length;
            public int flags;
            public int showCmd;
            public POINT ptMinPosition;
            public POINT ptMaxPosition;
            public RECT rcNormalPosition;
        }

        private const int SW_SHOWMINIMIZED = 2;
        private const int SW_SHOWMAXIMIZED = 3;

        private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern int GetWindowTextLength(IntPtr hWnd);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool GetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT lpwndpl);

        private static WindowState LoadWindowState(string statePath)
        {
            try
            {
                if (!File.Exists(statePath)) return null;
                string raw = File.ReadAllText(statePath, Encoding.UTF8);
                if (string.IsNullOrWhiteSpace(raw)) return null;

                var serializer = new JavaScriptSerializer();
                WindowState ws = serializer.Deserialize<WindowState>(raw);
                if (ws == null || ws.width < 400 || ws.height < 300) return null;

                Rectangle rect = new Rectangle(ws.x, ws.y, ws.width, ws.height);
                if (!SystemInformation.VirtualScreen.IntersectsWith(rect))
                {
                    Log("Saved window bounds outside current virtual screen; resetting to default.");
                    return null;
                }
                return ws;
            }
            catch (Exception ex)
            {
                Log("Warning loading window_state.json: " + ex.Message);
                return null;
            }
        }

        private static string BuildEdgeWindowArgs(WindowState ws)
        {
            if (ws == null)
            {
                return "--window-size=1360,860";
            }
            string args = string.Format("--window-position={0},{1} --window-size={2},{3}", ws.x, ws.y, ws.width, ws.height);
            if (ws.maximized)
            {
                args += " --start-maximized";
            }
            return args;
        }

        private static HashSet<uint> GetAppProfilePids(string profilePath)
        {
            var pids = new HashSet<uint>();
            try
            {
                using (ManagementObjectSearcher searcher = new ManagementObjectSearcher(
                    "SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'msedge.exe'"))
                {
                    foreach (ManagementObject obj in searcher.Get())
                    {
                        string cmd = obj["CommandLine"] as string;
                        if (!string.IsNullOrEmpty(cmd) && cmd.IndexOf(profilePath, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            object pidObj = obj["ProcessId"];
                            if (pidObj != null)
                            {
                                pids.Add(Convert.ToUInt32(pidObj));
                            }
                        }
                    }
                }
            }
            catch { }
            return pids;
        }

        private static IntPtr FindProfileWindowHandle(HashSet<uint> profilePids)
        {
            IntPtr found = IntPtr.Zero;
            EnumWindows((hWnd, lParam) =>
            {
                if (!IsWindowVisible(hWnd) || GetWindowTextLength(hWnd) <= 0)
                {
                    return true;
                }
                uint pid;
                GetWindowThreadProcessId(hWnd, out pid);
                if (profilePids.Contains(pid))
                {
                    found = hWnd;
                    return false;
                }
                return true;
            }, IntPtr.Zero);
            return found;
        }

        private static WindowState CaptureAndSaveWindowState(HashSet<uint> profilePids, string statePath, WindowState lastState)
        {
            try
            {
                IntPtr hwnd = FindProfileWindowHandle(profilePids);
                if (hwnd == IntPtr.Zero) return lastState;

                WINDOWPLACEMENT wp = new WINDOWPLACEMENT();
                wp.length = Marshal.SizeOf(typeof(WINDOWPLACEMENT));
                if (!GetWindowPlacement(hwnd, ref wp)) return lastState;

                if (wp.showCmd == SW_SHOWMINIMIZED) return lastState;

                int x = wp.rcNormalPosition.Left;
                int y = wp.rcNormalPosition.Top;
                int w = wp.rcNormalPosition.Right - wp.rcNormalPosition.Left;
                int h = wp.rcNormalPosition.Bottom - wp.rcNormalPosition.Top;
                bool isMax = (wp.showCmd == SW_SHOWMAXIMIZED);

                if (w < 400 || h < 300) return lastState;

                if (lastState != null &&
                    lastState.x == x &&
                    lastState.y == y &&
                    lastState.width == w &&
                    lastState.height == h &&
                    lastState.maximized == isMax)
                {
                    return lastState;
                }

                var current = new WindowState { x = x, y = y, width = w, height = h, maximized = isMax };
                var serializer = new JavaScriptSerializer();
                File.WriteAllText(statePath, serializer.Serialize(current), new UTF8Encoding(false));
                return current;
            }
            catch
            {
                return lastState;
            }
        }
    }
}
