'use strict';
(() => {
  const {$,$$,esc,icon,state,persist,notify,t}=XP;
  const FOLDERS=[['inbox',t("text_inbox")],['outbox',t("text_outbox")],['sent',t("text_sent_items")],['deleted',t("text_deleted_items")],['drafts',t("text_drafts")]];
  const CONTACTS=[[t("text_anna_kovacs"),'anna@netkapu.hu'],[t("text_peter_nagy"),'peter.nagy@freemail.hu'],[t("text_pc_bazar_customer_service"),'info@pcbazar.hu'],[t("text_netklub_forum"),'forum@netklub.hu']];
  const stamp=date=>`${date.getFullYear()}.%m.%d. %H:%M`.replace('%m',String(date.getMonth()+1).padStart(2,'0')).replace('%d',String(date.getDate()).padStart(2,'0')).replace('%H',String(date.getHours()).padStart(2,'0')).replace('%M',String(date.getMinutes()).padStart(2,'0'));

  // The delivered post is fixed; only what the user did with it is remembered.
  const POST=[
    {id:'welcome',from:'Outlook Express',address:'support@netkapu.hu',subject:t("text_welcome_to_outlook_express"),ago:184,
     body:t("text_thank_you_for_choosing_outlook_express_this_folder_holds_the_messages_77ffd1d9")},
    {id:'netkapu',from:t("text_netkapu_newsletter"),address:'hirlevel@netkapu.hu',subject:t("text_this_week_s_picks_what_to_see_on_the_net"),ago:96,
     body:t("text_dear_subscriber_this_week_we_recommend_the_pc_magazine_round_up_on_hom_a70acfe5")},
    {id:'pcbazar',from:t("text_pc_bazar"),address:'info@pcbazar.hu',subject:t("text_your_order_is_ready_huf_129_900"),ago:51,
     body:t("text_dear_customer_your_home_pc_2400_configuration_is_ready_the_machine_com_d0426efd")},
    {id:'anna',from:t("text_anna_kovacs"),address:'anna@netkapu.hu',subject:t("text_re_plans_for_the_weekend"),ago:19,
     body:t("text_hi_saturday_works_for_me_too_if_there_is_time_left_we_could_look_at_th_1f3a065f")},
    {id:'forum',from:t("text_netklub_forum"),address:'forum@netklub.hu',subject:t("text_your_post_has_an_answer"),ago:6,
     body:t("text_somebody_replied_in_a_thread_you_are_watching_which_sound_card_is_wort_0d9e1f8f")}
  ];
  const NEW_POST={id:'later',from:t("text_peter_nagy"),address:'peter.nagy@freemail.hu',subject:t("text_the_pictures_are_up"),ago:0,
    body:t("text_hi_i_have_uploaded_the_summer_pictures_the_link_is_in_the_forum_messag_2f941a9a")};

  const store=()=>{
    if(!state.outlook||typeof state.outlook!=='object')state.outlook={read:[],moved:{},own:[],fetched:false};
    const box=state.outlook;
    if(!Array.isArray(box.read))box.read=[];
    if(!box.moved||typeof box.moved!=='object')box.moved={};
    if(!Array.isArray(box.own))box.own=[];
    if(!Array.isArray(box.importedIds))box.importedIds=[];
    return box;
  };
  // Which folder a message sits in, and how many unread each folder holds.
  const folderOf=(message,moved)=>moved[message.id]||message.folder||'inbox';
  function counts(messages,read,moved){
    const totals={};
    for(const [key] of FOLDERS)totals[key]={total:0,unread:0};
    for(const message of messages){
      const folder=folderOf(message,moved);
      if(!totals[folder])totals[folder]={total:0,unread:0};
      totals[folder].total++;
      if(!read.includes(message.id)&&folder!=='sent'&&folder!=='drafts')totals[folder].unread++;
    }
    return totals;
  }
  XP.mailboxCounts=counts;

  /* 控制台（control.html）发给 Outlook 的信：同源 localStorage 注入队列 dest='outlook'，
     回复投递回 xp-mail-reply-queue，控制台收件箱收取。 */
  const INJECT_KEY='xp-mail-inject-queue',REPLY_KEY='xp-mail-reply-queue';
  const sanitizeHtml=html=>{
    const d=document.createElement('div');d.innerHTML=String(html||'');
    d.querySelectorAll('script,style,iframe,object,embed,link,meta,form').forEach(n=>n.remove());
    d.querySelectorAll('*').forEach(n=>{
      if(!['BR','P','DIV','B','I','U','STRONG','EM','IMG','SPAN'].includes(n.tagName)){n.replaceWith(...n.childNodes);return;}
      const src=n.tagName==='IMG'?(n.getAttribute('src')||''):'';
      [...n.attributes].forEach(a=>n.removeAttribute(a.name));
      if(n.tagName==='IMG'){
        if(/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(src)&&src.length<3000000)n.setAttribute('src',src);else n.remove();
        n.setAttribute('style','max-width:100%');
      }
    });
    return d.innerHTML;
  };
  const cleanAttachments=list=>(Array.isArray(list)?list:[]).slice(0,5).filter(a=>a&&a.name)
    .map(a=>({name:String(a.name).slice(0,120),size:Number(a.size)||0,type:String(a.type||''),
      data:(typeof a.data==='string'&&a.data.startsWith('data:')&&a.data.length<3000000)?a.data:''}));
  const queuePush=(key,item)=>{
    let q;try{q=JSON.parse(localStorage.getItem(key)||'[]');}catch{q=[];}
    if(!Array.isArray(q))q=[];q.push(item);
    try{localStorage.setItem(key,JSON.stringify(q.slice(-50)));}catch{/* 忽略 */}
  };
  const newId=prefix=>prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  // 选图压缩成 data URL（正文插图/图片附件共用），超限回调 null
  const readFileData=(file,maxDim,cb)=>{
    if(!file)return cb(null);
    if(file.type&&file.type.startsWith('image/')){
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{
        URL.revokeObjectURL(url);
        const scale=Math.min(1,maxDim/Math.max(img.width,img.height));
        const c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        cb(c.toDataURL('image/jpeg',0.85));
      };
      img.onerror=()=>{URL.revokeObjectURL(url);cb(null);};
      img.src=url;
    }else{
      if(file.size>2*1024*1024)return cb(null);
      const r=new FileReader();r.onload=()=>cb(String(r.result||''));r.onerror=()=>cb(null);
      r.readAsDataURL(file);
    }
  };
  XP.oeReadFileData=readFileData;

  XP.register('outlook',()=>{
    if(XP.singleton('outlook'))return;
    const w=XP.createWindow({title:t("text_inbox_outlook_express"),icon:'mail',app:'outlook',className:'outlook-window',width:780,height:560,minWidth:470,minHeight:360});
    const box=store();
    let folder='inbox',selected=null,attachPreview=null;
    const importInjected=()=>{
      if(!XP.zhEdition)return 0; // 控制台注入只在中文系统
      let queue;try{queue=JSON.parse(localStorage.getItem(INJECT_KEY)||'[]');}catch{return 0;}
      if(!Array.isArray(queue)||!queue.length)return 0;
      const done=new Set(box.importedIds);let count=0;const rest=[];
      for(const q of queue){
        if(!q||q.dest!=='outlook'){rest.push(q);continue;}   // 给 QQ邮箱的留给 QQ邮箱收
        if(!q.id||done.has(q.id))continue;
        box.own.push({id:'inj-'+q.id,folder:'inbox',from:String(q.from||q.fromAddr||'未知发件人'),
          address:String(q.fromAddr||q.from||''),to:String(q.to||''),
          subject:String(q.subject||''),body:String(q.body||''),
          bodyHtml:q.bodyHtml?sanitizeHtml(q.bodyHtml):'',attachments:cleanAttachments(q.attachments),
          ctrl:{threadId:String(q.threadId||q.id),inReplyTo:String(q.id),
            from:String(q.from||''),fromAddr:String(q.fromAddr||''),to:String(q.to||'')},
          at:Number(q.time)||Date.now()});
        box.importedIds.push(q.id);count++;
      }
      try{localStorage.setItem(INJECT_KEY,JSON.stringify(rest));}catch{/* 忽略 */}
      if(count)save();
      return count;
    };
    const delivered=()=>{
      const now=Date.now();
      const post=box.fetched?[...POST,NEW_POST]:POST;
      return [...post.map(m=>({...m,folder:'inbox',date:new Date(now-m.ago*3600000)})),
              ...box.own.filter(m=>XP.zhEdition||(!m.ctrl&&!String(m.id).startsWith('inj-'))).map(m=>({...m,date:new Date(m.at)}))];
    };
    const messages=()=>delivered().filter(m=>folderOf(m,box.moved)===folder)
      .sort((a,b)=>b.date-a.date);
    const current=()=>delivered().find(m=>m.id===selected);
    const save=()=>{persist();document.dispatchEvent(new CustomEvent('xp-mail-changed'));};

    XP.menubar(w,{
      [t("text_file")]:()=>[{label:t("text_new_message"),action:()=>compose()},{label:t("text_open_folder"),disabled:true},null,{label:t("text_exit"),action:()=>w.close()}],
      [t("text_edit")]:()=>[{label:t("text_delete"),disabled:!selected,action:remove},{label:t("text_mark_as_read"),disabled:!selected,action:()=>{markRead(selected);render();}},{label:t("text_mark_all_as_read"),action:()=>{delivered().forEach(m=>markRead(m.id));render();}}],
      [t("text_view")]:()=>FOLDERS.map(([key,label])=>({label,checked:folder===key,action:()=>{folder=key;selected=null;render();}})),
      [t("text_tools")]:[{label:t("text_send_and_receive"),action:receive},{label:t("text_address_book"),action:()=>XP.dialog(t("text_address_book"),CONTACTS.map(([name,address])=>`${name}\n${address}`).join('\n\n'))},{label:t("text_accounts"),action:()=>XP.dialog(t("text_internet_accounts"),t("text_mail_account_netkapu_hu_server_mail_netkapu_hu_pop3_user")+(state.user||t("text_administrator")).toLowerCase().replace(/\s+/g,'.')+t("text_outgoing_mail_goes_through_smtp_netkapu_hu"))}],
      [t("text_message")]:()=>[{label:t("text_new_message"),action:()=>compose()},{label:t("text_reply_to_the_sender"),disabled:!selected,action:()=>{const m=current();if(m)compose({to:m.address,subject:/^re:/i.test(m.subject)?m.subject:`Re: ${m.subject}`,quote:m,ctrl:m.ctrl||null,mode:'reply'});}},{label:t("text_forward_737edd41"),disabled:!selected,action:()=>{const m=current();if(m)compose({subject:`Fw: ${m.subject}`,quote:m,ctrl:m.ctrl||null,mode:'forward',attachments:m.attachments||[]});}}],
      [t("text_help")]:[{label:t("text_about_outlook_express"),action:()=>XP.dialog('Outlook Express',t("text_microsoft_outlook_express_6_version_6_00_2900_5512_your_mail_and_your_29719d44"))}]
    });

    const toolbar=document.createElement('div');toolbar.className='toolbar';
    toolbar.innerHTML=`<button data-mail="new">${icon('mail')}<span class="toolbar-label">${esc(t("text_new_mail"))}</span></button><span class="toolbar-separator"></span><button data-mail="reply">${icon('back')}<span class="toolbar-label">${esc(t("text_reply"))}</span></button><button data-mail="forward">${icon('forward')}<span class="toolbar-label">${esc(t("text_forward_737edd41"))}</span></button><span class="toolbar-separator"></span><button data-mail="delete">${icon('recycle')}<span class="toolbar-label">${esc(t("text_delete"))}</span></button><button data-mail="receive">${icon('refresh')}<span class="toolbar-label">${esc(t("text_send_recv"))}</span></button><button data-mail="addresses">${icon('addressbook')}<span class="toolbar-label">${esc(t("text_addresses"))}</span></button>`;
    w.body.append(toolbar);

    const shell=document.createElement('div');shell.className='outlook-shell';
    shell.innerHTML=`<aside class="oe-side"><div class="oe-tree"></div><div class="oe-contacts"><h3>${esc(t("text_contacts"))}</h3><ul></ul></div></aside><div class="oe-main"><div class="oe-list"></div><div class="oe-preview"></div></div>`;
    w.body.append(shell);
    const bar=XP.status(w,t("text_0_messages"),t("text_connected"));

    function markRead(id){if(!box.read.includes(id)){box.read.push(id);save();}}
    function remove(){
      if(!selected)return;
      box.moved[selected]=folder==='deleted'?'gone':'deleted';
      if(box.moved[selected]==='gone')box.own=box.own.filter(m=>m.id!==selected);
      selected=null;save();render();
    }
    function receive(){
      const got=importInjected();
      if(got){folder='inbox';render();notify('Outlook Express',`您收到 ${got} 封新邮件`);return;}
      if(!box.fetched){
        box.fetched=true;save();render();
        notify('Outlook Express',t("text_one_new_message_has_arrived"));
        return;
      }
      XP.dialog('Outlook Express',t("text_no_new_messages_last_checked_just_now"));
    }
    function compose({to='',subject='',quote=null,ctrl=null,mode='new',attachments=[]}={}){
      const c=XP.createWindow({title:t("text_new_message"),icon:'mail',app:'outlook-compose',className:'outlook-window',width:560,height:460,minWidth:380,minHeight:300});
      const quoted=quote?t("text_original_message_from_from_address_subject_subject_body",{from:quote.from,address:quote.address,subject:quote.subject,body:quote.body}):'';
      const form=document.createElement('div');form.className='oe-compose';
      const atts=cleanAttachments(attachments);
      form.innerHTML=XP.zhEdition?`<label><span>${esc(t("text_to"))}</span><input type="text" name="to" value="${esc(to)}" placeholder="${esc(t("text_someone_netkapu_hu"))}"></label><label><span>${esc(t("text_subject_b46fe40f"))}</span><input type="text" name="subject" value="${esc(subject)}"></label><div class="oe-compose-tools"><button type="button" class="xp-button" data-insert-img>插入图片</button><label class="xp-button oe-attach-btn">添加附件<input type="file" data-attach-file multiple hidden></label><span class="oe-attach-list"></span></div><div class="oe-editor" contenteditable="true" aria-label="${esc(t("text_message_body"))}"></div><div class="button-row"><button class="xp-button primary" data-send>${esc(t("text_send_to"))}</button><button class="xp-button" data-draft>${esc(t("text_save_as_draft"))}</button><button class="xp-button" data-cancel>${esc(t("text_cancel"))}</button></div><input type="file" data-img-file accept="image/*" hidden>`:`<label><span>${esc(t("text_to"))}</span><input type="text" name="to" value="${esc(to)}" placeholder="${esc(t("text_someone_netkapu_hu"))}"></label><label><span>${esc(t("text_subject_b46fe40f"))}</span><input type="text" name="subject" value="${esc(subject)}"></label><textarea name="body" aria-label="${esc(t("text_message_body"))}">${esc(quoted)}</textarea><div class="button-row"><button class="xp-button primary" data-send>${esc(t("text_send_to"))}</button><button class="xp-button" data-draft>${esc(t("text_save_as_draft"))}</button><button class="xp-button" data-cancel>${esc(t("text_cancel"))}</button></div>`;
      c.body.append(form);
      const editor=$('.oe-editor',form);
      if(editor)editor.innerHTML=quoted?esc(quoted).replace(/\n/g,'<br>'):'';
      const renderAtts=()=>{
        const listEl=$('.oe-attach-list',form);if(!listEl)return;
        listEl.innerHTML=atts.map((a,i)=>`📎${esc(a.name)} <button type="button" data-del-att="${i}">删除</button>`).join('　');
      };
      renderAtts();
      const read=()=>({to:$('[name=to]',form).value.trim(),subject:$('[name=subject]',form).value.trim(),
        body:editor?editor.innerText.replace(/\n{3,}/g,'\n\n').trim():$('[name=body]',form).value.trim(),
        bodyHtml:editor?sanitizeHtml(editor.innerHTML):''});
      const route=(draft)=>{
        if(!XP.zhEdition)return; // 控制台/QQ邮箱路由只在中文系统
        // 回复控制台的信 / 转发回控制台发件人 -> 控制台收件箱
        if(ctrl&&(mode==='reply'||draft.to===ctrl.fromAddr)){
          queuePush(REPLY_KEY,{id:newId('r'),dest:'outlook',threadId:ctrl.threadId||'',inReplyTo:ctrl.inReplyTo||'',
            from:state.user||t("text_administrator"),fromAddr:ctrl.to||'annie@outlook.com',
            to:ctrl.from||'',toAddr:ctrl.fromAddr||draft.to,
            subject:draft.subject,body:draft.body,bodyHtml:draft.bodyHtml,
            attachments:cleanAttachments(atts),time:Date.now()});
          return;
        }
        // 写/转发给 QQ邮箱地址 -> QQ邮箱收件箱
        if(/@qq\.com$/i.test(draft.to)){
          const id=newId('c');
          queuePush(INJECT_KEY,{id,dest:'qq',threadId:ctrl&&mode==='forward'?ctrl.threadId:id,inReplyTo:'',
            from:state.user||t("text_administrator"),fromAddr:(ctrl&&ctrl.to)||'annie@outlook.com',to:draft.to,
            subject:draft.subject,body:draft.body,bodyHtml:draft.bodyHtml,
            attachments:cleanAttachments(atts),time:Date.now()});
        }
      };
      const put=(target)=>{
        const draft=read();
        if(target==='sent'&&!draft.to){XP.dialog('Outlook Express',t("text_enter_at_least_one_recipient"),{icon:'error'});return;}
        box.own.push({id:`own-${Date.now().toString(36)}`,folder:target,from:state.user||t("text_administrator"),address:draft.to||t("text_no_recipient"),
          to:draft.to,subject:draft.subject||t("text_no_subject"),body:draft.body,bodyHtml:draft.bodyHtml,
          attachments:cleanAttachments(atts),ctrl:ctrl||null,at:Date.now()});
        save();c.close();
        if(target==='sent'){route(draft);notify('Outlook Express',t("text_the_message_has_been_sent"));}
        folder=target;selected=null;render();
      };
      form.onclick=e=>{
        if(e.target.hasAttribute?.('data-send'))put('sent');
        if(e.target.hasAttribute?.('data-draft'))put('drafts');
        if(e.target.hasAttribute?.('data-cancel'))c.close();
        if(e.target.hasAttribute?.('data-insert-img'))$('[data-img-file]',form).click();
        const del=e.target.closest?.('[data-del-att]');
        if(del){atts.splice(Number(del.dataset.delAtt),1);renderAtts();}
      };
      const imgFile=$('[data-img-file]',form);if(imgFile)imgFile.onchange=e=>{
        const file=e.target.files[0];e.target.value='';
        readFileData(file,1200,data=>{
          if(!data){XP.dialog('Outlook Express','图片读取失败或太大。',{icon:'error'});return;}
          editor.focus();
          document.execCommand('insertHTML',false,`<img src="${data}" style="max-width:100%"><br>`);
        });
      };
      const attFile=$('[data-attach-file]',form);if(attFile)attFile.onchange=e=>{
        const files=[...e.target.files];e.target.value='';
        files.forEach(file=>{
          if(file.size>2*1024*1024&&!(file.type||'').startsWith('image/')){
            XP.dialog('Outlook Express',`附件「${file.name}」超过 2MB，不能添加。`,{icon:'error'});return;
          }
          readFileData(file,1600,data=>{
            if(!data||data.length>2800000){XP.dialog('Outlook Express',`附件「${file.name}」太大（限 2MB），不能添加。`,{icon:'error'});return;}
            atts.push({name:file.name,size:Math.round(data.length*3/4),type:file.type||'',data});
            renderAtts();
          });
        });
      };
      setTimeout(()=>{const f=$(to?'[name=subject]':'[name=to]',form);f.focus();},0);
      return c;
    }

    function render(){
      const all=delivered(),totals=counts(all,box.read,box.moved),list=messages();
      const name=FOLDERS.find(([key])=>key===folder)?.[1]||t("text_inbox");
      w.setTitle(`${name} – Outlook Express`);
      $('.oe-tree',shell).innerHTML=`<h3>${esc(t("text_local_folders"))}</h3><ul>${FOLDERS.map(([key,label])=>{
        const unread=totals[key]?.unread||0;
        return `<li><button class="${key===folder?'active':''}" data-folder="${key}">${icon(key==='deleted'?'recycle':'mail')}<span>${esc(label)}${unread?` (${unread})`:''}</span></button></li>`;
      }).join('')}</ul>`;
      $('.oe-contacts ul',shell).innerHTML=CONTACTS.map(([person,address])=>`<li><button data-contact="${esc(address)}">${esc(person)}</button></li>`).join('');
      $('.oe-list',shell).innerHTML=list.length
        ?`<table><thead><tr><th>${esc(t("text_from"))}</th><th>${esc(t("text_subject"))}</th><th>${esc(t("text_received"))}</th></tr></thead><tbody>${list.map(m=>{
          const unread=!box.read.includes(m.id)&&folder!=='sent'&&folder!=='drafts';
          return `<tr class="${m.id===selected?'selected':''} ${unread?'unread':''}" data-message="${esc(m.id)}"><td>${esc(m.from)}</td><td>${esc(m.subject)}</td><td>${stamp(m.date)}</td></tr>`;
        }).join('')}</tbody></table>`
        :`<p class="oe-empty">${esc(t("text_there_are_no_messages_in_this_folder"))}</p>`;
      const message=current();
      const thread=XP.zhEdition&&message&&message.ctrl&&message.ctrl.threadId
        ?delivered().filter(x=>x.ctrl&&x.ctrl.threadId===message.ctrl.threadId&&x.id!==message.id)
          .sort((a,b)=>a.date-b.date):[];
      $('.oe-preview',shell).innerHTML=message
        ?`<header><b>${esc(message.subject)}</b><span>${esc(t("text_from_name_address",{name:message.from,address:message.address}))}</span><span>${esc(t("text_date_date",{date:stamp(message.date)}))}</span>${
          XP.zhEdition&&message.attachments&&message.attachments.length?`<span>附件：${message.attachments.map((a,i)=>`📎<button type="button" data-attach="${i}" style="background:none;border:0;padding:0;color:#1a4f9e;text-decoration:underline;cursor:pointer;font:inherit">${esc(a.name)}</button>（${Math.max(1,Math.round((a.size||0)/1024))}K）${a.data?` <a href="${a.data}" download="${esc(a.name)}">下载</a>`:''}`).join('　')}</span>`:''}</header>${
          XP.zhEdition&&message.bodyHtml?`<div class="oe-body-html">${sanitizeHtml(message.bodyHtml)}</div>`:`<pre>${esc(message.body)}</pre>`}${
          attachPreview&&message.attachments&&message.attachments[attachPreview.i]
            ?`<div style="margin-top:10px;border:1px solid #b8c8da;padding:8px;background:#fbfdff"><b>附件预览：${esc(message.attachments[attachPreview.i].name)}</b><br>${
              /^image\//.test(message.attachments[attachPreview.i].type||'')&&message.attachments[attachPreview.i].data
                ?`<img src="${message.attachments[attachPreview.i].data}" style="max-width:100%">`
                :message.attachments[attachPreview.i].data
                  ?`此文件不能直接预览，<a href="${message.attachments[attachPreview.i].data}" download="${esc(message.attachments[attachPreview.i].name)}">点此下载</a>后查看。`
                  :'此附件只有文件名记录，没有文件内容。'}</div>`:''}${
          thread.length?`<div style="margin-top:14px;border-top:1px dashed #b8c8da;padding-top:8px"><b>对话记录（共 ${thread.length+1} 封）</b>${thread.map(x=>`<div style="margin:6px 0"><button type="button" data-thread="${esc(x.id)}" style="background:none;border:0;padding:0;color:#1a4f9e;text-decoration:underline;cursor:pointer;font:inherit">${esc(x.subject)}</button> <span style="color:#666">${esc(x.folder==='sent'?'我':x.from)}　${stamp(x.date)}</span><div style="color:#666;white-space:pre-wrap;word-break:break-word">${esc(String(x.body||'').slice(0,200))}</div></div>`).join('')}</div>`:''}`
        :`<p class="oe-empty">${esc(t("text_select_a_message_to_read_it"))}</p>`;
      const inbox=totals[folder]||{total:0,unread:0};
      $('span',bar).textContent=t("text_total_message_s_unread_unread",{total:inbox.total,unread:inbox.unread});
      $('.status-part',bar).textContent=t("text_connected_mail_netkapu_hu");
    }

    shell.onclick=e=>{
      const folderButton=e.target.closest('[data-folder]');
      if(folderButton){folder=folderButton.dataset.folder;selected=null;render();return;}
      const att=e.target.closest('[data-attach]');
      if(att){const i=Number(att.dataset.attach);
        attachPreview=attachPreview&&attachPreview.i===i?null:{i};render();return;}
      const th=e.target.closest('[data-thread]');
      if(th){const m=delivered().find(x=>x.id===th.dataset.thread);
        if(m){folder=folderOf(m,box.moved);selected=m.id;attachPreview=null;markRead(selected);render();}return;}
      const row=e.target.closest('[data-message]');
      if(row){selected=row.dataset.message;attachPreview=null;markRead(selected);render();return;}
      const contact=e.target.closest('[data-contact]');
      if(contact)compose({to:contact.dataset.contact});
    };
    toolbar.onclick=e=>{
      const action=e.target.closest('[data-mail]')?.dataset.mail;
      const message=current();
      if(action==='new')compose();
      if(action==='reply'&&message)compose({to:message.address,subject:/^re:/i.test(message.subject)?message.subject:`Re: ${message.subject}`,quote:message,ctrl:message.ctrl||null,mode:'reply'});
      if(action==='forward'&&message)compose({subject:`Fw: ${message.subject}`,quote:message,ctrl:message.ctrl||null,mode:'forward',attachments:message.attachments||[]});
      if(action==='delete')remove();
      if(action==='receive')receive();
      if(action==='addresses')XP.dialog(t("text_address_book"),CONTACTS.map(([person,address])=>`${person}\n${address}`).join('\n\n'));
    };
    importInjected();
    const onStorage=e=>{
      if(e.key!==INJECT_KEY)return;
      const got=importInjected();
      if(got){render();notify('Outlook Express',`您收到 ${got} 封新邮件`);}
    };
    window.addEventListener('storage',onStorage);
    w.cleanup.push(()=>window.removeEventListener('storage',onStorage));
    render();
    return w;
  });
})();
