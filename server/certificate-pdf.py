import io
import sys
import re
from datetime import datetime, timezone
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.colors import HexColor
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF

token, issued, units, origin = sys.argv[1:]
if not re.fullmatch(r'[a-f0-9]{48}', token) or not re.fullmatch(r'https://[A-Za-z0-9.:-]+', origin):
    raise ValueError('Invalid certificate')
date = datetime.fromtimestamp(int(issued), timezone.utc).strftime('%Y-%m-%d')
url = origin + '/verify-certificate?token=' + token
buf = io.BytesIO()
w, h = landscape(A4)
c = canvas.Canvas(buf, pagesize=(w,h))
c.setTitle('Academy Harrab - Certificate of Completion')
c.setFillColor(HexColor('#fffdf6'))
c.rect(0,0,w,h,fill=1,stroke=0)
c.setStrokeColor(HexColor('#b08a42'))
c.setLineWidth(3)
c.rect(25,25,w-50,h-50)
c.setLineWidth(1)
c.rect(33,33,w-66,h-66)
c.setFillColor(HexColor('#172b4d'))
def line(text, y, size, font='Helvetica'):
    c.setFont(font,size)
    c.drawCentredString(w/2,y,text)
line('ACADEMY HARRAB',h-85,22,'Helvetica-Bold')
line('Certificate of Completion',h-145,36,'Helvetica-Bold')
line('Python Programming',h-200,26)
line('Completed unit examinations: '+str(int(units)),h-240,16)
line('Issued: '+date,h-270,14)
line('Certificate ID: '+token,h-300,10)
qr = QrCodeWidget(url, barLevel='M', barBorder=4)
x0,y0,x1,y1=qr.getBounds()
size=115
d=Drawing(size,size,transform=[size/(x1-x0),0,0,size/(y1-y0),0,0])
d.add(qr)
renderPDF.draw(d,c,(w-size)/2,78)
c.linkURL(url,((w-size)/2,78,(w+size)/2,78+size),relative=0)
line('Scan to verify the issuance record',62,10)
line('Internal completion record; not government accreditation or proof of identity.',44,9)
c.showPage()
c.save()
sys.stdout.buffer.write(buf.getvalue())
