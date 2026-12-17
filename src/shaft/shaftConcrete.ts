// A single repeatable albedo tile for the Black Shaft. No cast-in plank pattern:
// broad mineral deposits, pinholes and fine exposed aggregate read under flash.
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x^seed,0x45d9f3b)^Math.imul(y+seed,0x27d4eb2d)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  return ((h^(h>>>15))>>>0)/4294967296
}

export function shaftConcretePixels(size=256){
  const pixels=new Uint8ClampedArray(size*size*4)
  const grids=[5,14,39].map((n,k)=>{
    const g=Float32Array.from({length:n*n},(_,i)=>hash(i%n,Math.floor(i/n),41+119*k))
    return (u:number,v:number)=>{
      const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y)
      const fx=x-i,fy=y-j,a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy)
      const nx=(i+1)%n,ny=(j+1)%n
      const top=g[i+j*n]*(1-a)+g[nx+j*n]*a
      return top*(1-b)+(g[i+ny*n]*(1-a)+g[nx+ny*n]*a)*b
    }
  })
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,p=(y*size+x)*4
    const deposit=grids[0](u,v), patch=grids[1](u,v), aggregate=grids[2](u,v)
    const pore=hash(x,y,1203), grit=hash(x,y,1709)-.5
    const salts=Math.max(0,deposit-.56)*24*Math.max(0,patch-.2)
    const value=166+(deposit-.5)*35+(patch-.5)*31+(aggregate-.5)*26+grit*27+salts
      -(pore<.023 ? 25+18*aggregate : 0)+(pore>.993 ? 19 : 0)
    pixels[p]=value+3
    pixels[p+1]=value+2
    pixels[p+2]=value-1
    pixels[p+3]=255
  }
  return pixels
}
