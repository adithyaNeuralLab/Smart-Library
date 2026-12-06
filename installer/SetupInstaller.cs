using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Windows.Forms;

namespace SmartLibrarySetup
{
    public class SetupForm : Form
    {
        private TextBox pathBox;
        private CheckBox desktopShortcutBox;
        private CheckBox launchAfterBox;
        private Label statusLabel;
        private Button installBtn;

        private readonly string payloadDir;

        public SetupForm()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            payloadDir = Path.Combine(exeDir, "payload");

            Text = "Smart Library Setup";
            Size = new Size(520, 360);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            Font = new Font("Segoe UI", 9.5f);

            var header = new Label
            {
                Text = "Smart Library v3.0 Installer",
                Font = new Font("Segoe UI", 15f, FontStyle.Bold),
                ForeColor = Color.FromArgb(30, 64, 175),
                Location = new Point(24, 20),
                AutoSize = true
            };

            var subtitle = new Label
            {
                Text = "Install Smart Library standalone desktop server and web interface.",
                ForeColor = Color.FromArgb(71, 85, 105),
                Location = new Point(24, 52),
                AutoSize = true
            };

            var pathLabel = new Label
            {
                Text = "Installation Directory:",
                Location = new Point(24, 96),
                AutoSize = true
            };

            string defaultTarget = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SmartLibrary"
            );

            pathBox = new TextBox
            {
                Text = defaultTarget,
                Location = new Point(24, 120),
                Size = new Size(370, 26)
            };

            var browseBtn = new Button
            {
                Text = "Browse...",
                Location = new Point(402, 119),
                Size = new Size(85, 28)
            };
            browseBtn.Click += (s, e) =>
            {
                using (var dlg = new FolderBrowserDialog())
                {
                    dlg.SelectedPath = pathBox.Text;
                    if (dlg.ShowDialog() == DialogResult.OK)
                    {
                        pathBox.Text = dlg.SelectedPath;
                    }
                }
            };

            desktopShortcutBox = new CheckBox
            {
                Text = "Create Desktop & Start Menu shortcuts",
                Checked = true,
                Location = new Point(24, 165),
                AutoSize = true
            };

            launchAfterBox = new CheckBox
            {
                Text = "Launch Smart Library after installation",
                Checked = true,
                Location = new Point(24, 195),
                AutoSize = true
            };

            statusLabel = new Label
            {
                Text = "Prerequisite: MongoDB running on mongodb://127.0.0.1:27017",
                ForeColor = Color.FromArgb(100, 116, 139),
                Location = new Point(24, 234),
                Size = new Size(460, 24)
            };

            installBtn = new Button
            {
                Text = "Install Smart Library",
                BackColor = Color.FromArgb(37, 99, 235),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Location = new Point(24, 270),
                Size = new Size(180, 36)
            };
            installBtn.Click += OnInstallClick;

            var closeBtn = new Button
            {
                Text = "Cancel",
                Location = new Point(397, 270),
                Size = new Size(90, 36)
            };
            closeBtn.Click += (s, e) => Close();

            Controls.AddRange(new Control[]
            {
                header, subtitle, pathLabel, pathBox, browseBtn,
                desktopShortcutBox, launchAfterBox, statusLabel,
                installBtn, closeBtn
            });
        }

        private void OnInstallClick(object sender, EventArgs e)
        {
            try
            {
                installBtn.Enabled = false;
                statusLabel.Text = "Installing files...";
                Application.DoEvents();

                InstallFiles(payloadDir, pathBox.Text.Trim(), desktopShortcutBox.Checked);

                statusLabel.Text = "Installation complete!";
                MessageBox.Show(
                    "Smart Library was installed successfully to:\n" + pathBox.Text,
                    "Smart Library Setup",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );

                if (launchAfterBox.Checked)
                {
                    string exePath = Path.Combine(pathBox.Text.Trim(), "SmartLibrary.exe");
                    Process.Start(new ProcessStartInfo(exePath)
                    {
                        WorkingDirectory = pathBox.Text.Trim(),
                        UseShellExecute = true
                    });
                }

                Close();
            }
            catch (Exception ex)
            {
                statusLabel.Text = "Installation failed.";
                MessageBox.Show("Error: " + ex.Message, "Setup Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
                installBtn.Enabled = true;
            }
        }

        public static void InstallFiles(string sourcePayload, string targetDir, bool createShortcuts)
        {
            if (!Directory.Exists(sourcePayload))
            {
                throw new DirectoryNotFoundException("Installer payload folder not found: " + sourcePayload);
            }

            CopyDirectory(sourcePayload, targetDir);

            if (createShortcuts)
            {
                string exePath = Path.Combine(targetDir, "SmartLibrary.exe");
                CreateShortcut(
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Smart Library.lnk"),
                    exePath,
                    targetDir
                );
                string startMenuDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.StartMenu),
                    "Programs",
                    "Smart Library"
                );
                Directory.CreateDirectory(startMenuDir);
                CreateShortcut(Path.Combine(startMenuDir, "Smart Library.lnk"), exePath, targetDir);
            }
        }

        private static void CopyDirectory(string sourceDir, string destinationDir)
        {
            Directory.CreateDirectory(destinationDir);
            foreach (string file in Directory.GetFiles(sourceDir))
            {
                string destFile = Path.Combine(destinationDir, Path.GetFileName(file));
                File.Copy(file, destFile, true);
            }
            foreach (string subDir in Directory.GetDirectories(sourceDir))
            {
                string destSub = Path.Combine(destinationDir, Path.GetFileName(subDir));
                CopyDirectory(subDir, destSub);
            }
        }

        private static void CreateShortcut(string shortcutPath, string targetPath, string workingDir)
        {
            string psScript = string.Format(
                "$s = (New-Object -ComObject WScript.Shell).CreateShortcut('{0}'); $s.TargetPath = '{1}'; $s.WorkingDirectory = '{2}'; $s.Save()",
                shortcutPath.Replace("'", "''"),
                targetPath.Replace("'", "''"),
                workingDir.Replace("'", "''")
            );
            var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -Command \"" + psScript + "\"")
            {
                CreateNoWindow = true,
                UseShellExecute = false
            };
            using (var proc = Process.Start(psi))
            {
                proc.WaitForExit();
            }
        }

        [STAThread]
        public static int Main(string[] args)
        {
            if (args.Contains("--silent"))
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                string payload = Path.Combine(exeDir, "payload");
                string target = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "SmartLibrary"
                );
                string customArg = args.FirstOrDefault(a => a.StartsWith("--dir="));
                if (!string.IsNullOrEmpty(customArg))
                {
                    target = customArg.Substring(6).Trim('"');
                }
                InstallFiles(payload, target, !args.Contains("--no-shortcuts"));
                Console.WriteLine("Installed Smart Library silently to: " + target);
                return 0;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
            return 0;
        }
    }
}
