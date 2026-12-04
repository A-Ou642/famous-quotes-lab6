import express from "express";
import mysql from "mysql2/promise";
import "dotenv/config";

const app = express();

// Database connection
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    connectionLimit: 10,
    waitForConnections: true
});

// Express settings
app.set("view engine", "ejs");

app.use(express.static("public"));

app.use(express.urlencoded({ extended: true }));

// Homepage
app.get('/', (req, res) => {
    res.render('index')
});

// Diplay form for input Author information
app.get("/author/new", (req, res) => {
    res.render("newAuthor");
});

// Add new author to database
app.post("/author/new", async function (req, res) {

    let fName = req.body.fName;
    let lName = req.body.lName;
    let birthDate = req.body.birthDate;
    let deathDate = req.body.deathDate;
    let sex = req.body.sex;
    let profession = req.body.profession;
    let country = req.body.country;
    let portrait = req.body.portrait;
    let biography = req.body.biography;

    let sql = `INSERT INTO q_authors
               (firstName, lastName, dob, dod, sex, profession, country,
               portrait, biography)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    let params = [
        fName,
        lName,
        birthDate,
        deathDate || null,
        sex,
        profession,
        country,
        portrait,
        biography
    ];

    const [rows] = await pool.query(sql, params);

    res.render("newAuthor", {
        "message": "Author added!"
    });
});

// Test database connection
app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM q_authors");
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).send("Database connection error");
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Express server running on port ${PORT}`);
});

// Display list of authors
app.get("/authors", async function (req, res) {

    let sql = `SELECT *
               FROM q_authors
               ORDER BY lastName`;

    const [rows] = await pool.query(sql);

    res.render("authorList", {
        "authors": rows
    });
});

// Display form to edit author
app.get("/author/edit", async function (req, res) {

    let authorId = req.query.authorId;

    let sql = `SELECT *,
               DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
               DATE_FORMAT(dod, '%Y-%m-%d') dodISO
               FROM q_authors
               WHERE authorId = ?`;

    const [rows] = await pool.query(sql, [authorId]);

    res.render("editAuthor", {
        "authorInfo": rows
    });
});

// Update author in database
app.post("/author/edit", async function (req, res) {

    let sql = `UPDATE q_authors
               SET firstName = ?,
                   lastName = ?,
                   dob = ?,
                   dod = ?,
                   sex = ?,
                   profession = ?,
                   country = ?,
                   portrait = ?,
                   biography = ?
               WHERE authorId = ?`;

    let params = [
        req.body.fName,
        req.body.lName,
        req.body.dob,
        req.body.dod || null,
        req.body.sex,
        req.body.profession,
        req.body.country,
        req.body.portrait,
        req.body.biography,
        req.body.authorId
    ];

    const [rows] = await pool.query(sql, params);

    res.redirect("/authors");
});

// Delete author
app.get("/author/delete", async function (req, res) {

    let authorId = req.query.authorId;

    let sql = `DELETE
               FROM q_authors
               WHERE authorId = ?`;

    const [rows] = await pool.query(sql, [authorId]);

    res.redirect("/authors");
});


// Display list of quotes:
app.get("/quotes", async function (req, res) {
    
    let sql = `SELECT q.quoteId,
                q.quote,
                q.authorId,
                q.category,
                q.likes,
                a.firstName,
                a.lastName
            FROM q_quotes q
            JOIN q_authors a
            ON q.authorId = a.authorId
            ORDER BY q.quoteId`;

    const [rows] = await pool.query(sql);

    res.render("quoteList", {
        "quotes": rows
    });
});

// Display form for adding new quote(s)

app.get("/quote/new", async function (req, res) {

    let authorSql = `SELECT authorId, firstName, lastName
                     FROM q_authors
                     ORDER BY lastName`;
    
    const [authors] = await pool.query(authorSql);

    let categorySql = `SELECT DISTINCT category
                       FROM q_quotes
                       ORDER BY category`;

    const [categories] = await pool.query(categorySql);

    res.render("newQuote", {
        authors: authors,
        categories: categories
    });
    
});

// Add new quote to database
app.post("/quote/new", async function(req, res) {

    let quote = req.body.quote;
    let authorId = req.body.authorId;
    let category = req.body.category;
    let likes = req.body.likes;

    let sql = `INSERT INTO q_quotes
               (quote, authorId, category, likes)
               VALUES (?, ?, ?, ?)`;

    let params = [
        quote, 
        authorId,
        category,
        likes
    ];

    await pool.query(sql, params);

    res.redirect("/quotes");

});

// Display form to edit quote
app.get("/quote/edit", async function(req,res) {

    let quoteId = req.query.quoteId;

    // Get selected quote
    let quoteSql = `SELECT * 
                    FROM q_quotes
                    WHERE quoteId = ?`;

    const [quoteRows] = await pool.query(quoteSql, [quoteId]);

    // Get all authors
    let authorSql = `SELECT authorId, firstName, lastName
                     FROM q_authors
                     ORDER BY lastName`;

    const [authors] = await pool.query(authorSql);

    // Get all categories
    let categorySql = `SELECT DISTINCT category
                       FROM q_quotes
                       ORDER BY category`;

    const [categories] = await pool.query(categorySql);

    res.render("editQuote", {
        quoteInfo: quoteRows,
        authors: authors,
        categories: categories
    });

});

//Update quote in database
app.post("/quote/edit", async function(req, res) {

    let sql = `UPDATE q_quotes
               SET quote = ?,
                   authorId = ?,
                   category = ?,
                   likes = ?
                WHERE quoteId = ?`;

    let params = [
        req.body.quote,
        req.body.authorId,
        req.body.category,
        req.body.likes,
        req.body.quoteId
    ];

    await pool.query(sql, params);
    res.redirect("/quotes");
});

// Delete quote
app.get("/quote/delete", async function(req, res){

    let quoteId = req.query.quoteId;

    let sql = `DELETE
               FROM q_quotes
               WHERE quoteId = ?`;

    await pool.query(sql, [quoteId]);

    res.redirect("/quotes");
});