# Dibujo base estilo cómic a partir de los píxeles de la foto: sombreado suave, color y tinta.
import cv2
import numpy as np

from foto import LADO
from trazos import TINTA, capa_poli, pinta, trazo

BARBA = [93, 137, 205, 203, 2, 423, 425, 366, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
         150, 136, 172, 58, 132]


def tonos(img,masc,liso,cortes,factores):
    """Bloques de luz y sombra sobre el color medio de la zona; los brillos se recortan."""
    if masc.sum()<400: return None
    L=cv2.cvtColor(liso,cv2.COLOR_RGB2GRAY).astype(np.float32)
    v=L[masc]; L=np.minimum(L,np.percentile(v,88))
    col=np.median(liso[masc & (L>np.percentile(v,35)) & (L<np.percentile(v,75))].reshape(-1,3),0)
    q=[np.percentile(v,c) for c in cortes]
    idx=np.zeros((LADO,LADO),np.uint8)
    for u in q: idx+=(L>u).astype(np.uint8)
    idx=cv2.medianBlur(idx,15)
    oscuro=np.clip((120-float(np.dot(col,[.3,.59,.11])))/60,0,1)
    factores=[1+(np.asarray(f)-1)*(1-.45*oscuro) if np.mean(f)<1 else np.asarray(f)*(1+.16*oscuro) for f in factores]
    pal=np.float32([np.clip(col*f,0,255) for f in factores])
    return pal[idx]
def suave(img,masc,liso):
    """Sombreado continuo y natural: la luz de la foto, aplanada y sin brillos."""
    if masc.sum()<400: return None
    L=cv2.cvtColor(liso,cv2.COLOR_RGB2GRAY).astype(np.float32)
    v=L[masc]; col=np.median(liso[masc&(L>np.percentile(v,35))&(L<np.percentile(v,75))],0)
    # desenfoque solo dentro de la piel, para que el fondo y el pelo no la manchen
    m=masc.astype(np.float32)
    def dentro(x,sg): return cv2.GaussianBlur(x*m,(0,0),sg)/(cv2.GaussianBlur(m,(0,0),sg)+1e-6)
    Ls=dentro(np.minimum(L,np.percentile(v,90)),7)
    oscuro=np.clip((120-float(np.dot(col,[.3,.59,.11])))/60,0,1)
    f=np.float32([.80,.89,1.0,1.07]); f=1+(f-1)*np.where(f<1,1-.35*oscuro,1+.3*oscuro)
    pts=np.maximum.accumulate(np.percentile(v,[6,28,58,90])+[0,.1,.2,.3])
    plano=col[None,None,:]*np.interp(Ls,pts,f)[...,None]
    color=np.stack([dentro(liso[...,c].astype(np.float32),4) for c in range(3)],2)
    return (plano*.62+color*.38).clip(0,255).astype(np.float32)
