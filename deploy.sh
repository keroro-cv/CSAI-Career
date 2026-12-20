
#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
app=$(pwd)
user=$(id -un)
if [[ $user == root || $app == *" "* || $app != "$HOME/csai-career" ]]; then
    echo '일반 계정의 ~/csai-career 폴더에서 실행하세요.'
    exit 1
fi
if [[ -e /etc/systemd/system/csai-career.service ]] || systemctl cat csai-career.service >/dev/null 2>&1; then
    echo '이미 등록된 서비스입니다. systemctl status csai-career로 확인하세요.'
    exit 1
fi
python3 -c "import socket; s=socket.socket(); s.bind(('0.0.0.0',3000))" || { echo '3000 포트를 사용할 수 없습니다.'; exit 1; }
if ! command -v node >/dev/null || ! command -v npm >/dev/null || [[ $(node -p 'process.versions.node.split(".")[0]') != 24 ]]; then
    echo 'Node.js 24와 npm을 먼저 설치하세요.'
    exit 1
fi
npm ci --no-audit --no-fund
npm test
mkdir -p data
chmod 700 data
unit=$(mktemp)
trap 'rm -f "$unit"' EXIT
cat > "$unit" <<UNIT
[Unit]
Description=CSAI Career
After=network.target

[Service]
User=$user
WorkingDirectory=$app
ExecStart=$(command -v node) $app/src/server.js
Environment=PORT=3000
Environment=NODE_ENV=production
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
UNIT
sudo install -m 644 "$unit" /etc/systemd/system/csai-career.service
sudo systemctl daemon-reload
sudo systemctl enable --now csai-career.service
for i in {1..10}; do
    sleep 1
    if curl -fsS http://127.0.0.1:3000/ | grep 'CSAI' >/dev/null; then
        echo 'CSAI 커리어 내부 접속 성공. 외부 접속은 별도로 확인하세요.'
        exit 0
    fi
done
sudo journalctl -u csai-career.service -n 20 --no-pager
exit 1
