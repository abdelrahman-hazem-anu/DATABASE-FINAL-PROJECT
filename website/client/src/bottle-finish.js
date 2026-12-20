import { shadeDiamond } from './bottle-diamond.js';
// Texture alpha stores sqrt(coverage), as in the shop's cut-out cleaner.
// Work in linear colour after the physical material's lighting calculation.
import { finish } from './bottle-mesh.js';
const modes = Object.entries(finish).map(([key,id]) => 'const int COAT_' + key + ' = ' + id + ';').join('\n');
const varyings = 'varying vec4 vLoft, vCoat; varying vec3 vBottle;\n';
export const finishBottle = info => info.name === 'lady-million' ? shadeDiamond : shader => {
  shader.uniforms.rear = { value: info.rear };
  shader.uniforms.photoLimits = { value: info.body.userData.photoLimits };
  shader.vertexShader = varyings + 'attribute vec4 loft, coat;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec3 eye = isOrthographic ? vec3(0.,0.,1.) : normalize(-modelViewMatrix[3].xyz);
    // Measure yaw about the vertical axis. The origin is at the foot, so
    // including eye height in this angle would suppress the head-on photo.
    vec2 viewXZ = vec2(dot(normalize(modelViewMatrix[0].xyz),eye),
                       dot(normalize(modelViewMatrix[2].xyz),eye));
    vBottle = vec3(normal.x, normal.z, normalize(viewXZ).y);
    vLoft = loft;
    vCoat = coat;
  `).replace('#include <project_vertex>', `
    #include <project_vertex>
    // At zero yaw a projecting badge must line up exactly with the glass
    // behind it. Preserve depth testing while removing perspective parallax.
    vec4 flatClip = projectionMatrix * modelViewMatrix * vec4(position.xy,0.,1.);
    flatClip.z = gl_Position.z * flatClip.w / gl_Position.w;
    gl_Position = mix(gl_Position,flatClip,smoothstep(.94,.999,vBottle.z));
  `);
  shader.fragmentShader = varyings + 'uniform sampler2D rear; uniform vec2 photoLimits;\n' + modes + `
    float gauss(float x) { return exp(-x*x); }
    // Broad dark flags bracket the narrow studio lights on polished metal.
    vec3 polish(vec3 tint, float x, float y, float width) {
      float p = x + .27*y;
      float light = .16 + .45*gauss((p+.2)*3.) + .82*gauss((p-.62)*6.)
        + .78*gauss((p+.68)*10.) - .43*gauss((p+.04)*12.);
      float hot = .91*gauss((p-.21)*width) + .48*gauss((p+.82)*width);
      return tint * max(.019,light) + hot*mix(tint,vec3(1.),.66);
    }
  ` + shader.fragmentShader
    .replace('#include <map_fragment>', `
      int mode = int(vCoat.x + .5);
      float facing = vBottle.z, nz = vBottle.y;
      vec3 N = normalize(vNormal);
      float ndv = clamp(dot(N, normalize(vViewPosition)), 0., 1.);
      float u = vLoft.z, v = vLoft.w, q = min(1.,abs(v));
      float row = 500.*(1.-vMapUv.y);
      // Project only the outer few photo pixels inward. The baked photos
      // include the camera cut-out's noisy antialiasing, while the model
      // already supplies a smooth silhouette. Preserve transparent interiors.
      float widthPx = 375.*vLoft.y;
      float border = (1.-abs(u))*widthPx;
      float topPx = row-photoLimits.x, basePx = photoLimits.y-row;
      float side = (1.-smoothstep(1.,5.,border))*smoothstep(14.,38.,widthPx);
      float top = 1.-smoothstep(.4,3.,topPx);
      float base = 1.-smoothstep(1.,4.,basePx);
      float nearFront = smoothstep(.945,.986,facing);
      vec2 inset = vec2(-sign(u)*max(0.,3.6-border)*smoothstep(14.,38.,widthPx)/375.,
                        (max(0.,3.5-basePx)-max(0.,2.3-topPx))/500.);
      vec4 front = textureGrad(map,vMapUv+nearFront*inset,dFdx(vMapUv),dFdy(vMapUv));
      float lip = nearFront*max(max(side,base),top);
      if (mode == COAT_glass || mode == COAT_rim || mode == COAT_crystal) {
        float edgeLight = .14*(1.-smoothstep(0.,2.,min(border,basePx)));
        front.rgb = mix(front.rgb,vec3(.74,.82,.91),lip*edgeLight);
        front.a = max(front.a,lip*(.38+edgeLight));
      }
      if (mode == COAT_inlay) {
        // The cut-out of Y also removed the upper edge of the silver plate.
        front.rgb = mix(vec3(.86,.86,.89),front.rgb,smoothstep(.28,.68,front.a));
        front.a = 1.;
      }
      if (mode == COAT_lacquer) {
        // Keep enamel opaque on the narrow return at the arch.
        front.a = max(front.a,.95*side);
      }
      vec4 back = texture2D(rear,vMapUv);
      float edge = pow(1.-ndv,3.);
      float straight = smoothstep(.976,.998,facing);
      float face = smoothstep(.14,.61,nz) * smoothstep(-.035,.25,facing);
      float reach = sign(u+.0001)*mix(vCoat.y,vCoat.z,q*(.80+.20*q));
      if (mode == COAT_turn) reach = .962*N.x;
      if (mode == COAT_key) reach = sign(u+.0001)*mix(.63,.963,q);
      vec4 wall = texture2D(rear, vec2(vLoft.x + reach*vLoft.y, vMapUv.y));
      float slide = (abs(vBottle.x) > .5 ? v : u) - 2.45*N.x;
      vec4 paint = wall;
      if (mode == COAT_panel || mode == COAT_key || mode == COAT_lacquer || mode == COAT_glass || mode == COAT_rim) {
        float planar = smoothstep(.23,.76,abs(nz));
        if (mode == COAT_lacquer) {
          // Sample a clean strip of the enamel without mirroring the seam.
          float sx = vCoat.y > .26 ? .47 + .32*N.x : .28 + .43*N.x;
          wall = texture2D(rear,vec2(vLoft.x+sx*vLoft.y,vMapUv.y));
          wall.rgb = mix(wall.rgb*.52,wall.rgb,ndv) + .045*gauss((N.x+.48)*8.);
          planar *= smoothstep(.22,.96,abs(facing));
        }
        paint = mix(wall,back,planar);
        paint.rgb *= .71 + .26*ndv + .27*gauss(slide*2.8);
        if (mode == COAT_rim) {
          float aa = max(.01,fwidth(v)*.65);
          float rim = 1.-smoothstep(.074-aa,.074+aa,q);
          paint = mix(paint,vec4(vec3(.68,.64,.65)+.24*gauss(v*36.),1.),rim);
        }
        if (mode == COAT_glass || mode == COAT_rim) {
          // Double highlight at the bevel where the clear wall meets
          // the insert. The photograph supplies the actual liquid level.
          float bevel = abs(nz)>.65 ? abs(u) : q;
          float caustic = .21*gauss((bevel-.93)*42.) + .08*gauss((bevel-.84)*21.);
          paint.rgb += caustic*vec3(.84,.94,1.)*(.25+.75*ndv);
          paint.a = min(1.,paint.a+.63*caustic);
        }
      } else if (mode == COAT_knurl || mode == COAT_reed) {
        float arc = atan(u,v);
        if (mode == COAT_knurl) {
          float crosshatch = cos(arc*72.+row*1.6)*cos(arc*72.-row*1.6);
          float filterWidth = 1.-smoothstep(.7,3.,fwidth(row)*1.6);
          paint = texture2D(rear,vec2(vLoft.x+vLoft.y*.92*N.x,vMapUv.y));
          paint.rgb *= 1.+.44*crosshatch*filterWidth;
        } else {
          float across = abs(nz)>.5 ? 132.*u : 51.*v;
          float ridge = cos(across*1.54)*(1.-smoothstep(1.5,4.,fwidth(across)));
          paint = vec4(vec3(1.,.70,.26)*(.63+.37*ridge+.16*cos(slide*5.)),1.);
        }
      } else if (mode == COAT_satin) {
        // Seven bands tighten toward the waist. Filter the edges over a
        // pixel footprint so the narrow stripes hold up on a phone.
        bool mint = vCoat.y > .5;
        float a = atan(abs(u),v);
        float hip = gauss((min(a,3.14159-a)-.98)/.34);
        float lit = smoothstep(.16,1.02,ndv)*(1.-.42*hip);
        vec3 core = mint ? vec3(.002,.42,.42) :
          mix(vec3(.06,.13,.285),vec3(.04,.155,.345),smoothstep(345.,440.,row));
        vec3 dark = mint ? vec3(.001,.027,.037) : vec3(.004,.007,.028);
        vec3 satin = mix(dark,core,pow(lit,1.7));
        satin *= (.55+.45*smoothstep(109.,170.,row))*(1.-.65*smoothstep(445.,481.,row));
        float h = row-174.;
        float stripe = mint ? (row-157.)/25.6 : h*(.03492+.0000142*h);
        float aa = min(.2,.012+.60*fwidth(stripe));
        float band = 1.-smoothstep(.215-aa,.215+aa,abs(fract(stripe+.5)-.5));
        band *= step(-.49,stripe)*step(mint ? stripe-.9 : stripe,6.49);
        if (mint) band = max(band,smoothstep(124.,128.,row)*(1.-smoothstep(163.,166.,row)));
        paint = vec4(mix(satin, mint ? vec3(.57,.82,.88)*(.44+.56*lit) :
          vec3(.004,.005,.011)+.01*lit*lit,band),1.);
        face *= smoothstep(.2,.68,facing)*(1.-smoothstep(.61,1.,abs(u)));
      } else if (mode == COAT_ribs) {
        float a = atan(abs(u),v);
        float f = .44+.25*cos((a-.72)*2.35);
        float y = row + (3.5-9.*f*f)*gauss((row-430.)/30.);
        vec2 at = vec2(vLoft.x + f*vLoft.y,1.-y/500.);
        paint = texture2D(rear,at);
        paint.rgb *= (1.06-.68*edge)*mix(1.,.87+.19*cos(a*14.),smoothstep(260.,300.,row));
        face *= (1.-smoothstep(.62,.92,abs(u)))*smoothstep(.15,.75,facing);
      } else if (mode == COAT_turn) {
        // Move the reflection around the lathe, keeping ink at its actual UV.
        // Don't amplify small colour differences between two WebP encodes
        // on the dark side of glass. Only a distinct graphic follows the UV.
        vec3 ink = abs(front.rgb-back.rgb);
        float mask = smoothstep(.045,.16,max3(ink))*smoothstep(.08,.46,nz)*(1.-smoothstep(.79,.91,abs(u)));
        paint = mix(wall,front,mask);
        face *= smoothstep(.78,.987,facing);
        if (vCoat.y < .1) {
          // The dip tube is inside the round bottle. It stays centred
          // as the print rotates in front of it.
          float tube = 1.-smoothstep(.028,.062,abs(u));
          paint = mix(min(paint,wall),wall,tube);
          face = 0.;
        }
      } else if (mode == COAT_chrome || mode == COAT_steel || mode == COAT_onyx) {
        // Flat metal reflects vertical light panels. Use a coordinate across
        // each face, independent of row and the bevel's smoothed normals.
        float across = abs(vBottle.x) > abs(nz) ? v : u;
        float t = across + .18*N.x;
        float soft = gauss((t+.41)*2.2);
        vec3 color;
        if (mode == COAT_onyx) {
          color = vec3(.003,.0035,.006) + vec3(.022,.024,.031)*soft + .013*edge;
        } else if (mode == COAT_steel) {
          float l = .51+.27*soft+.19*gauss((t-.63)*4.)-.24*gauss((t-.88)*9.);
          color = vec3(.99,.99,1.)*l;
          // The unprinted rear inset is surrounded by the same chrome lip.
          color = mix(color,back.rgb,smoothstep(.44,.91,abs(nz)));
        } else {
          float dark = .95*gauss((t+.66)*10.)+.69*gauss((t-.60)*13.);
          float l = .73-.15*t + .15*soft-dark+.29*gauss((t-.40)*7.);
          float bevel = smoothstep(.77,.98,abs(across));
          color = vec3(.97,.98,1.)*max(.019,l)*(1.-.66*bevel);
          color += .25*gauss((abs(across)-.94)*39.);
        }
        paint = vec4(color,1.);
      } else if (mode == COAT_pale || mode == COAT_heel || mode == COAT_gilt ||
                 mode == COAT_platinum || mode == COAT_sprayer) {
        // Round fittings reflect a vertical strip. The azimuth of the
        // cross-section stays level through the shoulders and neck rings.
        float x = N.x / max(.05,length(N.xz));
        bool pale = mode == COAT_pale;
        bool white = mode == COAT_platinum || mode == COAT_sprayer;
        vec3 tint = white ? vec3(.85,.89,.94) :
          mode == COAT_heel ? vec3(1.,.70,.32) : vec3(1.,.79,.51);
        float l = .36+.62*gauss((x+.45)*2.2)+.47*gauss((x-.67)*3.6);
        float width = min(10.,1.25/max(.06,fwidth(x)));
        float line = gauss((x-.18)*width);
        float hot = gauss((x+.44)*width);
        l = pale ? .27+.65*ndv : l*(1.-.91*line);
        float broad = gauss((x-.36)*min(width,3.4));
        float gleam = pale ? .24*gauss((x+.28)*2.8) : .38*hot;
        if (pale) l *= 1.-.84*broad;
        paint = vec4(tint*l + gleam,1.);
        face *= smoothstep(.40,.96,facing);
        if (mode == COAT_sprayer) face = 0.;
      } else if (mode == COAT_clearCap) {
        // With an internal sprayer already in the depth buffer the shell
        // needs only a thin reflection on its flats and brighter bevels.
        float shine = .24*gauss((N.x-.38)*7.)+.42*edge+.24*abs(N.y);
        paint = vec4(vec3(.78,.84,.93)+shine,.30+shine);
        face *= smoothstep(.56,.96,facing);
      } else if (mode == COAT_diamond) {
        // Match both ends of the gold range to the photographed crown.
        float facet = .55+.29*N.x+.30*N.y+.65*(vCoat.w-.91);
        float light = smoothstep(-.03,1.,facet+.13*u+.10*v+.12*sin(13.*N.x-8.*N.y));
        vec3 metal = mix(vec3(.37,.132,.012),vec3(1.,.62,.16),light);
        metal = mix(metal,vec3(1.,.91,.60),smoothstep(.69,1.,light));
        metal += vec3(.20,.17,.10)*gauss((N.x+.35*N.y+.17*u)*9.);
        paint = vec4(metal,1.);
        face *= smoothstep(.08,.68,facing);
      } else if (mode == COAT_pinkCut) {
        // Project the unlettered crystal through each plane. Offsetting by
        // the plane normal breaks up the internal reflections on the cuts.
        float sx = mix(u,v,smoothstep(.28,.82,abs(vBottle.x)));
        float bend = .13*sin(N.x*11.+N.y*17.);
        vec2 cut = vec2(vLoft.x+vLoft.y*clamp(.92*sx+bend,-.97,.97),
                        vMapUv.y+.018*bend);
        vec4 glass = texture2D(rear,cut);
        float flash = gauss((N.x+.44*N.y-.1)*9.);
        paint = vec4(glass.rgb*vec3(1.08,.96,1.)+.11*vec3(1.,.67,.78)+.38*flash,
                     clamp(.48+.45*glass.a+.28*flash,.48,1.));
        face *= smoothstep(.05,.61,facing);
      } else {
        vec3 gold = vec3(1.,.60,.17);
        vec3 tint = (mode == COAT_silver || mode == COAT_inlay) ? vec3(.84,.81,.80) :
          mode == COAT_rose ? vec3(.97,.54,.37) :
          mode == COAT_black ? vec3(.017,.018,.025) : gold;
        float x = N.x + .10*u + .11*v + .04*sin(row*.025);
        paint = vec4(polish(tint,x,N.y,mode == COAT_brushed ? 6. : 19.),1.);
        if (mode == COAT_black) paint.rgb *= .34;
        if (mode == COAT_crystal || mode == COAT_amber) {
          bool honey = mode == COAT_amber;
          paint.rgb = polish(honey ? vec3(1.,.47,.045) : vec3(.66,.78,.91), x,N.y,14.);
          paint.rgb += .14*abs(N.y) + .08*edge;
          paint.a = (honey ? .68 : .38) + .44*edge + .29*abs(N.y) + .2*gauss((x-.22)*8.);
        }
        face *= smoothstep(.03,.42,facing);
      }
      if (mode != COAT_diamond) paint.rgb *= vCoat.w;
      float portrait = max(face,straight);
      vec4 photo = mix(paint,front,portrait);
      float coverage = clamp(photo.a*photo.a,.035,1.);
      // Thin transparent beads and rims still catch light from the studio.
      coverage += (1.-coverage)*.10*pow(abs(N.y),2.)*(1.-straight);
      diffuseColor.a *= coverage;
    `)
    .replace('#include <emissivemap_fragment>', '')
    .replace('#include <opaque_fragment>', `
      float shine = min(1.,max3(totalSpecular + clearcoatSpecularIndirect));
      float clearGlass = 1.-smoothstep(.13,.76,coverage);
      float glint = min(.78,edge*.71 + shine*.42)*(1.-straight);
      diffuseColor.a += opacity*clearGlass*glint*(1.-coverage);
      #include <opaque_fragment>
    `)
    .replace('#include <tonemapping_fragment>', `
      vec3 lit = photo.rgb * (1.+.46*edge*(1.-portrait))
        + vec3(.84,.92,1.)*(glint*clearGlass*.68 + shine*.058*(1.-straight));
      gl_FragColor.rgb = lit * min(1.,emissive.r*2.);
    `);
};

// The existing faint reflection uses a cheaper unlit pass. Fade the print
// off the side continuously instead of swapping textures at ninety degrees.
export const shadeReflection = info => info.name === 'lady-million' ? shadeDiamond : shader => {
  shader.uniforms.rear = { value:info.rear };
  shader.vertexShader = 'varying float vPrint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    float yaw = dot(normalize(modelViewMatrix[2].xyz),normalize(-modelViewMatrix[3].xyz));
    vPrint = smoothstep(.04,.47,yaw)*smoothstep(.07,.44,normal.z);
  `);
  shader.fragmentShader = 'uniform sampler2D rear; varying float vPrint;\n' + shader.fragmentShader
    .replace('#include <map_fragment>', `
      vec4 reflected = mix(texture2D(rear,vMapUv),texture2D(map,vMapUv),vPrint);
      diffuseColor *= vec4(reflected.rgb,reflected.a*reflected.a);
    `);
};
