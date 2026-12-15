export const config = {
  background:'studio-background.png',
  // 卷轴相对视口的宽度、面板间距与下方留白。框内使用原始像素坐标。
  desk:{width:.735,gap:.032,bottom:.046},
  closed:{file:'scroll-closed.png',split:442,top:68,visibleHeight:1659},
  frame:{file:'scroll-frame.png',x:0,y:0,w:2492,opacity:1,z:2},
  line:{file:'scroll-lineart.png',x:160,y:100,w:2172,opacity:1,z:1},
  // 印章位置相对各自的网格单元。未收集效果只作用于显示层。
  seals:[
    {label:'桥庙记忆',file:'stamp-temple.png',x:0,y:0,w:64,opacity:1,z:1},
    {label:'水乡记忆',file:'stamp-water.png',x:0,y:0,w:64,opacity:1,z:2},
    {label:'市井记忆',file:'stamp-market.png',x:0,y:0,w:64,opacity:1,z:3}
  ],
  locked:{grayscale:1,saturation:.15,opacity:.77},
  ink:{file:'ink-mask.jpg',columns:10,rows:9,frames:89,originX:.44,originY:.49},
  audio:{panel:null,wind:null,typing:{file:'typing.mp3',volume:.15,rate:1,ramp:.005},drop:null,spread:null,confirm:null,unroll:null},
  timing:{hint:450,unroll:2500,observe:2000,character:46,
    guide:{character:61,heading:400,lead:400,comma:150,sentence:300,section:600,fade:480},
    panel:350, inkFade:550, drop:430, bloom:2800}
}
