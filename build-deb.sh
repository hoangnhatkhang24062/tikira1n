#!/bin/sh
# Chạy trong Ubuntu, cùng thư mục với tikira1n.py
set -e
D=$(mktemp -d); chmod 755 "$D"
A="$D/usr/lib/tikira1n"
mkdir -p "$D/DEBIAN" "$A" "$D/usr/bin" "$D/usr/share/applications"
cp tikira1n.py "$A/"
wget -O "$A/palera1n" https://github.com/palera1n/palera1n/releases/download/v2.4/palera1n-linux-x86_64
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
cat > "$D/DEBIAN/control" <<'X'
Package: tikira1n
Version: 1.2
Architecture: amd64
Maintainer: tikira1n
Depends: python3, python3-tk, usbmuxd, pkexec, libimobiledevice-utils, irecovery
Description: GUI cho palera1n v2.4 (palera1n, giay phep MIT)
X
dpkg-deb --root-owner-group --build "$D" tikira1n_1.2_amd64.deb
