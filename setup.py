from pathlib import Path
import urllib.request, hashlib
ROOT=Path(__file__).resolve().parent
for folder,file,sha in [
 ('face_detection_yunet','face_detection_yunet_2023mar.onnx','8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'),
 ('face_recognition_sface','face_recognition_sface_2021dec.onnx','0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79')]:
    target=ROOT/'models'/file
    target.parent.mkdir(exist_ok=True)
    def valid(path): return path.exists() and hashlib.sha256(path.read_bytes()).hexdigest()==sha
    if valid(target): continue
    print('Preparing',file,'(total downloads about 37 MiB)',flush=True)
    tmp=target.with_suffix('.part')
    urllib.request.urlretrieve('https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/'+folder+'/'+file,tmp)
    if not valid(tmp): raise ValueError('Incomplete or changed model. Run setup again.')
    tmp.replace(target)
