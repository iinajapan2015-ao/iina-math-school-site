// IINA「わかった！」シリーズ 申込フォーム
(function(){
  // 送信先：お問い合わせフォームと同じ Google Apps Script（main.js の CONTACT_API_URL と同じ）
  var API='https://script.google.com/macros/s/AKfycbyxf1iTu1qwW6YUKmMaJ3W5UqzMsobVhG7QNC3WLldG-Y_wy_689tmw1uTspNeAUj07/exec';
  var LINE='https://lin.ee/YGo940D';

  // 12月特典：2027年1月1日 0:00（日本時間）以降は表示しない
  var BONUS_END=Date.UTC(2026,11,31,15,0,0); // = 2027-01-01 00:00 JST
  function bonusActive(){return Date.now()<BONUS_END;}
  if(!bonusActive()){document.querySelectorAll('[data-dec-bonus]').forEach(function(el){el.remove();});}

  var form=document.getElementById('kz-form'); if(!form) return;
  var units=[].slice.call(form.querySelectorAll('input[name="units"]'));
  var totalEl=form.querySelector('[data-kz-total]'), payNote=form.querySelector('[data-kz-paynote]');
  var btn=form.querySelector('button[type="submit"]'), label=form.querySelector('[data-kz-label]');
  var box=form.querySelector('[data-kz-status]'), bTitle=form.querySelector('[data-kz-title]'), bMsg=form.querySelector('[data-kz-msg]');
  var done=document.querySelector('[data-kz-done]');
  var sending=false;

  function yen(n){return n.toLocaleString('ja-JP');}
  function chosen(){return units.filter(function(u){return u.checked;});}
  function calc(){
    var c=chosen(), total=0, paid=0;
    c.forEach(function(u){var p=+u.dataset.price||0; total+=p; if(!u.hasAttribute('data-free')) paid++;});
    return {list:c,total:total,paid:paid};
  }
  function refresh(){
    var r=calc();
    totalEl.textContent=yen(r.total);
    // 無料の鶴亀算だけを選んでいるときは、支払い方法の表示を隠す
    payNote.hidden=(r.list.length>0&&r.paid===0);
  }
  units.forEach(function(u){u.addEventListener('change',refresh);});
  refresh();

  function show(type,t,m){box.hidden=false;box.dataset.status=type;bTitle.textContent=t;bMsg.textContent=m;}
  function hide(){box.hidden=true;box.removeAttribute('data-status');bTitle.textContent='';bMsg.textContent='';}
  function fail(msg,el){
    show('error','入力内容を確認してください。',msg);
    if(el){el.scrollIntoView({behavior:'smooth',block:'center'}); setTimeout(function(){el.focus({preventScroll:true});},300);}
    return null;
  }

  function validate(){
    var f=form.elements;
    var name=f.name.value.trim(), email=f.email.value.trim();
    if(!name) return fail('保護者さまのお名前を入力してください。',f.name);
    if(!email) return fail('メールアドレスを入力してください。',f.email);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('メールアドレスの形式が正しくありません。もう一度ご確認ください。',f.email);
    var r=calc();
    if(!r.list.length) return fail('ご希望の教材を1つ以上選んでください。',units[0]);
    if(!f.agree.checked) return fail('ご注意事項への同意にチェックを入れてください。',f.agree);
    var bonus=(r.paid>0&&bonusActive())?'あり':'なし';
    var lines=r.list.map(function(u){return '・'+u.value+(u.hasAttribute('data-free')?'（無料）':'（2,980円）');});
    var grade=f.grade.value||'未回答', note=f.note.value.trim()||'なし';
    var message=[
      '【教材のお申し込み】',
      'お名前：'+name,
      'メール：'+email,
      '教材：',
      lines.join('\n'),
      '合計（税込）：'+yen(r.total)+'円',
      'お支払い：'+(r.paid>0?'銀行振込':'なし（無料のみ）'),
      '12月特典：'+bonus,
      '学年：'+grade,
      'ご質問・単元リクエストなど：'+note
    ].join('\n');
    return {email:email,course:'教材のお申し込み',message:message};
  }

  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    if(sending) return;               // 連打しても1回だけ送る
    hide();
    var payload=validate(); if(!payload) return;
    sending=true; btn.disabled=true; label.textContent='送信中…';
    fetch(API,{method:'POST',body:JSON.stringify(payload)})
      .then(function(r){
        if(!r.ok) throw new Error('status '+r.status);
        form.hidden=true; done.hidden=false;
        done.scrollIntoView({behavior:'smooth',block:'center'}); done.focus({preventScroll:true});
      })
      .catch(function(err){
        console.error(err);
        show('error','送信できませんでした。','通信の状態をご確認のうえ、もう一度「申し込む」を押してください。うまくいかない場合は、LINE（'+LINE+'）からご連絡ください。入力した内容はそのまま残っています。');
        sending=false; btn.disabled=false; label.textContent='申し込む';
      });
  });
})();
