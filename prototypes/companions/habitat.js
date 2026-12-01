/* The preview and the three habitat portraits share the same original pixel drawings. */
(() => {
  const ink = '#493a39';
  function box(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function shape(c, color, points) {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath();
    c.fill();
  }
  function tiles(c, x, y, rows, palette) {
    rows.forEach((row, iy) => [...row].forEach((key, ix) => {
      if (palette[key]) box(c, palette[key], x + ix, y + iy, 1, 1);
    }));
  }
  const dog = [
    '      aaaaaaa         ','    aaddffffdaa       ','   acddcffffdcca      ','  accddccfffddcca     ',' acccddccfffddccca    ',' accccdcfffffdccca    ',
    ' accccffcfffffccca    ','  accfffefffeffcca    ','   aaafffffffffaa     ','     affffnnfffa      ','      aaffnffaa       ',
    '      assssssa        ','     acsssdccca       ','    acccsffcccca      ','    acccfffcccca      ','    acccfffcddca      ',
    '    acddffffddca      ','     afffaafffa       ','     aaaaa aaaa       '
  ];
  const bird = [
    '         oo           ','        oyyo  oo      ','       oyyyyooyo      ','      oggggggyo       ','     oggggggggo       ','    ogglgggglggo      ',
    '    oggeggggegoo      ','    oggggbbgggboo     ','    oggggbbgggoo      ','     oggggggggo       ','    olgggyyygglo      ',
    '   olllgyyyyygllo     ','   olllgwwwwwgllo     ','   olllgwwwwwgllo     ','    ollggwwwgglo      ','     oggggggggo       ',
    '      oooooooo        ','       bb  bb         ','      bbb  bbb        '
  ];
  const cat = [
    '   aa         aa      ','   aca       aca      ','   accaaaaaaacca      ','   acpccccccccpca     ','   acccttcttcccca     ',
    '   acccccccccccca     ','   acceccccceccca     ',
    '   acccccccccccca     ','   appfffnffffppa     ','    afffffffffa       ','     aafffffaa        ',
    '      acssssca        ','     accsscccca       ','    acccffccccca      ','    accfffccctca      ','    acffffccttca      ',
    '    acffffccccca      ','     affffaafffa      ','     aaaaa aaaaa      '
  ];
  const sleepingCat = [
    '     a       aa          ',
    '    aca     acca         ',
    '    accaaaaaccca  aaaa   ',
    '   accctttcttcccaaaccca  ',
    '   accccccccccccccctccca ',
    '   acaaacccaaacccctccccca',
    '   appfffnffffccctcccccaa',
    '    affffffffaaacccccaa  ',
    '     aaffaaaffccccaaa    ',
    '       aaaaaaaaaaa       '
  ];
  const palettes = {
    dog:{a:ink,c:'#d48748',d:'#dfa566',f:'#ffebc1',e:'#312d31',n:'#503539',s:'#407a6e'},
    bird:{o:'#384e49',g:'#6cae74',l:'#41917d',y:'#f0c965',w:'#fbebbc',e:'#283d3d',b:'#c27a44'},
    cat:{a:ink,c:'#e6ae72',t:'#ba764d',p:'#dc9780',f:'#ffe6b9',n:'#975c56',e:'#493239',s:'#87668d'}
  };
  function animal(c, pet, x, y, scale, t, active = false, sleeping = false) {
    const wave = Math.sin(t * (active ? 8 : 3));
    const bob = active ? Math.round(Math.abs(wave)*2) : (Math.sin(t*2)>0.8 ? 1 : 0);
    c.save(); c.translate(Math.round(x),Math.round(y)); c.scale(scale,scale);
    const palette = palettes[pet];
    if(sleeping) {
      tiles(c,-2,17-bob,sleepingCat,palette);
      c.restore();return;
    }
    if (pet !== 'bird') {
      const tail = pet === 'dog' ? '#cf8a4f' : '#e2a467';
      const end = Math.round(wave * 2);
      box(c,ink,16,22,6,4); box(c,ink,20,18,4,6); box(c,ink,20+end,16,4,4);
      box(c,tail,17,23,5,2); box(c,tail,21,19,2,5); box(c,palette.f,21+end,16,2,3);
    }
    tiles(c,0,8-bob,pet==='dog'?dog:pet==='bird'?bird:cat,palette);
    const blink = (t%4.6)>4.26;
    if (blink && pet==='dog') {
      box(c,palette.f,8,15-bob,1,1); box(c,palette.f,12,15-bob,1,1);
      box(c,ink,7,16-bob,2,1); box(c,ink,12,16-bob,2,1);
    }
    if (pet==='bird' && active) {
      box(c,'#347d68',3,17-bob,3,3); box(c,'#91ca8a',1,16-bob,3,2);
    }
    c.restore();
  }
  function fir(c,x,y,size,shade,light) {
    const n=size;
    box(c,'#766444',x-2,y-1,4,11);
    shape(c,shade,[[x,y-n],[x+n*.38,y-n*.55],[x+n*.23,y-n*.55],[x+n*.5,y-n*.15],[x+n*.28,y-n*.15],[x+n*.57,y+3],[x-n*.54,y+3],[x-n*.26,y-n*.15],[x-n*.45,y-n*.15],[x-n*.19,y-n*.55],[x-n*.33,y-n*.55]]);
    box(c,light,x-3,y-n*.44,4,2);
  }
  function cloud(c,x,y,w) {
    box(c,'#fcf1ce',x,y,w,4); box(c,'#fcf1ce',x+6,y-4,w-12,5);
  }
  function garden(c) {
    box(c,'#b5d8c5',0,0,320,192);
    box(c,'#f4df9b',227,17,24,24); box(c,'#f4df9b',230,14,18,30);
    cloud(c,30,41,44);cloud(c,124,24,27);cloud(c,256,52,37);
    shape(c,'#91b5a3',[[0,91],[40,61],[61,74],[103,40],[163,88],[210,57],[244,75],[280,48],[320,82],[320,145],[0,145]]);
    shape(c,'#749c84',[[0,111],[56,85],[91,96],[151,75],[212,103],[275,76],[320,90],[320,149],[0,149]]);
    box(c,'#a4bd85',0,118,320,74);
    shape(c,'#e4c88b',[[97,192],[124,163],[198,146],[220,128],[220,118],[228,118],[234,130],[224,148],[175,165],[162,192]]);
    [[15,99,39],[47,111,30],[91,115,23],[280,111,36],[305,99,42],[268,117,20]].forEach(([x,y,n])=>fir(c,x,y,n,'#527966','#72937a'));
    fir(c,10,139,76,'#41664e','#82a47a'); fir(c,308,142,64,'#476a52','#91a873');
    for(let i=0;i<52;i++) {
      const x=(i*71)%320, y=133+(i*31)%58;
      if (x>92&&x<215) continue;
      box(c,'#829b69',x,y,3,1); if(i%3===0){box(c,'#f7dc91',x,y-2,2,2);box(c,'#f8eee1',x+2,y-1,2,1);}
    }
    box(c,'#805f49',71,116,3,22);box(c,'#a67c54',65,115,17,6);box(c,'#e3c38a',67,117,8,1);
  }
  function aviary(c) {
    box(c,'#efd29c',0,0,320,192);
    box(c,'#a8c7ae',21,18,277,107); box(c,'#d5dfbc',25,22,269,99);
    box(c,'#ffe09e',219,29,25,25); cloud(c,55,46,49);
    shape(c,'#b0c6a0',[[25,93],[65,66],[116,91],[166,51],[201,76],[258,54],[294,80],[294,120],[25,120]]);
    for(const x of [27,93,159,225,290]) box(c,'#b89e72',x,20,4,103);
    box(c,'#b89e72',23,68,272,4); box(c,'#ae8056',17,121,284,5);
    for(let i=0;i<15;i++) {
      const x=(i*29)%320,y=6+(i*11)%22;
      box(c,'#688962',x,y,3,20); box(c,'#759469',x-5,y+8,8,5);box(c,'#91a676',x+2,y+2,7,5);
    }
    box(c,'#d6a974',0,153,320,39);
    for(let y=157;y<192;y+=10) box(c,'#bd915f',0,y,320,1);
    for(const x of [25,42,249,274,291]){
      const y=119+x%15;
      box(c,'#a46242',x-5,y+7,17,19);box(c,'#ba754c',x-7,y+6,21,5);
      box(c,'#5e805b',x+2,y-12,3,19);box(c,'#7d9b67',x-5,y-11,9,7);
      box(c,'#e8a25b',x-1,y-18,7,7);
    }
    box(c,'#916344',70,142,173,6);box(c,'#e5ba80',69,141,177,3);
    box(c,'#a17951',81,146,4,14);box(c,'#a17951',233,146,4,14);
  }
  function night(c) {
    box(c,'#655e74',0,0,320,192);
    box(c,'#423e56',20,14,280,121);box(c,'#424d6e',25,18,270,112);
    box(c,'#566589',25,69,270,61);box(c,'#f2d99e',230,30,18,18);box(c,'#424d6e',237,27,15,16);
    for(let i=0;i<23;i++){const x=31+(i*41)%252,y=23+(i*17)%50;box(c,'#cccba9',x,y,i%4===0?3:1,1);}
    for(let i=0;i<17;i++){
      const x=25+i*16, h=16+(i*19)%34;
      box(c,'#3c4864',x,129-h,14,h);
      if(i%3!==0)box(c,'#e7c78e',x+4,134-h,3,3);
    }
    for(const x of [29,111,205,289])box(c,'#81737b',x,19,4,112);
    box(c,'#958181',18,132,284,7);box(c,'#b28c7d',0,151,320,41);box(c,'#8d6e71',0,169,320,4);
    for(let i=0;i<7;i++){box(c,i%2?'#747f92':'#bb8877',26+i*6,132-(10+i%3*4),5,17+i%3*4);}
    box(c,'#5c6171',248,135,18,16);box(c,'#8f9b92',253,124,4,11);box(c,'#97a293',247,120,8,6);box(c,'#a9ac93',257,117,7,7);
    box(c,'#796580',100,156,115,10);box(c,'#b497a5',106,153,103,9);
  }
  const canvas=document.querySelector('#landscape'), c=canvas.getContext('2d');
  const back=document.createElement('canvas');back.width=320;back.height=192;
  const scenes={dog:garden,bird:aviary,cat:night};
  let current='dog', mood='idle', affectionUntil=0, moveStart=0, frame=0, last=-100;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function paint(ms) {
    const t=reduced.matches?0:ms/1000, elapsed=Math.max(0,(ms-moveStart)/1000);
    const active=ms<affectionUntil || (mood==='active' && elapsed<1.25);
    const walk=!reduced.matches && mood==='active' && elapsed<1.25 ? Math.sin(Math.PI*elapsed/1.25)*24 : 0;
    c.drawImage(back,0,0);
    const x=127+Math.round(walk), y=current==='bird'?64:81;
    if(current!=='bird')box(c,current==='cat'?'#8f7887':'#89986a',x+8,158,46,3);
    animal(c,current,x,y,3,t,active,current==='cat' && mood==='idle' && !active);
    if(ms<affectionUntil)tiles(c,x+45,75-Math.round(Math.sin(t*4)*2),[' rr rr ','rrrrrrr','rrrrrrr',' rrrrr ','  rrr  ','   r   '],{r:'#c46164'});
    if(current==='cat'&&mood==='idle'){c.fillStyle='#f1e2c3';c.font='bold 9px monospace';c.fillText('z',187,97+Math.round(Math.sin(t)*2));}
    if(current==='bird'&&mood==='active')box(c,'#9c603b',x+51,114,3,3);
    if(current==='dog'&&mood==='active'){box(c,'#947454',x+33,135,14,8);box(c,'#fff2c4',x+33,134,14,7);box(c,'#be9866',x+36,137,7,1);}
  }
  function animate(ms) {
    if(ms-last>46){paint(ms);last=ms;}
    frame=requestAnimationFrame(animate);
  }
  function schedule() {
    cancelAnimationFrame(frame);paint(performance.now());
    if(!document.hidden && !reduced.matches) frame=requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  document.querySelectorAll('[data-avatar]').forEach(el=>animal(el.getContext('2d'),el.dataset.avatar,6,0,1.15,0));
  window.habitat={
    show(pet,state) {current=pet;mood=state;moveStart=performance.now();affectionUntil=0;scenes[pet](back.getContext('2d'));schedule();},
    react(state) {mood=state;moveStart=performance.now();paint(moveStart);},
    pat() {affectionUntil=performance.now()+1300;paint(performance.now());setTimeout(()=>paint(performance.now()),1350);}
  };
})();
