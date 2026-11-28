import { rod,type Place } from './geometryTools'
import type { Point } from './model'

export type NocDashboard='network'|'traffic'|'equipment'|'incidents'

const shell='#17282e',background='#233b4b',grid='#426172',teal='#70c8bd',cyan='#87bdde',amber='#e5ac72'
const topology:[[number,number],[number,number]][]=[
  [[.18,.35],[.40,.53]],[[.18,.72],[.40,.53]],[[.40,.53],[.64,.36]],[[.40,.53],[.64,.71]],
  [[.64,.36],[.83,.53]],[[.64,.71],[.83,.53]],
]
const samples=[.42,.48,.40,.56,.67,.57,.6,.72,.63,.78,.7,.66,.54,.63,.84,.77,.68,.76]

export function nocDisplay(box:Place,[x,y,z]:Point,width:number,height:number,view:NocDashboard){
  const id='noc',sx=width*.94,sy=height*.91,depth=height*.049
  box([x,y,z],[width,height,depth],shell,id)
  box([x,y,z+depth*.56],[sx,sy,.008],background,id,0,'box','light')
  const face=(left:number,top:number,w:number,h:number,color:string,front=0)=>{
    box([x+(left+w/2-.5)*sx,y+(.5-top-h/2)*sy,z+depth*.56+.007+front],
      [w*sx,h*sy,.003],color,id,0,'box','light')
  }
  face(.06,.068,.22,.025,cyan)
  face(.81,.068,.12,.025,teal)
  face(.055,.151,.89,.008,grid)

  if(view==='network'){
    const point=([u,v]:[number,number]):Point=>[x+(u-.5)*sx,y+(.5-v)*sy,z+depth*.56+.013]
    for(const [from,to] of topology) rod(box,point(from),point(to),sy*.011,cyan,id)
    for(const [u,v] of [[.18,.35],[.18,.72],[.40,.53],[.64,.36],[.64,.71],[.83,.53]]){
      face(u-.026,v-.034,.052,.068,teal,.012)
      face(u-.044,v+.065,.088,.012,grid)
    }
    face(.08,.88,.22,.014,grid)
    face(.63,.88,.28,.014,grid)
  }else if(view==='traffic'){
    for(const top of [.32,.49,.66,.83]) face(.085,top,.83,.007,grid)
    for(const [i,sample] of samples.entries()){
      const h=sample*.59
      face(.11+i*.044,.823-h,.026,h,i>11?teal:cyan,.007)
    }
    face(.1,.89,.16,.017,grid)
    face(.71,.89,.18,.017,grid)
  }else if(view==='equipment'){
    for(let row=0;row<3;row++) for(let column=0;column<4;column++){
      const u=.06+.222*column,v=.245+.213*row
      face(u,v,.205,.174,'#314d5d')
      face(u+.023,v+.042,.082,.022,cyan,.006)
      face(u+.023,v+.109,.12,.015,grid,.006)
      face(u+.156,v+.04,.025,.035,row===1&&column===3?amber:teal,.006)
    }
  }else{
    for(let row=0;row<5;row++){
      const v=.224+row*.131
      face(.058,v,.882,.112,'#314d5d')
      face(.078,v+.035,.029,.04,row===0?amber:teal,.006)
      face(.137,v+.032,.25+row%3*.082,.017,cyan,.006)
      face(.137,v+.066,.39,.011,grid,.006)
      face(.794,v+.035,.106,.035,row===0?amber:grid,.006)
    }
  }
}
