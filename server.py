"""Local-only visual feature extraction. Images and vectors are never logged."""
import base64,json,os,webbrowser
from http.server import BaseHTTPRequestHandler,HTTPServer
from pathlib import Path
from urllib.parse import urlparse
import cv2,numpy as np
ROOT=Path(__file__).resolve().parent
det=cv2.FaceDetectorYN.create(str(ROOT/'models/face_detection_yunet_2023mar.onnx'),'',(320,240),0.85)
rec=cv2.FaceRecognizerSF.create(str(ROOT/'models/face_recognition_sface_2021dec.onnx'),'')
def features(frame,mode):
    if mode=='object':
        # Colour distributions and edge orientations in four spatial regions.
        parts=[]
        small=cv2.resize(frame,(128,128))
        for y in (0,64):
            for x in (0,64):
                tile=small[y:y+64,x:x+64]
                hsv=cv2.cvtColor(tile,cv2.COLOR_BGR2HSV)
                hist=cv2.calcHist([hsv],[0,1],None,[16,4],[0,180,0,256]).ravel()
                gray=cv2.cvtColor(tile,cv2.COLOR_BGR2GRAY)
                dx=cv2.Sobel(gray,cv2.CV_32F,1,0);dy=cv2.Sobel(gray,cv2.CV_32F,0,1)
                mag,angle=cv2.cartToPolar(dx,dy)
                edges=np.histogram(angle,bins=12,range=(0,2*np.pi),weights=mag)[0]
                for vector in (hist,edges): parts.extend(vector/(np.linalg.norm(vector)+1e-8))
        return {'vector':parts_to_list(parts)}
    h,w=frame.shape[:2];det.setInputSize((w,h))
    _,faces=det.detect(frame)
    if faces is None or len(faces)!=1: return {'count':0 if faces is None else len(faces)}
    face=faces[0]
    result={'count':1,'box':[float(face[i]/(w,h,w,h)[i]) for i in range(4)]}
    if mode=='face': result['vector']=parts_to_list(rec.feature(rec.alignCrop(frame,face)).ravel())
    return result
def parts_to_list(parts):
    v=np.array(parts,dtype=float)
    return (v/(np.linalg.norm(v)+1e-8)).tolist()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,data,kind,status=200):
        self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
    def do_GET(self):
        path=urlparse(self.path).path.lstrip('/') or 'index.html'
        file=(ROOT/path).resolve()
        if file not in (ROOT/'index.html',ROOT/'app.js',ROOT/'style.css') and ROOT/'assets' not in file.parents: return self.send_error(404)
        if not file.is_file():return self.send_error(404)
        import mimetypes
        self.reply(file.read_bytes(),mimetypes.guess_type(file)[0] or 'application/octet-stream')
    def do_POST(self):
        if self.headers.get('Origin')!='http://localhost:8765' or self.headers.get('Host')!='localhost:8765':return self.send_error(403)
        if self.path not in ('/face','/object','/detect'):return self.send_error(404)
        n=int(self.headers.get('Content-Length',0))
        if n>2000000:return self.send_error(413)
        try:
            frame=cv2.imdecode(np.frombuffer(self.rfile.read(n),np.uint8),cv2.IMREAD_COLOR)
            result=features(frame,self.path[1:])
            self.reply(json.dumps(result).encode(),'application/json')
        except (ValueError,cv2.error):self.send_error(400)
if __name__=='__main__':
    server=HTTPServer(('127.0.0.1',8765),Handler)
    if not os.getenv('WORKSHOP_HEADLESS'):webbrowser.open('http://localhost:8765')
    server.serve_forever()
