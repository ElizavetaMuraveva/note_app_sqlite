const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

const db = new sqlite3.Database("./notes.db", (err) => {
  if (err) console.error("Ошибка при открытии базы данных:", err);
  else console.log("База данных подключена.");
});

db.run(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    description TEXT,
    date TEXT
  )
`);

const notesFolder = path.join(__dirname, "notes_files");
if (!fs.existsSync(notesFolder)) fs.mkdirSync(notesFolder);

function saveNoteToFile(note) {
  const safeTitle = note.title ? note.title.replace(/[^a-z0-9а-яё_\-]/gi, "_") : "note";
  const filename = path.join(notesFolder, `${safeTitle}_${Date.now()}.txt`);
  const content = `Заголовок: ${note.title}\nОписание: ${note.description}\nДата: ${note.date}`;
  fs.writeFileSync(filename, content, "utf8");
}

function readNotesFromFiles() {
  const files = fs.readdirSync(notesFolder);
  return files.map(file => {
    const content = fs.readFileSync(path.join(notesFolder, file), "utf8");
    return { filename: file, content };
  });
}

app.get("/notes", (req, res) => {
  db.all("SELECT * FROM notes", (err, rows) => {
    if (err) res.status(500).send(err);
    else res.json(rows);
  });
});

app.post("/notes", (req, res) => {
  const { title, description, date } = req.body;
  db.run(
    "INSERT INTO notes (title, description, date) VALUES (?, ?, ?)",
    [title, description, date],
    function (err) {
      if (err) res.status(500).send(err);
      else res.json({ id: this.lastID });
    }
  );
});


app.put("/notes/:id", (req, res) => {
  const { id } = req.params;
  const { title, description, date } = req.body;
  db.run(
    "UPDATE notes SET title = ?, description = ?, date = ? WHERE id = ?",
    [title, description, date, id],
    function (err) {
      if (err) res.status(500).send(err);
      else res.json({ updated: this.changes });
    }
  );
});


app.delete("/notes/:id", (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM notes WHERE id = ?", [id], function (err) {
    if (err) res.status(500).send(err);
    else res.json({ deleted: this.changes });
  });
});


app.get("/notes-file", (req, res) => {
  try {
    const notes = readNotesFromFiles();
    res.json(notes);
  } catch (err) {
    res.status(500).send(err);
  }
});


app.post("/notes-file", (req, res) => {
  const { title, description, date } = req.body;
  try {
    saveNoteToFile({ title, description, date });
    res.json({ success: true });
  } catch (err) {
    res.status(500).send(err);
  }
});


app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
