// The flacon is cut on a tilted axis. Work in the diamond's own coordinates
// until the last step. Front UV landmarks come from the 375 × 500 photo.
const TABLE=0, CROWN=1, BAND=2, GLASS=3, BASE=4, SOLE=5;
export function ladyMillion({facet}) {
  const axis = [-.23,-.69,Math.sqrt(1-.23**2-.69**2)];
  const east = [1,.06,-(axis[0]+.06*axis[1])/axis[2]];
  const len = Math.hypot(...east);
  const [x,y,z] = east.map(n=>n/len);
  const south = [axis[1]*z-axis[2]*y, axis[2]*x-axis[0]*z, axis[0]*y-axis[1]*x];
  function cut(u,v,h,photo) {
    const X = 185+x*u+south[0]*v+axis[0]*h;
    const Y = 228+y*u+south[1]*v+axis[1]*h;
    const Z = .8*(24.5+z*u+south[2]*v+axis[2]*h);
    return [X,Y,Z,...(photo || [X,Y]),u,v,h];
  }
  function ring(section,h,marks) {
    const points = [];
    for(let q=0;q<4;q++) {
      for(let [u,v] of section) {
        for(let i=0;i<q;i++) [u,v]=[-v,u];
        points.push(cut(u,v,h,marks?.[points.length]));
      }
    }
    return points;
  }
  // The long sides of the octagon are split at the tips of the four fans.
  const girdle = (r,h,marks) => ring([[0,-r],[.66*r,-.90*r],[.90*r,-.66*r]],h,marks);
  const table = ring([[-67,-89],[67,-89]],95,[
    [130,94],[243,99],[267,117],[230,223],[205,236],[72,226],[60,208],[103,110]
  ]);
  const rim = girdle(166,0,[
    [229,102],[322,121],[352,153],[342,232],[298,318],[248,345],
    [137,351],[40,331],[16,297],[36,210],[99,112],[125,98]
  ]);
  const band = girdle(166,-20,[
    [234,115],[327,133],[359,170],[352,248],[306,332],[254,363],
    [143,368],[46,346],[20,311],[41,223],[102,130],[130,111]
  ]);
  const lip = girdle(165,-27,[
    [238,123],[329,140],[357,175],[351,253],[307,336],[254,367],
    [144,372],[46,351],[21,315],[43,226],[104,133],[134,115]
  ]);
  const shoulder = girdle(161,-91,[
    [248,167],[335,190],[354,216],[337,288],[309,364],[263,395],
    [163,394],[70,372],[43,346]
  ]);
  const foot = girdle(149,-113,[
    [252,200],[333,218],[350,246],[330,313],[309,375],[262,404],
    [170,396],[90,388],[67,365]
  ]);
  const pane = girdle(122,-115);

  // Clip the pavilion against the shelf, then close the contact polygon.
  // Keep the UVs on the same interpolated cuts as their physical vertices.
  const floor = 402, sole = [];
  function glass(points,kind,tone) {
    const clipped=[];
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      if (a[1]<=floor) clipped.push(a);
      if ((a[1]>floor)!==(b[1]>floor)) {
        const t=(floor-a[1])/(b[1]-a[1]);
        const p=a.map((n,k)=>n+(b[k]-n)*t);
        p[1]=floor;
        // Register the cut to the two photographed lower edges.
        p[4]=Math.min(388+.094*(p[3]-90),404-.61*(p[3]-262));
        clipped.push(p);
        if(!sole.some(c=>Math.hypot(c[0]-p[0],c[2]-p[2])<.01)) sole.push(p);
      }
    });
    if(clipped.length>=3) facet(clipped,kind,tone);
  }
  facet(table,TABLE,0);
  for(let q=0;q<4;q++) {
    const [a,b,c]=[0,1,2].map(i=>table[(q*2+i)%8]);
    const [tip,r,s,next]=[0,1,2,3].map(i=>rim[(q*3+i)%12]);
    facet([a,tip,b],CROWN,.81);
    facet([b,tip,r],CROWN,.42);
    facet([b,r,s,c],CROWN,.19);
    facet([c,s,next],CROWN,.51);
  }
  function join(a,b,kind,split=false) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      const tone=[.32,.14,.68][i%3];
      if(kind===BAND) facet([a[i],b[i],b[j],a[j]],kind,tone);
      else if(split) {
        const [p,q,r,s]=[a[i],b[i],b[j],a[j]];
        if(i%3===0) {
          glass([p,q,r],kind,tone);
          glass([p,r,s],kind,1-tone);
        } else {
          glass([p,q,s],kind,tone);
          glass([q,r,s],kind,1-tone);
        }
      } else glass([a[i],b[i],b[j],a[j]],kind,tone);
    }
  }
  join(rim,band,BAND);
  join(band,lip,GLASS);
  join(lip,shoulder,GLASS,true);
  join(shoulder,foot,GLASS);
  join(foot,pane,GLASS,true);
  glass(pane.reverse(),BASE,.5);
  const cx=sole.reduce((s,p)=>s+p[0],0)/sole.length;
  const cz=sole.reduce((s,p)=>s+p[2],0)/sole.length;
  const angle=p=>Math.atan2(p[2]-cz,p[0]-cx);
  facet(sole.sort((a,b)=>angle(b)-angle(a)),SOLE,0);
}


