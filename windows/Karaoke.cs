// The window of the Windows program. It starts the server (windows/server.mjs), shows how friends get in, and opens
// the karaoke screen in the browser that is already on the computer, so a YouTube Premium sign-in there still counts.
// Written for the C# compiler that comes with Windows (csc, C# 5): building needs nothing extra.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("คาราโอเกะปาร์ตี้")]
[assembly: AssemblyProduct("คาราโอเกะปาร์ตี้")]
[assembly: AssemblyVersion(Karaoke.Build.Version)]
[assembly: AssemblyFileVersion(Karaoke.Build.Version)]

namespace Karaoke
{
    // Windows may break a Thai line inside a word, so text that needs more than one line is broken here.
    static class Say
    {
        public const string Name = "คาราโอเกะปาร์ตี้";
        public const string Starting = "กำลังเปิดโปรแกรม รอสักครู่";
        public const string Ready = "พร้อมใช้แล้ว";
        public const string Failed = "เปิดไม่สำเร็จ";
        public const string FailedLine = "ลองเปิดอีกครั้ง ถ้ายังไม่ได้\nให้เปิดคอมใหม่แล้วลองอีกที\n\nบันทึกของโปรแกรมอยู่ที่\n";
        public const string Open = "เปิดจอคาราโอเกะ";
        public const string Again = "ลองเปิดอีกครั้ง";
        public const string OpenLine = "ลากจอที่เปิดขึ้นมาไปไว้บนทีวีก่อน แล้วค่อยกดสร้างห้อง";
        public const string From = "ให้เพื่อนเข้าห้องจาก";
        public const string Wifi = "Wi-Fi เดียวกับคอมเครื่องนี้";
        public const string Anywhere = "เน็ตไหนก็ได้ ผ่าน Cloudflare";
        public const string WifiLine = "เพื่อนสแกน QR บนจอได้เลย ลิงก์นี้ไว้ส่งในแชท";
        public const string NoWifi = "คอมเครื่องนี้ยังไม่ได้ต่อ Wi-Fi หรือสายแลน";
        public const string OnLine = "QR บนจอเปลี่ยนเป็นลิงก์นี้แล้ว ลิงก์จะเปลี่ยนทุกครั้งที่เปิดใหม่";
        public const string Connecting = "กำลังขอลิงก์จาก Cloudflare ปกติราวครึ่งนาที\nถ้าช้ากว่านั้น โปรแกรมจะขอลิงก์ใหม่ให้เอง";
        public const string Downloading = "กำลังโหลดตัวเชื่อมของ Cloudflare (ครั้งแรกครั้งเดียว) {0}%";
        public const string OnlineFailed = "ต่อ Cloudflare ไม่ได้ กลับมาใช้ Wi-Fi แล้ว\nกดเลือกใหม่เพื่อลองอีกครั้ง";
        public const string OnlineBusy = "วันนี้ขอลิงก์จาก Cloudflare ถี่เกินไป กลับมาใช้ Wi-Fi แล้ว\nรอสักครึ่งชั่วโมงแล้วค่อยเลือกใหม่";
        public const string AskOnline = "เปิดให้เพื่อนเข้าจากอินเทอร์เน็ตไหม\n\nใครที่มีลิงก์จะเปิดเว็บคาราโอเกะบนคอมเครื่องนี้ได้จากทุกที่\nจนกว่าคุณจะกลับไปใช้ Wi-Fi หรือปิดโปรแกรม\nไฟล์อื่นในคอมไม่เกี่ยวข้อง\n\nใช้บริการ Quick Tunnel ของ Cloudflare ฟรี ไม่ต้องสมัคร\nครั้งแรกจะโหลดตัวเชื่อมราว 54 MB\nการเปิดใช้ถือว่ายอมรับเงื่อนไขของ Cloudflare\n(cloudflare.com/terms)";
        public const string Copy = "คัดลอก";
        public const string Copied = "คัดลอกแล้ว";
        public const string AddKey = "เปิดปุ่มค้นหา YouTube";
        public const string ChangeKey = "คีย์ค้นหา YouTube (ใส่แล้ว)";
        public const string Trouble = "เพื่อนสแกนแล้วไม่ขึ้น";
        public const string TroubleLine = "1. ให้มือถือต่อ Wi-Fi เดียวกับคอมเครื่องนี้ เน็ตมือถือใช้ไม่ได้\n\n2. ถ้ามีหลายที่อยู่ให้เลือก ลองเปลี่ยนเป็นอีกอันแล้วสแกนใหม่\n\n3. Wi-Fi ของร้านหรือหอพักมักกันไม่ให้เครื่องคุยกัน\nให้เลือก \"เน็ตไหนก็ได้ ผ่าน Cloudflare\" แทน";
        public const string AskClose = "ปิดโปรแกรมไหม\n\nจอและมือถือทุกเครื่องจะหลุด\nห้องกับคิวเพลงยังอยู่เมื่อเปิดใหม่";
        public const string By = "UDEE-SHOP.  ·  https://maps.app.goo.gl/jSYSVvHWHqvYhKPo7";
        public const string BySite = "https://maps.app.goo.gl/jSYSVvHWHqvYhKPo7";
        public const string KeyTitle = "ปุ่มค้นหา YouTube";
        public const string KeyLine = "ไม่ใส่ก็ใช้ได้ เพื่อนเลือกจากคลังเพลงหรือวางลิงก์ YouTube แทน\n\nถ้าอยากให้ค้นจากมือถือได้เลย\nต้องมีคีย์ YouTube Data API v3 ของคุณเอง\n(ฟรี ค้นได้ 100 ครั้งต่อวัน) คีย์เก็บไว้ในคอมเครื่องนี้เท่านั้น";
        public const string KeyWhere = "วิธีขอคีย์";
        public const string Save = "บันทึก";
        public const string Cancel = "ยกเลิก";
        public const string KeyOdd = "คีย์ต้องเป็นตัวอักษรภาษาอังกฤษ ตัวเลข ขีด หรือขีดล่างเท่านั้น\nคัดลอกมาใหม่อีกครั้ง";
        public const string KeySaved = "บันทึกแล้ว ให้มือถือที่อยู่ในห้องรีเฟรช 1 ครั้ง";
    }

