import { expect,it } from 'vitest'
import { doorBlocks,setDoorOpening } from '../src/accessGeometry'
import { capacity,defaults } from '../src/engineering'
import { accessVestibule,loadingDoor,property,rooms,secureEntrances,staffStairLobby,stairSideDoors,utilityDoor,walkZoneAt } from '../src/model'
import { disposeGeometry,geometry } from '../src/siteGeometry'

it('bloque les accès sécurisés puis libère le passage lorsque la porte s’ouvre',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  try{
    const doors=site.access!.doors
    expect(doors).toHaveLength(11)
    for(const door of doors){
      const {x,z,id,outside,inner,companion}=door.spec
      expect(doorBlocks(door,x,z),id).toBe(true)
      setDoorOpening(door,1)
      const depth=companion&&!inner?.8:2.6
      const cos=Math.cos(door.spec.yaw??0),sin=Math.sin(door.spec.yaw??0)
      for(const across of [-.12,0,.12]){
        for(let distance=-.4;distance<=depth+.001;distance+=.2){
          const walkX=x+across*cos-distance*outside*sin
          const walkZ=z-across*sin-distance*outside*cos
          expect(doorBlocks(door,walkX,walkZ),id).toBe(false)
          const blockers=site.collision.filter(rect=>Math.abs(walkX-rect.x)<rect.w/2+.25&&Math.abs(walkZ-rect.z)<rect.d/2+.25)
          expect(blockers,id+' · '+distance.toFixed(1)).toEqual([])
        }
      }
    }
  }finally{
    disposeGeometry(site)
  }
})

it('laisse un dégagement de 1,5 m devant les entrées réaménagées',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  try{
    const [west,,width]=property.building
    const entries=[
      {name:'Supervision',x:west+width,z:secureEntrances.noc.at,dx:-1,dz:0,obstacles:site.collision},
      {name:'Salle de réunion',x:17.4,z:4.5,dx:0,dz:-1,obstacles:site.upperCollision},
      {name:'Salle de pause',x:11.1,z:9.6,dx:0,dz:1,obstacles:site.upperCollision},
      {name:'Locaux de service',x:staffStairLobby[0],z:utilityDoor.at,dx:-1,dz:0,obstacles:site.collision},
      ...Object.entries(stairSideDoors).map(([id,door])=>{
        const {name,rect:[x,,width]}=rooms.find(room=>room.id===id)!
        return {name,x:x+width,z:door.at,dx:-1,dz:0,obstacles:site.upperCollision}
      }),
    ]
    for(const {name,x,z,dx,dz,obstacles} of entries){
      for(let step=0;step<=15;step++){
        const walkX=x+dx*step/10,walkZ=z+dz*step/10
        expect(obstacles.filter(rect=>Math.abs(walkX-rect.x)<rect.w/2+.25&&Math.abs(walkZ-rect.z)<rect.d/2+.25),name).toEqual([])
      }
    }
  }finally{
    disposeGeometry(site)
  }
})

it('garde une allée praticable dans l’espace de travail et le bureau de direction',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  const clear=(x:number,z:number)=>site.upperCollision.filter(rect=>Math.abs(x-rect.x)<rect.w/2+.25&&Math.abs(z-rect.z)<rect.d/2+.25)
  try{
    const [sx,sz,sw,sd]=rooms.find(room=>room.id==='shared')!.rect
    const aisle=sz+sd/2
    for(let x=sx+.85;x<=sx+sw-.35;x+=.1) expect(clear(x,aisle),'allée '+x.toFixed(1)).toEqual([])
    for(let z=stairSideDoors.shared.at;z<=aisle;z+=.1) expect(clear(sx+sw-.4,z),'entrée '+z.toFixed(1)).toEqual([])
    for(let z=aisle;z<=sz+sd;z+=.1) expect(clear(11.1,z),'salle de pause '+z.toFixed(1)).toEqual([])
    const [ox,oz,ow,od]=rooms.find(room=>room.id==='offices')!.rect
    // From the door to the visitor chairs, then along the lounge side.
    for(let z=oz+od;z>=oz+2.75;z-=.1) expect(clear(13.1,z),'bureau '+z.toFixed(1)).toEqual([])
    for(let x=ox+1;x<=13.1;x+=.1) expect(clear(x,oz+od-.4),'tapis '+x.toFixed(1)).toEqual([])
    expect(ow).toBe(5)
  }finally{
    disposeGeometry(site)
  }
})

