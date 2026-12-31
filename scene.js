// 첫 화면: 궤도에서 내려다본 한국과 중국의 밤. NASA가 공개한 실제 위성사진(Black Marble)을 지구 곡면에 입히고, 그 위로 인공위성이 천천히 지나간다.
// 영상이 준비될 때까지, 그리고 그릴 수 없는 기기에서는 위성이 없는 같은 장면의 사진(assets/hero-orbit.jpg)이 보인다.
// 위성의 자리는 화면 너비에 따라 달라지므로 사진에 넣지 않는다(넣으면 영상으로 바뀔 때 위성이 건너뛴다). 움직임 줄이기를 켠 기기에는 멈춘 장면을 보여 준다
{
 const cv=document.querySelector('canvas[data-scene]'),hero=document.querySelector('.hero');
 const START=8;   // hero-orbit.jpg를 찍은 시각(초). 지구가 정확히 겹쳐 사진에서 영상으로 이어진다
 const FRAG=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 res;uniform float t,bare;uniform sampler2D D,W,S;
 const float G=.01745329;
 vec3 ll(float la,float lo){la*=G;lo*=G;return vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la));}
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 // 넓은 사진 위에 한반도와 중국의 자세한 사진을 겹친다
 vec3 night(vec2 q,float b){vec3 w=texture(W,vec2((q.x-40.)/140.,(80.-q.y)/90.),b).rgb;vec2 e=min(q-vec2(96.,18.),vec2(146.,52.)-q);return mix(w,texture(D,vec2((q.x-96.)/50.,(52.-q.y)/34.),b).rgb,smoothstep(0.,2.5,min(e.x,e.y)));}
 float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
 // 인공위성: 24장(6x4)을 부드럽게 이어 아주 천천히 돈다
 vec4 cell(vec2 q,float i){i=clamp(i,0.,23.);vec2 g=vec2(mod(i,6.),floor(i/6.));return texture(S,(g+clamp(q,vec2(.002,.004),vec2(.998,.996)))/vec2(6.,4.));}
 vec4 sat(vec2 p,vec2 c,float w,float a,float k){vec2 d=p-c;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));vec2 q=vec2(d.x/w+.5,.5-d.y/w*2.656);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0);float i=floor(k);return mix(cell(q,i),cell(q,i+1.),k-i);}
 void main(){
  float A=res.x/res.y;vec2 p=(2.*gl_FragCoord.xy-res)/res.y;float n=clamp((1.5-A)/.7,0.,1.),s=sin(t*.045);
  vec3 C=ll(mix(24.,22.,n),mix(125.,124.5,n)+1.6*s)*mix(1.165,1.19,n),T=ll(mix(38.5,38.,n),mix(125.2,124.6,n)+1.*s),F=normalize(T-C),R=normalize(cross(F,C)),U=cross(R,F),d=normalize(F*mix(1.92,1.75,n)+R*p.x+U*(p.y-mix(.16,.36,n)));
  float b=dot(C,d),h=b*b-dot(C,C)+1.,alt=sqrt(max(dot(C,C)-b*b,0.))-1.;vec3 c;float east=smoothstep(-.6,1.,p.x/A);
  if(h>0.&&b<0.){vec3 P=C+d*(-b-sqrt(h));vec2 q=vec2(atan(P.y,P.x),asin(clamp(P.z,-1.,1.)))/G;float m=clamp(dot(P,-d),0.,1.);
   vec3 x=night(q,-.35);float l=lum(x),g1=lum(night(q,3.2)),g2=lum(night(q,5.2));
   c=vec3(.010,.021,.056)+x*vec3(.34,.50,.95)*(1.-smoothstep(.20,.42,l));   // 바다는 짙은 남색, 땅은 조금 밝게
   c+=mix(vec3(.95,.56,.26),vec3(1.,.86,.66),smoothstep(.45,1.,l))*pow(smoothstep(.18,.98,l),1.25)*.98;
   c+=vec3(1.,.60,.28)*max(g1-.12,0.)*.30+vec3(1.,.52,.26)*max(g2-.10,0.)*.30;   // 도시 불빛의 은은한 번짐
   float f=pow(1.-m,3.2);c=mix(c,vec3(.10,.22,.52)*(.55+.55*east),clamp(f*.95,0.,.85));c+=vec3(.16,.34,.72)*pow(1.-m,9.)*(.55+.9*east);
  }else{
   c=mix(vec3(.004,.006,.020),vec3(.010,.018,.050),smoothstep(1.4,.2,p.y));
   vec2 g=floor(gl_FragCoord.xy/res.y*190.),f=fract(gl_FragCoord.xy/res.y*190.)-.5;float r=hash(g);if(r>.986)c+=vec3(.75,.82,1.)*(r-.986)/.014*.75*exp(-dot(f,f)*22.)*(.75+.25*sin(t*1.1+r*4000.));
   float a=max(alt,0.);c+=vec3(.20,.46,1.)*exp(-a*70.)*(.40+.85*east)+vec3(.30,.55,.80)*exp(-pow((a-.0135)/.0030,2.))*.16;
  }
  if(bare>.5){o=vec4(pow(clamp(c,0.,1.),vec3(.94)),1.);return;}   // 대체 사진을 찍을 때만 위성을 뺀다
  // 멀리 지나가는 작은 위성 둘
  float x1=mod(t*.020+A*1.05,2.*A+.6)-A-.3,x2=A+.3-mod(t*.013+A*.55,2.*A+.6);vec4 z=sat(p,vec2(x1,.84+.04*x1/A),.13,.10,6.);c=c*(1.-z.a)+z.rgb*.8;z=sat(p,vec2(x2,.70-.04*x2/A),.075,-.08,17.);c=c*(1.-z.a)+z.rgb*.65;
  // 가까이 있는 큰 위성
  float v=sin(t*.05-.4);z=sat(p,vec2(mix(-A*.50,-.10,n)+.20*v,mix(.40,.76,n)+.03*sin(t*.07)),mix(1.26,.84,n),-.10+.03*sin(t*.04),11.5+11.4*sin(t*.055-.8));c=c*(1.-z.a)+z.rgb*1.06;
  o=vec4(pow(clamp(c,0.,1.),vec3(.94)),1.);}`;
 const play=async()=>{
  const gl=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:!!window.SHOT});if(!gl)return;
  const imgs=await Promise.all((cv.clientWidth<=700?['asia-m','wide','satellite-m']:['asia','wide','satellite']).map(n=>{const i=new Image();i.src=`assets/orbit-${n}.webp`;return i.decode().then(()=>i)}));
  const pr=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FRAG]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}
  gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const at=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic');gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  imgs.forEach((m,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m);gl.generateMipmap(gl.TEXTURE_2D);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(sharp&&i<2)gl.texParameteri(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.uniform1i(gl.getUniformLocation(pr,'DWS'[i]),i)});
  let fine=1,slow=0;const u=n=>gl.getUniformLocation(pr,n),T=u('t'),Z=u('res'),size=()=>{const k=window.SHOT?1:Math.min(devicePixelRatio||1,1.75,2200/cv.clientWidth)*fine,w=Math.round(cv.clientWidth*k),h=Math.round(cv.clientHeight*k);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.uniform2f(Z,w,h)};
  const frame=s=>{gl.uniform1f(T,s);gl.drawArrays(gl.TRIANGLES,0,3)};
  let s=START,last=0,seen=true,odd=false;size();frame(s);cv.classList.add('on');addEventListener('resize',()=>{size();frame(s)});
  if(window.SHOT){window.shot=(x,b)=>{gl.uniform1f(u('bare'),b?1:0);frame(x);return cv.toDataURL('image/png')};return}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  new IntersectionObserver(e=>seen=e.at(-1).isIntersecting).observe(cv);
  // 이 장면이 보일 때만, 한 번 걸러 한 번(1초에 약 30장) 그린다. 버거운 기기에서는 화질을 낮춘다. 멈춤 단추를 누르면 함께 멈춘다
  const loop=n=>{requestAnimationFrame(loop);const go=seen&&!document.hidden&&!hero.classList.contains('still')&&cv.closest('.slide').classList.contains('on');if(!go){last=0;return}if(odd=!odd)return;if(last){s+=Math.min(.1,(n-last)/1000);slow=n-last>70?slow+1:Math.max(0,slow-1);if(slow>25&&fine>.5){fine*=.75;slow=0;size()}}last=n;frame(s)};
  requestAnimationFrame(loop);
 };
 if(cv)play().catch(e=>console.warn('영상을 그리지 못해 사진으로 보여 줍니다.',e));
}
