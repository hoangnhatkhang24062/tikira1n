#!/bin/sh
# Chạy trong container Alpine: sh build-cli-iso.sh amd64|i386
set -e
case $1 in
  amd64) BIN=palera1n-linux-x86_64; OUT=tikira1n-cli.iso ;;
  i386)  BIN=palera1n-linux-x86; OUT=tikira1n-cli-32bit.iso ;;
  *) exit 1 ;;
esac
apk add wget zstd cpio grub grub-bios grub-efi xorriso mtools
R=/tmp/rootfs; I=/tmp/iso
mkdir -p $R/etc/apk $I/boot/grub
cp /etc/apk/repositories $R/etc/apk/
apk add --root $R --initdb --keys-dir /etc/apk/keys --repositories-file /etc/apk/repositories \
  alpine-base eudev usbmuxd libusbmuxd-progs openssh-client-default linux-lts linux-firmware-none

cp $R/boot/vmlinuz-lts $I/boot/vmlinuz
rm -rf $R/boot/* $R/var/cache/apk/*
# bỏ driver không cần cho jailbreak để ISO nhỏ
K=$(ls $R/lib/modules)
# chi giu driver USB, ban phim va ipv4 (kem module phu thuoc)
M=$R/lib/modules/$K
keep=$(grep -E '^kernel/(drivers/(usb/(host|core|common)|hid|input)|net/ipv4)/' $M/modules.dep | tr -d : | tr ' ' '\n' | sort -u)
(cd $M && find kernel -type f | while read f; do echo "$keep" | grep -qxF "$f" || rm "$f"; done)
depmod -b $R $K

mkdir -p $R/usr/libexec/tikira1n $R/usr/local/bin
wget -O $R/usr/libexec/tikira1n/palera1n https://github.com/palera1n/palera1n/releases/download/v2.4/$BIN
chmod 755 $R/usr/libexec/tikira1n/palera1n

cat > $R/init <<'X'
#!/bin/sh
export PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin HOME=/root TERM=linux
mount -t proc proc /proc
mount -t sysfs sys /sys
mount -t devtmpfs dev /dev
mkdir -p /dev/pts /run /tmp
mount -t devpts devpts /dev/pts
udevd --daemon
udevadm trigger --type=subsystems --action=add
udevadm trigger --type=devices --action=add
echo "[1] udev"; udevadm settle -t 5; echo "[2] usbmuxd"
ip link set lo up
usbmuxd -f >/dev/null 2>&1 &
echo "[3] shell"
dmesg -n 1
true
cat /etc/motd
while true; do setsid -c sh -l; done
X
chmod 755 $R/init

# console không hiện được dấu tiếng Việt nên viết không dấu
cat > $R/etc/motd <<'X'

  tikira1n CLI  (dua tren palera1n v2.4)

  palera1n   mo menu jailbreak
  ssh        mo menu SSH vao iPhone
  poweroff   tat may      reboot   khoi dong lai

X
cat > $R/etc/profile.d/tikira1n.sh <<'X'
export PATH=/usr/local/bin:$PATH
alias poweroff='poweroff -f'
alias reboot='reboot -f'
X

cat > $R/usr/local/bin/palera1n <<'X'
#!/bin/sh
P=/usr/libexec/tikira1n/palera1n
[ $# -gt 0 ] && exec $P "$@"
while true; do
  printf '\n== palera1n ==\n1) Jailbreak rootless\n2) Jailbreak rootful\n3) Tao fakefs (rootful lan dau)\n4) Go jailbreak rootless\n5) Thoat Recovery\n0) Thoat\nChon: '
  read c || exit
  case $c in
    1) $P -l -V ;;
    2) $P -f -V ;;
    3) $P -f -c -V ;;
    4) printf 'Xoa jailbreak va tweak? (y/N) '; read y; [ "$y" = y ] && $P --force-revert -l ;;
    5) $P -n ;;
    0) exit ;;
  esac
done
X
cat > $R/usr/local/bin/ssh <<'X'
#!/bin/sh
[ $# -gt 0 ] && exec /usr/bin/ssh "$@"
printf '\n== SSH (may phai dang jailbreak, cam cap) ==\n1) mobile (rootless)\n2) root (rootful)\n0) Thoat\nChon: '
read c
case $c in 1) U=mobile ;; 2) U=root ;; *) exit ;; esac
iproxy 4444 44 >/dev/null 2>&1 &
PID=$!
sleep 1
/usr/bin/ssh -p 4444 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null $U@127.0.0.1
kill $PID
X
chmod 755 $R/usr/local/bin/palera1n $R/usr/local/bin/ssh

(cd $R && find . | cpio -o -H newc | zstd -19) > $I/boot/initramfs.zst
cat > $I/boot/grub/grub.cfg <<'X'
set timeout=0
menuentry "tikira1n CLI" {
  linux /boot/vmlinuz quiet loglevel=3
  initrd /boot/initramfs.zst
}
X
grub-mkrescue -o $OUT $I
