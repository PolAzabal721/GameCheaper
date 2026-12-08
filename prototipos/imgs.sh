#!/bin/bash
for u in "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/header.jpg" "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/capsule_467x181.jpg" "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/capsule_231x87.jpg" "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2001120/capsule_sm_120.jpg" "https://store-images.s-microsoft.com/image/apps.8573.70508585950767585.c06e59bb-7d80-4022-a1ab-3b4e6b94f58d.9784170a-52bc-4728-9cd?w=320" "https://images.todoconsolas.com/specific_photos/400/285417-specific_photo1.jpg" "https://images.todoconsolas.com/specific_photos/300/285417-specific_photo1.jpg"; do
  echo "$(curl -s -o /tmp/x -w '%{http_code} %{size_download} %{content_type}' "$u") $(python3 -c "
import struct,sys
d=open('/tmp/x','rb').read()
i=2
w=h='?'
while i<len(d)-9 and d[:2]==b'\xff\xd8':
  if d[i]!=0xFF: break
  m=d[i+1]; L=struct.unpack('>H',d[i+2:i+4])[0]
  if m in (0xC0,0xC2): h,w=struct.unpack('>HH',d[i+5:i+9]); break
  i+=2+L
print(w,'x',h)") $u"; done | tee capturas/imgs.txt
