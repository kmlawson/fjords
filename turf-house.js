// Vatnegården, the service hut and the old hostel, from the operator's
// Vatnegården and Overnatting photos. Coordinates in each OSM roof frame.
export function turfWings(id){
  if(id===199822617)return [[-3.53,1.43,14.3,9.64,5.28,2.43],[7.14,0,16.94,7.08,5.28,2.1,true]]
  if(id===199822620)return [[0,0,12.4,4.5,2.51,1.04]]
  if(id===199822618)return [[0,0,15.2,8.5,2.66,2.51]]
  return []
}

export function turfSurface(cx,cz,l,d,h,rise,rotate=false){
  const P=(x,y,z)=>rotate?[cx-z,y,cz+x]:[cx+x,y,cz+z]
  const H=(x,z)=>h+rise*(1-Math.abs(z)*2/d)+.07*Math.sin(3*x+z)*Math.cos(4*z)+.04*Math.sin(x*6-z)
  return {P,H,A:l/2+.32,D:d/2+.33}
}

export function turfHouse(id,face,block){
  const hostel=id===199822617,small=id===199822620
  let seed=id
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function wing(cx,cz,l,d,h,rise,rotate=false){
    const {P,H,A,D}=turfSurface(cx,cz,l,d,h,rise,rotate)
    const B=(x,y,z,w,b,r,t)=>block(...P(x,y,z),rotate?r:w,b,rotate?w:r,t)
    const plank='302923',white='f2ead9',a=l/2,b=d/2
    B(0,-10,0,l,10,d,hostel?'d4cfc1':'6b655b')
    B(0,0,0,l,h,d,plank)
    for(const s of [-1,1]){
      for(let j=0;j<h/.15;j++){
        const tint=['382e27','443932','342d28','403631'][Math.floor(random()*4)]
        B(0,j*.15,b*s,l+.13,.131,.07,tint)
        B(a*s,j*.15,0,.07,.131,d+.13,tint)
      }
      face(plank,.85,P(s*a,h,-b),P(s*a,h,b),P(s*a,h+rise,0))
      for(let j=0;j<rise/.15;j++)B(s*a,h+j*.15,0,.07,.13,d*(1-j*.15/rise),'392f29')
      // Undulating sod layer, fringed with groups of grass and heather.
      const roof=(x,z)=>P(x,H(x,z),z)
      const n=Math.ceil(l*4),m=Math.ceil(d*2)
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const x=A*(2*i/n-1),z=s*D*j/m,u=x+2*A/n,v=z+s*D/m
        const f=.45+.16*Math.sin(x+Math.sin(z*1.6)+z*.66)+.12*Math.sin(x*3-z*1.8)+.13*Math.cos(x*1.8+z*3.1)+.33*random()
        const tint=['404325','555729','737539','898344','a89755'][Math.max(0,Math.min(4,Math.floor(f*4)))]
        face(tint,.85+random()*.14,roof(x,z),roof(x,v),roof(u,v),roof(u,z))
        for(let k=0;k<4;k++){
          const X=x+random()*.24,Z=z+s*random()*.23,Y=H(X,Z)
          face(tint,.74+random()*.55,P(X-.016,Y-.055,Z),P(X+.017,Y-.055,Z),P(X+.07,Y+.04+random()*.14,Z+s*.09))
        }
        if(!i||i===n-1){
          const X=i?A:-A
          face('46382b',.85,roof(X,z),roof(X,v),P(X,H(X,v)-.24,v),P(X,H(X,z)-.24,z))
        }
      }
      B(0,H(0,D)-.19,s*D,l+.74,.19,.13,'282420')
    }
    function window(x,y,z,end=false,cols=4,rows=3){
      const w=cols*.29,r=rows*.31,dir=Math.sign(end?x:z)
      const frame=(u,v,W,H,t,off)=>end?B(x+dir*off,y+v,z+u,.045,H,W,t):B(x+u,y+v,z+dir*off,W,H,.045,t)
      frame(0,0,w+.2,r+.2,'201c18',.055)
      frame(0,0,w,r,'47606a',.084)
      for(let j=0;j<=cols;j++)frame(j*.29-w/2,0,j%2?.026:.069,r+.09,white,.115)
      for(let j=0;j<=rows;j++)frame(0,j*.31-r/2,w+.08,j===rows?.073:.036,white,.12)
      frame(0,-r/2-.05,w+.19,.07,white,.158)
    }
    function door(x,s){
      B(x,0,s*(b+.075),1.13,2.16,.1,white)
      B(x,0,s*(b+.14),.97,2.07,.075,small?'763827':'55402f')
      B(x+.35,1,s*(b+.2),.19,.05,.08,'ccb576')
      for(let j=0;j<3;j++)B(x,-1,s*(b+.33+j*.32),1.47,1-j*.14,.36,'938779')
    }
    for(const s of [-1,1]){
      if(!small)window(a*s,1.42,0,true)
      window(a*s,h+.43,0,true,small?2:3,small?1:2)
      if(hostel)window(a*s,4,0,true)
    }
    if(hostel){
      for(const s of [-1,1]){
        for(const x of [-.34,-.09,.32]){
          window(l*x,1.44,s*b)
          window(l*x,4.04,s*b)
        }
        door(l*.125,s)
      }
    }else if(small){
      for(const x of [-4,0,4])window(x,1.46,-b,false,3,3)
      door(-2,-1);door(2,-1)
      window(0,1.46,b)
    }else{
      window(-1,1.46,b,false,6,3)
      for(const x of [-5,0,5])window(x,1.45,-b)
      door(-2.6,-1);door(2.6,-1)
    }
    if(!small){
      B(-a*.46,h+rise-.61,.35,.59,1.8,.56,'393633')
      for(let j=0;j<10;j++){
        let edge=-.332
        const split=(random()-.5)*.31
        for(const end of [split,.332]){
          B(-a*.46+(edge+end)/2,h+rise-.61+j*.18,.35,end-edge-.009,.167,.598+random()*.053,
            ['605954','494846','77726b','595551'][Math.floor(random()*4)])
          edge=end
        }
      }
      B(-a*.46,h+rise+1.18,.35,.78,.09,.73,'292725')
    }
  }
  for(const args of turfWings(id))wing(...args)
}
