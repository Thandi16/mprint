import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('mprint.db');

db.execSync(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT,
    page_count INTEGER,
    stored_path TEXT,
    cover_uri TEXT,
    status TEXT DEFAULT 'To Read',
    current_page INTEGER DEFAULT 1,
    file_size_mb REAL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER,
    rating REAL DEFAULT 0,
    review_text TEXT,
    is_public INTEGER DEFAULT 0,
    created_at TEXT,
    FOREIGN KEY (book_id) REFERENCES books(id)
  );

  CREATE TABLE IF NOT EXISTS reading_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER,
    duration_minutes INTEGER,
    session_date TEXT,
    FOREIGN KEY (book_id) REFERENCES books(id)
  );
`);

export const createTables = (): void => {
};

export interface Book {
  id?: number;
  title: string;
  author?: string;
  page_count?: number;
  stored_path?: string;
  cover_uri?: string;
  status?: string;
  current_page?: number;
  file_size_mb?: number;
}

export const insertBook = (book: Book, callback?: (id: number) => void): void => {
  const result = db.runSync(
    `INSERT INTO books (title, author, page_count, stored_path, cover_uri, status, file_size_mb)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [book.title, book.author ?? null, book.page_count ?? null, book.stored_path ?? null, book.cover_uri ?? null, book.status ?? 'To Read', book.file_size_mb ?? null]
  );
  callback && callback(result.lastInsertRowId);
};

export const getAllBooks = (): Book[] => {
  const result = db.getAllSync(`SELECT * FROM books ORDER BY title ASC;`);
  return result as Book[];
};

export const updateBook = (id: number, updates: Partial<Book>, callback?: () => void): void => {
  db.runSync(
    `UPDATE books SET title=?, author=?, status=?, current_page=? WHERE id=?;`,
    [updates.title ?? null, updates.author ?? null, updates.status ?? null, updates.current_page ?? null, id]
  );
  callback && callback();
};

export const deleteBook = (id: number, callback?: () => void): void => {
  db.runSync(`DELETE FROM reading_sessions WHERE book_id=?;`, [id]);
  db.runSync(`DELETE FROM reviews WHERE book_id=?;`, [id]);
  db.runSync(`DELETE FROM books WHERE id=?;`, [id]);
  callback && callback();
};

export const importBook = async (
  pickedUri: string,
  filename: string,
  metadata: { title: string; author: string; pageCount: number },
  callback?: (id: number) => void
): Promise<void> => {
  try {
    const booksDir = FileSystem.documentDirectory + 'books/';
    const dirInfo = await FileSystem.getInfoAsync(booksDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(booksDir, { intermediates: true });
    }

    const dest = booksDir + filename;
    await FileSystem.copyAsync({ from: pickedUri, to: dest });

    const fileInfo = await FileSystem.getInfoAsync(dest);
    const fileSizeMb = fileInfo.exists && 'size' in fileInfo
      ? fileInfo.size / (1024 * 1024)
      : 0;

    const book: Book = {
      title: metadata.title,
      author: metadata.author,
      page_count: metadata.pageCount,
      stored_path: dest,
      status: 'To Read',
      file_size_mb: parseFloat(fileSizeMb.toFixed(2)),
    };

    insertBook(book, callback);
  } catch (error) {
    console.log('importBook error:', error);
  }
};