#!/usr/bin/env python3
"""tikira1n: giao diện cho palera1n chính thức. Chạy trên Linux: sudo tikira1n (palera1n v2.4 nhúng sẵn)"""
import os, sys, shutil, pty, re, signal, subprocess, threading, queue
import tkinter as tk
from tkinter import filedialog, messagebox

BG, CARD, FG, DIM, ACC, RED = "#0f1117", "#1a1d27", "#f2f3f7", "#8b90a0", "#6c5cff", "#ff5c6c"
ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]|\r")

root = tk.Tk()
root.title("tikira1n")
root.geometry("700x930")
root.configure(bg=BG)

proc, master, timer = None, None, None
out = queue.Queue()
PALERA1N = os.path.join(getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__))), "palera1n")
mode = tk.StringVar(value="-l")
fakefs, verbose, safe = tk.BooleanVar(), tk.BooleanVar(value=True), tk.BooleanVar()

def button(parent, text, cmd, color=CARD, **kw):
    return tk.Button(parent, text=text, command=cmd, bg=color, fg=FG, relief="flat",
                     activebackground=ACC, activeforeground=FG, bd=0, padx=14, pady=8, **kw)

def label(text, size=10, color=DIM):
    w = tk.Label(root, text=text, bg=BG, fg=color, font=("Sans", size), justify="center")
    w.pack(pady=3)
    return w

STEPS = ("Nhận máy", "Recovery", "DFU", "Boot")
# (mẫu trong log, bước đang làm, giải thích tiếng Việt)
EVENTS = (
    (r"waiting for devices", 0, "Đang chờ iPhone. Cắm cáp, mở khoá, bấm Tin cậy."),
    (r"entering recovery", 1, "Đang đưa máy vào Recovery."),
    (r"press enter when ready", 2, "Bấm «Bắt đầu DFU» rồi giữ nút theo hình."),
    (r"entered dfu", 3, "Đã vào DFU. Đừng rút cáp."),
    (r"booting (kernel|pongo)", 3, "Đang khởi động jailbreak…"),
    (r"<error>", None, "Có lỗi. Bấm «Lưu log» để gửi đi nhờ xem."),
)
seen, runlog = set(), ""

def progress(now, failed=False):
    bar.delete("all")
    for i, name in enumerate(STEPS):
        x = 70 + i * 160
        color = (RED if failed else ACC) if i == now else ("#3ecf8e" if i < now else DIM)
        if i:
            bar.create_line(x - 147, 16, x - 13, 16, fill="#3ecf8e" if i <= now else CARD, width=4)
        bar.create_oval(x - 11, 5, x + 11, 27, fill=color, outline="")
        bar.create_text(x, 16, text="✔" if i < now else str(i + 1), fill=BG, font=("Sans", 9, "bold"))
        bar.create_text(x, 40, text=name, fill=color, font=("Sans", 9))

step = -1

def save_log():
    home = os.path.expanduser("~" + os.environ.get("SUDO_USER", ""))
    p = filedialog.asksaveasfilename(initialdir=home, initialfile="tikira1n.log")
    if p:
        with open(p, "w") as f:
            f.write(log.get("1.0", "end"))

def write(text):
    global step, runlog
    clean = ANSI.sub("", text).replace("palera1n", "tikira1n")
    log.configure(state="normal")
    start = log.index("end-1c linestart")
    log.insert("end", clean)
    for n in range(int(start.split(".")[0]), int(log.index("end-1c").split(".")[0]) + 1):
        line = log.get(f"{n}.0", f"{n}.end")
        for mark, tag in (("<Error>", "error"), ("<Warning>", "warn"), ("<Info>", "info"), ("$ ", "cmd")):
            if mark in line:
                log.tag_add(tag, f"{n}.0", f"{n}.end")
    runlog += clean
    for pattern, at, note in EVENTS:
        if pattern not in seen and re.search(pattern, runlog, re.I):
            seen.add(pattern)
            if at is not None:
                step = max(step, at)
            log.insert("end", f"\n➜ {note}\n", "note")
            progress(step, at is None)
    log.see("end")
    log.configure(state="disabled")

def reader(p, fd):
    while True:
        try:
            data = os.read(fd, 1024)
        except OSError:
            break
        if not data:
            break
        out.put(data.decode(errors="replace"))
    os.close(fd)
    out.put(("done", p.wait()))

