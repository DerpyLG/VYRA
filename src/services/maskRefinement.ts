export type MaskRefinement = 'expand' | 'contract' | 'feather';
// Separable square morphology / box blur. Edge samples are clamped.
export function refineAlpha(input: Uint8ClampedArray, width: number, height: number, radius: number, mode: MaskRefinement): Uint8ClampedArray {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width<1 || height<1 || input.length!==width*height) throw new Error('Dimensiones inválidas');
  if (!Number.isInteger(radius) || radius<1 || radius>20) throw new Error('Radio inválido');
  const tmp=new Uint8ClampedArray(input.length), out=new Uint8ClampedArray(input.length);
  const pass=(src:Uint8ClampedArray,dst:Uint8ClampedArray,horizontal:boolean)=>{
    const lines=horizontal?height:width, length=horizontal?width:height, stride=horizontal?1:width;
    const queue=new Int32Array(length+2*radius);
    for(let line=0;line<lines;line++){
      const base=horizontal?line*width:line;
      const sample=(i:number)=>src[base+Math.max(0,Math.min(length-1,i))*stride];
      let head=0,tail=0,sum=0;
      for(let i=-radius;i<length+radius;i++){
        const v=sample(i);
        if(mode==='feather') {sum+=v;if(i>radius) sum-=sample(i-2*radius-1);}
        else {
          while(head<tail && queue[head]<i-2*radius) head++;
          while(head<tail && (mode==='expand'?sample(queue[tail-1])<=v:sample(queue[tail-1])>=v)) tail--;
          queue[tail++]=i;
        }
        if(i>=radius) dst[base+(i-radius)*stride]=mode==='feather'?Math.round(sum/(2*radius+1)):sample(queue[head]);
      }
    }
  };
  pass(input,tmp,true);pass(tmp,out,false);return out;
}