def dibujar(img,fig,P,cl,ropa):
    """El dibujo base (cara normal) y los datos que necesitan los gestos."""
    fw=np.linalg.norm(P[454]-P[234])
    sil=(cl!=0)&fig&(cl!=15)
    yy,xs=np.mgrid[0:LADO,0:LADO]
    s=cv2.resize(img,(LADO//2,LADO//2),interpolation=cv2.INTER_AREA)
    for _ in range(4): s=cv2.bilateralFilter(s,9,34,6)
    liso=cv2.resize(s,(LADO,LADO),interpolation=cv2.INTER_CUBIC)
    out=cv2.resize(cv2.pyrMeanShiftFiltering(s,6,14),(LADO,LADO),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    piel=np.isin(cl,[1,7,8,10,14])&sil; pelo=(cl==17)&sil
    r=suave(img,piel,liso)
    if r is not None:
        out[piel]=r[piel]
        fino=cv2.bilateralFilter(img,7,22,4)
        L=cv2.cvtColor(fino,cv2.COLOR_RGB2GRAY).astype(np.float32)
        ref=np.median(cv2.cvtColor(liso,cv2.COLOR_RGB2GRAY)[piel&(yy<P[2,1])])
        zona=capa_poli(P[BARBA])*piel
        zona*=1-cv2.dilate(np.isin(cl,[11,12,13]).astype(np.uint8),np.ones((5,5),np.uint8))
        oscuro=cv2.GaussianBlur(np.clip((1-L/(ref+1)-.10)/.24,0,1).astype(np.float32),(0,0),2)
        k=(oscuro*cv2.GaussianBlur(zona.astype(np.float32),(0,0),3))[...,None]
        tono=np.median(liso[piel],0)
        real=np.clip((fino.astype(np.float32)-tono)*1.15+tono*.94,0,255)
        out[:]=out*(1-k*.9)+real*k*.9
    r=tonos(img,pelo,liso,(45,82),[.72,1.0,1.38])
    if r is not None: out[pelo]=cv2.GaussianBlur(r,(0,0),2.2)[pelo]*.75+out[pelo]*.25
    if r is not None: out[pelo]=np.minimum(out[pelo],np.median(liso[pelo],0)*1.3+14)  # sin brillos grises en sienes
    # labios con su color
    lab_m=np.isin(cl,[12,13])&sil
    r=tonos(img,lab_m,liso,(30,75),[np.float32([.78,.70,.72]),1.02,1.12])
    if r is not None: out[lab_m]=r[lab_m]
    # ojos y dientes nítidos, con contraste de viñeta
    ras=cv2.dilate(np.isin(cl,[4,5,11]).astype(np.uint8),np.ones((5,5),np.uint8))
    nit=((cv2.bilateralFilter(img,7,30,4).astype(np.float32)-118)*1.35+128).clip(0,255)
    k=cv2.GaussianBlur(ras.astype(np.float32),(0,0),2)[...,None]; out=out*(1-k)+nit*k
    out[(cl==16)&sil]=ropa
    out[(cl==16)&sil&(xs>P[1,0]+fw*.18)]=ropa*.72
    # cejas entintadas
    cej=cv2.GaussianBlur((np.isin(cl,[2,3])).astype(np.float32),(0,0),2.5)
    pinta(out,np.clip((cej-.35)*3,0,1)*.88,TINTA*1.25)
    # tinta de la foto: fina y gruesa según la fuerza del borde
    g=cv2.cvtColor(liso,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    g1=cv2.GaussianBlur(g,(0,0),1.6); g2=cv2.GaussianBlur(g,(0,0),3.4)
    dif=g1-g2
    for umbral,minimo,grueso in ((-.016,120,0),(-.040,60,3)):
        t=((dif<umbral)&sil&(cl!=17)&(cl!=16)).astype(np.uint8)
        _,et,st,_=cv2.connectedComponentsWithStats(t,8)
        t=(np.isin(et,np.where(st[:,4]>minimo)[0])&(t>0)).astype(np.uint8)
        if grueso: t=cv2.dilate(t,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(grueso,grueso)))
        pinta(out,cv2.GaussianBlur(t.astype(np.float32),(0,0),.9)*.9,TINTA)
    def linea(ids,g0,g1,f=1.0):
        pts=P[ids]
        t=np.linspace(0,len(pts)-1,48)
        c=np.stack([np.interp(t,range(len(pts)),pts[:,i]) for i in (0,1)],1)
        trazo(out,c,g0,g1,TINTA,f)
    for ojo in ([33,246,161,160,159,158,157,173,133],[362,398,384,385,386,387,388,466,263]): linea(ojo,fw*.020,fw*.020)
    linea([98,97,2,326,327],fw*.012,fw*.012,.7)
    linea([78,191,80,81,82,13,312,311,310,415,308],fw*.012,fw*.012,.75)
    # contornos: silueta gruesa (más en el lado de sombra), pelo, orejas y ropa
    def borde(m,gr,fuerza,desp=(0,0)):
        m=cv2.copyMakeBorder(cv2.medianBlur(m.astype(np.uint8)*255,9),40,40,40,40,cv2.BORDER_REPLICATE)
        cs,_=cv2.findContours(m,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
        c=np.zeros((LADO,LADO),np.uint8)
        cs=[c_-40+np.int32(desp) for c_ in cs if cv2.contourArea(c_)>400]
        cv2.drawContours(c,cs,-1,255,gr,cv2.LINE_AA)
        pinta(out,c.astype(np.float32)/255*fuerza,TINTA)
    borde(pelo,3,.75); borde((cl==16)&sil,5,.95); borde(np.isin(cl,[7,8])&sil,4,.8)
    alfa=cv2.medianBlur(sil.astype(np.uint8)*255,11)
    grueso=cv2.dilate(alfa,np.ones((7,7),np.uint8))
    sombra=np.roll(np.roll(cv2.dilate(alfa,np.ones((5,5),np.uint8)),7,0),5,1); sombra[:7]=0; sombra[:,:5]=0
    grueso=np.maximum(grueso,sombra)
    k=((grueso>127)&~(alfa>160)).astype(np.float32)
    k[-14:]=0
    pinta(out,cv2.GaussianBlur(k,(0,0),.8),TINTA)
    borde(alfa>127,7,1.0)
    a=cv2.GaussianBlur(grueso,(0,0),1.0)
    rgba=np.dstack([out.clip(0,255).astype(np.uint8),a])
    piel_col=np.median(liso[piel].reshape(-1,3),0) if piel.any() else np.float32([190,140,110])
    pelo_col=np.median(liso[pelo].reshape(-1,3),0) if pelo.sum()>400 else None
    labio=np.median(liso[lab_m].reshape(-1,3),0) if lab_m.sum()>100 else piel_col*.8
    barba=(cv2.cvtColor(liso,cv2.COLOR_RGB2GRAY)[piel&(yy>P[2,1])]<np.dot(piel_col,[.3,.59,.11])*.7).mean() if piel.any() else 0
    return rgba,dict(cl=cl,piel=piel_col,pelo=pelo_col,labio=labio,barba=float(barba),fw=fw)
