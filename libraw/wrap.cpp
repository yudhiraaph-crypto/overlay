// Pembungkus tipis LibRaw untuk Tempel Overlay: buka RAW, keluarkan RGB linear (sRGB primaries) half-float.
#include "libraw/libraw.h"
#include <emscripten.h>
#include <cstdlib>
#include <cstring>
#include <cmath>
static LibRaw *R=0; static uint16_t *out=0; static int OW=0,OH=0; static double info[24];
static uint16_t half(float f){ // float -> half, dengan pembulatan
  uint32_t x; memcpy(&x,&f,4); uint32_t s=(x>>16)&0x8000; int e=((x>>23)&255)-112; uint32_t m=x&0x7fffff;
  if(e<=0){ if(e<-10) return s; m|=0x800000; int sh=14-e; return s|((m+(1u<<(sh-1)))>>sh); }
  if(e>=31) return s|0x7bff; uint32_t h=s|(e<<10)|(m>>13); return h+((m>>12)&1); }
// piksel panas pada sensor Bayer: jauh lebih terang dari 8 tetangga sewarna -> ganti dengan tetangga paling terang
static void hotpix(LibRaw*R){
  uint16_t*d=R->imgdata.rawdata.raw_image; if(!d||R->imgdata.idata.filters<1000) return;
  auto&S=R->imgdata.sizes; auto&C=R->imgdata.color; int W=S.raw_width,H=S.raw_height,P=S.raw_pitch/2; if(P<W)P=W;
  int bk=C.black+C.cblack[0]; int thr=(int)(C.maximum-bk)/250; if(thr<8)thr=8;
  for(int y=2;y<H-2;y++) for(int x=2;x<W-2;x++){ uint16_t*p=d+(size_t)y*P+x; int v=*p; if(v<bk+thr) continue; int m=0;
    for(int j=-2;j<=2;j+=2) for(int i=-2;i<=2;i+=2) if(i||j){ int q=p[j*P+i]; if(q>m)m=q; }
    int b=m-bk; if(b<0)b=0; if(v-bk>b*2+thr) *p=m; } }
extern "C" {
EMSCRIPTEN_KEEPALIVE uint8_t* lr_alloc(int n){ return (uint8_t*)malloc(n); }
EMSCRIPTEN_KEEPALIVE void lr_close(){ if(R){delete R;R=0;} if(out){free(out);out=0;} }
EMSCRIPTEN_KEEPALIVE int lr_open(uint8_t*b,int n){
  if(R)delete R; R=new LibRaw(); int e=R->open_buffer(b,n); if(e)return e;
  auto&S=R->imgdata.sizes; auto&C=R->imgdata.color;
  info[0]=S.width;info[1]=S.height;info[2]=S.flip; for(int i=0;i<4;i++)info[3+i]=C.cam_mul[i];
  for(int i=0;i<3;i++)for(int j=0;j<3;j++)info[7+i*3+j]=C.cam_xyz[i][j]; return 0; }
EMSCRIPTEN_KEEPALIVE double* lr_info(){ return info; }
EMSCRIPTEN_KEEPALIVE const char* lr_model(){ return R?R->imgdata.idata.model:""; }
EMSCRIPTEN_KEEPALIVE const char* lr_err(int e){ return libraw_strerror(e); }
EMSCRIPTEN_KEEPALIVE int lr_process(int halfsize,int maxlong){
  auto&P=R->imgdata.params; P.output_bps=16;P.gamm[0]=P.gamm[1]=1;P.no_auto_bright=1;P.use_camera_wb=1;P.output_color=8;P.highlight=2;P.half_size=halfsize;P.user_qual=3;
  int e=R->unpack(); if(e)return e; hotpix(R); e=R->dcraw_process(); if(e)return e;
  int w,h,c,b; R->get_mem_image_format(&w,&h,&c,&b);
  uint16_t*im=(uint16_t*)malloc((size_t)w*h*c*2); if(!im)return LIBRAW_UNSUFFICIENT_MEMORY;
  e=R->copy_mem_image(im,w*c*2,0); R->recycle(); if(e){free(im);return e;}
  double s=1; int L=w>h?w:h; if(maxlong>0&&L>maxlong)s=(double)maxlong/L;
  OW=(int)lround(w*s);OH=(int)lround(h*s); if(out)free(out); out=(uint16_t*)malloc((size_t)OW*OH*6); if(!out){free(im);return LIBRAW_UNSUFFICIENT_MEMORY;}
  // Rec.2020 -> sRGB linear (nilai negatif dipertahankan)
  const float M[9]={1.660491f,-0.587641f,-0.072850f,-0.124550f,1.132900f,-0.008349f,-0.018151f,-0.100579f,1.118730f};
  float*row=(float*)malloc(OW*3*sizeof(float));
  double sy=(double)h/OH,sx=(double)w/OW;
  for(int y=0;y<OH;y++){
    memset(row,0,OW*3*sizeof(float)); double y0=y*sy,y1=y0+sy; float tw=0;
    for(int j=(int)y0;j<y1-1e-6&&j<h;j++){ float wy=(float)(fmin(j+1,y1)-fmax(j,y0)); tw+=wy; uint16_t*p=im+(size_t)j*w*c;
      if(s==1){ for(int x=0;x<OW;x++)for(int k=0;k<3;k++)row[x*3+k]+=wy*p[x*c+(c>2?k:0)]; }
      else for(int x=0;x<OW;x++){ double x0=x*sx,x1=x0+sx; float a[3]={0,0,0},t=0; for(int i=(int)x0;i<x1-1e-6&&i<w;i++){ float wx=(float)(fmin(i+1,x1)-fmax(i,x0)); t+=wx; for(int k=0;k<3;k++)a[k]+=wx*p[i*c+(c>2?k:0)]; } for(int k=0;k<3;k++)row[x*3+k]+=wy*a[k]/t; } }
    uint16_t*o=out+(size_t)y*OW*3; float n=1.f/(65535.f*tw);
    for(int x=0;x<OW;x++){ float r=row[x*3]*n,g=row[x*3+1]*n,bb=row[x*3+2]*n;
      o[x*3]=half(M[0]*r+M[1]*g+M[2]*bb); o[x*3+1]=half(M[3]*r+M[4]*g+M[5]*bb); o[x*3+2]=half(M[6]*r+M[7]*g+M[8]*bb); } }
  free(row);free(im); return 0; }
EMSCRIPTEN_KEEPALIVE uint16_t* lr_data(){ return out; }
EMSCRIPTEN_KEEPALIVE int lr_w(){ return OW; }
EMSCRIPTEN_KEEPALIVE int lr_h(){ return OH; }
}
