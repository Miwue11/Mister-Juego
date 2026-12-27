# Gestos según la forma sobre el dibujo base: «forma» (natural, algo más viva) y «mala» (boca caída,
# ojeras, barba de días y greñas). «normal» es el dibujo tal cual.
import cv2
import numpy as np

from foto import LADO
from trazos import TINTA, bezier, capa_poli, pinta, trazo


def _campana(p, rx, ry):
    yy, xx = np.mgrid[0:LADO, 0:LADO].astype(np.float32)
    return np.exp(-(((xx - p[0]) / rx) ** 2 + ((yy - p[1]) / ry) ** 2) / 2)


def _deformar(out, P, fw, empujes):
    """Mueve en vertical unos puntos de la cara arrastrando su entorno: (puntos, cuánto, radio x, radio y)."""
    yy, xx = np.mgrid[0:LADO, 0:LADO].astype(np.float32)
    dy = np.zeros((LADO, LADO), np.float32)
    for puntos, cuanto, rx, ry in empujes:
        for i in puntos:
            dy += cuanto * fw * _campana(P[i], fw * rx, fw * ry)
    return cv2.remap(out, xx, yy - dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def _boca_caida(rgb, P, info):
    """Boca nueva, cerrada y caída, también para quien salía sonriendo."""
    fw, cl = info['fw'], info['cl']
    boca=cv2.dilate(np.isin(cl,[11,12,13]).astype(np.uint8),np.ones((int(fw*.075)|1,)*2,np.uint8))
    limpio=cv2.inpaint(rgb.clip(0,255).astype(np.uint8),boca,9,cv2.INPAINT_TELEA)
    limpio=cv2.GaussianBlur(limpio,(0,0),4).astype(np.float32)
    k=cv2.GaussianBlur(boca.astype(np.float32),(0,0),4)[...,None]; rgb[:]=rgb*(1-k)+limpio*k
    c=(P[13]+P[14])/2; ancho=min(np.linalg.norm(P[291]-P[61]),fw*.40)*.96
    u=(P[291]-P[61])/np.linalg.norm(P[291]-P[61]); v=np.float32([-u[1],u[0]])
    a=c-u*ancho/2+v*fw*.045; b=c+u*ancho/2+v*fw*.045; m=c-v*fw*.035
    linea=bezier(a,m,b)
    arriba=np.vstack([bezier(a,m-v*fw*.045,b),linea[::-1]])
    abajo=np.vstack([linea,bezier(b,c+v*fw*.085,a)])
    pinta(rgb,capa_poli(arriba)*.92,info['labio']*.78); pinta(rgb,capa_poli(abajo)*.92,info['labio']*1.03)
    trazo(rgb,linea,fw*.024,fw*.024,TINTA)
    trazo(rgb,bezier(c-u*ancho*.22+v*fw*.075,c+v*fw*.062,c+u*ancho*.22+v*fw*.075),fw*.012,fw*.012,TINTA,.6)


def _viveza(rgb, dentro, P, info):
    """Piel algo más luminosa y mirada más viva; sin coloretes."""
    fw = info['fw']
    k=cv2.GaussianBlur((np.isin(info['cl'],[1,7,8,10,11,12,13,14])).astype(np.float32),(0,0),3)[...,None]
    rgb[:]=rgb*(1-k)+np.clip((rgb-128)*1.02+136,0,255)*k
    for i in (468,473):
        z=(_campana(P[i],fw*.05,fw*.03))[...,None]; rgb[:]=rgb*(1-z)+np.clip((rgb-110)*1.14+118,0,255)*z
        pinta(rgb,_campana(P[i]+[fw*.008,-fw*.010],fw*.0065,fw*.0065)*.85*dentro,[255,255,255])


def _ojeras(rgb, dentro, P, fw):
    for i in (230,450):
        p=P[i]+[0,fw*.014]
        pinta(rgb,_campana(p,fw*.07,fw*.024)*.45*dentro,[84,48,88])
        trazo(rgb,bezier(p+[-fw*.065,0],p+[0,fw*.038],p+[fw*.065,-fw*.004]),fw*.011,fw*.011,TINTA,.55)
    gris=rgb.mean(2,keepdims=True); rgb[:]=rgb*.85+gris*.15


def _barba_de_dias(rgb, dentro, P, info, rng):
    fw = info['fw']
    if info['barba']<.25:
        zona=capa_poli(P[[132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,425,291,375,321,405,314,17,84,181,91,146,61,205]])
        ys_,xs_=np.where(zona>.5)
        sel=rng.choice(len(ys_),min(520,len(ys_)),replace=False)
        capa=np.zeros((LADO,LADO),np.uint8)
        for q in sel: cv2.line(capa,(int(xs_[q]),int(ys_[q])),(int(xs_[q]+rng.integers(-2,3)),int(ys_[q]+4)),255,2,cv2.LINE_AA)
        pinta(rgb,cv2.GaussianBlur(capa,(0,0),.8).astype(np.float32)/255*.34*dentro,TINTA*1.3)


def _grenas(out, P, info, rng):
    """Mechones despeinados sobre la frente y en lo alto."""
    fw, cl, rgb = info['fw'], info['cl'], out[..., :3]
    pelo=info['pelo']
    if pelo is not None and (cl==17).sum()>fw*fw*.10:
        def nace(x):
            col=np.where(cl[:int(P[9,1]),int(np.clip(x,0,LADO-1))]==17)[0]
            return float(col.max()) if len(col) else None
        for frac in (-.30,-.17,-.06,.07,.20,.31):
            x=P[10,0]+frac*fw+rng.uniform(-.025,.025)*fw; y=nace(x)
            if y is None: continue
            largo=min(rng.uniform(.17,.30)*fw, max(P[105,1],P[334,1])-y+fw*.02)
            if largo<fw*.06: largo=fw*.09
            a=np.float32([x,y-fw*.06]); c=a+[rng.uniform(-.11,.11)*fw,largo+fw*.06]; b=(a+c)/2+[rng.uniform(-.09,.09)*fw,0]
            cur=bezier(a,b,c)
            trazo(rgb,cur,fw*.085,fw*.008,TINTA,1.0,False); trazo(rgb,cur,fw*.062,fw*.001,pelo*.95,1.0,False)
            out[...,3]=np.maximum(out[...,3],capa_poli(np.vstack([cur+[fw*.02,0],(cur-[fw*.02,0])[::-1]]))*255)
        cs,_=cv2.findContours((cl==17).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        c=max(cs,key=cv2.contourArea)[:,0,:].astype(np.float32)
        arriba=c[c[:,1]<P[10,1]-fw*.03]
        centro=np.float32([P[10,0],P[10,1]+fw*.2])
        for q in rng.choice(len(arriba),min(9,len(arriba)),replace=False) if len(arriba) else []:
            a=arriba[q]; d=(a-centro)/np.linalg.norm(a-centro); l=np.float32([-d[1],d[0]])*rng.uniform(-.08,.08)*fw
            cur=bezier(a-d*fw*.04,a+d*fw*.05,a+d*fw*rng.uniform(.06,.12)+l)
            d_=np.gradient(cur,axis=0); d_/=np.linalg.norm(d_,axis=1,keepdims=True)+1e-6; n=np.stack([-d_[:,1],d_[:,0]],1)
            w=np.linspace(fw*.040,0,len(cur))[:,None]
            for ancho,col in ((1.0,TINTA),(.55,pelo*.9)):
                k=capa_poli(np.vstack([cur+n*w*ancho/2,(cur-n*w*ancho/2)[::-1]]))
                pinta(rgb,k,col); out[...,3]=np.maximum(out[...,3],k*255)


def gesto(base, P, info, estado, semilla):
    """El dibujo base con el gesto de ese estado."""
    if estado == 'normal':
        return base
    fw, out = info['fw'], base.astype(np.float32)
    if estado == 'forma':
        out = _deformar(out, P, fw, [((61, 291), -.022, .075, .065), ((105, 334), -.006, .09, .08)])
        _viveza(out[..., :3], out[..., 3] / 255, P, info)
    else:
        _boca_caida(out[..., :3], P, info)
        out = _deformar(out, P, fw, [((55, 285), -.045, .06, .06), ((70, 300), .028, .06, .06)])
        rng = np.random.default_rng(semilla)
        dentro = out[..., 3] / 255
        _ojeras(out[..., :3], dentro, P, fw)
        _barba_de_dias(out[..., :3], dentro, P, info, rng)
        _grenas(out, P, info, rng)
    return out.clip(0, 255).astype(np.uint8)
