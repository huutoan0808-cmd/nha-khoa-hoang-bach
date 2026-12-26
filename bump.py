# -*- coding: utf-8 -*-
"""Doi so phien ban trong index.html de trinh duyet nhan ban moi."""
import io, re, sys
V = sys.argv[1] if len(sys.argv) > 1 else '1'
s = io.open('index.html', encoding='utf-8').read()
for f in ['app.css', 'qr.js', 'kho.js', 'config.js', 'cloud.js', 'vet.js', 'ky.js', 'lienthong.js', 'donthuoc.js', 'pdf.js', 'saoluu.js', 'khoagio.js', 'mahoa.js', 'sync.js', 'importer.js', 'cccd.js', 'danhgia.js', 'luong.js', 'minhchung.js', 'congviec.js', 'wards.js', 'vatlieu.js', 'banggia.js', 'banglab.js', 'hoadon.js', 'huongdan.js', 'app.js']:
    s = re.sub(re.escape(f) + r'(\?v=[\w.]+)?"', f + '?v=' + V + '"', s)
io.open('index.html', 'w', encoding='utf-8', newline='\n').write(s)
print('v=' + V)
