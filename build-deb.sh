#!/bin/sh
# Chạy trong Ubuntu/Debian, cùng thư mục với tikira1n.py
# sh build-deb.sh        -> 64-bit
# sh build-deb.sh i386   -> 32-bit
set -e
ARCH=${1:-amd64}
case $ARCH in
  amd64) BIN=palera1n-linux-x86_64 ;;
  i386)  BIN=palera1n-linux-x86 ;;
  *) echo "Chỉ hỗ trợ amd64 hoặc i386"; exit 1 ;;
esac
D=$(mktemp -d); chmod 755 "$D"
A="$D/usr/lib/tikira1n"
mkdir -p "$D/DEBIAN" "$A" "$D/usr/bin" "$D/usr/share/applications"
cp tikira1n.py "$A/"
wget -O "$A/palera1n" "https://github.com/palera1n/palera1n/releases/download/v2.4/$BIN"
chmod 755 "$A/palera1n"
cat > "$D/usr/bin/tikira1n" <<'X'
#!/bin/sh
[ "$(id -u)" = 0 ] && exec python3 /usr/lib/tikira1n/tikira1n.py
exec pkexec env DISPLAY="$DISPLAY" XAUTHORITY="$XAUTHORITY" python3 /usr/lib/tikira1n/tikira1n.py
X
chmod 755 "$D/usr/bin/tikira1n"
cat > "$D/usr/share/applications/tikira1n.desktop" <<'X'
[Desktop Entry]
Type=Application
Name=tikira1n
Exec=tikira1n
Icon=phone
Categories=Utility;
X
cat > "$D/DEBIAN/control" <<X
Package: tikira1n
Version: 1.3
Architecture: $ARCH
Maintainer: tikira1n
Depends: python3, python3-tk, usbmuxd, pkexec
Recommends: libimobiledevice-utils, irecovery
Description: GUI cho palera1n v2.4 (palera1n, giay phep MIT)
X
dpkg-deb --root-owner-group --build "$D" "tikira1n_1.3_$ARCH.deb"
