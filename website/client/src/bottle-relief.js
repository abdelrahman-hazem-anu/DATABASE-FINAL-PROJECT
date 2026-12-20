import { bell } from './bottle-mesh.js';

function eros({lathe,shell,box}, flame) {
  const c = 187, d = flame ? 52 : 50;
  const crown = flame ? [[16,9],[18,16],[23,29],[32,43]] : [[16,6],[20,18],[26,27],[35,41]];
  lathe(c,crown,'gold',{deform(p,a,u,v,y) {
    p[2] *= 1+.06*Math.sin(7*a+y*.16)+.04*Math.cos(11*a);
  }});
  lathe(c,flame ? [[32,49],[34,51],[130,51],[133,49],[133,40],[142,40]] :
    [[34,48],[36,51],[43,51],[45,52],[129,52],[135,48],[135,38],[144,38]]);
  lathe(c,[[flame?140:143,45,35],[flame?145:148,110,43],[flame?149:152,164,d-3],
    [155,168,d],[477,168,d],[481,166,d-2],[484,161,d-6]],'key',{corner:6,cuts:32});
  // Raised surrounds, and a relief medallion whose face samples the portrait.
  for(const z of [d,-d]) {
    for(const s of [-1,1]) box(c+s*103,216,419,2,1.6,1,.8,'key',{cuts:12},z);
    for(const y of [215,418]) box(c,y-2,y+2,105,1.6,1,.8,'key',{cuts:12},z);
  }
  const width = flame ? 88 : 85;
  shell([[224,c,32,1,d],[235,c,70,4,d],[255,c,width,7,d],[285,c,71,11,d],
    [313,c,59,13,d],[340,c,51,8,d],[355,c,32,4,d],[359,c,12,1,d]],'key',
    {cuts:48,deform(p,a,u,v,y){p[2]+=v*(2*Math.cos(18*a)+5*bell((y-294)/23)*bell(u/.2));}});
}

function versace({lathe,shell,loop,tube}, clear) {
  const c=187, d=clear?54:51;
  lathe(c,[[16,37],[17,51],[20,59],[24,60],[74,60],[78,57],[79,44],[84,43],[87,42],[90,45]]);
  lathe(c,[[89,45],[93,46],[137,46],[141,43]],clear?'platinum':'gilt');
  // The four large planes break towards the small central rectangle.
  lathe(c,[[138,51,39],[140,119,d-3],[144,125,d],[478,125,d],[483,121,d-3],[484,111,d-8]],
    'panel',{corner:6,band:clear?[.15,.94]:[.42,.97]});
  const rows = clear ? [[147,116],[244,54],[378,54],[475,118]] : [[150,119],[237,50],[388,50],[474,119]];
  for(const side of [1,-1]) {
    const [top,a,b,foot]=rows;
    const h=clear?10:14;
    const ring = [[top,1],[a,h],[b,h],[foot,1]];
    // Duplicate a rectangular frustum at the rear, without the badge.
    shell(ring.map(([r,z])=>[r[0],c,r[1],z,side*d]),'panel',{corner:1,cuts:8,hard:true});
  }
  if(clear) tube([[186,144,1.7,56],[194,273,1.6,62],[202,371,1.5,55],[212,420,.8,54]],'silver',18,8);
  const y=clear?308:313, metal=clear?'silver':'gold';
  loop(c,y,d+14,37,37,2.4,metal);
  shell([[-36,7],[-31,20],[-19,31],[0,36],[19,31],[31,20],[36,7]].map(([dy,w])=>
    [y+dy,c,w,4,d+15]),metal,{exponent:3});
}

function pump({lathe,loop,box},kind) {
  const gold=kind==='elixir'||kind==='beau', c=gold?188:186;
  const metal=gold?'gilt':'silver';
  lathe(c,[[16,17],[18,21],[49,21],[51,20],[52,19],[64,19]],metal);
  box(c,19,27,4,2,1,1,metal,{},21);
  lathe(c,[[62,20],[65,26],[68,28],[72,26],[75,29],[79,27],[83,29],[88,27],
    [91,28],[96,28],[98,31],[kind==='beau'?103:110,31]],metal);
  if(kind==='elixir') loop(c,98,35,41,41,4.4,'pale');
  else loop(c,kind==='beau'?72:78,30,kind==='male'?18:16,16,2.1,metal);
}