def run(args):
    global proc, master
    if proc:
        return
    if not os.path.isfile(PALERA1N):
        return messagebox.showerror("tikira1n", "Thiếu file palera1n trong bản cài.")
    master, slave = pty.openpty()
    try:
        proc = subprocess.Popen([PALERA1N] + args, stdin=slave, stdout=slave,
                                stderr=slave, start_new_session=True)
    except OSError as e:
        os.close(master)
        return messagebox.showerror("tikira1n", str(e))
    finally:
        os.close(slave)
    global step, runlog
    seen.clear()
    step, runlog = 0, ""
    progress(step)
    write("\n$ palera1n " + " ".join(args) + "\n")
    main.configure(state="disabled", text="Đang chạy…")
    threading.Thread(target=reader, args=(proc, master), daemon=True).start()

def options():
    args = [mode.get()]
    if mode.get() == "-f" and fakefs.get():
        args.append("-c")
    if verbose.get():
        args.append("-V")
    if safe.get():
        args.append("-s")
    return args

def revert():
    if messagebox.askyesno("Gỡ jailbreak", "Gỡ jailbreak và xoá các tweak đã cài?"):
        run(["--force-revert", mode.get()])

def enter():
    if proc:
        os.write(master, b"\n")

def stop():
    if proc:
        os.killpg(proc.pid, signal.SIGINT)

HOME, VOL = ("Home",), ("Giảm âm",)
CHIPS = {"A8": HOME, "A9": HOME, "A10 (iPad)": HOME, "A10 (iPhone 7, iPod 7)": VOL, "A11": VOL}
CPID = {0x7000: "A8", 0x7001: "A8", 0x8000: "A9", 0x8001: "A9", 0x8003: "A9",
        0x8010: "A10", 0x8011: "A10 (iPad)", 0x8015: "A11"}
chip = tk.StringVar(value="A11")
found = queue.Queue()

def query(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=5).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ""

entered = set()  # mỗi máy chỉ tự đưa vào Recovery một lần
auto = tk.BooleanVar(value=True)

def detect(auto_recovery):
    model = query(["ideviceinfo", "-k", "ProductType"]).strip()
    name = None
    if model:
        iphone7 = model.startswith("iPhone9,") or model == "iPod9,1"
        if model.startswith("iPhone10,"):
            name = "A11"
        elif iphone7:
            name = "A10 (iPhone 7, iPod 7)"
        elif model.startswith(("iPhone8,", "iPad6,")):
            name = "A9"
        elif model.startswith(("iPad7,",)):
            name = "A10 (iPad)"
        elif model.startswith(("iPhone7,", "iPad5,", "iPod7,")):
            name = "A8"
    else:
        info = query(["irecovery", "-q"])
        m = re.search(r"CPID: 0x([0-9a-fA-F]+)", info)
        if m:
            name = CPID.get(int(m.group(1), 16))
            if name == "A10":
                name = "A10 (iPad)" if "PRODUCT: iPad" in info else "A10 (iPhone 7, iPod 7)"
            model = "Recovery/DFU"
    # ideviceinfo chỉ trả lời khi đã bấm "Tin cậy"; chỉ làm với máy palera1n hỗ trợ
    if auto_recovery and name and model != "Recovery/DFU":
        ids = query(["idevice_id", "-l"]).split()
        if len(ids) == 1 and ids[0] not in entered:
            entered.add(ids[0])
            query(["ideviceenterrecovery", ids[0]])
            model += " → đang vào Recovery"
    found.put((name, model))

def show(*_, step=None):
    key = CHIPS[chip.get()][0]
    home = key == "Home"
    power, other = step != 1, True
    c = art
    c.delete("all")
    def box(x1, y1, x2, y2, r, **kw):
        pts = (x1+r,y1, x2-r,y1, x2,y1, x2,y1+r, x2,y2-r, x2,y2, x2-r,y2,
               x1+r,y2, x1,y2, x1,y2-r, x1,y1+r, x1,y1)
        c.create_polygon(pts, smooth=True, **kw)
    def arrow(x1, x2, y, text, on):
        color = RED if on else DIM
        c.create_line(x1, y, x2, y, fill=color, width=4 if on else 2,
                      arrow="last", arrowshape=(14, 16, 6))
        c.create_text(x1, y - 14, text=text, fill=color, font=("Sans", 10, "bold"),
                      anchor="w" if x1 < x2 else "e")
    for y1, y2, on in ((52, 82, False), (90, 120, not home and other)):
        box(121, y1, 130, y2, 3, fill=RED if on else "#777d8f")
    box(240, 60, 249, 100, 3, fill=RED if power else "#777d8f")
    box(126, 8, 244, 232, 22, fill="#3a3f52")
    box(131, 13, 239, 227, 18, fill=CARD)
    box(136, 40, 234, 190, 3, fill="#05060a")
    c.create_line(170, 26, 200, 26, fill=DIM, width=4, capstyle="round")
    c.create_oval(172, 196, 198, 222, width=3, outline=RED if home and other else DIM)
    arrow(350, 254, 80, "NGUỒN", power)
    if home:
        arrow(350, 204, 209, "HOME", other)
    else:
        arrow(20, 116, 105, "GIẢM ÂM", other)

