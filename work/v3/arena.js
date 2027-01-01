// Pieces of land, meadow and distance stand still and each has a mesh of its own.
// Here they lie side by side in a few shared stores, so that one order draws many
// of them. Every piece stays what it was: it comes, changes and goes by itself.
const VERTS=24576,INDICES=73728,F=12
class Room{ // hands out stretches of a store, first fit
 constructor(n){this.free=[[0,n]];this.size=n}
 take(n){for(let i=0;i<this.free.length;i++){const q=this.free[i];if(q[1]<n)continue;const at=q[0];q[0]+=n;q[1]-=n;if(!q[1])this.free.splice(i,1);return at}return -1}
 give(at,n){const l=this.free;let i=0;while(i<l.length&&l[i][0]<at)i++;l.splice(i,0,[at,n]);if(i+1<l.length&&l[i][0]+l[i][1]===l[i+1][0]){l[i][1]+=l[i+1][1];l.splice(i+1,1)}if(i&&l[i-1][0]+l[i-1][1]===l[i][0]){l[i-1][1]+=l[i][1];l.splice(i,1)}}
 get empty(){return this.free.length===1&&this.free[0][1]===this.size}
}
export class Arena{
 constructor(g){this.g=g;this.pages=[];this.at=new Map();this.multi=g.getExtension('WEBGL_multi_draw');this.counts=new Int32Array(512);this.offsets=new Int32Array(512)}
 static fits(mesh){return !mesh.live&&!mesh.rows&&mesh.i.length>0&&mesh.v.length/F<=VERTS/3&&mesh.i.length<=INDICES/3}
 page(){
  const g=this.g,p={v:g.createBuffer(),i:g.createBuffer(),vao:g.createVertexArray(),V:new Room(VERTS),I:new Room(INDICES),list:[]}
  g.bindVertexArray(p.vao);g.bindBuffer(g.ARRAY_BUFFER,p.v);g.bufferData(g.ARRAY_BUFFER,VERTS*F*4,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,p.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,INDICES*4,g.STATIC_DRAW)
  for(let j=0;j<4;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,48,12*j)}
  this.pages.push(p);return p
 }
 // Where a mesh lies; it moves in when it is drawn for the first time. Leaves its page's array bound.
 place(mesh,frame){
  let s=this.at.get(mesh);if(s){s.used=frame;return s}
  mesh.pack();const g=this.g,n=mesh.v.length/F,k=mesh.i.length;let page=null,v=-1,i=-1
  for(const p of this.pages){v=p.V.take(n);if(v<0)continue;i=p.I.take(k);if(i<0){p.V.give(v,n);continue}page=p;break}
  if(!page){page=this.page();v=page.V.take(n);i=page.I.take(k)}
  const index=new Uint32Array(k);for(let e=0;e<k;e++)index[e]=mesh.i[e]+v
  g.bindVertexArray(page.vao);g.bindBuffer(g.ARRAY_BUFFER,page.v);g.bufferSubData(g.ARRAY_BUFFER,v*F*4,mesh.v);g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,i*4,index)
  this.at.set(mesh,s={page,v,n,i,k,used:frame});return s
 }
 // All places in one page with one order, or one after the other where the browser cannot.
 draw(list){
  const g=this.g;g.bindVertexArray(list[0].page.vao)
  if(this.multi&&list.length>1){
   if(list.length>this.counts.length){this.counts=new Int32Array(list.length*2);this.offsets=new Int32Array(list.length*2)}
   list.forEach((s,j)=>{this.counts[j]=s.k;this.offsets[j]=s.i*4});this.multi.multiDrawElementsWEBGL(g.TRIANGLES,this.counts,0,g.UNSIGNED_INT,this.offsets,0,list.length);return 1
  }
  for(const s of list)g.drawElements(g.TRIANGLES,s.k,g.UNSIGNED_INT,s.i*4);return list.length
 }
 drop(mesh){const s=this.at.get(mesh);if(s){s.page.V.give(s.v,s.n);s.page.I.give(s.i,s.k);this.at.delete(mesh)}}
 // What nobody has seen for a while moves out, as in the renderer's own store.
 sweep(frame,keep){
  for(const [mesh,s] of this.at)if(frame-s.used>keep)this.drop(mesh)
  const g=this.g;if(this.pages.length>2)this.pages=this.pages.filter((p,i)=>{if(i<2||!p.V.empty)return true;g.deleteVertexArray(p.vao);g.deleteBuffer(p.v);g.deleteBuffer(p.i);return false})
 }
}