// The mirrored pass uses the same facets as the bottle, with the shelf's
// existing alpha ramp. Its program is isolated from the other shop models.
const varyings = `
  varying vec2 st;
  varying vec3 finish;
  varying vec4 cut;
  varying vec3 n, view;
  varying float yaw;
`;
export function shadeDiamond(shader) {
  shader.vertexShader = varyings + `
    attribute vec4 loft, coat;
    void main() {
      vec3 eye = normalize(-modelViewMatrix[3].xyz);
      vec2 bearing = vec2(dot(eye,normalize(modelViewMatrix[0].xyz)),
                          dot(eye,normalize(modelViewMatrix[2].xyz)));
      yaw = normalize(bearing).y;
      st = uv;
      cut = loft;
      finish = coat.yzw;
      n = normalize(normalMatrix * normal);
      vec3 p = position;
      // Register each physical corner to its landmark in the head-on view.
      // Keep the Z buffer, but remove lens parallax at zero yaw.
      vec2 mark = (uv*vec2(375.,500.) - vec2(187.5,96.))*.002;
      p.xy = mix(p.xy,mark,smoothstep(.80,1.,yaw));
      vec4 mv = modelViewMatrix * vec4(p,1.);
      view = -mv.xyz;
      gl_Position = projectionMatrix * mv;
      // Retain the sideways travel of each facet even for a small turn.
      vec2 projected = p.xy - vec2(p.z * bearing.x / max(.8,bearing.y),0.);
      vec4 flatClip = projectionMatrix * modelViewMatrix * vec4(projected,0.,1.);
      flatClip.z = gl_Position.z * flatClip.w/gl_Position.w;
      gl_Position = mix(gl_Position,flatClip,smoothstep(.969,1.,yaw));
    }`;
  shader.fragmentShader = varyings + `
    uniform sampler2D map;
    uniform float opacity;
    #ifdef USE_ALPHAMAP
      uniform sampler2D alphaMap;
    #else
      uniform vec3 emissive;
    #endif
    float glow(float x) { return exp(-x*x); }
    vec3 gold(float l) {
      vec3 mid = vec3(.98,.482,.067);
      vec3 shade = mix(vec3(.36,.10,.005),mid,smoothstep(-.28,.52,l));
      return mix(shade,vec3(1.,.835,.292),smoothstep(.4,1.18,l));
    }
    void main() {
      vec4 front = texture2D(map,st);
      front.a *= front.a;
      vec3 N = normalize(n);
      float fresnel = 1.-clamp(dot(N,normalize(view)),0.,1.);
      float line = 1.-smoothstep(.05,.85+.32*fwidth(cut.w),cut.w);
      int kind = int(finish.x+.5);
      float tone = finish.y;
      vec2 p = cut.xy/166.;
      float h = cut.z;
      float flag = dot(N,vec3(1.,.52,-.31))+.38*p.x+.21*p.y;
      float sweep = .36*glow(4.*(flag-.32))-.21*glow(7.*(flag+.2));
      // A wall photographed edge-on has no usable texture once it turns.
      float visibility = smoothstep(.02,.56,finish.z);
      float facing = smoothstep(mix(.986,.83,visibility),1.,yaw);
      vec4 result;
      if (kind == 0) {
        // Only this octagonal table carries the engraved lettering.
        result = vec4(front.rgb*(.96+.13*glow(3.*flag))+.045*line,1.);
      } else if(kind == 1) {
        // The softbox and black flags move with the viewer. Run the
        // reflection across each plane, from the table down to the belt.
        float along = abs(p.y)>abs(p.x) ? p.x : p.y;
        if(tone<.25) along = abs(p.x)-abs(p.y);
        float rise = h/95.;
        float panel = along + .36*rise + .44*N.x-.28*N.y;
        float reflected = sin(panel*5.3+.62*N.y);
        float light = .10+.66*tone+.31*reflected+.23*(rise-.5)+.14*N.x;
        light += .22*glow((panel+.31)*5.)-.29*glow((panel-.8)*8.);
        float spec = glow((panel-.12)*7.)+.67*glow((panel+.85)*9.);
        float bright = glow((panel-.06)*23.)+.61*glow((panel+.91)*18.);
        vec3 metal = gold(light);
        metal += vec3(.46,.32,.138)*spec+vec3(.28,.23,.18)*bright;
        metal *= 1.-.53*glow((cut.w-1.10)*1.28);
        metal = mix(metal,vec3(1.,.91,.54),line*(.54+.43*sin(4.*panel)));
        // The sprayer is registered to the central triangle, never its neighbours.
        float hole = 1.-smoothstep(1.,1.23,length((st*vec2(375.,500.)-vec2(139.,230.5))/vec2(12.,17.)));
        if (cut.y>89. && tone>.8) metal = mix(metal,front.rgb,hole);
        result = vec4(metal,1.);
      } else if(kind == 2) {
        float b=-h/20.;
        float l=tone+sweep+.13+.27*(.5-b)+.29*sin(flag*14.);
        vec3 metal = gold(l);
        metal *= 1.-.77*glow((b-.94)*19.)-.58*glow((b-.025)*32.);
        metal += vec3(.8,.66,.42)*glow((b-.15)*14.);
        metal += .19*glow((flag-.24)*13.);
        result = vec4(mix(metal,vec3(1.,.86,.47),line*.42),1.);
      } else {
        // The cut walls refract an inner octagonal reservoir. Use the
        // photograph's bottom strip for caustics confined to the small cuts.
        float depth=clamp((-h-20.)/94.,0.,1.);
        vec2 a=abs(p);
        float radius=max(max(a.x,a.y)+.15*min(a.x,a.y),.64*(a.x+a.y));
        float tilt=sin(8.*N.x-4.*N.y+tone*4.);
        float path=p.x-.38*p.y+.19*N.x+.22*N.y;
        float bend=path+.12*tilt+.27*tone;
        vec2 ray=vec2(181.+72.*sin(4.*bend+tilt),
                      382.+9.*sin(17.*depth+7.*p.y+tilt*2.+N.y));
        vec3 glints=texture2D(map,vec2(ray.x/375.,1.-ray.y/500.)).rgb;
        float beam=glow((bend-.18)*19.)+.73*glow((bend+.41)*39.);
        float edge=glow((radius-.747)*110.)+.71*glow((radius-.835)*85.);
        float rim=smoothstep(.735,.89,radius)*smoothstep(.65,.95,depth);
        float clear=max(1.-smoothstep(.018,.097,depth),rim);
        float light=.53+.29*tilt+.30*sin(11.*bend)+.22*sin(19.*depth+3.*tilt);
        vec3 honey=mix(vec3(.92,.218,.003),vec3(1.,.78,.023),clamp(light,0.,1.));
        vec3 amber=mix(honey,glints,.43+.17*tilt);
        vec3 crystal=mix(vec3(.86,.94,1.),glints,.56+.23*tilt);
        float cutLight=glow((depth-.776+.04*tilt)*54.)+glow((depth-.922)*74.);
        crystal+=vec3(.6,.49,.41)*cutLight;
        vec3 color=mix(amber,crystal,clear*.89);
        float alpha=.96-(.13+.17*glow((depth-.885)*24.))*clear+.035*tilt;
        if(kind==4) {
          // Seen from underneath, the broad window has a clear step,
          // internal bevel, meniscus and the return of the gold reflector.
          vec2 q=p+N.xy*.074;
          vec2 d=abs(q);
          float r=max(max(d.x,d.y)+.15*min(d.x,d.y),.64*(d.x+d.y));
          float lens=path+.34*q.y+.12*r*r;
          float lightbox=.36+.61*glow((lens+.08)*2.6)+.18*q.y;
          lightbox-=.32*glow((lens+.32)*10.)+.2*glow((lens-.37)*12.);
          vec3 juice=mix(vec3(.89,.17,.002),vec3(1.,.64,.022),clamp(lightbox,0.,1.));
          juice+=vec3(.35,.295,.13)*glow((lens+.44)*23.);
          float sides=smoothstep(.24,.56,r);
          float beamAngle=atan(q.y,q.x+.00001);
          float reflection=sin(8.*beamAngle+3.*r);
          juice=mix(juice,glints,.26*sides);
          juice+=vec3(.22,.16,.08)*reflection*sides;
          juice+=vec3(.44,.38,.11)*glow((r-.52+.026*reflection)*55.);
          juice*=1.-.23*glow((r-.49+.025*reflection)*91.);
          float liquid=q.y+.078*q.x+.445;
          juice=mix(mix(crystal,glints,.5),juice,smoothstep(-.015,.0,liquid));
          juice+=vec3(.52,.41,.22)*glow((liquid+.011)*110.);
          juice*=1.-.27*glow((liquid-.012)*100.);
          float wall=smoothstep(.54,.57,r);
          vec3 bevel=mix(amber,crystal,.21+.39*glow((r-.628)*57.));
          color=mix(juice,bevel,wall);
          color*=1.-.52*glow((r-.56)*75.)-.27*glow((radius-.678)*160.);
          edge=glow((r-.583)*135.)+.7*glow((radius-.691)*190.);
          alpha=.92-.19*wall;
          beam*=.48;
        }
        float glint=.55*beam+.63*edge+.42*fresnel*fresnel;
        color+=vec3(1.,.92,.69)*glint;
        float seam=(.32+.32*sin(7.*bend))*line;
        color=mix(color,vec3(1.,.98,.86),seam);
        result=vec4(color,clamp(alpha+.28*glint+.16*line,.49,1.));
      }
      result = mix(result,front,facing);
      #ifdef USE_ALPHAMAP
        result.a *= texture2D(alphaMap,st).g;
      #else
        result.rgb *= min(1.,2.*emissive.r);
      #endif
      result.a *= opacity;
      if(result.a < .012) discard;
      gl_FragColor=result;
      #include <colorspace_fragment>
    }`;
}

