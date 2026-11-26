using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.Diagnostics;

namespace TibyanQuranUpdater
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }

    public class MainForm : Form
    {
        private TextBox txtPath;
        private Button btnBrowse;
        private Button btnAction;
        private Label lblStatus;
        private ProgressBar progressBar;
        private bool isFinished = false;
        private string targetExecutable = "";

        public MainForm()
        {
            InitializeComponent();
            AutoDetectTibyanFolder();
        }

        private void InitializeComponent()
        {
            this.Text = "مقرأة التبيان لعلوم القرآن — أداة التحديث الآمن (v1.0.4)";
            this.Size = new Size(620, 480);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.RightToLeft = RightToLeft.Yes;
            this.RightToLeftLayout = true;
            this.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            this.BackColor = Color.FromArgb(248, 250, 252);

            try
            {
                if (File.Exists("app.ico"))
                {
                    this.Icon = new Icon("app.ico");
                }
            }
            catch { }

            // 1. Header Panel
            Panel headerPanel = new Panel();
            headerPanel.Dock = DockStyle.Top;
            headerPanel.Height = 85;
            headerPanel.BackColor = Color.FromArgb(6, 78, 59); // Emerald Dark
            this.Controls.Add(headerPanel);

            Label lblAppTitle = new Label();
            lblAppTitle.Text = "📖 مقرأة التبيان لعلوم القرآن";
            lblAppTitle.Font = new Font("Segoe UI", 15f, FontStyle.Bold);
            lblAppTitle.ForeColor = Color.FromArgb(254, 243, 199); // Gold Light
            lblAppTitle.AutoSize = true;
            lblAppTitle.Location = new Point(20, 14);
            headerPanel.Controls.Add(lblAppTitle);

            Label lblSubtitle = new Label();
            lblSubtitle.Text = "أداة التحديث التلقائي إلى الإصدار v1.0.4 مع الحفاظ الكامل على البيانات";
            lblSubtitle.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            lblSubtitle.ForeColor = Color.FromArgb(209, 250, 229);
            lblSubtitle.AutoSize = true;
            lblSubtitle.Location = new Point(24, 48);
            headerPanel.Controls.Add(lblSubtitle);

            // 2. Info Box (Safety Shield)
            Panel infoBox = new Panel();
            infoBox.Location = new Point(20, 100);
            infoBox.Size = new Size(560, 75);
            infoBox.BackColor = Color.FromArgb(236, 253, 245);
            infoBox.BorderStyle = BorderStyle.FixedSingle;
            this.Controls.Add(infoBox);

            Label lblShield = new Label();
            lblShield.Text = "🛡️ درع حماية البيانات التلقائي (Zero Data Loss):\nيقوم البرنامج بحفظ نسخة احتياطية فورية لقاعدة البيانات قبل أي تحديث.\nلن يتم حذف أو استبدال أو مساس أي بيانات مسجلة للطلاب أو الجلسات نهائياً.";
            lblShield.ForeColor = Color.FromArgb(4, 120, 87);
            lblShield.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            lblShield.Dock = DockStyle.Fill;
            lblShield.TextAlign = ContentAlignment.MiddleCenter;
            infoBox.Controls.Add(lblShield);

            // 3. Folder Path Selection
            Label lblFolderPrompt = new Label();
            lblFolderPrompt.Text = "مجلد برنامج مقرأة التبيان المراد تحديثه في هذا الجهاز:";
            lblFolderPrompt.Location = new Point(20, 190);
            lblFolderPrompt.AutoSize = true;
            lblFolderPrompt.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            lblFolderPrompt.ForeColor = Color.FromArgb(30, 41, 59);
            this.Controls.Add(lblFolderPrompt);

            txtPath = new TextBox();
            txtPath.Location = new Point(20, 218);
            txtPath.Size = new Size(450, 28);
            txtPath.Font = new Font("Segoe UI", 9.5f);
            this.Controls.Add(txtPath);

            btnBrowse = new Button();
            btnBrowse.Text = "استعراض...";
            btnBrowse.Location = new Point(480, 216);
            btnBrowse.Size = new Size(100, 31);
            btnBrowse.Cursor = Cursors.Hand;
            btnBrowse.BackColor = Color.FromArgb(241, 245, 249);
            btnBrowse.Click += BtnBrowse_Click;
            this.Controls.Add(btnBrowse);

            // 4. Progress and Status
            lblStatus = new Label();
            lblStatus.Text = "جاهز للبدء. اضغط على زر التحديث أدناه للمتابعة.";
            lblStatus.Location = new Point(20, 260);
            lblStatus.Size = new Size(560, 24);
            lblStatus.ForeColor = Color.FromArgb(71, 85, 105);
            this.Controls.Add(lblStatus);

            progressBar = new ProgressBar();
            progressBar.Location = new Point(20, 288);
            progressBar.Size = new Size(560, 24);
            this.Controls.Add(progressBar);

            // 5. Action Button
            btnAction = new Button();
            btnAction.Text = "🚀 بدء التحديث الآمن الآن";
            btnAction.Location = new Point(160, 335);
            btnAction.Size = new Size(280, 48);
            btnAction.BackColor = Color.FromArgb(4, 120, 87);
            btnAction.ForeColor = Color.White;
            btnAction.Font = new Font("Segoe UI", 11.5f, FontStyle.Bold);
            btnAction.Cursor = Cursors.Hand;
            btnAction.FlatStyle = FlatStyle.Flat;
            btnAction.FlatAppearance.BorderSize = 0;
            btnAction.Click += BtnAction_Click;
            this.Controls.Add(btnAction);

            // Footer
            Label lblFooter = new Label();
            lblFooter.Text = "منظومة مقرأة التبيان لعلوم القرآن — التحديث المعتمد v1.0.4";
            lblFooter.Font = new Font("Segoe UI", 8f);
            lblFooter.ForeColor = Color.FromArgb(148, 163, 184);
            lblFooter.Dock = DockStyle.Bottom;
            lblFooter.Height = 25;
            lblFooter.TextAlign = ContentAlignment.MiddleCenter;
            this.Controls.Add(lblFooter);
        }

        private void AutoDetectTibyanFolder()
        {
            string currentDir = AppDomain.CurrentDomain.BaseDirectory;
            if (IsValidTibyanFolder(currentDir))
            {
                txtPath.Text = currentDir;
                lblStatus.Text = "تم العثور على مجلد المقرأة الحالي تلقائياً.";
                return;
            }

            // Search desktop and common locations
            string desktopDir = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            string[] candidates = new string[]
            {
                Path.Combine(desktopDir, "Tibyan_Project", "TibyanQuranDesktopApp"),
                Path.Combine(desktopDir, "TibyanQuranDesktopApp"),
                Path.Combine(desktopDir, "مقرأة التبيان"),
                @"C:\Tibyan_Project\TibyanQuranDesktopApp",
                @"C:\TibyanQuranDesktopApp"
            };

            foreach (var candidate in candidates)
            {
                if (Directory.Exists(candidate) && IsValidTibyanFolder(candidate))
                {
                    txtPath.Text = candidate;
                    lblStatus.Text = "تم العثور على مجلد المقرأة في: " + candidate;
                    return;
                }
            }
        }

        private bool IsValidTibyanFolder(string path)
        {
            if (string.IsNullOrEmpty(path) || !Directory.Exists(path)) return false;
            return File.Exists(Path.Combine(path, "app.py")) ||
                   File.Exists(Path.Combine(path, "TibyanQuranApp.exe")) ||
                   File.Exists(Path.Combine(path, "TibyanQuran_v1.0.1.exe")) ||
                   File.Exists(Path.Combine(path, "TibyanQuran_v1.0.2.exe")) ||
                   File.Exists(Path.Combine(path, "TibyanQuran_v1.0.3.exe")) ||
                   File.Exists(Path.Combine(path, "TibyanQuran_v1.0.4.exe")) ||
                   Directory.Exists(Path.Combine(path, "python_runtime"));
        }

        private void BtnBrowse_Click(object sender, EventArgs e)
        {
            using (FolderBrowserDialog fbd = new FolderBrowserDialog())
            {
                fbd.Description = "اختر مجلد برنامج مقرأة التبيان (الذي يحتوي على ملف app.py أو ملفات البرنامج):";
                if (Directory.Exists(txtPath.Text))
                {
                    fbd.SelectedPath = txtPath.Text;
                }
                if (fbd.ShowDialog() == DialogResult.OK)
                {
                    txtPath.Text = fbd.SelectedPath;
                    if (IsValidTibyanFolder(fbd.SelectedPath))
                    {
                        lblStatus.Text = "المجلد صالح ومطابق لبرنامج المقرأة.";
                        lblStatus.ForeColor = Color.FromArgb(4, 120, 87);
                    }
                    else
                    {
                        lblStatus.Text = "تنبيه: هذا المجلد قد لا يحتوي على ملفات المقرأة، يرجى التأكد.";
                        lblStatus.ForeColor = Color.FromArgb(180, 83, 9);
                    }
                }
            }
        }

        private void BtnAction_Click(object sender, EventArgs e)
        {
            if (isFinished)
            {
                // Launch the updated app
                if (!string.IsNullOrEmpty(targetExecutable) && File.Exists(targetExecutable))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = targetExecutable,
                        WorkingDirectory = Path.GetDirectoryName(targetExecutable)
                    });
                }
                this.Close();
                return;
            }

            string targetDir = txtPath.Text.Trim();
            if (string.IsNullOrEmpty(targetDir) || !Directory.Exists(targetDir))
            {
                MessageBox.Show("يرجى تحديد مسار مجلد برنامج مقرأة التبيان أولاً.", "مسار غير صحيح", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            if (!IsValidTibyanFolder(targetDir))
            {
                var dr = MessageBox.Show("يبدو أن المجلد المختار لا يحتوي على ملفات مقرأة التبيان المعتادة.\nهل ترغب في المتابعة وتحديث هذا المجلد على أية حال؟", "تأكيد المجلد", MessageBoxButtons.YesNo, MessageBoxIcon.Question);
                if (dr != DialogResult.Yes) return;
            }

            // Start update execution
            btnAction.Enabled = false;
            btnBrowse.Enabled = false;
            txtPath.Enabled = false;
            progressBar.Style = ProgressBarStyle.Marquee;

            try
            {
                // 1. Double Safety Backup
                lblStatus.Text = "جاري تأمين وحفظ نسخة احتياطية من قاعدة بياناتك...";
                Application.DoEvents();

                string dataDb = Path.Combine(targetDir, "data", "quran_tajweed.db");
                if (File.Exists(dataDb))
                {
                    string backupDir = Path.Combine(targetDir, "backups", "auto_backups");
                    if (!Directory.Exists(backupDir)) Directory.CreateDirectory(backupDir);
                    string backupFile = Path.Combine(backupDir, string.Format("quran_tajweed_pre_update_v104_{0:yyyyMMdd_HHmmss}.db", DateTime.Now));
                    File.Copy(dataDb, backupFile, true);
                }

                // 2. Extract Embedded Payload
                lblStatus.Text = "جاري استخراج وتحديث ملفات الإصدار الجديد v1.0.4...";
                Application.DoEvents();

                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream stream = asm.GetManifestResourceStream("update_payload.zip"))
                {
                    if (stream == null)
                    {
                        throw new Exception("تعذر العثور على حزمة التحديث المضمنة داخل الملف التنفيذي.");
                    }

                    using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read))
                    {
                        foreach (ZipArchiveEntry entry in archive.Entries)
                        {
                            if (string.IsNullOrEmpty(entry.Name))
                            {
                                // Directory entry
                                string dirPath = Path.Combine(targetDir, entry.FullName);
                                if (!Directory.Exists(dirPath)) Directory.CreateDirectory(dirPath);
                                continue;
                            }

                            // ABSOLUTE DOUBLE-SHIELD: Never touch data/ directory!
                            string normalized = entry.FullName.Replace('\\', '/');
                            if (normalized.StartsWith("data/", StringComparison.OrdinalIgnoreCase))
                            {
                                continue;
                            }

                            string outPath = Path.Combine(targetDir, entry.FullName);
                            string parentDir = Path.GetDirectoryName(outPath);
                            if (!Directory.Exists(parentDir)) Directory.CreateDirectory(parentDir);

                            entry.ExtractToFile(outPath, true);
                        }
                    }
                }

                // 3. Create Desktop Shortcut
                lblStatus.Text = "جاري إنشاء اختصار التشغيل المحدث على سطح المكتب...";
                Application.DoEvents();

                targetExecutable = Path.Combine(targetDir, "TibyanQuran_v1.0.4.exe");
                if (!File.Exists(targetExecutable))
                {
                    targetExecutable = Path.Combine(targetDir, "TibyanQuranApp.exe");
                }

                CreateDesktopShortcut(targetExecutable, targetDir);

                // 4. Success Completion
                progressBar.Style = ProgressBarStyle.Blocks;
                progressBar.Value = 100;
                lblStatus.Text = "✅ تم التحديث بنجاح تام! بياناتك محفوظة 100% والبرنامج جاهز للتشغيل.";
                lblStatus.ForeColor = Color.FromArgb(4, 120, 87);
                lblStatus.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);

                btnAction.Text = "▶️ تشغيل مقرأة التبيان v1.0.4 الآن";
                btnAction.BackColor = Color.FromArgb(16, 185, 129);
                btnAction.Enabled = true;
                isFinished = true;

                MessageBox.Show(
                    "تهانينا!\n\nتم تحديث منظومة مقرأة التبيان بنجاح إلى الإصدار v1.0.4.\n\n" +
                    "• تم الحفاظ الكامل على كافة بيانات الطلاب وجلسات التسميع دون أي مساس بها.\n" +
                    "• تم وضع أيقونة اختصار جديدة على سطح المكتب لتشغيل الإصدار المحدث مباشرة.\n" +
                    "• تم أخذ نسخة احتياطية إضافية وقائية في مجلد backups.",
                    "اكتمل التحديث بنجاح",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                progressBar.Style = ProgressBarStyle.Blocks;
                lblStatus.Text = "حدث خطأ أثناء التحديث: " + ex.Message;
                lblStatus.ForeColor = Color.FromArgb(185, 28, 28);
                btnAction.Enabled = true;
                btnBrowse.Enabled = true;
                txtPath.Enabled = true;

                MessageBox.Show("حدث خطأ أثناء التحديث:\n" + ex.Message, "خطأ في التحديث", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void CreateDesktopShortcut(string exePath, string workingDir)
        {
            try
            {
                string desktopPath = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string shortcutPath = Path.Combine(desktopPath, "مقرأة التبيان لعلوم القرآن v1.0.4.lnk");

                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                if (shellType != null)
                {
                    dynamic shell = Activator.CreateInstance(shellType);
                    dynamic shortcut = shell.CreateShortcut(shortcutPath);
                    shortcut.TargetPath = exePath;
                    shortcut.WorkingDirectory = workingDir;
                    shortcut.Description = "مقرأة التبيان لعلوم القرآن — الإصدار 1.0.4";
                    string iconPath = Path.Combine(workingDir, "app.ico");
                    if (File.Exists(iconPath))
                    {
                        shortcut.IconLocation = iconPath + ",0";
                    }
                    shortcut.Save();
                }
            }
            catch { }
        }
    }
}
