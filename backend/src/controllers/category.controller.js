const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");

const CATEGORY_SELECT = `id, name, description, created_at AS createdAt, updated_at AS updatedAt`;

async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;
    const [duplicate] = await pool.query("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1", [name]);
    if (duplicate.length) throw ApiError.conflict("A category with this name already exists.");
    const [result] = await pool.query(`INSERT INTO categories (name, description) VALUES (?, ?)`, [
      name,
      description || null,
    ]);
    const [rows] = await pool.query(`SELECT ${CATEGORY_SELECT} FROM categories WHERE id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Category created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query(`SELECT id FROM categories WHERE id = ?`, [id]);
    if (existing.length === 0) throw ApiError.notFound("Category not found.");

    const fields = [];
    const values = [];
    if (req.body.name !== undefined) {
      const [duplicate] = await pool.query("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1", [req.body.name, id]);
      if (duplicate.length) throw ApiError.conflict("A category with this name already exists.");
      fields.push("name = ?");
      values.push(req.body.name);
    }
    if (req.body.description !== undefined) {
      fields.push("description = ?");
      values.push(req.body.description);
    }
    if (fields.length > 0) {
      values.push(id);
      await pool.query(`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`, values);
    }

    const [rows] = await pool.query(`SELECT ${CATEGORY_SELECT} FROM categories WHERE id = ?`, [id]);
    sendResponse(res, 200, rows[0], "Category updated successfully");
  } catch (error) {
    next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const [books] = await pool.query("SELECT id FROM books WHERE category_id = ? LIMIT 1", [id]);
    if (books.length) throw ApiError.conflict("This category is assigned to one or more books. Reassign the books before deleting the category.");
    const [result] = await pool.query(`DELETE FROM categories WHERE id = ?`, [id]);
    if (result.affectedRows === 0) throw ApiError.notFound("Category not found.");
    sendResponse(res, 200, null, "Category deleted successfully");
  } catch (error) {
    next(error);
  }
}

async function listCategories(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT ${CATEGORY_SELECT} FROM categories ORDER BY name ASC`);
    sendResponse(res, 200, { categories: rows }, "Categories fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getCategory(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`SELECT ${CATEGORY_SELECT} FROM categories WHERE id = ?`, [id]);
    if (rows.length === 0) throw ApiError.notFound("Category not found.");
    sendResponse(res, 200, rows[0], "Category fetched successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { createCategory, updateCategory, deleteCategory, listCategories, getCategory };
