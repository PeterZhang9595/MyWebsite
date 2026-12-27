export const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d');
};

// Paths use the native 1122 × 1402 frame. All visible texture is sampled
// from the two source prints. Underlaps stay behind the moving contours.
const windowLeft = new Path2D(`M 0 245 L 306 245 Q 303 302 258 277
  Q 262 294 286 293 Q 266 295 249 285 Q 248 316 278 326
  Q 250 344 229 320 Q 241 341 268 341 Q 242 355 241 399
  Q 252 361 293 390 L 284 369 Q 290 405 306 412
  Q 291 409 278 392 Q 290 430 326 432 Q 316 455 299 459
  Q 317 462 330 454 L 326 480 Q 342 449 375 481 L 350 479
  Q 362 498 387 503 Q 371 517 378 535 Q 383 507 410 526 L 392 524
  Q 400 537 422 538 Q 418 552 397 543 Q 411 556 433 554
  L 424 565 L 431 568 L 418 616 L 0 810 Z`);
const windowRight = new Path2D(`M 1016 245 L1122 245 L1122 1270
  L1043 1139 L1042 1086 Q1043 1065 1014 1053
  L1031 953 Q1033 942 1018 924 Q1011 827 962 810
  L 837 760 L809 744 Q858 720 929 710 Q865 668 749 612
  L799 520 Q836 515 849 500 L832 504 Q864 489 879 502 L864 474
  L900 473 L883 466 Q932 450 952 430 L919 428 Q963 420 974 375
  L955 395 Q987 354 980 319 Q991 328 987 354 L998 319
  L987 306 Q1006 307 1019 326 Q1017 292 982 277 Q1001 277 1021 293 Z`);
const hand = new Path2D(`M 0 740 L120 734 L160 720 L165 682
  Q169 666 198 660 Q228 654 234 677 L241 697 L444 604
  Q448 571 466 569 L511 567 Q542 567 559 603 Q594 617 592 645
  L597 689 Q610 691 613 715 L621 774 L615 790 L612 798
  Q674 850 607 861 L603 881 Q711 908 697 982 L681 1023
  Q688 1105 622 1134 L627 1150 Q667 1199 605 1260 Q606 1325 548 1374
  L267 1374 Q188 1310 194 1263 L117 1252 L0 1254 Z`);
const frame = new Path2D();
frame.rect(0,0,1122,1402);
const inverse = path => {const p = new Path2D(frame); p.addPath(path); return p;};
const background = new Path2D(windowLeft);
background.addPath(windowRight);
const noHand = inverse(hand), noBackground = inverse(background);
export const PAD = 24;
export function separate(img, width, cool) {
  const s = width / 1122;
  function plate(){
    const ctx = makeCanvas(width, Math.round(s * 1402));
    ctx.scale(s,s);
    return ctx;
  }
  const back = plate(), actor = plate(), front = plate();
  const draw = (ctx,...paths) => {
    ctx.save();
    for(const path of paths) ctx.clip(path,'evenodd');
    ctx.drawImage(img,0,0,1122,1402);
    ctx.restore();
  };
  draw(back,background,noHand);
  draw(actor,noBackground,noHand);
  draw(front,hand);
  // Extend the scenery behind the occluder in the direction of its perspective.
  function under(ctx, region, dx, dy, color){
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.clip(new Path2D(region));
    ctx.drawImage(ctx.canvas,dx,dy,1122,1402);
    ctx.fillStyle = color;
    ctx.fillRect(0,0,1122,1402);
    ctx.restore();
  }
  under(back,'M122 246H520V810H122Z',32,34,cool?'#302e38':'#38271f');
  under(back,'M704 246H1090V1222H704Z',-30,30,cool?'#201f28':'#241815');
  under(actor,'M430 565L492 536L703 548L770 1363H122V1204L405 778Z',
    -16,15,cool?'#171620':'#171517');
  // Continue the dark suit behind the hand and the lower-right edge of the frame.
  back.globalCompositeOperation = 'destination-over';
  back.fillStyle = cool ? '#16151f' : '#16151a';
  back.fillRect(880,1192,210,170);
  actor.globalCompositeOperation = 'destination-over';
  actor.fillStyle = cool ? '#16151f' : '#16151a';
  actor.fillRect(122,1196,265,166);
  return [back.canvas,actor.canvas,front.canvas];
}

export function filmStock(w,h,ratio) {
  // Single film-plane texture. Fixed seed prevents temporal flicker.
  const ctx = makeCanvas(Math.ceil(w / ratio), Math.ceil(h / ratio));
  const pixels = ctx.createImageData(ctx.canvas.width,ctx.canvas.height);
  let seed = 1729;
  function random(){
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const d = pixels.data;
  for(let i=0;i<d.length;i+=4){
    const g = random()+random()+random()-1.5;
    d[i]=d[i+1]=d[i+2]=g>0?255:0;
    d[i+3]=Math.abs(g)*21;
  }
  ctx.putImageData(pixels,0,0);
  return ctx.canvas;
}
