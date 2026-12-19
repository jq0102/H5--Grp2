// Persistent paper, scenery and title. Only the text below the painting changes.
export function FinaleLayout(root,view,add){
  let mounted=false
  return ()=>{
    if(mounted)return
    mounted=true
    root.classList.add('exhibition')
    add('div','landscape').setAttribute('aria-hidden','true')
    const title=add('header','appear')
    add('h2','',title,'《金泽百态图》')
    add('span','',add('p','',title),'绘制完成')
    view.show('final')
  }
}
