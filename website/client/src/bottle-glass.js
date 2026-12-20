// Chanel's two rectangular flacons have different stoppers, arch heights,
// inserts and label dimensions, but the same stepped, clipped outline.
function chanel({lathe,box}, coco) {
  const c=coco?185:191, width=coco?88:85;
  lathe(c,[[37,18],[41,22],[49,24],[80,24],[89,23]],'sprayer');
  lathe(c,[[16,width-14,27],[26,width,37],[31,width,39],[60,width,39],
    [69,width-6,37],[84,width-16,28],[87,width-21,26]],'clearCap',{corner:14,cuts:8,hard:true});
  lathe(c,[[86,46],[90,50],[98,54],[105,53],[112,49],[116,43]]);
  lathe(c,[[114,43],[120,44],[136,44],[142,43],[145,48,36],[149,71,39]],'gilt');
  const w=coco?136:133, d=coco?46:48, shoulder=coco?147:144, end=coco?481:473;
  lathe(187,[[shoulder,w-17,d-13],[shoulder+4,w-10,d-7],[shoulder+14,w-1,d-1],
    [shoulder+20,w,d],[end-39,w,d],[end-11,w,d],[end-3,w-7,d-6],[end,w-11,d-11]],
    'glass',{corner:11,cuts:8,hard:true,band:coco?[.35,.975]:[.38,.962],
      deform(p,a,u,v,y) { if(y===end-39) p[1]-=(coco?10:8)*(1-u*u); }});
  box(coco?188:189,coco?204:208,coco?346:330,coco?64:61,1,1,.5,coco?'gold':'silver',{},d+.6);
}

function privateBlend({lathe,box}, type) {
  const cherry=type==='cherry', oud=type==='oud';
  const c=cherry?187:oud?186:188, w=cherry?99:oud?100:99, d=cherry?83:oud?89:87;
  const paint=cherry?'glass':'panel';
  // Square overhanging table, hollow-looking neck, sloping shoulders
  // and a wide polished foot with an inset liquid chamber.
  box(c,16,52,w,d,5,3,paint,{band:[.32,.89]});
  lathe(c,[[51,w-3,d-3],[57,w-12,d-11],[65,73,d-20],[76,66,d-26],
    [89,63,d-28],[138,63,d-28],[142,60,d-31]],paint,{corner:8,band:[.18,.93]});
  lathe(c,[[141,59,d-31],[146,63,d-28],[152,64,d-26],[161,65,d-24],[171,72,d-19],
    [180,82,d-11],[185,96,d-4],[189,w,d],[425,w,d],[474,w,d],[481,w-2,d-2],[484,w-7,d-6]],
    paint,{corner:cherry?10:6,band:cherry?[.16,.945]:oud?[.28,.935]:[.34,.95]});
  box(c,cherry?209:217,cherry?365:378,cherry?77:79,1.25,1,.6,cherry?'rose':oud?'black':'gold',{},d+.8);
}

