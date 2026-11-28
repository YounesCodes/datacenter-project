import { colors as C,type Place } from './geometryTools'
import type { FacadeWindow } from './model'

export function facadeWindow(box:Place,{x,width,height,sill,frosted}:FacadeWindow,base:number,z:number){
  const bottom=base+sill,y=bottom+height/2
  const frame=.064,mullion=.06,clearHeight=height-2*frame
  const paneWidth=(width-2*frame-mullion)/2
  const aluminum='#475a59',gasket='#283c40'
  for(const side of [-1,1]){
    box([x+side*(width-frame)/2,y,z],[frame,height,.13],aluminum)
    box([x,y+side*(height-frame)/2,z],[width-2*frame,frame,.13],aluminum)
    const paneX=x+side*(mullion+paneWidth)/2
    box([paneX,y,z-.013],[paneWidth,clearHeight,.024],frosted?'#bac9c9':'#688a9b',
      undefined,0,'box',frosted?'frostedGlass':'glass')
    for(const edge of [-1,1]){
      box([paneX+edge*(paneWidth-.014)/2,y,z+.012],[.014,clearHeight,.028],gasket)
      box([paneX,y+edge*(clearHeight-.014)/2,z+.012],[paneWidth-.028,.014,.028],gasket)
    }
  }
  box([x,y,z],[mullion,clearHeight,.116],aluminum)
  box([x,bottom+.018,z+.089],[width+.12,.036,.22],C.concrete)
}
