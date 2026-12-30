# Chụp 28 đồ hình thành một tấm 6 x 5 ô cho trang danh sách
import sys;sys.path.insert(0,'.')
from shot import *
from PIL import Image
c=page(1300,900,'{"benh":[]}',1);c.add_style_tag(content='#nhan,#nutsan,#ben{display:none!important}')
ids=c.evaluate("DOHINH.map(d=>d.id)");N=168;o=Image.new('RGB',(N*6,N*5))
c.click('nav [data-tab=dohinh]')
for i,k in enumerate(ids):
    c.evaluate("k=>{document.querySelector('[data-tab=dohinh]').click();document.querySelector(`#kqBP [data-dh=${k}]`).click()}",k);c.wait_for_timeout(900);c.locator('#san').screenshot(path='x.png')
    m=Image.open('x.png').convert('RGB');b=(40,20,780,760);g=c.evaluate("k=>DOHINH.find(d=>d.id===k).goc||''",k)
    if g in('ben','tren'): b=(10,60,790,840)
    if g=='cheo': b=(30,30,810,810)
    o.paste(m.crop(b).resize((N,N),Image.LANCZOS),(i%6*N,i//6*N))
o.save('dist/anh-do-hinh.jpg',quality=82);print(len(ids))
