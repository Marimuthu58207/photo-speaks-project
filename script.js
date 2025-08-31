/* Small client-side app logic using localStorage for demo */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const store = {
  set(k,v){ localStorage.setItem(k, JSON.stringify(v)); },
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
  },
  remove(k){ localStorage.removeItem(k); }
};

document.addEventListener('DOMContentLoaded', () => {
  // Footer year
  const y = $('#year'); if(y) y.textContent = new Date().getFullYear();

  // Signup
  const signupForm = $('#signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const name = $('#signupName').value.trim();
      const email = $('#signupEmail').value.trim().toLowerCase();
      const password = $('#signupPassword').value;
      const err = $('#signupError');

      if (!name || !email || password.length < 6) {
        err.classList.remove('hidden');
        err.textContent = 'Please fill fields. Password ≥ 6 chars.';
        return;
      }
      // check existing
      const users = store.get('users') || [];
      if (users.find(u=>u.email===email)){
        err.classList.remove('hidden'); err.textContent = 'Email already registered.';
        return;
      }
      users.push({name,email,password});
      store.set('users', users);
      err.classList.add('hidden');
      alert('Signup success — please log in.');
      window.location.href = 'login.html';
    });
  }

  // Login
  const loginForm = $('#loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = $('#loginEmail').value.trim().toLowerCase();
      const password = $('#loginPassword').value;
      const err = $('#loginError');
      const users = store.get('users') || [];
      const user = users.find(u => u.email === email && u.password === password);
      if (!user) {
        err.classList.remove('hidden'); err.textContent = 'Invalid email or password.';
        return;
      }
      err.classList.add('hidden');
      // set session
      store.set('currentUser', user);
      store.set('loggedIn', true);
      window.location.href = 'dashboard.html';
    });
  }

  // Protect and initialize dashboard / history / feedback
  const protectedPages = ['dashboard.html','history.html','feedback.html'];
  const path = location.pathname.split('/').pop();

  if (protectedPages.includes(path)) {
    const logged = store.get('loggedIn');
    const user = store.get('currentUser');
    if (!logged || !user) {
      alert('You must log in to view that page.');
      window.location.href = 'login.html';
      return;
    }
  }

  // Dashboard
  const uploadForm = $('#uploadForm');
  if (uploadForm) {
    const user = store.get('currentUser') || {name:'User', email:''};
    $('#userName').textContent = user.name || 'User';

    // preview input change:
    $('#photoUpload').addEventListener('change', (ev)=>{
      const f = ev.target.files[0];
      if(!f) return;
      const reader = new FileReader();
      reader.onload = ()=> {
        $('#previewImg').src = reader.result;
      };
      reader.readAsDataURL(f);
    });

    uploadForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const fileInput = $('#photoUpload');
      const text = $('#photoText').value.trim();
      if (!fileInput.files[0] || !text) {
        alert('Choose an image and type text.');
        return;
      }
      const reader = new FileReader();
      reader.onload = ()=> {
        const imgData = reader.result;
        // save into per-user history
        const key = 'history_' + (store.get('currentUser')?.email || 'guest');
        const list = store.get(key) || [];
        list.unshift({ id:Date.now(), image: imgData, text, created: new Date().toLocaleString() });
        store.set(key, list);
        $('#uploadMsg').classList.remove('hidden');
        setTimeout(()=> $('#uploadMsg').classList.add('hidden'), 1400);
        $('#previewText').textContent = text;
        // clear text
        $('#photoText').value = '';
      };
      reader.readAsDataURL(fileInput.files[0]);
    });
  }

  // History page render
  const hList = $('#historyList');
  if (hList) {
    const key = 'history_' + (store.get('currentUser')?.email || 'guest');
    const items = store.get(key) || [];
    const empty = $('#emptyHistory');
    if (!items.length) { empty.classList.remove('hidden'); }
    else {
      empty.classList.add('hidden');
      items.forEach(item=>{
        const card = document.createElement('div'); card.className='card-item';
        const img = document.createElement('img'); img.src = item.image;
        const body = document.createElement('div'); body.className='card-body';
        const p = document.createElement('p'); p.textContent = item.text;
        const meta = document.createElement('div'); meta.className='card-meta'; meta.textContent = item.created;
        const btns = document.createElement('div'); btns.style.marginTop='8px';
        const loadBtn = document.createElement('button'); loadBtn.className='btn small'; loadBtn.textContent='Load';
        const delBtn = document.createElement('button'); delBtn.className='btn-outline small'; delBtn.textContent='Delete';
        loadBtn.onclick = ()=> {
          // load into dashboard preview
          window.location.href = 'dashboard.html';
          setTimeout(()=>{
            $('#previewImg').src = item.image;
            $('#previewText').textContent = item.text;
          }, 200);
        };
        delBtn.onclick = ()=> {
          if(!confirm('Delete this item?')) return;
          const newList = (store.get(key) || []).filter(i=>i.id !== item.id);
          store.set(key, newList);
          location.reload();
        };
        btns.appendChild(loadBtn); btns.appendChild(delBtn);
        body.appendChild(p); body.appendChild(meta); body.appendChild(btns);
        card.appendChild(img); card.appendChild(body);
        hList.appendChild(card);
      });
    }
  }

  // Feedback
  const fbForm = $('#feedbackForm');
  if (fbForm) {
    const listWrap = $('#feedbackList');
    const saved = store.get('feedbacks') || [];
    // render saved
    saved.slice().reverse().forEach(f=>{
      const el = document.createElement('div'); el.className='feed';
      el.innerHTML = `<strong>${escapeHtml(f.name)}</strong> <span class="muted">• ${f.date}</span><p>${escapeHtml(f.msg)}</p>`;
      listWrap.appendChild(el);
    });

    fbForm.addEventListener('submit',(e)=>{
      e.preventDefault();
      const name = $('#fbName').value.trim();
      const email = $('#fbEmail').value.trim();
      const msg = $('#fbMsg').value.trim();
      if(!name || !email || !msg) return alert('Fill all fields');
      const arr = store.get('feedbacks') || [];
      arr.push({name,email,msg, date: new Date().toLocaleString()});
      store.set('feedbacks', arr);
      $('#fbOk').classList.remove('hidden');
      setTimeout(()=> $('#fbOk').classList.add('hidden'), 1400);
      // add to list instantly
      const el = document.createElement('div'); el.className='feed';
      el.innerHTML = `<strong>${escapeHtml(name)}</strong> <span class="muted">• just now</span><p>${escapeHtml(msg)}</p>`;
      listWrap.prepend(el);
      fbForm.reset();
    });
  }
});

// small helpers
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function logout(){ store.set('loggedIn', false); store.remove('currentUser'); window.location.href='index.html'; }
