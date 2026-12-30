// Uploads page for the admin panel
import {parseText,parseCSV,parseTheory,problem} from "./parse-questions.js";
export function uploads({db,fs,esc,box,logged,getMe,$}){
  const {collection,doc,getDocs,writeBatch,serverTimestamp,query,where}=fs;
  let kind="Questions",draft=[];
  const list=async(name,field,value)=>(await getDocs(field?query(collection(db,name),where(field,"==",value)):collection(db,name))).docs.filter(d=>!d.data().hidden);
  async function save(name,data,action){const b=writeBatch(db);b.set(doc(collection(db,name)),{...data,by:getMe(),at:serverTimestamp(),logId:logged(b,action)});await b.commit()}
  const item=(name,d,title,note)=>box('<b>'+esc(title)+'</b><small>'+esc(note)+'</small><button class="btn red" data-up="remove" data-col="'+name+'" data-id="'+esc(d.id)+'">Remove</button> <button class="btn" data-up="edit" data-col="'+name+'" data-id="'+esc(d.id)+'">Edit</button>');
  const input=(id,ph)=>'<input id="'+id+'" placeholder="'+ph+'">';
  const area=(id,ph)=>'<textarea id="'+id+'" rows="7" placeholder="'+ph+'"></textarea>';
  const btn=(act,label)=>'<button class="btn" data-up="'+act+'">'+label+'</button><br><br>';
  const select=(id,opts)=>'<select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>').join("")+'</select>';

  async function render(){
    let h=box([["Exams",["Questions","Theory & Practical","Exam settings"]],["Home page",["Banners","Events"]],["Study",["Library books","Novel summaries","Syllabus","Lesson notes","Videos","Subject combinations","Institutions"]]]
      .map(g=>'<small style="margin:0 0 8px">'+g[0]+'</small><div class="pills">'+g[1].map(k=>'<button data-up="kind" class="'+(k===kind?"on":"")+'">'+k+'</button>').join("")+'</div>').join(""));
    if(kind==="Questions"){
      const added=await list("subjects"),sets=await list("questions");
      const names=[...new Set(["English","Maths","Physics","Chemistry","Biology","Economics","Government","CRS",...added.map(d=>d.data().name)])];
      h+=box('<h3>1. Choose exam and subject</h3>'+select("ex",[["JAMB","JAMB"],["WAEC","WAEC"]])+select("sub",names.map(s=>[s,s]))
        +'<details><summary style="cursor:pointer;font-weight:700;color:#15803D">Add or manage subjects</summary><br>'+input("ns","New subject name")+btn("subject","Add subject")+added.map(d=>item("subjects",d,d.data().name,sets.some(q=>q.data().subject===d.data().name)?"Has questions":"No questions yet. Hidden from students.")).join("")+'</details>'
        +'<h3 style="margin:16px -16px 12px;border-top:1px solid #F3F0EA">2. Add questions</h3><p style="margin-bottom:8px">Choose a file, or paste below.</p><input type="file" id="file" accept=".txt,.csv,.docx">'+area("raw","1. Question\nA. Option\nB. Option\nAnswer: A\nExplanation: why (optional)")+btn("split","Split into questions"))+'<div id="preview"></div>';
      const groups={};sets.forEach(d=>{const x=d.data();(groups[x.exam+" · "+x.subject]=groups[x.exam+" · "+x.subject]||[]).push(d)});
      h+='<h3 style="margin:0 0 10px;padding:0;border:0">Saved questions</h3>'+(Object.keys(groups).sort().map(k=>box('<details><summary style="cursor:pointer;font-weight:700">'+esc(k)+' · '+groups[k].reduce((n,d)=>n+d.data().items.length,0)+' questions</summary><br>'+groups[k].map((d,n)=>item("questions",d,"Set "+(n+1),d.data().items.length+" questions")).join("")+'</details>')).join("")||box("Nothing saved yet."));
    }else if(kind==="Exam settings"){
      h+=box('<h3>Questions for Premium students</h3><p>Free students always get 10 per subject.</p>'+select("se",[["JAMB","JAMB"],["WAEC","WAEC"]])+'English questions<input id="sen" type="number" min="1" placeholder="e.g. 60">Questions for each other subject<input id="sn" type="number" min="1" placeholder="e.g. 40">'+btn("settings","Save settings"));
      const rows=(await list("materials","type",kind)).sort((a,b)=>(b.data().at?.seconds||0)-(a.data().at?.seconds||0));
      h+=rows.map(d=>item("materials",d,d.data().exam,d.data().english+" English · "+d.data().count+" per other subject")).join("");
    }else if(kind==="Theory & Practical"){
      h+=box('<h3>WAEC theory and practical</h3>'+select("tk",[["Theory","Theory"],["Practical","Practical"]])+input("ts","Subject, e.g. Biology")+area("tx","1. Question\nAnswer: model answer\nMarking: point 1; point 2\n2. Next question")+'Diagram (optional, only when saving one question)<input type="file" id="tp" accept="image/*">'+btn("theory","Save"));
      for(const t of ["Theory","Practical"])h+=(await list("materials","type",t)).map(d=>item("materials",d,t+" · "+d.data().subject,d.data().items.length+" questions")).join("");
    }else if(kind==="Subject combinations"||kind==="Institutions"){
      const combo=kind==="Institutions"?false:true,type=combo?"Combination":"Institution";
      h+=box('<p>One per line:<br><b>'+(combo?"Course | Subject, Subject, Subject, Subject":"Course | School | Cut-off | Requirements")+'</b></p>'+area("gx","Paste lines here")+btn("guide","Save"));
      h+=(await list("materials","type",type)).map(d=>item("materials",d,d.data().items.map(i=>i.course).slice(0,3).join(", "),d.data().items.length+" entries")).join("");
    }else if(kind==="Events"){
      h+=box('<h3>Countdown to an event</h3>'+input("et","Event, e.g. UTME begins")+'Date<input id="ed" type="date">Time (optional)<input id="eh" type="time">Background colour<input id="ec" type="color" value="#064E3B" style="height:48px">Background picture (optional)<input id="ei" type="file" accept="image/*">'+btn("event","Add event"));
      h+=(await list("materials","type","Event")).map(d=>item("materials",d,d.data().title,d.data().date)+'<button class="btn" data-up="bg" data-id="'+esc(d.id)+'">Apply the colour or picture above to this event</button><br><br>').join("");
    }else if(kind==="Banners"){
      h+=box('<h3>New homepage banner</h3>Picture, best at 1200 × 600<input type="file" id="pic" accept="image/*">Opens<select id="link"><option value="./announcements.html">Announcements</option><option value="./test.html">Test</option><option value="./study.html">Study</option><option value="./pay.html">Premium</option></select>'+btn("banner","Publish banner"));
      h+=box('<h3>How many banners show on the home page?</h3>'+select("bn",[1,2,3,4,5,6].map(x=>[x,x]))+btn("bcount","Save number"));
      h+=(await list("banners")).map(d=>box('<img src="'+esc(d.data().image)+'" style="width:100%;border-radius:10px" alt="Banner"><button class="btn red" data-up="remove" data-col="banners" data-id="'+esc(d.id)+'">Remove</button>')).join("");
    }else if(kind==="Library books"||kind==="Novel summaries"){const shelf=kind==="Library books"?"library":"summary";
      const books=(await list("books")).filter(d=>(d.data().shelf||"library")===shelf),chs=await list("chapters");
      h+=box('<h3>New book</h3>'+input("bt","Book title")+'Cover picture<input type="file" id="cover" accept="image/*">'+btn("book","Add book"));
      if(books.length)h+=box('<h3>Add a chapter</h3>'+select("bk",books.map(d=>[d.id,d.data().title]))+input("ct","Chapter title")+area("cb","Chapter content")+btn("chapter","Save chapter")+'<h3>Or upload a whole book</h3><p>Word or text file. Each chapter must start on its own line, e.g. Chapter 1: The Beginning</p><input type="file" id="bf" accept=".docx,.txt">'+btn("split","Split into chapters"));
      h+=books.map(d=>item("books",d,d.data().title,chs.filter(c=>c.data().bookId===d.id).length+" chapters")+'<button class="btn" data-up="move" data-id="'+esc(d.id)+'" data-to="'+(shelf==="library"?"summary":"library")+'">Move to '+(shelf==="library"?"Novel summaries":"Library books")+'</button><br><br>'+chs.filter(c=>c.data().bookId===d.id).map(c=>item("chapters",c,"↳ "+c.data().title,"Chapter")).join("")).join("");
    }else{
      const video=kind==="Videos";
      h+=box(input("mt","Title")+input("ms","Subject")+(video?input("mu","YouTube link"):area("mb","Content"))+btn("material","Save"));
      h+=(await list("materials","type",kind)).map(d=>item("materials",d,d.data().title,d.data().subject)).join("");
    }
    return h;
  }
  function preview(){
    const bad=draft.filter(problem).length;
    $("preview").innerHTML=box('<b>'+draft.length+' questions found</b><small>'+(bad?bad+" need fixing. Correct the text and split again.":"Check them, then save.")+'</small>')
     +draft.map((q,i)=>box('<b>Question '+(i+1)+'.</b> '+esc(q.q)+'<small>'+q.o.map((o,j)=>(j===q.a?"✔ ":"")+"ABCDE"[j]+". "+esc(o)).join("<br>")+(q.e?"<br><br>Explanation: "+esc(q.e):"")+'</small>'+(problem(q)?'<small style="color:#B91C1C">'+problem(q)+'</small>':""))).join("")
     +(draft.length&&!bad?btn("savequestions","Save all questions"):"");
  }
  const val=id=>$(id).value.trim();
  const need=(...v)=>{if(v.some(x=>!x))throw new Error("Fill in every field")};
  const shrink=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=300;c.height=Math.min(450,300*img.height/img.width);c.getContext("2d").drawImage(img,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.75))};img.onerror=()=>no(new Error("Could not read that picture"));img.src=URL.createObjectURL(file)});

  // crops to 2:1 and shrinks so it fits in the free database
  const wide=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=1200;c.height=600;const k=Math.max(1200/img.width,600/img.height);c.getContext("2d").drawImage(img,(1200-img.width*k)/2,(600-img.height*k)/2,img.width*k,img.height*k);ok(c.toDataURL("image/jpeg",.8))};img.onerror=()=>no(new Error("Could not read that picture"));img.src=URL.createObjectURL(file)});
  const lines=(text,combo)=>{const out=text.split("\n").map(x=>x.split("|").map(y=>y.trim())).filter(p=>p[0]).map(p=>combo?{course:p[0],subjects:(p[1]||"").split(",").map(x=>x.trim()).filter(Boolean)}:{course:p[0],school:p[1]||"",cutoff:p[2]||"",requirements:p[3]||""});
    if(!out.length||out.some(i=>combo?i.subjects.length!==4:!i.school||!i.cutoff))throw new Error(combo?"Each line needs a course and 4 subjects":"Each line needs a course, school and cut-off");return out};
  const chapters=text=>{const out=[];for(const line of text.split(/\r?\n/)){
    if(/^\s*(chapter|unit)\s+([0-9]+|[ivxl]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b.{0,80}$/i.test(line))out.push({title:line.trim(),body:""});
    else if(out.length)out[out.length-1].body+=line+"\n"}
    return out.map(c=>({title:c.title,body:c.body.trim()})).filter(c=>c.body)};
  // turns saved questions back into the upload layout so they can be edited as text
  const asText=items=>items.map((q,i)=>(i+1)+". "+q.q+"\n"+(q.o?q.o.map((o,j)=>"ABCDE"[j]+". "+o).join("\n")+"\nAnswer: "+"ABCDE"[q.a]+(q.e?"\nExplanation: "+q.e:""):"Answer: "+q.answer+(q.marking?"\nMarking: "+q.marking:""))).join("\n");
  async function edit(col,id){
    const snap=(await getDocs(collection(db,col))).docs.find(d=>d.id===id);if(!snap)return;
    const d=snap.data(),fields={};
    if(d.items&&d.type==="Combination")fields.text=d.items.map(i=>i.course+" | "+i.subjects.join(", ")).join("\n");
    else if(d.items&&d.type==="Institution")fields.text=d.items.map(i=>[i.course,i.school,i.cutoff,i.requirements].join(" | ")).join("\n");
    else if(d.items){if(d.exam)fields.exam=d.exam;fields.subject=d.subject;fields.text=asText(d.items)}
    else for(const k of ["name","title","subject","body","exam","date","time","color","english","count","link"])if(k in d)fields[k]=d[k];
    const wrap=document.createElement("div"),card=document.createElement("div");
    wrap.style.cssText="position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.5);overflow:auto;padding:16px";card.className="box";card.style.cssText="max-width:520px;margin:auto";
    const inputs={};
    for(const [k,v] of Object.entries(fields)){const label=document.createElement("label"),f=document.createElement(k==="text"||k==="body"?"textarea":"input");label.textContent=k;f.value=v;if(f.tagName==="TEXTAREA")f.rows=10;else if(["date","time","color"].includes(k))f.type=k;inputs[k]=f;card.append(label,f)}
    const pic="cover" in d?"cover":"image" in d?"image":null;let file;
    if(pic){file=document.createElement("input");file.type="file";file.accept="image/*";const label=document.createElement("label");label.textContent="New picture (optional)";card.append(label,file)}
    const button=(text,cls,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.className=cls;b.style.marginRight="8px";b.onclick=fn;card.append(b)};
    await new Promise(done=>{
      button("Save changes","btn",async()=>{try{
        const change={};for(const k in inputs){const v=inputs[k].value.trim();change[k]=k==="english"||k==="count"?Math.max(1,Math.floor(+v)||1):v}
        if("text" in change){const t=change.text;delete change.text;
          if(d.type==="Combination"||d.type==="Institution")change.items=lines(t,d.type==="Combination");
          else if(col==="questions"){change.items=parseText(t);if(!change.items.length||change.items.some(problem))throw new Error("Every question needs options and an answer")}
          else{const parsed=parseTheory(t);if(!parsed.length||parsed.some(i=>!i.answer))throw new Error("Every question needs an Answer: line");change.items=parsed.map((q,i)=>d.items[i]?.image?{...q,image:d.items[i].image}:q)}}
        if(file?.files[0])change[pic]=pic==="cover"?await shrink(file.files[0]):await wide(file.files[0]);
        const w=writeBatch(db);w.update(doc(db,col,id),{...change,logId:logged(w,"edited an item in "+col)});await w.commit();wrap.remove();done()
      }catch(e){alert("Not saved: "+(e.code||e.message))}});
      button("Cancel","btn red",()=>{wrap.remove();done()});
      wrap.append(card);document.body.append(wrap);
    });
  }
  async function click(b,refresh){
    const act=b.dataset.up;
    if(act==="kind"){kind=b.textContent;draft=[];return refresh()}
    if(act==="split"&&kind==="Questions"){
      const f=$("file").files[0];let text=val("raw"),csv=false;
      if(!text&&f){
        if(/\.docx$/i.test(f.name))text=(await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;
        else{text=await f.text();csv=/\.csv$/i.test(f.name)}
      }
      need(text);draft=(csv?parseCSV:parseText)(text);return preview();
    }
    if(act==="savequestions"){if(JSON.stringify(draft).length>900000)throw new Error("Too many at once. Upload in smaller parts.");
      await save("questions",{exam:val("ex"),subject:val("sub"),items:draft},"uploaded "+draft.length+" "+val("sub")+" questions");draft=[]}
    if(act==="banner"){const f=$("pic").files[0];need(f);await save("banners",{image:await wide(f),link:val("link")},"published a banner")}
    if(act==="settings"){const [english,count]=["sen","sn"].map(i=>Math.floor(+val(i)));
      if(!(english>0&&count>0))throw new Error("Enter both numbers");
      await save("materials",{type:"Exam settings",exam:val("se"),english,count},"changed "+val("se")+" exam settings")}
    if(act==="theory"){const items=parseTheory(val("tx")),subject=val("ts"),type=val("tk"),f=$("tp").files[0];need(subject);
      if(!items.length||items.some(i=>!i.answer))throw new Error("Number each question and give it an Answer: line");
      if(f){if(items.length!==1)throw new Error("Add a diagram to one question at a time");items[0].image=await wide(f)}
      await save("materials",{type,subject,items},"uploaded "+items.length+" "+subject+" "+type+" questions");alert(items.length+" saved")}
    if(act==="move"){const w=writeBatch(db);w.update(doc(db,"books",b.dataset.id),{shelf:b.dataset.to,logId:logged(w,"moved a book")});await w.commit()}
    if(act==="event"){need(val("et"),val("ed"));const f=$("ei").files[0];await save("materials",{type:"Event",title:val("et"),date:val("ed"),time:val("eh"),color:val("ec"),image:f?await wide(f):""},"added event "+val("et"))}
    if(act==="bg"){const f=$("ei").files[0],w=writeBatch(db);w.update(doc(db,"materials",b.dataset.id),{color:val("ec"),image:f?await wide(f):"",logId:logged(w,"changed an event background")});await w.commit()}
    if(act==="bcount"){await save("materials",{type:"Banner settings",count:+val("bn")},"set "+val("bn")+" home banners");alert("Saved")}
    if(act==="edit"){await edit(b.dataset.col,b.dataset.id);return refresh()}
    if(act==="guide"){const combo=kind==="Subject combinations",items=lines(val("gx"),combo);await save("materials",{type:combo?"Combination":"Institution",items},"added "+items.length+" "+kind)}
    if(act==="split"&&kind!=="Questions"){const f=$("bf").files[0];need(f);
      const text=/\.docx$/i.test(f.name)?(await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value:await f.text();
      const list=chapters(text);if(!list.length)throw new Error("No chapter headings found");
      if(!await ask("Save "+list.length+" chapters? First: "+list[0].title))return;
      const bookId=val("bk");let n=0;for(const c of list)await save("chapters",{bookId,n:++n,title:c.title,body:c.body},"added chapter "+c.title);
      alert(list.length+" chapters saved")}
    if(act==="subject"){need(val("ns"));await save("subjects",{name:val("ns")},"added subject "+val("ns"))}
    if(act==="book"){const f=$("cover").files[0];need(val("bt"),f);await save("books",{shelf:kind==="Library books"?"library":"summary",title:val("bt"),cover:await shrink(f)},"added book "+val("bt"))}
    if(act==="chapter"){need(val("ct"),val("cb"));await save("chapters",{bookId:val("bk"),title:val("ct"),body:val("cb")},"added chapter "+val("ct"))}
    if(act==="material"){const video=kind==="Videos",body=val(video?"mu":"mb");need(val("mt"),val("ms"),body);
      if(video&&!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(body))throw new Error("Paste a YouTube link");
      await save("materials",{type:kind,title:val("mt"),subject:val("ms"),body},"added "+kind+": "+val("mt"))}
    if(act==="remove"){if(!await ask("Remove this?"))return;const w=writeBatch(db);w.update(doc(db,b.dataset.col,b.dataset.id),{hidden:true,logId:logged(w,"removed from "+b.dataset.col)});await w.commit()}
    await refresh();
  }
  return {render,click};
}
