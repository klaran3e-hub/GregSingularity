"""Software render of a Forge OBJ model with its textures, for texture review outside the game.

    python tools/item-art/render-obj.py <out.png> <model.obj> [<model.obj> ...]
        [--ref <git ref>]   take textures from that commit instead of the working tree (models always from disk)
        [--size 384] [--yaw 35] [--pitch 18]

Each model is drawn in an orthographic three-quarter view with flat Lambert shading, textures sampled
nearest-neighbour with flip_v like the Forge OBJ loader. Several models go side by side.
"""
import argparse,re,subprocess
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw

ROOT=Path(__file__).resolve().parents[2]
ASSET_ROOTS=[ROOT/'pack/overrides/kubejs/assets',ROOT/'addons/gtibd-core/resources/assets']


def texture(location,ref):
    ns,path=location.split(':',1)
    for base in ASSET_ROOTS:
        file=base/ns/'textures'/(path+'.png')
        if not file.exists():continue
        if ref:
            rel=file.relative_to(ROOT).as_posix()
            data=subprocess.run(['git','show',f'{ref}:{rel}'],cwd=ROOT,capture_output=True).stdout
            if data:return np.asarray(Image.open(BytesIO(data)).convert('RGBA'),dtype=np.float32)
        return np.asarray(Image.open(file).convert('RGBA'),dtype=np.float32)
    return np.full((16,16,4),(255,0,255,255),dtype=np.float32)


def load(obj,ref):
    vs=[];vts=[];faces=[];mats={};current=None
    lib=None
    for line in obj.read_text(encoding='utf-8').splitlines():
        p=line.split()
        if not p:continue
        if p[0]=='v':vs.append([float(x) for x in p[1:4]])
        elif p[0]=='vt':vts.append([float(x) for x in p[1:3]])
        elif p[0]=='mtllib':lib=p[1]
        elif p[0]=='usemtl':current=p[1]
        elif p[0]=='f':
            idx=[tuple(int(x) if x else 0 for x in (c.split('/')+['',''])[:2]) for c in p[1:]]
            for i in range(1,len(idx)-1):faces.append((current,idx[0],idx[i],idx[i+1]))
    if lib:
        name=None
        for line in (obj.parent/lib).read_text(encoding='utf-8').splitlines():
            p=line.split()
            if p and p[0]=='newmtl':name=p[1]
            elif p and p[0]=='map_Kd':mats[name]=texture(p[1],ref)
    return np.array(vs),np.array(vts) if vts else np.zeros((1,2)),faces,mats


def render(obj,ref,size,yaw,pitch):
    vs,vts,faces,mats=load(obj,ref)
    a,b=np.radians(yaw),np.radians(pitch)
    rot=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    tilt=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])
    view=vs@rot.T@tilt.T
    lo,hi=view.min(0),view.max(0);scale=(size*.9)/max(hi[0]-lo[0],hi[1]-lo[1])
    sx=(view[:,0]-(lo[0]+hi[0])/2)*scale+size/2;sy=size/2-(view[:,1]-(lo[1]+hi[1])/2)*scale;sz=view[:,2]
    color=np.zeros((size,size,4),np.float32);depth=np.full((size,size),-1e9,np.float32)
    light=np.array([-.45,.75,.5]);light/=np.linalg.norm(light)
    for mat,*corners in faces:
        tex=mats.get(mat)
        if tex is None:tex=next(iter(mats.values()))
        vi=[c[0]-1 for c in corners];ti=[c[1]-1 for c in corners]
        p=view[vi];n=np.cross(p[1]-p[0],p[2]-p[0]);ln=np.linalg.norm(n)
        if ln==0:continue
        n/=ln
        if n[2]<0:n=-n
        lit=.42+.58*max(0,float(n@light))
        x=sx[vi];y=sy[vi];z=sz[vi];uv=vts[ti]
        x0,x1=int(max(0,np.floor(x.min()))),int(min(size-1,np.ceil(x.max())))
        y0,y1=int(max(0,np.floor(y.min()))),int(min(size-1,np.ceil(y.max())))
        if x1<x0 or y1<y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        den=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(den)<1e-9:continue
        w0=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/den
        w1=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/den
        w2=1-w0-w1
        inside=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4)
        if not inside.any():continue
        pz=w0*z[0]+w1*z[1]+w2*z[2]
        region=depth[y0:y1+1,x0:x1+1]
        mask=inside&(pz>region)
        if not mask.any():continue
        u=w0*uv[0,0]+w1*uv[1,0]+w2*uv[2,0];v=1-(w0*uv[0,1]+w1*uv[1,1]+w2*uv[2,1])
        th,tw=tex.shape[:2]
        tx=np.clip((u*tw).astype(int),0,tw-1);ty=np.clip((v*th).astype(int),0,th-1)
        sample=tex[ty,tx]
        mask&=sample[...,3]>8
        region[mask]=pz[mask]
        shaded=sample.copy();shaded[...,:3]*=lit;shaded[...,3]=255
        color[y0:y1+1,x0:x1+1][mask]=shaded[mask]
    return Image.fromarray(np.clip(color,0,255).astype(np.uint8),'RGBA')


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('out');ap.add_argument('models',nargs='+')
    ap.add_argument('--ref');ap.add_argument('--size',type=int,default=384)
    ap.add_argument('--yaw',type=float,default=35);ap.add_argument('--pitch',type=float,default=18)
    args=ap.parse_args()
    shots=[render(ROOT/m,args.ref,args.size,args.yaw,args.pitch) for m in args.models]
    sheet=Image.new('RGBA',(len(shots)*args.size,args.size+20),(36,40,44,255));d=ImageDraw.Draw(sheet)
    for i,(m,shot) in enumerate(zip(args.models,shots)):
        sheet.alpha_composite(shot,(i*args.size,20));d.text((i*args.size+8,4),Path(m).stem,fill=(220,220,210))
    out=Path(args.out);out.parent.mkdir(parents=True,exist_ok=True);sheet.save(out);print(out)


if __name__=='__main__':
    main()