export const glass = {
  y({lathe,box}) {
    lathe(186,[[15,49],[18,54],[121,54],[125,52]],'knurl',{cuts:80});
    lathe(186,[[124,4],[135,4],[136,53,33],[139,77,37]],'silver');
    lathe(187,[[137,82,39],[140,96,46],[145,99,50],[159,100,51],[396,99,51],
      [430,99,51],[470,100,51],[480,99,50],[484,95,46]],'glass',{corner:9,band:[.22,.95]});
    box(215,209,256,70,2,1,1,'inlay',{},52);
    box(285,209,256,2,49,1,1,'silver');
  },
  si({shell,lathe}) {
    shell([[16,175,7,9],[19,179,18,22],[25,182,29,31],[38,187,42,43],
      [55,188,51,49],[76,188,57,54],[101,188,61,56],[132,186,60,55],
      [155,187,55,50],[177,187,46,43],[181,187,39,39]],'turn');
    lathe(187,[[178,39],[182,47],[187,48],[191,44],[195,41]],'turn');
    lathe(187,[[193,41,36],[197,68,50],[202,92,61],[208,93,64],[218,93,65],
      [386,93,65],[421,93,65],[474,93,65],[480,92,63],[484,89,57]],
      'glass',{exponent:3.5,band:[.20,.96]});
  },
  'stronger-with-you'({lathe}) {
    lathe(189,[[16,8],[19,20],[25,31],[36,43],[49,51],[62,56],[78,58],
      [94,54],[107,48]],'turn');
    const knots=[];
    for (const y of [106,125,144]) knots.push([y,49],[y+3,54],[y+9,56],[y+15,54],[y+18,48]);
    lathe(189,knots,'turn',{deform(p,a,u,v,y) {p[1]+=4*Math.sin(a+.04*y);}});
    lathe(187,[[159,45,40],[166,55,47],[175,91,62],[184,116,69],[195,132,74],
      [211,141,78],[233,143,79],[358,142,79],[421,143,79],[445,142,78],
      [462,136,73],[474,126,68],[481,115,59],[484,104,51]],'glass',
      {corner:48,cuts:48,band:[.19,.975]});
  },
  'coco-mademoiselle': t=>chanel(t,true),
  'chanel-n-5': t=>chanel(t,false),
  'chance-eau-tendre'({lathe,box}) {
    lathe(187,[[47,19],[50,23],[90,23],[94,26],[98,28],[126,28],[130,31]],'sprayer');
    box(187,28,129,49,34,5,4,'clearCap');
    lathe(187,[[127,34],[145,34],[148,43,25]],'turn');
    const rows=[];
    for (let i=-16;i<=16;i++) {
      const a=i*Math.PI/36, r=Math.cos(a);
      rows.push([309+166*Math.sin(a),172*r,54*r**.72]);
    }
    // Integrate the rim into the wall so the two surfaces can't intersect.
    lathe(187,rows,'rim',{cuts:84,exponent:2.65,band:[.12,.93]});
    lathe(187,[[467,50,16],[471,45,13],[474,38,10]],'crystal');
  },
  'lost-cherry': t=>privateBlend(t,'cherry'),
  'oud-wood': t=>privateBlend(t,'oud'),
  'tobacco-vanille': t=>privateBlend(t,'tobacco'),
  'noir-extreme'({box,lathe}) {
    box(188,15,140,130,51,4,2,'reed');
    lathe(187,[[139,119,46],[143,128,50],[152,132,53],[162,132,54],[441,132,54],
      [475,132,54],[481,129,51],[484,123,47]],'panel',{corner:12,band:[.32,.96]});
  },
  'dior-homme-intense'({box,lathe}) {
    box(188,16,167,118,62,5,3,'panel',{band:[.46,.96]});
    box(188,147,165,105,55,4,2,'silver');
    lathe(187,[[165,109,58],[169,118,65],[174,121,68],[182,121,68],[438,120,68],
      [468,121,68],[480,119,66],[484,114,61]],'glass',{corner:9,band:[.31,.95]});
  },
  fahrenheit({lathe}) {
    lathe(188,[[16,16],[18,30],[21,36],[67,36],[70,35],[72,33],[74,35],[77,36],[129,36]]);
    lathe(187,[[128,35,33],[134,45,38],[144,55,42],[158,63,47],[177,70,52],
      [204,76,56],[235,81,58],[278,84,61],[346,87,63],[424,88,64],[468,87,64],
      [475,85,62],[480,71,55],[483,46,38]],'turn',{cuts:64});
  },
  sauvage({lathe}) {
    const bands=[[16,18],[18,44]];
    for (const y of [21,51,81,111]) bands.push([y,57],[y+3,58],[y+22,58],[y+25,56],[y+27,54],[y+29,54]);
    lathe(186,bands,'turn');
    lathe(187,[[140,55],[143,77],[147,93],[151,99],[157,100],[409,100],[431,100],
      [466,100],[473,98],[478,94],[481,84],[484,60]],'turn',{cuts:64});
  }
};
