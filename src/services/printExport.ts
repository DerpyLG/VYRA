// Local binary encoders; no external services or dependencies.
export function makePdf(jpegs: { bytes: Uint8Array; width: number; height: number }[], dpi: number, bleedMm = 0, marks = false): Blob {
  if (!jpegs.length || !Number.isFinite(dpi) || dpi < 36 || dpi > 1200 || !Number.isFinite(bleedMm) || bleedMm < 0 || bleedMm > 20) throw new Error('Invalid print settings');
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const offsets = [0]; let length = 0;
  const put = (v: string | Uint8Array) => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); length += b.length; };
  const obj = (id: number, body: string, stream?: Uint8Array) => { offsets[id] = length; put(`${id} 0 obj\n${body}`); if (stream) { put('\nstream\n'); put(stream); put('\nendstream'); } put('\nendobj\n'); };
  put('%PDF-1.4\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3+i*3} 0 R`).join(' ')}] >>`);
  jpegs.forEach((im,i) => { const id=3+i*3, w=im.width*72/dpi,h=im.height*72/dpi,b=bleedMm*72/25.4,m=marks?18:0,p=b+m;
    obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w+2*p} ${h+2*p}] /TrimBox [${p} ${p} ${p+w} ${p+h}] /BleedBox [${m} ${m} ${m+w+2*b} ${m+h+2*b}] /Resources << /XObject << /Im ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
    obj(id+1, `<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>`, im.bytes);
    let content=`q ${w} 0 0 ${h} ${p} ${p} cm /Im Do Q\n`;
    if(marks) { content+='0 G 0.5 w\n'; for(const x of [p,p+w]) for(const y of [p,p+h]) { const sx=x===p?-1:1,sy=y===p?-1:1; content+=`${x+sx*(b+3)} ${y} m ${x+sx*(b+12)} ${y} l S\n${x} ${y+sy*(b+3)} m ${x} ${y+sy*(b+12)} l S\n`; } }
    const bytes=enc.encode(content); obj(id+2,`<< /Length ${bytes.length} >>`,bytes);
  });
  const xref=length; put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`); offsets.slice(1).forEach(o=>put(`${String(o).padStart(10,'0')} 00000 n \n`)); put(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts.map(p=>new Uint8Array(p)), {type:'application/pdf'});
}
export function makeTiff(image: ImageData, dpi: number): Blob {
  const n=14, base=8+2+n*12+4, pixels=base+24; const out=new Uint8Array(pixels+image.data.length); const v=new DataView(out.buffer);
  v.setUint16(0,0x4949,true); v.setUint16(2,42,true); v.setUint32(4,8,true); v.setUint16(8,n,true);
  const entries=[[256,4,1,image.width],[257,4,1,image.height],[258,3,4,base],[259,3,1,1],[262,3,1,2],[273,4,1,pixels],[277,3,1,4],[278,4,1,image.height],[279,4,1,image.data.length],[282,5,1,base+8],[283,5,1,base+16],[284,3,1,1],[296,3,1,2],[338,3,1,2]];
  entries.forEach(([tag,type,count,value],i)=>{const o=10+i*12;v.setUint16(o,tag,true);v.setUint16(o+2,type,true);v.setUint32(o+4,count,true);v.setUint32(o+8,value,true);});
  for(let i=0;i<4;i++)v.setUint16(base+i*2,8,true); for(const o of [base+8,base+16]){v.setUint32(o,Math.round(dpi),true);v.setUint32(o+4,1,true);} out.set(image.data,pixels); return new Blob([out],{type:'image/tiff'});
}