def scan():
    while not found.empty():
        name, model = found.get()
        if name:
            chip.set(name)
            status.configure(text=f"✔ Đã nhận: {model} · {name}")
        else:
            status.configure(text="✖ Chưa thấy máy: cắm cáp, mở khoá, bấm Tin cậy")
    if not proc:
        threading.Thread(target=detect, args=(auto.get(),), daemon=True).start()
    root.after(4000, scan)

def start_dfu():
    enter()
    key = CHIPS[chip.get()][0].upper()
    countdown(((f"◀─── Giữ NGUỒN + {key}", 4), (f"◀─── Thả NGUỒN, giữ {key}", 10)))

def countdown(steps):
    global timer
    if timer:
        root.after_cancel(timer)
    def tick(i, left):
        global timer
        if i == len(steps):
            hint.configure(text="Xong. Màn hình đen hoàn toàn là đã vào DFU.")
            return
        hint.configure(text=f"{steps[i][0]}  ·  {left}s")
        show(step=None if i == 0 else 1)
        nxt = (i, left - 1) if left > 1 else (i + 1, steps[i + 1][1] if i + 1 < len(steps) else 0)
        timer = root.after(1000, tick, *nxt)
    tick(0, steps[0][1])

def poll():
    global proc
    while not out.empty():
        item = out.get()
        if isinstance(item, tuple):
            write(f"\n[Kết thúc, mã {item[1]}]\n")
            proc = None
            progress(step, item[1] != 0)
            main.configure(state="normal", text="▶▶  JAILBREAK  ◀◀")
        else:
            write(item)
    root.after(100, poll)

label("tikira1n", 28, FG)
label("A11: phải TẮT mật mã. iOS 16 cần đặt lại máy trước.", 10, RED)

opts = tk.Frame(root, bg=BG)
opts.pack()
style = dict(bg=BG, fg=FG, selectcolor=CARD, activebackground=BG,
             activeforeground=FG, highlightthickness=0)
for text, val in (("Rootless", "-l"), ("Rootful", "-f")):
    tk.Radiobutton(opts, text=text, variable=mode, value=val, **style).pack(side="left", padx=6)
for text, var in (("Tạo fakefs", fakefs), ("Verbose boot", verbose), ("Safe mode", safe), ("Tự vào Recovery", auto)):
    tk.Checkbutton(opts, text=text, variable=var, **style).pack(side="left", padx=6)

main = button(root, "▶▶  JAILBREAK  ◀◀", lambda: run(options()), ACC, font=("Sans", 18, "bold"))
main.pack(fill="x", padx=20, pady=12)

bar = tk.Canvas(root, width=620, height=52, bg=BG, highlightthickness=0)
bar.pack()
progress(-1)
status = label("◌ Đang tìm thiết bị…")
menu = tk.OptionMenu(root, chip, *CHIPS, command=show)
menu.configure(bg=CARD, fg=FG, relief="flat", highlightthickness=0)
menu.pack()
art = tk.Canvas(root, width=370, height=240, bg=BG, highlightthickness=0)
art.pack()
show()
chip.trace_add("write", show)
hint = label("▼ Khi log bảo nhấn Enter, bấm «Bắt đầu DFU»", 12, FG)
tools = tk.Frame(root, bg=BG)
tools.pack(pady=4)
for text, cmd in (("⏎ Bắt đầu DFU", start_dfu),
                  ("■ Dừng", stop), ("↺ Gỡ jailbreak", revert),
                  ("💾 Lưu log", save_log),
                  ("⏏ Thoát Recovery", lambda: query(["irecovery", "-n"]))):
    button(tools, text, cmd).pack(side="left", padx=4)

log = tk.Text(root, bg=CARD, fg=DIM, relief="flat", font=("Monospace", 9),
              state="disabled", padx=10, pady=8)
log.pack(fill="both", expand=True, padx=20, pady=(8, 20))

label("tikira1n dựa trên palera1n (MIT)", 8)
for tag, color in (("error", RED), ("warn", "#ffcc4d"), ("info", FG), ("cmd", ACC), ("note", "#3ecf8e")):
    log.tag_configure(tag, foreground=color)
# tự bật dịch vụ nhận iPhone nếu chưa chạy (Linux, cần quyền root)
if not os.path.exists("/var/run/usbmuxd") and shutil.which("usbmuxd"):
    subprocess.run(["usbmuxd"], capture_output=True)
poll()
scan()
root.mainloop()
