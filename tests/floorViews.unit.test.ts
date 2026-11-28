import { Mesh,Raycaster,Vector3 } from 'three'
import { expect,it } from 'vitest'
import { capacity,defaults } from '../src/engineering'
import { slab } from '../src/geometryTools'
import { deliveryTruck,eastGroundDoors,property,rooms,siteAccess,southWindows,stairs } from '../src/model'
import { disposeGeometry,geometry,visibleFloor } from '../src/siteGeometry'

it('garde les accès du rez-de-chaussée visibles sous la coupe de l’étage',()=>{
  const inputs=defaults(1)
  const building=geometry(capacity(1,inputs),inputs,1)
  try{
    visibleFloor(building,'upper')
    building.upper.updateMatrixWorld(true)
    const [x,,width]=property.building
    const east=x+width
    const distance=(z:number)=>new Raycaster(new Vector3(east+1,1.35,z),new Vector3(-1,0,0))
      .intersectObject(building.upperBase,true)[0]?.distance??Infinity
    expect(distance(8)).toBeCloseTo(1)
    expect(distance(eastGroundDoors.reception[0])).toBeGreaterThan(1.3)
    expect(distance(eastGroundDoors.stairs[0])).toBeLessThan(1.1)
  }finally{
    disposeGeometry(building)
  }
})

it('laisse un passage libre entre les pièces de l’étage et le garde-corps',()=>{
  const stairEdge=stairs.opening[0]
  for(const id of ['shared','restroom']){
    const [x,,width]=rooms.find(room=>room.id===id)!.rect
    expect(stairEdge-(x+width)-property.wall/2-stairs.railWidth/2,id).toBeGreaterThanOrEqual(1.5)
  }
})

it('sépare le fond de la bibliothèque du mur du bureau de direction',()=>{
  const inputs=defaults(1)
  const building=geometry(capacity(1,inputs),inputs,1)
  try{
    visibleFloor(building,'upper')
    building.upper.updateMatrixWorld(true)
    const [x,z,w]=rooms.find(room=>room.id==='offices')!.rect
    const wallFace=x+w-property.wall/2
    const origin=new Vector3(wallFace-.4,property.technicalHeight+slab+.25,z+1.25)
    const hits=new Raycaster(origin,new Vector3(1,0,0),0,.41)
      .intersectObjects(building.upper.children.filter(part=>part.visible),true)
    expect(hits).toHaveLength(2)
    const [back,wall]=hits
    expect(wall.point.x).toBeCloseTo(wallFace)
    expect(wall.distance-back.distance).toBeGreaterThan(.03)
  }finally{
    disposeGeometry(building)
  }
})

it('sépare la bordure du massif est de la chaussée sur toute la zone de recouvrement',()=>{
  const inputs=defaults(1)
  const building=geometry(capacity(1,inputs),inputs,1)
  try{
    building.exterior.updateMatrixWorld(true)
    const [roadX,,roadWidth]=siteAccess.eastDrive
    const roadEdge=roadX+roadWidth
    const surfaces=(x:number,z:number)=>new Raycaster(new Vector3(x,.5,z),new Vector3(0,-1,0))
      .intersectObject(building.exterior,true).map(hit=>hit.point.y)
    for(const z of [-11,-6,0,5]){
      const [rim,road]=surfaces(27.15,z)
      expect(road).toBeCloseTo(siteAccess.surfaceY,4)
      expect(rim-road).toBeGreaterThan(.02)
      expect(surfaces(roadEdge+.16,z)[0]).toBeCloseTo(rim,4)
      expect(surfaces(roadEdge-.25,z)[0]).toBeGreaterThan(rim)
    }
  }finally{
    disposeGeometry(building)
  }
})

it('encastre le vitrage dans les ouvertures de la façade sud',()=>{
  const inputs=defaults(1)
  const building=geometry(capacity(1,inputs),inputs,1)
  try{
    const [,north,,depth]=property.building
    const south=north+depth
    for(const [group,floor] of [
      [building.walkWalls,'ground'],[building.upperWalkWalls,'upper'],
      [building.roof,'ground'],[building.roof,'upper'],[building.upperBase,'ground'],
    ] as const){
      group.updateMatrixWorld(true)
      const base=slab+(floor==='upper'?property.technicalHeight:0)
      for(const {x,sill,height} of southWindows[floor]){
        const hit=(y:number)=>new Raycaster(new Vector3(x+.24,y,south+1),new Vector3(0,0,-1),0,1.12)
          .intersectObject(group,true)[0]
        const pane=hit(base+sill+height/2)
        expect((pane?.object as Mesh|undefined)?.material).toMatchObject({transparent:true})
        expect(pane.point.z).toBeLessThan(south+property.wall/2)
        const masonry=hit(base+sill-.2)
        expect((masonry?.object as Mesh|undefined)?.material).toMatchObject({transparent:false})
      }
    }
  }finally{
    disposeGeometry(building)
  }
})

it('garde le pare-chocs du camion devant la face de la cabine',()=>{
  const inputs=defaults(1)
  const building=geometry(capacity(1,inputs),inputs,1)
  try{
    const truck=building.truck!
    truck.updateMatrixWorld(true)
    const {rearAxle:[axle,,z],length,rearOverhang}=deliveryTruck
    const front=axle+rearOverhang-length
    for(const offset of [-.9,.17,.91]){
      const ray=new Raycaster(new Vector3(front-1,siteAccess.surfaceY+.73,z+offset),new Vector3(1,0,0),0,1.1)
      const [bumper,cab]=ray.intersectObject(truck,true)
      expect(cab?.point.x).toBeCloseTo(front,4)
      expect(cab.point.x-bumper.point.x).toBeGreaterThan(.02)
    }
  }finally{
    disposeGeometry(building)
  }
})
