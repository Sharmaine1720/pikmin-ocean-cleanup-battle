// Flood from the perimeter only. Interior whites and dark features stay opaque.
function cutout(image, dark) {
  const canvas = document.createElement("canvas");
  const w = canvas.width = 960, h = canvas.height = Math.round(w*image.height/image.width);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image,0,0,w,h);
  const pixels = ctx.getImageData(0,0,w,h), d = pixels.data;
  const queue = new Int32Array(w*h);
  let tail = 0;
  function visit(p) {
    const i = p*4;
    if (!d[i+3]) return;
    const diff = dark ? Math.max(d[i],d[i+1],d[i+2]) : 255-Math.min(d[i],d[i+1],d[i+2]);
    if (diff < (dark ? 45 : 30)) {
      d[i+3] = 0;
      queue[tail++] = p;
    }
  }
  for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
  for(let j=0;j<tail;j++){
    const p=queue[j];
    if(p%w) visit(p-1);
    if(p%w<w-1) visit(p+1);
    if(p>=w) visit(p-w);
    if(p<w*(h-1)) visit(p+w);
  }
  // Exclude isolated JPEG specks from the crop.
  const rows=new Uint16Array(h), cols=new Uint16Array(w);
  for(let p=0;p<w*h;p++) if(d[p*4+3]){rows[Math.floor(p/w)]++;cols[p%w]++}
  const solid=n=>n>4;
  const x=cols.findIndex(solid), y=rows.findIndex(solid);
  const crop=document.createElement("canvas");
  crop.width=cols.findLastIndex(solid)-x+1;
  crop.height=rows.findLastIndex(solid)-y+1;
  ctx.putImageData(pixels,0,0);
  crop.getContext("2d").drawImage(canvas,-x,-y);
  const out=document.createElement("canvas");
  const scale=Math.min(1,320/Math.max(crop.width,crop.height));
  out.width=Math.round(crop.width*scale);
  out.height=Math.round(crop.height*scale);
  const context=out.getContext("2d");
  context.imageSmoothingQuality="high";
  context.drawImage(crop,0,0,out.width,out.height);
  return out.toDataURL("image/webp",.9);
}

