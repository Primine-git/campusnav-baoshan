const SVG = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const make = (tag, attrs = {}) => { const el = document.createElementNS(SVG, tag); for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value); return el; };
const parseCsv = text => text.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
let places = [], roads = [], matrix = [];

// This mirrors src/campusnav.c: adjacency matrix and O(V²) Dijkstra.
function shortestPath(start, end) {
  const n = places.length, distance = Array(n).fill(Infinity), previous = Array(n).fill(-1), visited = Array(n).fill(false);
  distance[start] = 0;
  for (let round = 0; round < n; round++) {
    let current = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!visited[i] && distance[i] < best) { current = i; best = distance[i]; }
    if (current === -1 || current === end) break;
    visited[current] = true;
    for (let next = 0; next < n; next++) {
      if (!visited[next] && Number.isFinite(matrix[current][next]) && distance[current] + matrix[current][next] < distance[next]) {
        distance[next] = distance[current] + matrix[current][next]; previous[next] = current;
      }
    }
  }
  if (!Number.isFinite(distance[end])) return null;
  const path = []; for (let at = end; at !== -1; at = previous[at]) path.unshift(at);
  return {path, meters: distance[end]};
}

function draw(route = []) {
  const svg = $('map'); svg.replaceChildren();
  svg.append(make('rect',{x:0,y:0,width:1000,height:720,fill:'#eaf4ed'}));
  // Map shapes are a schematic based on the supplied plan, not surveyed geometry.
  const shapes = [
    ['rect',{x:138,y:90,width:300,height:385,rx:18,fill:'#dcebdc'}],
    ['rect',{x:450,y:90,width:420,height:160,rx:18,fill:'#e4efe5'}],
    ['rect',{x:620,y:280,width:230,height:260,rx:50,fill:'#c8e3c4'}],
    ['ellipse',{cx:752,cy:340,rx:100,ry:50,fill:'#76bb78'}],
    ['rect',{x:185,y:495,width:360,height:160,rx:20,fill:'#dcebdc'}],
    ['path',{d:'M 430 100 Q 360 260 415 390 T 335 620',fill:'none',stroke:'#a8d8d9','stroke-width':18}],
  ]; shapes.forEach(([t,a])=>svg.append(make(t,a)));
  roads.forEach(({from,to})=>{const a=places[from],b=places[to];svg.append(make('line',{x1:a.x*10,y1:a.y*7.2,x2:b.x*10,y2:b.y*7.2,class:'road'}));});
  if(route.length>1) svg.append(make('polyline',{points:route.map(id=>`${places[id].x*10},${places[id].y*7.2}`).join(' '),class:'route'}));
  places.forEach(p=>{
    const group=make('g',{class:'pin',tabindex:'0',role:'button','aria-label':`设 ${p.name} 为起点`});
    const x=p.x*10,y=p.y*7.2,active=route.includes(p.id);
    group.append(make('circle',{cx:x,cy:y,r:active?13:11,fill:active?'#e58e2f':'#1b7055',stroke:'white','stroke-width':3}));
    const label=make('text',{x:x+15,y:y+5,fill:'#21483a','font-size':15,'font-weight':700,'paint-order':'stroke',stroke:'#eaf4ed','stroke-width':4});label.textContent=p.name;group.append(label);
    group.addEventListener('click',()=>{$('start').value=p.id; update();});
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('start').value=p.id;update();}});
    svg.append(group);
  });
}
function update() {
  const start=Number($('start').value),end=Number($('end').value),found=shortestPath(start,end);
  draw(found?.path || []);
  const result=$('result'); result.replaceChildren();
  if(!found){result.textContent='这两个地点之间暂无可达路线。';return;}
  const metric=document.createElement('div');metric.className='metric';metric.textContent=found.meters;
  const unit=document.createElement('small');unit.textContent='米 · 参考路程，未实测';metric.append(unit);result.append(metric);
  const caption=document.createElement('p');caption.textContent=`经过 ${found.path.length} 个地点，参考路线：`;result.append(caption);
  const list=document.createElement('ol');list.className='route-list';found.path.forEach(id=>{const item=document.createElement('li');item.textContent=places[id].name;list.append(item);});result.append(list);
}
async function init(){
  try {
    const [placeText,roadText]=await Promise.all([fetch('data/places.csv').then(r=>{if(!r.ok)throw Error('地点数据加载失败');return r.text()}),fetch('data/roads.csv').then(r=>{if(!r.ok)throw Error('道路数据加载失败');return r.text()})]);
    places=parseCsv(placeText).map(([id,name,x,y,category])=>({id:+id,name,x:+x,y:+y,category}));
    roads=parseCsv(roadText).map(([from,to,meters])=>({from:+from,to:+to,meters:+meters}));
    matrix=Array.from({length:places.length},(_,i)=>Array.from({length:places.length},(_,j)=>i===j?0:Infinity));
    roads.forEach(({from,to,meters})=>{matrix[from][to]=matrix[to][from]=meters;});
    for(const select of [$('start'),$('end')]) places.forEach(p=>select.add(new Option(p.name,p.id)));
    [2,5,3,12,19,4].forEach(id=>{const button=document.createElement('button');button.type='button';button.textContent=places[id].name;button.addEventListener('click',()=>{$('end').value=id;update();window.scrollTo({top:0,behavior:'smooth'});});$('quick-places').append(button);});
    $('start').value='0';$('end').value='2';update();
    $('search').addEventListener('click',update);
    $('swap').addEventListener('click',()=>{[$('start').value,$('end').value]=[$('end').value,$('start').value];update();});
  } catch(error){$('result').textContent=`无法加载地图数据：${error.message}。请通过本地网页服务器打开。`;}
}
$('reference').addEventListener('click',()=>$('photo-dialog').showModal());
$('close-dialog').addEventListener('click',()=>$('photo-dialog').close());
init();
