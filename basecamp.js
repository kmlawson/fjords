// Cross sections through the bent plan, in metres in the OSM roof frame.
// The south elevation folds out to the triangular glass entrance.
export function basecamp(face,block){
  const sections=[
    [[-26.58,.62,3.4],[-25.2,6.2,8.5],[-22.93,11.81,3.4]],
    [[-7.08,-7.28,4],[-4,0,10],[-3.62,6.75,3.7]],
    [[1,-11.81,10.6],[1,.8,10.1],[1,7.52,3.7]],
    [[9.15,-4.35,3.65],[8,1.5,9.35],[8,8.7,3.6]],
    [[25.53,.49,3.5],[25.1,6,8.1],[26.58,11.8,3.3]]
  ]
  function mix(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
  function panel(a,b,c,d,tint,light){
    face(tint,light,...[a,b,c,d].map(([x,z,y])=>[x,y,z]))
  }
  for(let i=0;i<4;i++){
    const [a,b,c]=sections[i],[d,e,f]=sections[i+1]
    for(const [u,v,r,s,front] of [[a,d,b,e,true],[c,f,b,e,false]]){
      function roof(t,h,lift=0){
        const p=mix(mix(u,v,t),mix(r,s,t),h)
        p[2]+=lift
        return p
      }
      const n=i===0||i===3?56:22
      for(let j=0;j<n;j++){
        const t=j/n,w=(j+1)/n
        panel(roof(t,0),roof(w,0),roof(w,1),roof(t,1),['aaadb0','949797','a5a4a1'][j%3],front?1:.62)
      }
      if(front&&(i===0||i===3)){
        for(const row of i===0?[.08,.57]:[.38]){
          const count=i===0?(row<.5?7:5):3
          for(let j=0;j<count;j++){
            const mid=(j+.5)/count
            for(const [pad,col,y] of [[.007,'444945',.09],[0,'77a2b4',.14]]){
              const left=mid-.026-pad,right=mid+.026+pad
              panel(roof(left,row-pad,y),roof(right,row-pad,y),roof(right,row+.22+pad,y),roof(left,row+.22+pad,y),col,1)
            }
          }
        }
      }
      const glass=front&&i===2
      const bays=glass?4:Math.round(n/8)
      function wall(t,y){
        const p=mix(u,v,t)
        return [p[0],p[1],y??p[2]]
      }
      panel(wall(0,-12),wall(1,-12),wall(1,0),wall(0,0),'69675e',.8)
      for(let j=0;j<bays;j++){
        const l=j/bays,h=(j+1)/bays
        const windows=front&&(glass||i===3||(i===0&&j>2))
        panel(wall(l,0),wall(h,0),wall(h),wall(l),windows?(glass?'225373':'324450'):'886e54',front?1:.71)
        panel(wall(l,0),wall(l+.012,0),wall(l+.012),wall(l),'b39776',1)
        if(front&&!windows){
          for(let n=1;n<9;n++){
            const t=l+(h-l)*n/9
            panel(wall(t,0),wall(t+.003,0),wall(t+.003),wall(t),'654f3c',1)
          }
        }
        if(windows){
          const y=glass?3:.79
          const sill=t=>{const p=wall(t,y);p[1]-=.07;return p}
          panel(sill(l),sill(h),[sill(h)[0],sill(h)[1],glass?y-.16:0],[sill(l)[0],sill(l)[1],glass?y-.16:0],glass?'49362d':'a03f2f',1)
        }
      }
    }
  }
  for(const [a,b,c] of [sections[0],sections[4]]){
    panel([...a.slice(0,2),-12],[...c.slice(0,2),-12],c,a,'846950',.75)
    panel(a,b,c,c,'987e63',.91)
  }
  for(const x of [-16,11])block(x,7.5,x<0?3:2,.48,2.7,.5,'4c4943')
}

// Parking aprons and footpaths estimated from the supplied aerial view.
// Coordinates follow mapped junctions. The striped bays share car positions.
const rows=[
  [6429,13436,.04,11],[6429,13444,.04,12],[6435,13388,.11,10],[6433,13404,.18,9],[6441,13419,.1,7],
  [6466,13413,1.79,9],[6487,13377,.18,17],[6499,13353,.19,16],
  [6517,13338,.24,6],[6511,13329,-.47,8],[6568,13300,.95,14],
  [6584,13294,.95,17],[6604,13333,.94,10],[6615,13325,.94,10]
]
export function parking(ctx){
  function paint(points,width,color){
    ctx.beginPath()
    for(const [x,z] of points)ctx.lineTo(x,z)
    if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  }
  paint([[6423,13379],[6475,13385],[6478,13371],[6474,13351],[6484,13330],[6496,13326],[6503,13345],[6511,13322],[6534,13311],[6541,13336],[6557,13345],[6555,13369],[6539,13385],[6489,13377],[6480,13389],[6476,13429],[6467,13449],[6422,13449],[6427,13429],[6448,13423],[6454,13401],[6430,13400]],0,'#969797')
  paint([[6481,13315],[6488,13295],[6544,13270],[6578,13269],[6597,13287],[6643,13346],[6632,13371],[6610,13361],[6576,13315],[6558,13310],[6538,13320],[6492,13340]],0,'#959698')
  paint([[6573,13295],[6593,13321],[6620,13356]],3.8,'#696e55')
  paint([[6433,13393],[6454,13399],[6459,13401]],2.2,'#716d5d')
  paint([[6474,13397],[6494,13408],[6498,13427],[6511,13446],[6514,13456],[6542,13442],[6572,13422]],2.2,'#b4a99a')
  paint([[6509,13447],[6525,13461],[6540,13489],[6544,13527]],1.6,'#bfb297')
  paint([[6506,13444],[6530,13432],[6541,13442],[6521,13455],[6512,13456]],0,'#a2998b')
  for(const [x,z,angle,n] of rows){
    ctx.save()
    ctx.translate(x,z)
    ctx.rotate(angle)
    ctx.fillStyle='#98999b'
    ctx.fillRect(-.3,-2.8,n*2.65+.6,5.6)
    ctx.fillStyle='#dad8ca'
    for(let j=0;j<=n;j++)ctx.fillRect(j*2.65,-2.5,.14,5)
    ctx.restore()
  }
}

export function parkedCars(add){
  for(const [x,z,angle,n] of rows)for(let j=0;j<n;j++){
    const seed=Math.abs(Math.round(x*7+z*3+j*37))
    if(seed%13>5)continue
    const d=(j+.5)*2.65
    add(x+Math.cos(angle)*d,z+Math.sin(angle)*d,angle+Math.PI/2,seed)
  }
}
