const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");

const AUTHOR_SELECT = `id, name, created_at AS createdAt, updated_at AS updatedAt`;

async function createAuthor(req, res, next) {
  try {
    const { name } = req.body;
    const [duplicate] = await pool.query("SELECT id FROM authors WHERE LOWER(name) = LOWER(?) LIMIT 1", [name]);
    if (duplicate.length) throw ApiError.conflict("An author with this name already exists.");
    const [result] = await pool.query(`INSERT INTO authors (name) VALUES (?)`, [name]);
    const [rows] = await pool.query(`SELECT ${AUTHOR_SELECT} FROM authors WHERE id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Author created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateAuthor(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query(`SELECT id FROM authors WHERE id = ?`, [id]);
    if (existing.length === 0) throw ApiError.notFound("Author not found.");

    if (req.body.name !== undefined) {
      const [duplicate] = await pool.query("SELECT id FROM authors WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1", [req.body.name, id]);
      if (duplicate.length) throw ApiError.conflict("An author with this name already exists.");
      await pool.query(`UPDATE authors SET name = ? WHERE id = ?`, [req.body.name, id]);
    }

    const [rows] = await pool.query(`SELECT ${AUTHOR_SELECT} FROM authors WHERE id = ?`, [id]);
    sendResponse(res, 200, rows[0], "Author updated successfully");
  } catch (error) {
    next(error);
  }
}

async function deleteAuthor(req, res, next) {
  try {
    const { id } = req.params;
    const [books] = await pool.query("SELECT id FROM books WHERE author_id = ? LIMIT 1", [id]);
    if (books.length) throw ApiError.conflict("This author is assigned to one or more books. Reassign the books before deleting the author.");
    const [result] = await pool.query(`DELETE FROM authors WHERE id = ?`, [id]);
    if (result.affectedRows === 0) throw ApiError.notFound("Author not found.");
    sendResponse(res, 200, null, "Author deleted successfully");
  } catch (error) {
    next(error);
  }
}

async function listAuthors(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT ${AUTHOR_SELECT} FROM authors ORDER BY name ASC`);
    sendResponse(res, 200, { authors: rows }, "Authors fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getAuthor(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`SELECT ${AUTHOR_SELECT} FROM authors WHERE id = ?`, [id]);
    if (rows.length === 0) throw ApiError.notFound("Author not found.");
    sendResponse(res, 200, rows[0], "Author fetched successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { createAuthor, updateAuthor, deleteAuthor, listAuthors, getAuthor };