function torso(tools,kind) {
  const { lathe,plate } = tools;
  pump(tools,kind);
  const beau=kind==='beau', elixir=kind==='elixir';
  let rows;
  if (beau) rows=[[102,33,32],[111,40,36],[126,58,42],[140,107,54],[145,109,58],
    [173,108,59],[205,100,57],[231,91,53],[273,81,50],[313,73,46],[349,70,45],
    [372,76,47],[393,82,51],[418,84,54],[451,84,54],[475,83,52],[483,73,47]];
  else {
    const mint=kind==='male';
    rows=[[108,32,31],[114,35,33],[124,38,36],[133,47,39],[141,70,45],
      [151,97,52],[156,102,54],[164,103,54],[178,101,53],[198,96,51],[225,91,50],
      [246,88,49],[272,83,48],[301,75,45],[325,67,42],[339,68,42],[363,73,45],
      [390,79,49],[419,84,52],[447,85,53],[466,83,51],[476,81,50],[481,76,46],[484,56,39]];
    if(mint) rows=rows.map(([y,w,d])=>[y,w-(y>300?1:0),d+(y<200?2:0)]);
    if(elixir) {
      for (let y=154; y<329; y+=24.7) {
        for (const delta of [0,10,13]) {
          const h=y+delta;
          if(h>329) continue;
          const w=103-.198*(h-158);
          rows.push([h,w+(delta===10?1.4:0),54-.07*(h-158)+(delta===10?1.3:0)]);
        }
      }
      rows.sort((a,b)=>a[0]-b[0]);
    }
  }
  lathe(beau?187:186,rows,beau?'panel':elixir?'turn':'satin',{
    cuts:elixir?64:80,exponent:beau?3.35:2.12,band:kind==='male'?[.6,.92]:[.22,.87],
    deform(p,a,u,v,y) {
      const chest=bell((y-195)/34)*bell((Math.abs(u)-.4)/.37);
      const hips=bell((y-430)/44)*bell((Math.abs(u)-.43)/.36);
      p[2]+=v**3*(6*hips+(v>0?7:2.5)*chest);
      if(beau) p[2]+=v*(4*bell((y-212)/9)-4*bell(u/.07));
    }
  });
  if(beau) plate([[183,395],[177,366],[185,370],[192,397],[202,384],[214,380],[222,392],
    [205,404],[223,410],[230,427],[203,424],[197,451],[184,466],[170,450],[169,423],
    [143,425],[150,407],[174,404],[154,388],[165,383]],53,5,'gold',1.2);
}

export const relief = {
  eros: t=>eros(t,false),
  'eros-flame': t=>eros(t,true),
  'dylan-blue': t=>versace(t,false),
  'versace-pour-homme': t=>versace(t,true),
  'ultra-male': t=>torso(t,'ultra'),
  'le-male': t=>torso(t,'male'),
  'le-male-elixir': t=>torso(t,'elixir'),
  'le-beau': t=>torso(t,'beau'),
  'turathi-blue'({lathe}) {
    lathe(187,[[15,32,31],[23,49,46],[43,67,61],[54,58,54],[78,47,44],[120,39,37]],
      'panel',{cuts:14,hard:true,band:[.17,.83]});
    lathe(187,[[121,39],[132,41],[147,47],[162,56],[172,52]],'turn');
    lathe(187,[[162,56,39],[168,80,45],[187,154,66],[192,155,68],[235,148,68],
      [318,127,64],[421,99,56],[476,82,51],[483,76,45]],'panel',
      {corner:39,cuts:16,hard:true,band:[.35,.95],deform(p,a,u,v){p[2]+=v*6*bell((Math.abs(u)-.64)/.17);}});
  },
  'j-adore'({lathe}) {
    lathe(187,[[15,8],[18,21],[23,30],[32,37],[43,41],[53,40],[63,36],[67,33]],'crystal');
    const neck=[];
    for(let y=66;y<251;y+=4) {
      const r=15+(y<107?19*((107-y)/41)**2:32*((y-107)/144)**1.65);
      neck.push([y,r+.7],[y+1.8,r-.4]);
    }
    lathe(187,neck,'turn',{cuts:40});
    lathe(187,[[249,47],[254,50],[263,54],[285,63],[312,71],[345,79],[370,83],
      [390,84],[410,82],[430,78],[449,71],[461,63],[476,51],[483,43],[484,32]],'turn',{cuts:68});
  }
};
