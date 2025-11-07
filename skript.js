const addBox = document.querySelector(".add-box"),
  popupBox = document.querySelector(".popup-box"),
  popupTitle = popupBox.querySelector("header p"),
  closeIcon = popupBox.querySelector("header i"),
  titleTag = popupBox.querySelector("input"),
  descTag = popupBox.querySelector("textarea"),
  addBtn = popupBox.querySelector("button");

const storageSelect = document.getElementById("storageTypeSelect");
const months = ["Января","Февраля","Марта","Апреля","Мая","Июня","Июля",
  "Августа","Сентября","Октября","Ноября","Декабря"];

let notes = []; 
let isUpdate = false, updateId = null;
let storageType = localStorage.getItem("notesStorage") || "local";
storageSelect.value = storageType;

storageSelect.addEventListener("change", () => {
  storageType = storageSelect.value;
  localStorage.setItem("notesStorage", storageType);
  loadNotes();
});

function loadLocalNotes() {
  const data = localStorage.getItem("localNotes");
  notes = data ? JSON.parse(data) : [];
}

function saveLocalNotes() {
  localStorage.setItem("localNotes", JSON.stringify(notes));
}

async function loadServerNotes() {
  try {
    const res = await fetch("http://localhost:3000/notes");
    notes = await res.json();
  } catch (err) {
    console.warn("Сервер недоступен", err);
    notes = [];
  }
}

async function loadNotes() {
  if (storageType === "local") loadLocalNotes();
  else await loadServerNotes();
  showNotes();
}

function showNotes() {
  document.querySelectorAll(".note").forEach(li => li.remove());

  notes.forEach(note => {
    const filterDesc = note.description.replaceAll("\n","<br/>");
    const liTag = `
      <li class="note">
        <div class="details">
          <p>${note.title}</p>
          <span>${filterDesc}</span>
        </div>
        <div class="bottom-content">
          <span>${note.date}</span>
          <div class="settings">
            <i onclick="showMenu(this)" class="uil uil-ellipsis-h"></i>
            <ul class="menu">
              <li onclick="updateNote(${note.id}, '${note.title}', '${note.description.replaceAll("\n","\\n")}')"><i class="uil uil-pen"></i>Редактировать</li>
              <li onclick="deleteNoteHandler(${note.id})"><i class="uil uil-trash"></i>Удалить</li>
              <li onclick="downloadNoteAsTXT(${note.id})"><i class="uil uil-import"></i>Скачать</li>
            </ul>
          </div>
        </div>
      </li>`;
    addBox.insertAdjacentHTML("afterend", liTag);
  });
}
addBtn.addEventListener("click", async e => {
  e.preventDefault();
  const title = titleTag.value.trim(),
        description = descTag.value.trim();
  if (!title && !description) return;

  const currentDate = new Date(),
        month = months[currentDate.getMonth()],
        day = currentDate.getDate(),
        year = currentDate.getFullYear();

  const noteInfo = { title, description, date: `${day} ${month} ${year}` };

  if (!isUpdate) {
    
    noteInfo.id = Date.now();

    if (storageType === "local") {
      notes.push(noteInfo);
      saveLocalNotes();
    } else if (storageType === "server" && navigator.onLine) {
      try {
        const res = await fetch("http://localhost:3000/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(noteInfo)
        });
        const data = await res.json();
        noteInfo.id = data.id;
      } catch (err) { console.warn("Сервер недоступен:", err); }
    }
  } else {
    if (storageType === "local") {
      notes = notes.map(n => n.id === updateId ? { ...n, ...noteInfo } : n);
      saveLocalNotes();
    } else if (storageType === "server" && navigator.onLine) {
      try {
        await fetch(`http://localhost:3000/notes/${updateId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(noteInfo)
        });
      } catch (err) { console.warn("Сервер недоступен:", err); }
    }
    isUpdate = false;
    updateId = null;
  }

  closeIcon.click();
  loadNotes();
});

async function deleteNoteHandler(id) {
  if (storageType === "local") {
    notes = notes.filter(n => n.id !== id);
    saveLocalNotes();
  } else if (storageType === "server" && navigator.onLine) {
    try { await fetch(`http://localhost:3000/notes/${id}`, { method: "DELETE" }); }
    catch (err) { console.warn("Сервер недоступен:", err); }
  }
  loadNotes();
}

function updateNote(id, title, desc) {
  updateId = id;
  isUpdate = true;
  addBox.click();
  titleTag.value = title;
  descTag.value = desc.replaceAll("\\n","\n");
  popupTitle.innerText = "Обновить заметку";
  addBtn.innerText = "Обновить заметку";
}

function downloadNoteAsTXT(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return;
  const blob = new Blob([`Заголовок: ${note.title}\nОписание: ${note.description}\nДата: ${note.date}\n`], {type:"text/plain"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = note.title ? note.title.replace(/[^a-z0-9а-яё_\-]/gi,"_") + ".txt" : "note.txt";
  link.click();
}

addBox.addEventListener("click", () => {
  popupTitle.innerText = "Добавить новую заметку";
  addBtn.innerText = "Добавить заметку";
  popupBox.classList.add("show");
  document.body.style.overflow = "hidden";
  if (window.innerWidth > 660) titleTag.focus();
});

closeIcon.addEventListener("click", () => {
  isUpdate = false;
  titleTag.value = descTag.value = "";
  popupBox.classList.remove("show");
  document.body.style.overflow = "auto";
});

function showMenu(elem) {
  elem.parentElement.classList.add("show");
  document.addEventListener("click", e => {
    if (e.target.tagName !== "I" || e.target !== elem) {
      elem.parentElement.classList.remove("show");
    }
  });
}


searchInput.addEventListener("input", () => {
  const query = searchInput.value.toLowerCase();
  const filtered = notes.filter(note => 
    note.title.toLowerCase().includes(query) ||
    note.description.toLowerCase().includes(query) ||
    note.date.toLowerCase().includes(query) 
  );

  document.querySelectorAll(".note").forEach(li => li.remove());
  
  filtered.forEach(note => {
    const filterDesc = note.description.replaceAll("\n","<br/>");
    const liTag = `
      <li class="note">
        <div class="details">
          <p>${note.title}</p>
          <span>${filterDesc}</span>
        </div>
        <div class="bottom-content">
          <span>${note.date}</span>
          <div class="settings">
            <i onclick="showMenu(this)" class="uil uil-ellipsis-h"></i>
            <ul class="menu">
              <li onclick="updateNote(${note.id}, '${note.title}', '${note.description.replaceAll("\n","\\n")}')"><i class="uil uil-pen"></i>Редактировать</li>
              <li onclick="deleteNoteHandler(${note.id})"><i class="uil uil-trash"></i>Удалить</li>
              <li onclick="downloadNoteAsTXT(${note.id})"><i class="uil uil-import"></i>Скачать</li>
            </ul>
          </div>
        </div>
      </li>`;
    addBox.insertAdjacentHTML("afterend", liTag);
  });
});

loadNotes();
