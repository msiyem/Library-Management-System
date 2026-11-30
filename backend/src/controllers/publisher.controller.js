const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");

const PUBLISHER_SELECT = `id, name, created_at AS createdAt, updated_at AS updatedAt`;

async function createPublisher(req, res, next) {
  try {
    const { name } = req.body;
    const [duplicate] = await pool.query("SELECT id FROM publishers WHERE LOWER(name) = LOWER(?) LIMIT 1", [name]);
    if (duplicate.length) throw ApiError.conflict("A publisher with this name already exists.");
    const [result] = await pool.query(`INSERT INTO publishers (name) VALUES (?)`, [name]);
    const [rows] = await pool.query(`SELECT ${PUBLISHER_SELECT} FROM publishers WHERE id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Publisher created successfully");
  } catch (error) {
    next(error);
  }
}

async function updatePublisher(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query(`SELECT id FROM publishers WHERE id = ?`, [id]);
    if (existing.length === 0) throw ApiError.notFound("Publisher not found.");

    if (req.body.name !== undefined) {
      const [duplicate] = await pool.query("SELECT id FROM publishers WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1", [req.body.name, id]);
      if (duplicate.length) throw ApiError.conflict("A publisher with this name already exists.");
      await pool.query(`UPDATE publishers SET name = ? WHERE id = ?`, [req.body.name, id]);
    }

    const [rows] = await pool.query(`SELECT ${PUBLISHER_SELECT} FROM publishers WHERE id = ?`, [id]);
    sendResponse(res, 200, rows[0], "Publisher updated successfully");
  } catch (error) {
    next(error);
  }
}

async function deletePublisher(req, res, next) {
  try {
    const { id } = req.params;
    const [books] = await pool.query("SELECT id FROM books WHERE publisher_id = ? LIMIT 1", [id]);
    if (books.length) throw ApiError.conflict("This publisher is assigned to one or more books. Reassign the books before deleting the publisher.");
    const [result] = await pool.query(`DELETE FROM publishers WHERE id = ?`, [id]);
    if (result.affectedRows === 0) throw ApiError.notFound("Publisher not found.");
    sendResponse(res, 200, null, "Publisher deleted successfully");
  } catch (error) {
    next(error);
  }
}

async function listPublishers(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT ${PUBLISHER_SELECT} FROM publishers ORDER BY name ASC`);
    sendResponse(res, 200, { publishers: rows }, "Publishers fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getPublisher(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`SELECT ${PUBLISHER_SELECT} FROM publishers WHERE id = ?`, [id]);
    if (rows.length === 0) throw ApiError.notFound("Publisher not found.");
    sendResponse(res, 200, rows[0], "Publisher fetched successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { createPublisher, updatePublisher, deletePublisher, listPublishers, getPublisher };
