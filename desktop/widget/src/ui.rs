slint::slint! {
    #[edition = "1.19"]
    import "../assets/ViaodaLibre-Regular.ttf";
    import { Button, VerticalBox, HorizontalBox, LineEdit, CheckBox, AboutSlint, TextEdit } from "std-widgets.slint";
    import { Palette } from "std-widgets.slint";
    export component Widget inherits Window {
        public function light-theme() { Palette.color-scheme = ColorScheme.light; }
        title: "Diary Widget";
        width: 366px; height: 398px;
        no-frame: true; background: transparent;
        in property <string> brand: "Diary"; in property <string> heading;
        in property <string> body;
        in property <string> status;
        in property <bool> motion: false;
        in-out property <float> reveal: 1;
        callback open-site(); callback open-tracker(); callback dismiss();
        Rectangle {
            border-radius: 24px; background: #edf4fa; border-width: 1px; border-color: #bfdcef;
            opacity: root.reveal;
            animate opacity { duration: root.motion ? 180ms : 0ms; }
            VerticalBox {
                padding: 20px; spacing: 10px;
                HorizontalBox {
                    Image { source: @image-url("../assets/logo.png"); width: 34px; height: 34px; image-fit: contain; }
                    Text { text: root.brand; overflow: elide; horizontal-stretch: 1; color: #0e2a43; font-family: "Viaoda Libre"; font-size: 28px; vertical-alignment: center; }
                    Button { text: "×"; accessible-label: "Hide widget"; width: 38px; clicked => { root.dismiss(); } }
                }
                Rectangle {
                    vertical-stretch: 1;
                    VerticalBox {
                        padding: 0px; spacing: 12px;
                        Text { text: root.heading; color: #0e2a43; font-size: 18px; font-weight: 600; wrap: word-wrap; }
                        Text { text: root.body; color: #0e2a43; font-size: 14px; wrap: word-wrap; overflow: elide; }
                    }
                    TouchArea { clicked => { root.open-site(); } }
                }
                Text { text: root.status; color: #2c6e9e; font-size: 12px; wrap: word-wrap; }
                Button { text: "PC time"; clicked => { root.open-tracker(); } }
                Button { text: "Open diary →"; clicked => { root.open-site(); } }
            }
        }
    }
    export component Settings inherits Window {
        public function light-theme() { Palette.color-scheme = ColorScheme.light; }
        title: "Diary Widget settings";
        width: 500px; height: 654px; background: #edf4fa;
        in-out property <string> server;
        in-out property <bool> tracking;
        in-out property <bool> detail;
        in-out property <string> idle: "3";
        in-out property <bool> sites;
        in-out property <bool> upload;
        in-out property <bool> confirm-delete;
        in-out property <string> token;
        in-out property <string> activity-key;
        in-out property <bool> autostart: false;
        in-out property <bool> reminders: true;
        in property <string> status;
        callback save(); callback remove(); callback open-site();
        VerticalBox {
            padding: 16px; spacing: 5px;
            Text { text: "Connect your diary"; color: #0e2a43; font-size: 25px; }
            LineEdit { text <=> root.server; placeholder-text: "https://diary.example.com"; }
            Text { text: "On the website open Settings → Windows widget. Blank fields keep existing keys only for the same address."; wrap: word-wrap; color: #0e2a43; }
            LineEdit { text <=> root.token; input-type: password; placeholder-text: "Widget key (64 characters)"; }
            LineEdit { text <=> root.activity-key; input-type: password; placeholder-text: "Tracker sync key"; }
            CheckBox { text: "Track active PC time"; checked <=> root.tracking; }
            CheckBox { text: "Break down time by application"; enabled: root.tracking; checked <=> root.detail; }
            CheckBox { text: "Identify sites from browser titles"; enabled: root.tracking && root.detail; checked <=> root.sites; }
            CheckBox { text: "Send summaries including pending days"; enabled: root.tracking; checked <=> root.upload; }
            HorizontalBox { padding: 0px; Text { text: "Idle limit in minutes (1–120)"; vertical-alignment: center; color: #0e2a43; } LineEdit { width: 85px; text <=> root.idle; input-type: number; } }
            CheckBox { text: "Start when I sign in to Windows"; checked <=> root.autostart; }
            CheckBox { text: "Evening reminders at 23:00 and 23:50"; checked <=> root.reminders; }
            Text { text: "Diary time zone. Windows DPAPI protects your keys."; wrap: word-wrap; color: #2c6e9e; }
            Button { text: "Save"; clicked => { root.confirm-delete = false; root.save(); } }
            Text { text: root.status; wrap: word-wrap; color: #2c6e9e; }
            Button { text: "Open website to get a key"; clicked => { root.open-site(); } }
            Button { text: root.confirm-delete ? "Confirm deletion of all local data" : "Reset data and disable startup"; clicked => { if root.confirm-delete { root.remove(); } else { root.confirm-delete = true; } } }
        }
    }
    export component ActivityReport inherits Window {
        public function light-theme() { Palette.color-scheme = ColorScheme.light; }
        title: "Activity · Diary";
        width: 570px; height: 460px; background: #edf4fa;
        in property <string> day;
        in property <string> apps;
        in property <string> sites;
        in property <string> system;
        in property <string> status;
        VerticalBox {
            padding: 24px; spacing: 12px;
            Text { text: "Daily activity"; color: #0e2a43; font-size: 24px; }
            Text { text: root.day; color: #2c6e9e; }
            HorizontalBox {
                spacing: 12px;
                VerticalBox {
                    padding: 0px;
                    Text { text: "Applications"; color: #0e2a43; font-weight: 600; }
                    TextEdit { text: root.apps; read-only: true; vertical-stretch: 1; }
                }
                VerticalBox {
                    padding: 0px;
                    Text { text: "Sites from titles"; color: #0e2a43; font-weight: 600; }
                    TextEdit { text: root.sites; read-only: true; vertical-stretch: 1; }
                }
            }
            if root.system != "": Text { text: root.system; color: #0e2a43; font-weight: 600; }
            Text { text: root.status; color: #2c6e9e; wrap: word-wrap; }
        }
    }
    export component About inherits Window {
        title: "About Diary Widget";
        width: 380px; height: 180px; background: #edf4fa;
        public function light-theme() { Palette.color-scheme = ColorScheme.light; }
        VerticalBox {
            padding: 24px; spacing: 16px;
            Text { text: "Diary Widget 0.1.0"; color: #0e2a43; font-size: 23px; }
            Text { text: "Personal Windows widget · Rust"; color: #2c6e9e; }
            AboutSlint { }
        }
    }
}