    static class Look
    {
        public static readonly Color Red = ColorTranslator.FromHtml("#A1102B"), Deep = ColorTranslator.FromHtml("#6B0819"), Paper = ColorTranslator.FromHtml("#FFF0EC"),
            Ink = ColorTranslator.FromHtml("#35070F"), Soft = ColorTranslator.FromHtml("#84454B"), Line = ColorTranslator.FromHtml("#F0CDC5"), Gold = ColorTranslator.FromHtml("#FFC93C");

        static readonly PrivateFontCollection fonts = new PrivateFontCollection();
        /// <summary>Noto Sans Thai comes with the program: nothing is installed on the computer. Windows draws text in two ways, and each has to be told about the file.</summary>
        public static void LoadFont()
        {
            foreach (var weight in new[] { "Regular", "Bold" })
            {
                var file = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "windows", "fonts", "NotoSansThai-" + weight + ".ttf");
                if (File.Exists(file) && Native.AddFontResourceEx(file, 0x10, IntPtr.Zero) > 0) fonts.AddFontFile(file);
            }
        }
        public static Font Text(float size, FontStyle style = FontStyle.Regular)
        {
            return fonts.Families.Length > 0 ? new Font(fonts.Families[0], size, style, GraphicsUnit.Point) : new Font("Leelawadee UI", size, style, GraphicsUnit.Point);
        }
    }

    static class Native
    {
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int RegisterWindowMessage(string name);
        [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr to, int message, IntPtr w, IntPtr l);
        [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint state);
        [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern int AddFontResourceEx(string file, uint only, IntPtr reserved);      // 0x10: for this program alone
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr security, string name);
        [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int kind, ref Limits limits, int size);
        [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);

        [StructLayout(LayoutKind.Sequential)]
        struct Limits
        {
            public long ProcessTime, JobTime; public uint Flags; public UIntPtr MinSet, MaxSet; public uint Active; public UIntPtr Affinity; public uint Priority, Scheduling;
            public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes; public UIntPtr ProcessMemory, JobMemory, PeakProcess, PeakJob;
        }

        static IntPtr job = IntPtr.Zero;
        /// <summary>Ties a program to this one: however this one ends, Windows ends that one and everything it started.</summary>
        public static void Tie(Process p)
        {
            if (job == IntPtr.Zero)
            {
                job = CreateJobObject(IntPtr.Zero, null);
                var limits = new Limits { Flags = 0x2000 };                       // kill on close
                SetInformationJobObject(job, 9, ref limits, Marshal.SizeOf(typeof(Limits)));
            }
            AssignProcessToJobObject(job, p.Handle);
        }
    }

    static class Program
    {
        public static readonly int Show = Native.RegisterWindowMessage("KaraokeParty.Show");

        [STAThread]
        static void Main()
        {
            bool first;
            using (var one = new Mutex(true, "Local\\KaraokeParty", out first))
            {
                if (!first) { Native.PostMessage(new IntPtr(0xFFFF), Show, IntPtr.Zero, IntPtr.Zero); return; }      // already open: bring that window forward
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Look.LoadFont();
                Application.Run(new Window());
            }
        }
    }

    /// <summary>A flat button with round corners.</summary>
    class Pill : Button
    {
        public Color Fill = Look.Red, Text2 = Color.White; public int Round = 14; bool over;
        public Pill() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true); Cursor = Cursors.Hand; }
        protected override void OnMouseEnter(EventArgs e) { over = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { over = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.Clear(Parent.BackColor);
            var fill = !Enabled ? Look.Line : over ? ControlPaint.Dark(Fill, 0.02f) : Fill;
            var r = new Rectangle(1, 1, Width - 3, Height - 3); int d = Round * 2 * Height / 56;
            using (var path = new GraphicsPath())
            {
                path.AddArc(r.X, r.Y, d, d, 180, 90); path.AddArc(r.Right - d, r.Y, d, d, 270, 90); path.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); path.AddArc(r.X, r.Bottom - d, d, d, 90, 90); path.CloseFigure();
                using (var b = new SolidBrush(fill)) g.FillPath(b, path);
                if (Focused && ShowFocusCues) using (var p = new Pen(Look.Ink, 2)) g.DrawPath(p, path);
            }
            TextRenderer.DrawText(g, Text, Font, ClientRectangle, Enabled ? Text2 : Look.Soft, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine);
        }
    }

    class Window : Form
    {
        readonly string home = AppDomain.CurrentDomain.BaseDirectory;
        readonly string data = Environment.GetEnvironmentVariable("KARAOKE_DATA") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "KaraokeParty");
        readonly Label status = new Label(), note = new Label();
        readonly Pill open = new Pill(), copy = new Pill();
        readonly RadioButton wifi = new RadioButton(), anywhere = new RadioButton();
        readonly TextBox link = new TextBox();
        readonly ComboBox links = new ComboBox();
        readonly LinkLabel key = new LinkLabel(), trouble = new LinkLabel();
        readonly System.Windows.Forms.Timer back = new System.Windows.Forms.Timer { Interval = 1500 };
        Process server; StreamWriter log; readonly object pen = new object();
        bool ready, leaving, filling, opened; int port; string online = "off";

        public Window()
        {
            Text = Say.Name; Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            SuspendLayout();
            AutoScaleDimensions = new SizeF(96, 96); AutoScaleMode = AutoScaleMode.Dpi;
            ClientSize = new Size(480, 528); FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen;
            BackColor = Look.Paper; ForeColor = Look.Ink; Font = Look.Text(10.5f);

            var top = new Panel { Bounds = new Rectangle(0, 0, 480, 96), BackColor = Look.Red };
            var mic = new PictureBox { Bounds = new Rectangle(20, 16, 64, 64), SizeMode = PictureBoxSizeMode.Zoom, BackColor = Look.Red };
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("icon.png")) if (s != null) mic.Image = new Bitmap(s);
            var name = new Label { Text = Say.Name, Font = Look.Text(18, FontStyle.Bold), ForeColor = Color.White, Bounds = new Rectangle(98, 14, 370, 40), TextAlign = ContentAlignment.MiddleLeft };
            status.Bounds = new Rectangle(100, 54, 368, 26); status.ForeColor = Look.Gold; status.Text = Say.Starting;
            top.Controls.AddRange(new Control[] { mic, name, status });

            open.Text = Say.Open; open.Font = Look.Text(14, FontStyle.Bold); open.Bounds = new Rectangle(24, 116, 432, 56); open.Enabled = false;
            open.Click += delegate { if (server == null) Start(); else OpenScreen(); };
            var openLine = new Label { Text = Say.OpenLine, ForeColor = Look.Soft, Bounds = new Rectangle(24, 176, 432, 24), TextAlign = ContentAlignment.MiddleCenter, Font = Look.Text(9.75f) };

            var rule = new Panel { Bounds = new Rectangle(24, 210, 432, 1), BackColor = Look.Line };
            var from = new Label { Text = Say.From, Font = Look.Text(11.25f, FontStyle.Bold), Bounds = new Rectangle(24, 222, 432, 28) };
            wifi.Text = Say.Wifi; wifi.Bounds = new Rectangle(28, 252, 428, 30); wifi.Checked = true;
            anywhere.Text = Say.Anywhere; anywhere.Bounds = new Rectangle(28, 282, 428, 30);
            foreach (var r in new[] { wifi, anywhere }) { r.Enabled = false; r.Cursor = Cursors.Hand; }
            wifi.CheckedChanged += delegate { if (!filling && wifi.Checked) Order("offline"); };
            anywhere.CheckedChanged += delegate { if (!filling && anywhere.Checked) GoOnline(); };

            link.Bounds = new Rectangle(28, 324, 326, 30); link.ReadOnly = true; link.BackColor = Color.White; link.BorderStyle = BorderStyle.FixedSingle; link.Font = Look.Text(11); link.AccessibleName = Say.From;
            links.Bounds = new Rectangle(28, 324, 326, 30); links.DropDownStyle = ComboBoxStyle.DropDownList; links.Font = Look.Text(10.5f); links.Visible = false;
            links.SelectedIndexChanged += delegate { var a = links.SelectedItem as Place; if (!filling && a != null) Order("address " + a.Ip); };
            copy.Text = Say.Copy; copy.Font = Look.Text(10, FontStyle.Bold); copy.Fill = Look.Gold; copy.Text2 = Look.Ink; copy.Bounds = new Rectangle(362, 322, 94, 34); copy.Enabled = false;
            copy.Click += delegate { try { Clipboard.SetText(Address()); copy.Text = Say.Copied; back.Stop(); back.Start(); } catch (ExternalException) { } };
            back.Tick += delegate { back.Stop(); copy.Text = Say.Copy; };
            note.Bounds = new Rectangle(26, 362, 430, 46); note.ForeColor = Look.Soft; note.Font = Look.Text(9.75f);

            var rule2 = new Panel { Bounds = new Rectangle(24, 420, 432, 1), BackColor = Look.Line };
            key.Text = Say.AddKey; trouble.Text = Say.Trouble;
            key.Bounds = new Rectangle(24, 434, 240, 28); trouble.Bounds = new Rectangle(266, 434, 190, 28); trouble.TextAlign = ContentAlignment.TopRight;
            // A label that takes its font from the window is enlarged twice on a sharp screen and covers its neighbours. So every label here has its own.
            foreach (var l in new[] { key, trouble }) { l.Font = Look.Text(10.5f); l.LinkColor = Look.Red; l.ActiveLinkColor = Look.Deep; l.LinkBehavior = LinkBehavior.HoverUnderline; }
            key.Enabled = false; key.LinkClicked += delegate { AskKey(); };
            trouble.LinkClicked += delegate { MessageBox.Show(this, Say.TroubleLine, Say.Trouble, MessageBoxButtons.OK, MessageBoxIcon.Information); };

            var logo = new PictureBox { Bounds = new Rectangle(72, 474, 36, 36), SizeMode = PictureBoxSizeMode.Zoom, Cursor = Cursors.Hand };
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("logo.png")) if (s != null) logo.Image = new Bitmap(s);
            var by = new LinkLabel { Text = Say.By, Bounds = new Rectangle(114, 474, 320, 36), TextAlign = ContentAlignment.MiddleLeft, Font = Look.Text(9.75f), LinkColor = Look.Soft, ActiveLinkColor = Look.Red, LinkBehavior = LinkBehavior.HoverUnderline };
            by.LinkClicked += delegate { Visit(Say.BySite); }; logo.Click += delegate { Visit(Say.BySite); };

            Controls.AddRange(new Control[] { top, open, openLine, rule, from, wifi, anywhere, link, links, copy, note, rule2, key, trouble, logo, by });
            ResumeLayout(false); PerformAutoScale();
            Native.SetThreadExecutionState(0x80000001);                           // the computer must not go to sleep in the middle of a song
        }

        static void Visit(string url) { try { Process.Start(url); } catch (Win32Exception) { } }

        class Place { public string Ip, Name, Url; public override string ToString() { return Url + "  (" + Name + ")"; } }

        protected override void OnShown(EventArgs e) { base.OnShown(e); Start(); }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Program.Show) { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); if (ready) OpenScreen(); }
            base.WndProc(ref m);
        }

        // ── the server ──
        void Start()
        {
            open.Enabled = false; open.Text = Say.Open; status.Text = Say.Starting; note.Text = "";
            try
            {
                Directory.CreateDirectory(data);
                if (log == null) log = new StreamWriter(Path.Combine(data, "log.txt"), false, new UTF8Encoding(false)) { AutoFlush = true };
                var p = new Process { EnableRaisingEvents = true, StartInfo = new ProcessStartInfo(Path.Combine(home, "node.exe"), "\"" + Path.Combine(home, "windows", "server.mjs") + "\"")
                    { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = home, RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true, StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8 } };
                p.StartInfo.EnvironmentVariables["KARAOKE_DATA"] = data;
                p.StartInfo.EnvironmentVariables.Remove("NODE_OPTIONS");
                p.OutputDataReceived += (s, e) => { if (e.Data == null) return; if (e.Data.StartsWith("{\"karaoke\":")) Post(delegate { Read(e.Data); }); else Note(e.Data); };
                p.ErrorDataReceived += (s, e) => { if (e.Data != null) Note(e.Data); };
                p.Exited += delegate { Post(delegate { if (server == p) Stopped(); }); };
                p.Start(); Native.Tie(p); server = p;
                p.BeginOutputReadLine(); p.BeginErrorReadLine();
            }
            catch (Exception e) { Note(e.ToString()); Stopped(); }
        }

        void Post(MethodInvoker run) { if (!IsDisposed && IsHandleCreated) try { BeginInvoke(run); } catch (InvalidOperationException) { } }
        void Note(string line) { lock (pen) if (log != null && log.BaseStream.Length < 2000000) log.WriteLine(DateTime.Now.ToString("HH:mm:ss ") + line); }
        void Order(string line) { try { if (server != null) { server.StandardInput.WriteLine(line); server.StandardInput.Flush(); } } catch (IOException) { } catch (InvalidOperationException) { } }

        void Stopped()
        {
            server = null; ready = false;
            if (leaving) { Close(); return; }
            foreach (var c in new Control[] { wifi, anywhere, copy, key, links }) c.Enabled = false;
            status.Text = Say.Failed; open.Text = Say.Again; open.Enabled = true; link.Text = "";
            MessageBox.Show(this, Say.FailedLine + Path.Combine(data, "log.txt"), Say.Failed, MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }

        void Read(string line)
        {
            var all = new JavaScriptSerializer().Deserialize<Dictionary<string, Dictionary<string, object>>>(line)["karaoke"];
            var was = online; online = (string)all["online"]; port = Convert.ToInt32(all["port"]);
            if (!(bool)all["ready"]) return;
            filling = true;
            if (!ready) { ready = true; status.Text = Say.Ready; foreach (var c in new Control[] { open, wifi, anywhere, key, links }) c.Enabled = true; }
            key.Text = (bool)all["key"] ? Say.ChangeKey : Say.AddKey;

            var address = (string)all["address"]; var places = new List<Place>();
            foreach (Dictionary<string, object> a in (System.Collections.IEnumerable)all["addresses"]) places.Add(new Place { Ip = (string)a["ip"], Name = (string)a["name"], Url = "http://" + a["ip"] + ":" + port });
            bool local = online == "off" || online == "failed";
            if (online == "failed") wifi.Checked = true;
            links.Visible = local && places.Count > 1; link.Visible = !links.Visible;
            links.Items.Clear(); foreach (var p in places) { links.Items.Add(p); if (p.Ip == address) links.SelectedItem = p; }
            if (local) { link.Text = address == "" ? "" : "http://" + address + ":" + port; note.Text = online == "failed" ? ((string)all["why"] == "busy" ? Say.OnlineBusy : Say.OnlineFailed) : address == "" ? Say.NoWifi : Say.WifiLine; }
            else if (online == "on") { link.Text = (string)all["link"]; note.Text = Say.OnLine; }
            else { link.Text = ""; note.Text = online == "downloading" ? string.Format(Say.Downloading, all["percent"]) : Say.Connecting; }
            copy.Enabled = Address() != "";
            if (online == "failed" && was != "failed") Activate();
            filling = false;
            if (!opened) { opened = true; OpenScreen(); }                         // the first time there is nothing to decide: show it
        }

        string Address() { var p = links.SelectedItem as Place; return links.Visible && p != null ? p.Url : link.Text; }

        void GoOnline()
        {
            if (MessageBox.Show(this, Say.AskOnline, Say.Anywhere, MessageBoxButtons.OKCancel, MessageBoxIcon.Question) == DialogResult.OK) { Order("online"); return; }
            filling = true; wifi.Checked = true; filling = false;
        }

        // ── the karaoke screen: a browser window without its bars ──
        void OpenScreen()
        {
            var url = "http://localhost:" + port + "/";
            if (Environment.GetEnvironmentVariable("KARAOKE_NO_BROWSER") != null) return;                                        // for trying the program out from a script
            var usual = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice", "ProgId", "") as string ?? "";
            var order = usual.StartsWith("MSEdge") ? new[] { "msedge.exe", "chrome.exe" } : new[] { "chrome.exe", "msedge.exe" };
            foreach (var exe in order) foreach (var root in new[] { "HKEY_CURRENT_USER", "HKEY_LOCAL_MACHINE" })
            {
                var path = (Registry.GetValue(root + @"\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe, "", null) as string ?? "").Trim('"');
                if (path == "" || !File.Exists(path)) continue;
                try { Process.Start(new ProcessStartInfo(path, "--app=" + url) { UseShellExecute = false }); return; } catch (Win32Exception) { }
            }
            Visit(url);
        }

        // ── searching YouTube ──
        void AskKey()
        {
            using (var f = new Form { Text = Say.KeyTitle, ClientSize = new Size(440, 262), FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false, ShowInTaskbar = false, StartPosition = FormStartPosition.CenterParent, BackColor = Look.Paper, ForeColor = Look.Ink, Font = Font })
            {
                f.SuspendLayout(); f.AutoScaleDimensions = new SizeF(96, 96); f.AutoScaleMode = AutoScaleMode.Dpi;
                var line = new Label { Text = Say.KeyLine, Font = Look.Text(10.5f), Bounds = new Rectangle(20, 16, 400, 128) };
                var box = new TextBox { Bounds = new Rectangle(22, 150, 396, 30), UseSystemPasswordChar = true, BorderStyle = BorderStyle.FixedSingle, AccessibleName = Say.KeyTitle };
                var where = new LinkLabel { Text = Say.KeyWhere, Font = Look.Text(10.5f), Bounds = new Rectangle(20, 214, 120, 26), LinkColor = Look.Red };
                where.LinkClicked += delegate { Visit("https://developers.google.com/youtube/v3/getting-started"); };
                var save = new Pill { Text = Say.Save, Bounds = new Rectangle(318, 204, 102, 38), Font = Look.Text(10.5f, FontStyle.Bold), DialogResult = DialogResult.OK };
                var no = new Pill { Text = Say.Cancel, Bounds = new Rectangle(208, 204, 102, 38), Font = Look.Text(10.5f), Fill = Look.Line, Text2 = Look.Ink, DialogResult = DialogResult.Cancel };
                f.Controls.AddRange(new Control[] { line, box, where, no, save }); f.AcceptButton = save; f.CancelButton = no;
                f.ResumeLayout(false); f.PerformAutoScale();
                while (f.ShowDialog(this) == DialogResult.OK)
                {
                    var k = box.Text.Trim();
                    if (!System.Text.RegularExpressions.Regex.IsMatch(k, "^[A-Za-z0-9_-]*$")) { MessageBox.Show(this, Say.KeyOdd, Say.KeyTitle, MessageBoxButtons.OK, MessageBoxIcon.Warning); continue; }
                    Order("key " + k); if (k != "") MessageBox.Show(this, Say.KeySaved, Say.KeyTitle, MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }
            }
        }

        // ── leaving ──
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (server != null && !leaving)
            {
                if (e.CloseReason == CloseReason.UserClosing && ready && MessageBox.Show(this, Say.AskClose, Say.Name, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) { e.Cancel = true; return; }
                leaving = true;
                Order("quit");                                                    // it closes the rooms' files properly, then ends; Stopped() closes this window
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true; Enabled = false;
                    var late = new System.Windows.Forms.Timer { Interval = 6000 }; late.Tick += delegate { late.Stop(); server = null; Close(); }; late.Start();
                    return;
                }
                server.WaitForExit(4000);
            }
            base.OnFormClosing(e);
        }
    }
}