it('donne à la supervision un seul accès depuis la façade est',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  try{
    const [left,,width]=property.building
    const doors=site.access!.doors.filter(door=>door.spec.room.id==='noc')
    expect(doors.map(({spec})=>[spec.x,spec.method])).toEqual([[left+width,'fingerprint']])
    expect(walkZoneAt(left+width-1.6,doors[0].spec.z,0).id).toBe('noc')
  }finally{
    disposeGeometry(site)
  }
})

it('laisse un parcours direct du sas au comptoir et au couloir principal',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  try{
    const {rect:[vestibuleWest],axis}=accessVestibule
    const clear=(x:number,z:number)=>site.collision.filter(rect=>
      Math.abs(x-rect.x)<rect.w/2+.25&&Math.abs(z-rect.z)<rect.d/2+.25)
    for(let x=13;x<=vestibuleWest+.2;x+=.1) expect(clear(x,axis)).toEqual([])
    for(let z=0;z<=axis;z+=.1) expect(clear(15.2,z)).toEqual([])
  }finally{
    disposeGeometry(site)
  }
})

it('garde le passage libre à travers l’atelier et devant l’établi',()=>{
  const inputs=defaults(3)
  const site=geometry(capacity(3,inputs),inputs,3)
  try{
    const [west,north,width,depth]=rooms.find(room=>room.id==='delivery')!.rect
    const [doorAxis]=loadingDoor.opening
    for(const x of [doorAxis-.6,doorAxis,doorAxis+.6,west+width-1.6]){
      for(let z=north+.55;z<=north+depth-.55;z+=.15){
        const blockers=site.collision.filter(rect=>
          Math.abs(x-rect.x)<rect.w/2+.25&&Math.abs(z-rect.z)<rect.d/2+.25)
        expect(blockers).toEqual([])
      }
    }
  }finally{
    disposeGeometry(site)
  }
})

it('garde les réserves intérieures libres et desservies dans les trois phases',()=>{
  for(const phase of [1,2,3] as const){
    const inputs=defaults(phase)
    const site=geometry(capacity(phase,inputs),inputs,phase)
    try{
      const zones=rooms.filter(room=>room.reserve)
      expect(zones.map(room=>room.id)).toEqual(['power','cooling','utility'])
      for(const {id,reserve} of zones){
        const [x,z,w,d]=reserve!
        const occupied=site.collision.filter(obstacle=>
          Math.abs(x+w/2-obstacle.x)<(w+obstacle.w)/2+.25&&
          Math.abs(z+d/2-obstacle.z)<(d+obstacle.d)/2+.25)
        expect(occupied,id+' · phase '+phase).toEqual([])
      }
      const walkways=[
        [secureEntrances.power.at,3.2,secureEntrances.power.at,8.9],
        [secureEntrances.power.at,6.15,-19.25,6.15],
        [secureEntrances.cooling.at,3.2,secureEntrances.cooling.at,9],
        [15.75,utilityDoor.at,15.75,7.4],
      ]
      for(const [x,z,endX,endZ] of walkways){
        const steps=Math.ceil(Math.hypot(endX-x,endZ-z)/.1)
        for(let step=0;step<=steps;step++){
          const px=x+(endX-x)*step/steps,pz=z+(endZ-z)*step/steps
          const blockers=site.collision.filter(rect=>Math.abs(px-rect.x)<rect.w/2+.25&&Math.abs(pz-rect.z)<rect.d/2+.25)
          expect(blockers,[phase,px,pz].join(' · ')).toEqual([])
        }
      }
    }finally{
      disposeGeometry(site)
    }
  }
})
